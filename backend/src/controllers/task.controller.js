import crypto from 'crypto';
import multer from 'multer';
import mongoose from 'mongoose';
import { Event } from '../models/Event.model.js';
import { Registration } from '../models/Registration.model.js';
import { VolunteerTask } from '../models/VolunteerTask.model.js';
import { supabase } from '../config/supabase.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { createNotification } from '../modules/notifications/notification.service.js';

const TASK_PROOF_BUCKET = process.env.SUPABASE_TASK_PROOF_BUCKET || process.env.SUPABASE_PUBLIC_BUCKET || 'ngoproof';
const storage = multer.memoryStorage();

export const uploadTaskProof = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype?.startsWith('image/') || file.mimetype === 'application/pdf') {
      cb(null, true);
      return;
    }
    cb(new Error('Only image or PDF files are allowed (max 10MB)'));
  },
}).single('proof');

function isValidObjectId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

async function assertCoordinatorEvent({ coordinatorId, eventId }) {
  const event = await Event.findOne({
    _id: eventId,
    coordinatorId,
  }).lean();
  return event;
}

async function uploadTaskProofToSupabase(file) {
  const uniqueName = `task-proofs/${Date.now()}-${crypto.randomBytes(6).toString('hex')}-${file.originalname.replace(/\s+/g, '_')}`;
  const { error } = await supabase.storage
    .from(TASK_PROOF_BUCKET)
    .upload(uniqueName, file.buffer, {
      cacheControl: '3600',
      upsert: false,
      contentType: file.mimetype,
    });

  if (error) {
    if (String(error.message || '').toLowerCase().includes('bucket not found')) {
      throw new Error(
        `Supabase bucket '${TASK_PROOF_BUCKET}' not found. Create it as a public bucket or set SUPABASE_TASK_PROOF_BUCKET to an existing public bucket.`
      );
    }
    throw new Error(error.message || 'Task proof upload failed');
  }

  const { data } = supabase.storage.from(TASK_PROOF_BUCKET).getPublicUrl(uniqueName);
  return data.publicUrl;
}

function toTaskDto(task) {
  return {
    id: task._id,
    eventId: task.eventId?._id || task.eventId,
    eventTitle: task.eventId?.title,
    coordinatorId: task.coordinatorId?._id || task.coordinatorId,
    coordinatorName: task.coordinatorId?.name,
    volunteerId: task.volunteerId?._id || task.volunteerId,
    volunteerName: task.volunteerId?.name,
    volunteerEmail: task.volunteerId?.email,
    volunteerProfileImage: task.volunteerId?.profileImage || null,
    title: task.title,
    description: task.description,
    dueAt: task.dueAt,
    priority: task.priority,
    status: task.status,
    submission: task.submission || null,
    reviewedAt: task.reviewedAt,
    reviewNote: task.reviewNote || '',
    createdAt: task.createdAt,
    updatedAt: task.updatedAt,
  };
}

export const assignTask = asyncHandler(async (req, res) => {
  const { eventId } = req.params;
  const { volunteerId, title, description, dueAt, priority } = req.body;

  if (!isValidObjectId(eventId) || !isValidObjectId(volunteerId)) {
    return res.status(400).json({ success: false, message: 'Invalid eventId or volunteerId' });
  }

  if (!title || typeof title !== 'string' || !title.trim()) {
    return res.status(400).json({ success: false, message: 'Task title is required' });
  }

  const event = await assertCoordinatorEvent({ coordinatorId: req.user._id, eventId });
  if (!event) {
    return res.status(404).json({ success: false, message: 'Event not found or not assigned to you' });
  }

  const registration = await Registration.findOne({
    eventId,
    volunteerId,
    status: { $in: ['approved', 'role_offered', 'confirmed', 'attended'] },
  }).lean();

  if (!registration) {
    return res.status(400).json({ success: false, message: 'Volunteer is not approved for this event' });
  }

  const task = await VolunteerTask.create({
    eventId,
    coordinatorId: req.user._id,
    volunteerId,
    title: title.trim(),
    description: typeof description === 'string' ? description.trim() : '',
    dueAt: dueAt ? new Date(dueAt) : null,
    priority: ['low', 'medium', 'high'].includes(priority) ? priority : 'medium',
  });

  try {
    await createNotification({
      recipient: volunteerId,
      sender: req.user._id,
      eventId,
      type: 'SYSTEM',
      title: 'New Task Assigned',
      message: `You have a new task for ${event.title}: ${task.title}`,
    });
  } catch {
    // Notification failure should not block task creation.
  }

  const populated = await VolunteerTask.findById(task._id)
    .populate('eventId', 'title')
    .populate('coordinatorId', 'name email')
    .populate('volunteerId', 'name email profileImage')
    .lean();

  res.status(201).json({ success: true, data: toTaskDto(populated) });
});

