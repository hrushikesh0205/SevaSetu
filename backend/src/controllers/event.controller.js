import multer from 'multer';
import mongoose from 'mongoose';
import { Event } from '../models/Event.model.js';
import { Registration } from '../models/Registration.model.js';
import { Attendence } from '../models/Attendence.model.js';
import { Feedback } from '../models/Feedback.model.js';
import { User } from '../models/User.model.js';
import { supabase } from '../config/supabase.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const BANNER_BUCKET = process.env.SUPABASE_BANNER_BUCKET || 'events';
const EVENTDETAIL_BUCKET =
  process.env.SUPABASE_EVENTDETAIL_BUCKET ||
  process.env.SUPABASE_PUBLIC_BUCKET ||
  'eventdetail';
const FEEDBACK_BUCKET = process.env.SUPABASE_FEEDBACK_BUCKET || EVENTDETAIL_BUCKET;

const storage = multer.memoryStorage();
export const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only images allowed (jpeg, png, webp)'), false);
    }
  },
}).fields([
  { name: 'bannerImage', maxCount: 1 },
  { name: 'detailImages', maxCount: 10 },
]);

export const uploadFeedbackImages = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only images allowed (jpeg, png, webp)'), false);
    }
  },
}).array('feedbackImages', 5);

function getBannerFile(req) {
  return req?.files?.bannerImage?.[0] || null;
}

function getDetailImageFiles(req) {
  return Array.isArray(req?.files?.detailImages) ? req.files.detailImages : [];
}

export const uploadBannerToSupabase = async (file) => {
  if (!file || !file.buffer) return null;
  const ext = (file.originalname.split('.').pop() || 'jpg').toLowerCase();
  const uniqueName = `${Date.now()}.${ext}`;

  const { data, error } = await supabase.storage
    .from(BANNER_BUCKET)
    .upload(uniqueName, file.buffer, {
      contentType: file.mimetype,
      upsert: false,
    });

  if (error) {
    throw new Error(error.message || 'Image upload failed');
  }

  const { data: urlData } = supabase.storage.from(BANNER_BUCKET).getPublicUrl(data.path);
  return urlData?.publicUrl || null;
};

export const uploadDetailImagesToSupabase = async (files = []) => {
  if (!Array.isArray(files) || files.length === 0) return [];
  const urls = [];
  for (let i = 0; i < files.length; i += 1) {
    const file = files[i];
    if (!file?.buffer) continue;
    const ext = (file.originalname.split('.').pop() || 'jpg').toLowerCase();
    const uniqueName = `${Date.now()}-${i}.${ext}`;
    const { data, error } = await supabase.storage
      .from(EVENTDETAIL_BUCKET)
      .upload(uniqueName, file.buffer, {
        contentType: file.mimetype,
        upsert: false,
      });
    if (error) {
      throw new Error(error.message || 'Detail image upload failed');
    }
    const { data: urlData } = supabase.storage.from(EVENTDETAIL_BUCKET).getPublicUrl(data.path);
    if (urlData?.publicUrl) urls.push(urlData.publicUrl);
  }
  return urls;
};

export const uploadFeedbackImagesToSupabase = async (files = []) => {
  if (!Array.isArray(files) || files.length === 0) return [];
  const urls = [];
  for (let i = 0; i < files.length; i += 1) {
    const file = files[i];
    if (!file?.buffer) continue;
    const ext = (file.originalname.split('.').pop() || 'jpg').toLowerCase();
    const uniqueName = `feedback/${Date.now()}-${i}.${ext}`;
    const { data, error } = await supabase.storage
      .from(FEEDBACK_BUCKET)
      .upload(uniqueName, file.buffer, {
        contentType: file.mimetype,
        upsert: false,
      });
    if (error) {
      throw new Error(error.message || 'Feedback image upload failed');
    }
    const { data: urlData } = supabase.storage.from(FEEDBACK_BUCKET).getPublicUrl(data.path);
    if (urlData?.publicUrl) urls.push(urlData.publicUrl);
  }
  return urls;
};

const validateCoordinatorId = async (coordinatorId) => {
  if (!coordinatorId) return null;
  const user = await User.findById(coordinatorId).select('role');
  if (!user || user.role !== 'coordinator') {
    throw new Error('coordinatorId must reference a user with coordinator role');
  }
  return coordinatorId;
};

function parseArrayField(val) {
  if (Array.isArray(val)) return val;
  if (typeof val === 'string') {
    try {
      const parsed = JSON.parse(val);
      return Array.isArray(parsed) ? parsed : [parsed];
    } catch {
      return val.split(/\n|,/).map((s) => s.trim()).filter(Boolean);
    }
  }
  return val ? [val] : [];
}

function parseEventRoles(val) {
  if (!val) return [];
  if (Array.isArray(val)) {
    return val.map((r) => ({
      title: typeof r === 'string' ? r : (r?.title || ''),
      requiredSkills: Array.isArray(r?.requiredSkills) ? r.requiredSkills : parseArrayField(r?.requiredSkills || []),
      slots: parseInt(r?.slots, 10) || 0,
      filledSlots: parseInt(r?.filledSlots, 10) || 0,
    })).filter((r) => r.title);
  }
  if (typeof val === 'string') {
    try {
      const parsed = JSON.parse(val);
      return parseEventRoles(parsed);
    } catch {
      return [];
    }
  }
  return [];
}

function parseCoordinates(lat, lng) {
  const parsedLat = parseFloat(lat);
  const parsedLng = parseFloat(lng);
  if (!isNaN(parsedLat) && !isNaN(parsedLng)) {
    return { lat: parsedLat, lng: parsedLng };
  }
  return null;
}

function parsePositiveNumber(value, fallback = null) {
  const parsed = Number(value);
  if (Number.isFinite(parsed) && parsed > 0) return parsed;
  return fallback;
}

function toDateSafe(value) {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

function haversineMeters(lat1, lon1, lat2, lon2) {
  const R = 6371000;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function computePresenceMetrics({ checkInAt, eventStart, eventEnd, insideSamples, totalSamples, intervalMinutes }) {
  if (!checkInAt || !eventStart || !eventEnd || !intervalMinutes) {
    return { expectedSamples: 0, insideSamples: insideSamples || 0, totalSamples: totalSamples || 0, presentMinutes: 0, presencePercent: 0 };
  }

  const now = new Date();
  const effectiveStart = new Date(Math.max(checkInAt.getTime(), eventStart.getTime()));
  const effectiveEnd = new Date(Math.min(now.getTime(), eventEnd.getTime()));
  if (effectiveEnd <= effectiveStart) {
    return { expectedSamples: 0, insideSamples: insideSamples || 0, totalSamples: totalSamples || 0, presentMinutes: 0, presencePercent: 0 };
  }

  const elapsedMinutes = (effectiveEnd.getTime() - effectiveStart.getTime()) / 60000;
  const expectedSamples = Math.max(1, Math.floor(elapsedMinutes / intervalMinutes) + 1);
  const normalizedInside = Math.min(insideSamples || 0, expectedSamples);
  const presencePercent = Math.min(100, Math.round((normalizedInside / expectedSamples) * 100));
  const presentMinutes = Math.min(Math.round(elapsedMinutes), normalizedInside * intervalMinutes);

  return {
    expectedSamples,
    insideSamples: normalizedInside,
    totalSamples: totalSamples || 0,
    presentMinutes,
    presencePercent,
  };
}

export const createEvent = asyncHandler(async (req, res) => {
  const {
    title,
    description,
    detailedDescription,
    location,
    coordinatesLat,
    coordinatesLng,
    mode,
    date,
    endDate,
    registrationDeadline,
    skills,
    volunteersRequired: bodyVolunteersRequired,
    eventRoles: bodyEventRoles,
    eligibility,
    timeline,
    perks,
    contactEmail,
    coordinatorId: bodyCoordinatorId,
    geofenceRadiusMeters,
    geofenceSampleIntervalMinutes,
    geofenceCenterLat,
    geofenceCenterLng,
  } = req.body;

  if (!title) {
    return res.status(400).json({ success: false, message: 'Title is required' });
  }

  let coordinatorId = null;
  if (bodyCoordinatorId) {
    coordinatorId = await validateCoordinatorId(bodyCoordinatorId);
  }

  const bannerFile = getBannerFile(req);
  const detailImageFiles = getDetailImageFiles(req);

  let bannerImage = null;
  let detailImages = [];
  if (bannerFile) {
    try {
      bannerImage = await uploadBannerToSupabase(bannerFile);
    } catch (err) {
      return res.status(400).json({
        success: false,
        message: err.message || 'Failed to upload image',
      });
    }
  }

  if (detailImageFiles.length > 0) {
    try {
      detailImages = await uploadDetailImagesToSupabase(detailImageFiles);
    } catch (err) {
      return res.status(400).json({
        success: false,
        message: err.message || 'Failed to upload detail images',
      });
    }
  }

  const eventRoles = parseEventRoles(bodyEventRoles);
  const totalFromRoles = eventRoles.reduce((s, r) => s + (r.slots || 0), 0);
  const volunteersRequired =
    totalFromRoles > 0 ? totalFromRoles : parseInt(bodyVolunteersRequired, 10) || 0;

  const coords = parseCoordinates(coordinatesLat, coordinatesLng);
  const geofenceCenter = parseCoordinates(geofenceCenterLat, geofenceCenterLng) || coords;
  const radiusMeters = parsePositiveNumber(geofenceRadiusMeters, 100);
  const sampleIntervalMinutes = parsePositiveNumber(geofenceSampleIntervalMinutes, 1);
  const startDate = toDateSafe(date);
  const endDateParsed = toDateSafe(endDate);

  if (startDate && endDateParsed && endDateParsed <= startDate) {
    return res.status(400).json({ success: false, message: 'Event end time must be after start time' });
  }

  const event = await Event.create({
    title,
    ngoId: req.user._id,
    coordinatorId,
    description,
    detailedDescription,
    location,
    coordinates: coords || { lat: null, lng: null },
    mode: mode || 'Offline',
    date: startDate || undefined,
    endDate: endDateParsed || undefined,
    registrationDeadline: registrationDeadline ? new Date(registrationDeadline) : undefined,
    bannerImage,
    detailImages,
    skills: parseArrayField(skills),
    volunteersRequired,
    eventRoles: eventRoles.length > 0 ? eventRoles : undefined,
    eligibility: parseArrayField(eligibility),
    timeline: Array.isArray(timeline) ? timeline : typeof timeline === 'string' ? (() => { try { const t = JSON.parse(timeline); return Array.isArray(t) ? t : []; } catch { return []; } })() : [],
    perks: parseArrayField(perks),
    contactEmail,
    geofence: {
      center: geofenceCenter || { lat: null, lng: null },
      radiusMeters,
      sampleIntervalMinutes,
    },
  });

  const populated = await Event.findById(event._id)
    .populate('ngoId', 'name email')
    .populate('coordinatorId', 'name email')
    .lean();

  res.status(201).json({
    success: true,
    data: formatEvent(populated),
  });
});

export const updateEvent = asyncHandler(async (req, res) => {
  const id = req.params.id;
  if (!isValidObjectId(id)) {
    return res.status(404).json({ success: false, message: 'Event not found' });
  }
  const event = await Event.findById(id);
  if (!event) {
    return res.status(404).json({ success: false, message: 'Event not found' });
  }

  const ngoIdStr = event.ngoId.toString();
  const currentUserId = req.user._id.toString();

  const isOwnerNGO = req.user.role === 'ngo' && ngoIdStr === currentUserId;
  const isAssignedCoordinator =
    req.user.role === 'coordinator' &&
    event.coordinatorId &&
    event.coordinatorId.toString() === currentUserId;

  if (!isOwnerNGO && !isAssignedCoordinator) {
    return res.status(403).json({
      success: false,
      message: 'Not authorized to edit this event',
    });
  }

  const allowedForCoordinator = [
    'title',
    'description',
    'detailedDescription',
    'location',
    'coordinates',
    'mode',
    'date',
    'endDate',
    'registrationDeadline',
    'skills',
    'volunteersRequired',
    'eventRoles',
    'eligibility',
    'timeline',
    'perks',
    'contactEmail',
    'trending',
    'geofence',
  ];

  const allowedForNGO = [...allowedForCoordinator, 'coordinatorId'];

  const allowed = isOwnerNGO ? allowedForNGO : allowedForCoordinator;

  const updates = {};
  for (const key of allowed) {
    if (req.body[key] === undefined) continue;
    if (key === 'date' || key === 'endDate' || key === 'registrationDeadline') {
      updates[key] = new Date(req.body[key]);
    } else if (key === 'eventRoles') {
      const parsed = parseEventRoles(req.body[key]);
      if (parsed.length > 0) {
        updates.eventRoles = parsed;
        updates.volunteersRequired = parsed.reduce((s, r) => s + (r.slots || 0), 0);
      }
    } else if (key === 'coordinatorId') {
      if (!req.body[key]) {
        updates[key] = null;
      } else {
        updates[key] = await validateCoordinatorId(req.body[key]);
      }
    } else if (key === 'geofence') {
      const geofence = req.body.geofence || {};
      const center = parseCoordinates(geofence?.center?.lat, geofence?.center?.lng);
      updates.geofence = {
        center: center || {
          lat: geofence?.center?.lat ?? null,
          lng: geofence?.center?.lng ?? null,
        },
        radiusMeters: parsePositiveNumber(geofence?.radiusMeters, 100),
        sampleIntervalMinutes: parsePositiveNumber(geofence?.sampleIntervalMinutes, 1),
      };
    } else {
      updates[key] = req.body[key];
    }
  }

  // Also support flat geofence fields from form-data payloads.
  if (req.body.geofenceRadiusMeters !== undefined || req.body.geofenceCenterLat !== undefined || req.body.geofenceCenterLng !== undefined || req.body.geofenceSampleIntervalMinutes !== undefined) {
    const center = parseCoordinates(req.body.geofenceCenterLat, req.body.geofenceCenterLng);
    updates.geofence = {
      center: center || event.geofence?.center || event.coordinates || { lat: null, lng: null },
      radiusMeters: parsePositiveNumber(req.body.geofenceRadiusMeters, event.geofence?.radiusMeters || 100),
      sampleIntervalMinutes: parsePositiveNumber(req.body.geofenceSampleIntervalMinutes, event.geofence?.sampleIntervalMinutes || 1),
    };
  }

  const updatedStart = updates.date ? new Date(updates.date) : event.date;
  const updatedEnd = updates.endDate ? new Date(updates.endDate) : event.endDate;
  if (updatedStart && updatedEnd && updatedEnd <= updatedStart) {
    return res.status(400).json({ success: false, message: 'Event end time must be after start time' });
  }

  const bannerFile = getBannerFile(req);
  const detailImageFiles = getDetailImageFiles(req);

  if (bannerFile) {
    updates.bannerImage = await uploadBannerToSupabase(bannerFile);
  }

  if (detailImageFiles.length > 0) {
    const uploaded = await uploadDetailImagesToSupabase(detailImageFiles);
    updates.detailImages = [...(event.detailImages || []), ...uploaded];
  }

  const updated = await Event.findByIdAndUpdate(id, updates, {
    new: true,
    runValidators: true,
  })
    .populate('ngoId', 'name email')
    .populate('coordinatorId', 'name email')
    .lean();

  res.json({ success: true, data: formatEvent(updated) });
});

const VALID_MODES = ['Online', 'Offline', 'Hybrid'];

function getStartOfToday() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return today;
}

function getEventCompletionDate(event) {
  if (!event) return null;
  const rawValue = event.endDate || event.date;
  if (!rawValue) return null;
  const date = new Date(rawValue);
  return Number.isNaN(date.getTime()) ? null : date;
}

function buildEventFilters(query) {
  const filter = {};
  const mode = query?.mode;
  if (mode && typeof mode === 'string' && VALID_MODES.includes(mode)) {
    filter.mode = mode;
  }
  const city = query?.city;
  if (city && typeof city === 'string' && city.trim()) {
    filter.location = { $regex: city.trim(), $options: 'i' };
  }
  const trending = query?.trending;
  if (trending === 'true' || trending === true) {
    filter.trending = true;
  } else if (trending === 'false' || trending === false) {
    filter.trending = false;
  }

  const categoryFilter = typeof query?.filter === 'string' ? query.filter.trim().toLowerCase() : '';
  const startOfToday = getStartOfToday();
  if (categoryFilter === 'upcoming') {
    filter.$or = [
      { endDate: { $gte: startOfToday } },
      { endDate: null, date: { $gte: startOfToday } },
    ];
  } else if (categoryFilter === 'past') {
    filter.$or = [
      { endDate: { $lt: startOfToday } },
      { endDate: null, date: { $lt: startOfToday } },
    ];
  }

  return filter;
}

export const getEvents = asyncHandler(async (req, res) => {
  const filter = buildEventFilters(req.query);
  const categoryFilter = typeof req.query?.filter === 'string' ? req.query.filter.trim().toLowerCase() : '';
  const startOfToday = getStartOfToday();
  const events = await Event.find(filter)
    .populate('ngoId', 'name')
    .sort({ date: 1 })
    .lean();

  const result = [];
  for (const ev of events) {
    if (!ev || !ev._id) continue;
    const count = await Registration.countDocuments({
      eventId: ev._id,
      status: { $in: ['pending', 'approved', 'role_offered', 'confirmed', 'attended'] },
    });
    const formatted = formatEvent({ ...ev, volunteersRegistered: count });
    const completionDate = getEventCompletionDate(formatted);
    const isPastEvent = completionDate ? completionDate < startOfToday : false;
    result.push({
      ...formatted,
      volunteersRegistered: count,
      registrationCount: count,
      isPastEvent,
      isUpcomingEvent: completionDate ? completionDate >= startOfToday : false,
    });
  }

  const finalResult = categoryFilter === 'trending'
    ? [...result].sort((a, b) => {
        const countDiff = (b.registrationCount ?? 0) - (a.registrationCount ?? 0);
        if (countDiff !== 0) return countDiff;
        const aDate = a.date ? new Date(a.date).getTime() : Number.MAX_SAFE_INTEGER;
        const bDate = b.date ? new Date(b.date).getTime() : Number.MAX_SAFE_INTEGER;
        return aDate - bDate;
      })
    : result;

  res.json({
    success: true,
    data: finalResult,
    events: finalResult,
  });
});

function isValidObjectId(id) {
  if (!id || typeof id !== 'string') return false;
  return /^[a-fA-F0-9]{24}$/.test(id);
}

export const getEventById = asyncHandler(async (req, res) => {
  const id = req.params.id;
  if (!isValidObjectId(id)) {
    return res.status(404).json({ success: false, message: 'Event not found' });
  }
  const event = await Event.findById(id)
    .populate('ngoId', 'name email')
    .populate('coordinatorId', 'name email')
    .lean();

  if (!event) {
    return res.status(404).json({ success: false, message: 'Event not found' });
  }

  const registrations = await Registration.countDocuments({
    eventId: event._id,
    status: { $in: ['pending', 'approved', 'role_offered', 'confirmed', 'attended'] },
  });

  let myRegistrationStatus = null;
  let myAttendance = null;
  let myFeedback = null;
  if (req.user?.role === 'volunteer') {
    const myReg = await Registration.findOne({
      eventId: event._id,
      volunteerId: req.user._id,
    })
      .select('status geofenceSession attendedAt markedAt')
      .lean();
    if (myReg) {
      myRegistrationStatus = myReg.status;
      myAttendance = {
        geofenceSession: myReg.geofenceSession || null,
        attendedAt: myReg.attendedAt || null,
        markedAt: myReg.markedAt || null,
      };
      const feedback = await Feedback.findOne({
        eventId: event._id,
        volunteerId: req.user._id,
      }).lean();
      myFeedback = feedback
        ? {
            id: feedback._id,
            rating: feedback.rating,
            workDone: feedback.workDone,
            problemNoticed: feedback.problemNoticed,
            improvements: feedback.improvements,
            images: feedback.images || [],
            submittedAt: feedback.submittedAt,
            updatedAt: feedback.updatedAt,
          }
        : null;
    }
  }

  const formatted = formatEvent(event, registrations);
  const data = { ...formatted, volunteersRegistered: registrations };
  if (myRegistrationStatus) data.myRegistrationStatus = myRegistrationStatus;
  if (myAttendance) data.myAttendance = myAttendance;
  if (myFeedback) data.myFeedback = myFeedback;

  res.json({ success: true, data });
});

export const registerForEvent = asyncHandler(async (req, res) => {
  if (req.user.role !== 'volunteer') {
    return res.status(403).json({
      success: false,
      message: 'Only volunteers can register for events',
    });
  }
  const id = req.params.id;
  const appliedRole = typeof req.body?.appliedRole === 'string' ? req.body.appliedRole.trim() : null;

  if (!isValidObjectId(id)) {
    return res.status(404).json({ success: false, message: 'Event not found' });
  }
  const event = await Event.findById(id);
  if (!event) {
    return res.status(404).json({ success: false, message: 'Event not found' });
  }

  if (event.date) {
    const eventDate = new Date(event.date);
    if (eventDate < getStartOfToday()) {
      return res.status(400).json({
        success: false,
        message: 'Registration is closed for this past event',
      });
    }
  }

  const rawEventRoles = event.eventRoles || [];
  const eventRoles = rawEventRoles.filter((r) => r && (r.title ?? '').trim());
  const hasRolesWithSlots = eventRoles.some((r) => (r.slots ?? 0) > 0);
  const usesEventRoles = eventRoles.length > 0 && hasRolesWithSlots;

  if (usesEventRoles) {
    if (!appliedRole) {
      return res.status(400).json({
        success: false,
        message: 'appliedRole is required when event has role-based slots',
      });
    }
    const roleDef = eventRoles.find((r) => r.title.trim().toLowerCase() === appliedRole.toLowerCase());
    if (!roleDef) {
      const validRoleNames = eventRoles.map((r) => r.title).filter(Boolean).join(', ') || 'Volunteer';
      return res.status(400).json({
        success: false,
        message: `Invalid role. Must be one of: ${validRoleNames}`,
      });
    }
    const filled = roleDef.filledSlots ?? 0;
    const slots = roleDef.slots ?? 0;
    if (filled >= slots) {
      return res.status(400).json({
        success: false,
        message: `Role "${roleDef.title}" has no slots available`,
      });
    }
  } else {
    const capacity = event.volunteersRequired || 0;
    const count = await Registration.countDocuments({
      eventId: event._id,
      status: { $in: ['pending', 'approved', 'role_offered', 'confirmed', 'attended'] },
    });
    if (capacity > 0 && count >= capacity) {
      return res.status(400).json({ success: false, message: 'Event is full' });
    }
  }

  const exists = await Registration.findOne({
    eventId: event._id,
    volunteerId: req.user._id,
  });
  if (exists) {
    return res.status(400).json({ success: false, message: 'Already registered' });
  }

  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    await Registration.create(
      [{ eventId: event._id, volunteerId: req.user._id, appliedRole: usesEventRoles ? appliedRole : undefined, status: 'pending' }],
      { session }
    );
    await Event.findByIdAndUpdate(
      event._id,
      { $addToSet: { registeredVolunteers: req.user._id } },
      { session }
    );
    // filledSlots incremented on coordinator approval, not on registration
    await session.commitTransaction();
  } catch (err) {
    await session.abortTransaction();
    throw err;
  } finally {
    session.endSession();
  }

  res.status(201).json({
    success: true,
    message: 'Registered successfully',
  });
});