export const getCoordinatorTasks = asyncHandler(async (req, res) => {
  const query = { coordinatorId: req.user._id };
  if (req.params.eventId) {
    if (!isValidObjectId(req.params.eventId)) {
      return res.status(400).json({ success: false, message: 'Invalid eventId' });
    }
    query.eventId = req.params.eventId;
  }

  const tasks = await VolunteerTask.find(query)
    .populate('eventId', 'title')
    .populate('coordinatorId', 'name email')
    .populate('volunteerId', 'name email profileImage')
    .sort({ createdAt: -1 })
    .lean();

  res.json({ success: true, data: tasks.map(toTaskDto) });
});

export const reviewTask = asyncHandler(async (req, res) => {
  const { taskId } = req.params;
  const { status, reviewNote } = req.body;

  if (!isValidObjectId(taskId)) {
    return res.status(400).json({ success: false, message: 'Invalid taskId' });
  }

  if (!['accepted', 'rejected'].includes(status)) {
    return res.status(400).json({ success: false, message: 'Status must be accepted or rejected' });
  }

  const task = await VolunteerTask.findOne({ _id: taskId, coordinatorId: req.user._id });
  if (!task) {
    return res.status(404).json({ success: false, message: 'Task not found' });
  }

  if (task.status !== 'submitted') {
    return res.status(400).json({ success: false, message: 'Only submitted tasks can be reviewed' });
  }

  task.status = status;
  task.reviewNote = typeof reviewNote === 'string' ? reviewNote.trim() : '';
  task.reviewedAt = new Date();
  await task.save();

  try {
    await createNotification({
      recipient: task.volunteerId,
      sender: req.user._id,
      eventId: task.eventId,
      type: 'SYSTEM',
      title: status === 'accepted' ? 'Task Accepted' : 'Task Needs Rework',
      message:
        status === 'accepted'
          ? `Your task "${task.title}" was accepted.`
          : `Your task "${task.title}" was rejected. Please review coordinator feedback.`,
    });
  } catch {
    // Notification failure should not block task review.
  }

  const populated = await VolunteerTask.findById(task._id)
    .populate('eventId', 'title')
    .populate('coordinatorId', 'name email')
    .populate('volunteerId', 'name email profileImage')
    .lean();

  res.json({ success: true, data: toTaskDto(populated) });
});

export const getVolunteerTasks = asyncHandler(async (req, res) => {
  const tasks = await VolunteerTask.find({ volunteerId: req.user._id })
    .populate('eventId', 'title date location')
    .populate('coordinatorId', 'name email profileImage')
    .sort({ createdAt: -1 })
    .lean();

  res.json({ success: true, data: tasks.map(toTaskDto) });
});

export const submitTask = asyncHandler(async (req, res) => {
  const { taskId } = req.params;
  const { message } = req.body;

  if (!isValidObjectId(taskId)) {
    return res.status(400).json({ success: false, message: 'Invalid taskId' });
  }

  const task = await VolunteerTask.findOne({ _id: taskId, volunteerId: req.user._id });
  if (!task) {
    return res.status(404).json({ success: false, message: 'Task not found' });
  }

  if (!['assigned', 'rejected'].includes(task.status)) {
    return res.status(400).json({ success: false, message: 'Only assigned/rejected tasks can be submitted' });
  }

  let proofUrl = task.submission?.proofUrl || '';
  if (req.file) {
    proofUrl = await uploadTaskProofToSupabase(req.file);
  }

  const cleanedMessage = typeof message === 'string' ? message.trim() : '';
  if (!cleanedMessage && !proofUrl) {
    return res.status(400).json({ success: false, message: 'Please provide a completion message or proof file' });
  }

  task.status = 'submitted';
  task.submission = {
    message: cleanedMessage,
    proofUrl,
    submittedAt: new Date(),
  };
  task.reviewNote = '';
  task.reviewedAt = null;
  await task.save();

  try {
    await createNotification({
      recipient: task.coordinatorId,
      sender: req.user._id,
      eventId: task.eventId,
      type: 'SYSTEM',
      title: 'Task Submitted',
      message: `A volunteer submitted task "${task.title}" for review.`,
    });
  } catch {
    // Notification failure should not block task submission.
  }

  const populated = await VolunteerTask.findById(task._id)
    .populate('eventId', 'title date location')
    .populate('coordinatorId', 'name email profileImage')
    .populate('volunteerId', 'name email profileImage')
    .lean();

  res.json({ success: true, data: toTaskDto(populated) });
});