export const markAttendance = asyncHandler(async (req, res) => {
  if (req.user.role !== 'coordinator') {
    return res.status(403).json({
      success: false,
      message: 'Only assigned coordinators can mark attendance',
    });
  }
  const id = req.params.id;
  if (!isValidObjectId(id)) {
    return res.status(404).json({ success: false, message: 'Event not found' });
  }
  const event = await Event.findById(id);
  if (!event) {
    return res.status(404).json({ success: false, message: 'Event not found' });
  }

  if (!event.coordinatorId || event.coordinatorId.toString() !== req.user._id.toString()) {
    return res.status(403).json({
      success: false,
      message: 'Only the assigned coordinator can mark attendance for this event',
    });
  }

  const { volunteerIds } = req.body;
  if (!Array.isArray(volunteerIds) || volunteerIds.length === 0) {
    return res.status(400).json({ success: false, message: 'volunteerIds array required' });
  }

  await Registration.updateMany(
    {
      eventId: event._id,
      volunteerId: { $in: volunteerIds },
    },
    { status: 'attended', attendedAt: new Date() }
  );

  res.json({
    success: true,
    message: 'Attendance marked',
  });
});

export const markSelfAttendance = asyncHandler(async (req, res) => {
  if (req.user.role !== 'volunteer') {
    return res.status(403).json({
      success: false,
      message: 'Only volunteers can check in',
    });
  }

  const id = req.params.id;
  if (!isValidObjectId(id)) {
    return res.status(404).json({ success: false, message: 'Event not found' });
  }

  const event = await Event.findById(id);
  if (!event) {
    return res.status(404).json({ success: false, message: 'Event not found' });
  }

  if (!event.date || !event.endDate) {
    return res.status(400).json({
      success: false,
      message: 'Event start and end time must be configured before check-in',
    });
  }

  const { code, method = 'code', latitude, longitude } = req.body;
  const codeStr = typeof code === 'string' ? code.trim().toUpperCase() : '';
  if (!codeStr) {
    return res.status(400).json({
      success: false,
      message: 'Attendance code is required',
    });
  }

  if (event.attendanceCode !== codeStr) {
    return res.status(400).json({
      success: false,
      message: 'Invalid attendance code',
    });
  }

  const registration = await Registration.findOne({
    eventId: event._id,
    volunteerId: req.user._id,
  });

  if (!registration) {
    return res.status(400).json({
      success: false,
      message: 'You are not registered for this event',
    });
  }

  if (!['approved', 'confirmed'].includes(registration.status)) {
    return res.status(400).json({
      success: false,
      message: 'Your registration must be approved before marking attendance',
    });
  }

  const now = new Date();
  const eventStart = new Date(event.date);
  const eventEnd = new Date(event.endDate);
  if (now < eventStart) {
    return res.status(400).json({ success: false, message: 'Event has not started yet' });
  }
  if (now > eventEnd) {
    return res.status(400).json({ success: false, message: 'Event has already ended' });
  }

  if (registration.status === 'attended' || registration.geofenceSession?.checkInAt) {
    return res.status(400).json({
      success: false,
      message: 'Initial check-in already completed',
    });
  }

  const markedMethod = ['qr', 'code'].includes(method) ? method : 'code';
  const lat = Number(latitude);
  const lng = Number(longitude);
  const geofenceCenter = event.geofence?.center || event.coordinates;
  const radiusMeters = event.geofence?.radiusMeters || 100;

  let distanceMeters = null;
  let isInside = false;
  if (Number.isFinite(lat) && Number.isFinite(lng) && Number.isFinite(geofenceCenter?.lat) && Number.isFinite(geofenceCenter?.lng)) {
    distanceMeters = haversineMeters(lat, lng, geofenceCenter.lat, geofenceCenter.lng);
    isInside = distanceMeters <= radiusMeters;
  }

  const intervalMinutes = event.geofence?.sampleIntervalMinutes || 1;
  const baseSession = {
    checkInAt: now,
    initialCheckInMethod: markedMethod,
    lastSampleAt: now,
    insideSamples: isInside ? 1 : 0,
    totalSamples: 1,
    presentMinutes: isInside ? intervalMinutes : 0,
    presencePercent: 0,
    recommendedPresent: false,
    coordinatorDecision: 'pending',
  };

  const metrics = computePresenceMetrics({
    checkInAt: now,
    eventStart,
    eventEnd,
    insideSamples: baseSession.insideSamples,
    totalSamples: baseSession.totalSamples,
    intervalMinutes,
  });

  baseSession.presentMinutes = metrics.presentMinutes;
  baseSession.presencePercent = metrics.presencePercent;
  baseSession.recommendedPresent = metrics.presencePercent >= 60;

  const markedLocation = Number.isFinite(lat) && Number.isFinite(lng) ? `${lat},${lng}` : null;

  await Registration.findByIdAndUpdate(registration._id, {
    status: 'confirmed',
    markedAt: now,
    markedLocation,
    markedMethod,
    geofenceSession: baseSession,
    $push: {
      presenceSamples: {
        sampledAt: now,
        lat: Number.isFinite(lat) ? lat : null,
        lng: Number.isFinite(lng) ? lng : null,
        distanceMeters,
        isInside,
      },
    },
  }, { runValidators: true });

  await Attendence.create({
    eventId: event._id,
    eventTitle: event.title,
    volunteerId: req.user._id,
    volunteerName: req.user?.name,
    sampledAt: now,
    latitude: Number.isFinite(lat) ? lat : null,
    longitude: Number.isFinite(lng) ? lng : null,
    distanceMeters,
    isInside,
    source: 'initial_checkin',
  });

  res.json({
    success: true,
    message: 'Initial check-in successful. Geofence tracking is now active.',
    data: {
      checkInAt: now,
      isInside,
      distanceMeters,
      presencePercent: baseSession.presencePercent,
      recommendedPresent: baseSession.recommendedPresent,
    },
  });
});

export const submitGeofenceSample = asyncHandler(async (req, res) => {
  if (req.user.role !== 'volunteer') {
    return res.status(403).json({ success: false, message: 'Only volunteers can submit location samples' });
  }

  const id = req.params.id;
  if (!isValidObjectId(id)) {
    return res.status(404).json({ success: false, message: 'Event not found' });
  }

  const event = await Event.findById(id);
  if (!event) {
    return res.status(404).json({ success: false, message: 'Event not found' });
  }

  const registration = await Registration.findOne({ eventId: event._id, volunteerId: req.user._id });
  if (!registration) {
    return res.status(400).json({ success: false, message: 'You are not registered for this event' });
  }

  if (!registration.geofenceSession?.checkInAt) {
    return res.status(400).json({ success: false, message: 'Please complete initial check-in first' });
  }

  if (registration.geofenceSession?.coordinatorDecision && registration.geofenceSession.coordinatorDecision !== 'pending') {
    return res.status(400).json({ success: false, message: 'Attendance already finalized by coordinator' });
  }

  if (!event.date || !event.endDate) {
    return res.status(400).json({ success: false, message: 'Event timing not configured' });
  }

  const now = new Date();
  const eventStart = new Date(event.date);
  const eventEnd = new Date(event.endDate);
  if (now < eventStart || now > eventEnd) {
    return res.status(400).json({ success: false, message: 'Location samples are accepted only during event time' });
  }

  const lat = Number(req.body?.latitude);
  const lng = Number(req.body?.longitude);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return res.status(400).json({ success: false, message: 'Valid latitude and longitude are required' });
  }

  const intervalMinutes = event.geofence?.sampleIntervalMinutes || 1;
  const minGapMillis = Math.max(1, intervalMinutes - 5) * 60 * 1000;
  const lastSampleAt = registration.geofenceSession?.lastSampleAt ? new Date(registration.geofenceSession.lastSampleAt) : null;
  if (lastSampleAt && (now.getTime() - lastSampleAt.getTime()) < minGapMillis) {
    return res.status(429).json({
      success: false,
      message: `Next sample is allowed after ${Math.max(1, Math.ceil((minGapMillis - (now.getTime() - lastSampleAt.getTime())) / 60000))} minute(s)`,
    });
  }

  const center = event.geofence?.center || event.coordinates;
  if (!Number.isFinite(center?.lat) || !Number.isFinite(center?.lng)) {
    return res.status(400).json({ success: false, message: 'Event geofence center is not configured' });
  }

  const radiusMeters = event.geofence?.radiusMeters || 100;
  const distanceMeters = haversineMeters(lat, lng, center.lat, center.lng);
  const isInside = distanceMeters <= radiusMeters;

  const nextInsideSamples = (registration.geofenceSession?.insideSamples || 0) + (isInside ? 1 : 0);
  const nextTotalSamples = (registration.geofenceSession?.totalSamples || 0) + 1;
  const metrics = computePresenceMetrics({
    checkInAt: new Date(registration.geofenceSession.checkInAt),
    eventStart,
    eventEnd,
    insideSamples: nextInsideSamples,
    totalSamples: nextTotalSamples,
    intervalMinutes,
  });

  await Registration.findByIdAndUpdate(registration._id, {
    $set: {
      'geofenceSession.lastSampleAt': now,
      'geofenceSession.insideSamples': metrics.insideSamples,
      'geofenceSession.totalSamples': metrics.totalSamples,
      'geofenceSession.presentMinutes': metrics.presentMinutes,
      'geofenceSession.presencePercent': metrics.presencePercent,
      'geofenceSession.recommendedPresent': metrics.presencePercent >= 60,
    },
    $push: {
      presenceSamples: {
        sampledAt: now,
        lat,
        lng,
        distanceMeters,
        isInside,
      },
    },
  });

  await Attendence.create({
    eventId: event._id,
    eventTitle: event.title,
    volunteerId: req.user._id,
    volunteerName: req.user?.name,
    sampledAt: now,
    latitude: lat,
    longitude: lng,
    distanceMeters,
    isInside,
    source: 'periodic_sample',
  });

  res.json({
    success: true,
    message: 'Presence sample recorded',
    data: {
      sampledAt: now,
      isInside,
      distanceMeters,
      insideSamples: metrics.insideSamples,
      totalSamples: metrics.totalSamples,
      presentMinutes: metrics.presentMinutes,
      presencePercent: metrics.presencePercent,
      recommendedPresent: metrics.presencePercent >= 60,
    },
  });
});

export const finalizeVolunteerAttendance = asyncHandler(async (req, res) => {
  if (req.user.role !== 'coordinator') {
    return res.status(403).json({ success: false, message: 'Only assigned coordinators can finalize attendance' });
  }

  const id = req.params.id;
  if (!isValidObjectId(id)) {
    return res.status(404).json({ success: false, message: 'Event not found' });
  }

  const event = await Event.findById(id);
  if (!event) {
    return res.status(404).json({ success: false, message: 'Event not found' });
  }

  if (!event.coordinatorId || event.coordinatorId.toString() !== req.user._id.toString()) {
    return res.status(403).json({ success: false, message: 'Only the assigned coordinator can finalize attendance' });
  }

  const volunteerId = req.body?.volunteerId;
  const decision = req.body?.decision;
  if (!isValidObjectId(volunteerId)) {
    return res.status(400).json({ success: false, message: 'Valid volunteerId is required' });
  }
  if (!['present', 'absent'].includes(decision)) {
    return res.status(400).json({ success: false, message: 'decision must be present or absent' });
  }

  const reg = await Registration.findOne({ eventId: event._id, volunteerId });
  if (!reg) {
    return res.status(404).json({ success: false, message: 'Registration not found' });
  }

  const now = new Date();
  const update = {
    'geofenceSession.coordinatorDecision': decision,
    'geofenceSession.coordinatorDecisionAt': now,
    'geofenceSession.coordinatorDecisionBy': req.user._id,
  };
  if (decision === 'present') {
    update.status = 'attended';
    update.attendedAt = now;
  }

  await Registration.findByIdAndUpdate(reg._id, update);

  res.json({
    success: true,
    message: decision === 'present' ? 'Volunteer marked as attended by coordinator' : 'Volunteer marked as absent by coordinator',
  });
});

export const submitVolunteerFeedback = asyncHandler(async (req, res) => {
  if (req.user.role !== 'volunteer') {
    return res.status(403).json({ success: false, message: 'Only volunteers can submit feedback' });
  }

  const id = req.params.id;
  if (!isValidObjectId(id)) {
    return res.status(404).json({ success: false, message: 'Event not found' });
  }

  const event = await Event.findById(id);
  if (!event) {
    return res.status(404).json({ success: false, message: 'Event not found' });
  }

  const registration = await Registration.findOne({
    eventId: event._id,
    volunteerId: req.user._id,
  });
  if (!registration) {
    return res.status(400).json({ success: false, message: 'You are not registered for this event' });
  }

  if (!['attended', 'confirmed'].includes(registration.status)) {
    return res.status(400).json({ success: false, message: 'Feedback can be submitted after participation' });
  }

  const rating = Number(req.body?.rating);
  if (!Number.isFinite(rating) || rating < 0 || rating > 10) {
    return res.status(400).json({ success: false, message: 'rating must be a number between 0 and 10' });
  }

  const workDone = String(req.body?.workDone || '').trim();
  const improvements = String(req.body?.improvements || '').trim();
  const problemNoticed = String(req.body?.problemNoticed || '').trim();

  if (!workDone) {
    return res.status(400).json({ success: false, message: 'workDone is required' });
  }

  const existingFeedback = await Feedback.findOne({
    eventId: event._id,
    volunteerId: req.user._id,
  });

  let uploadedImages = existingFeedback?.images || [];
  if (Array.isArray(req.files) && req.files.length > 0) {
    const newUrls = await uploadFeedbackImagesToSupabase(req.files);
    uploadedImages = [...uploadedImages, ...newUrls];
  }

  const now = new Date();
  const previousSubmittedAt = existingFeedback?.submittedAt || now;

  const feedbackPayload = {
    eventId: event._id,
    volunteerId: req.user._id,
    eventData: {
      title: event.title,
      date: event.date,
      ngoId: event.ngoId,
      ngoName: event.ngoName || event.ngoId?.name || undefined,
      location: event.location,
    },
    userData: {
      name: req.user?.name,
      email: req.user?.email,
      role: req.user?.role,
    },
    rating,
    workDone,
    problemNoticed,
    improvements,
    images: uploadedImages,
    submittedAt: previousSubmittedAt,
    updatedAt: now,
  };

  const saved = await Feedback.findOneAndUpdate(
    { eventId: event._id, volunteerId: req.user._id },
    feedbackPayload,
    { new: true, upsert: true, setDefaultsOnInsert: true }
  ).lean();

  res.json({
    success: true,
    message: 'Feedback submitted successfully',
    data: {
      id: saved._id,
      rating: saved.rating,
      workDone: saved.workDone,
      problemNoticed: saved.problemNoticed,
      improvements: saved.improvements,
      images: saved.images || [],
      submittedAt: saved.submittedAt,
      updatedAt: saved.updatedAt,
      eventData: saved.eventData,
      userData: saved.userData,
    },
  });
});

function formatEvent(event, registrationsCount = null) {
  const ngoName =
    event.ngoId?.name || (event.ngoId && typeof event.ngoId === 'object' ? event.ngoId.name : null);
  const volunteersRegistered = registrationsCount ?? event.volunteersRegistered ?? 0;
  const eventRoles = event.eventRoles || [];
  const hasRolesWithSlots = eventRoles.some((r) => (r.slots ?? 0) > 0);
  let eventRolesFormatted = eventRoles;
  if (eventRoles.length === 0 || !hasRolesWithSlots) {
    const defaultSlots = Math.max(event.volunteersRequired || 1, 1);
    eventRolesFormatted = [{ title: 'Volunteer', slots: defaultSlots, filledSlots: volunteersRegistered }];
  }
  const coords = event.coordinates || {};
  const geofence = event.geofence || {};
  const center = geofence.center || coords || {};
  return {
    ...event,
    id: event._id,
    ngoName: ngoName || 'NGO',
    eventRoles: eventRolesFormatted,
    coordinates: {
      lat: coords.lat ?? null,
      lng: coords.lng ?? null,
    },
    geofence: {
      center: {
        lat: center.lat ?? null,
        lng: center.lng ?? null,
      },
      radiusMeters: geofence.radiusMeters ?? 100,
      sampleIntervalMinutes: geofence.sampleIntervalMinutes ?? 1,
    },
  };
}

/**
 * PATCH /api/events/:id/coordinates
 * Allowed for ngo (owner) and coordinator (assigned). Updates only lat/lng.
 */
export const patchEventCoordinates = asyncHandler(async (req, res) => {
  const id = req.params.id;
  if (!isValidObjectId(id)) {
    return res.status(404).json({ success: false, message: 'Event not found' });
  }
  const event = await Event.findById(id);
  if (!event) {
    return res.status(404).json({ success: false, message: 'Event not found' });
  }

  const isOwnerNGO = req.user.role === 'ngo' && event.ngoId.toString() === req.user._id.toString();
  const isAssignedCoordinator =
    req.user.role === 'coordinator' &&
    event.coordinatorId &&
    event.coordinatorId.toString() === req.user._id.toString();

  if (!isOwnerNGO && !isAssignedCoordinator) {
    return res.status(403).json({ success: false, message: 'Not authorized to update this event' });
  }

  const lat = parseFloat(req.body.lat);
  const lng = parseFloat(req.body.lng);
  if (isNaN(lat) || isNaN(lng)) {
    return res.status(400).json({ success: false, message: 'Valid lat and lng are required' });
  }
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    return res.status(400).json({ success: false, message: 'Coordinates out of range' });
  }

  const updated = await Event.findByIdAndUpdate(
    id,
    { coordinates: { lat, lng }, 'geofence.center': { lat, lng } },
    { new: true }
  ).populate('ngoId', 'name email').populate('coordinatorId', 'name email').lean();

  res.json({ success: true, data: formatEvent(updated) });
});
