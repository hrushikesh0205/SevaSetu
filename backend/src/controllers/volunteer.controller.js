import { Registration } from '../models/Registration.model.js';
import { Event } from '../models/Event.model.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { generateCertificate } from '../utils/generateCertificate.js';

export const getStats = asyncHandler(async (req, res) => {
  const volunteerId = req.user._id;

  const regs = await Registration.find({
    volunteerId,
    status: { $in: ['pending', 'approved', 'role_offered', 'confirmed', 'attended'] },
  })
    .populate('eventId')
    .lean();

  const totalJoined = regs.length;
  const completed = regs.filter((r) => r.status === 'attended').length;
  const upcoming = regs.filter(
    (r) =>
      ['pending', 'approved', 'role_offered', 'confirmed'].includes(r.status) &&
      r.eventId &&
      new Date(r.eventId.date) >= new Date()
  ).length;

  const statsData = {
    totalEventsJoined: totalJoined,
    totalHoursVolunteered: completed * 4,
    upcomingEvents: upcoming,
    completedEvents: completed,
  };
  res.json({ success: true, ...statsData });
});

export const getCertificates = asyncHandler(async (req, res) => {
  const regs = await Registration.find({
    volunteerId: req.user._id,
    status: 'attended',
  })
    .populate({ path: 'eventId', populate: { path: 'ngoId', select: 'name' } })
    .lean();

  const certificates = regs
    .filter((r) => r.eventId)
    .map((r) => ({
      id: r._id,
      eventName: r.eventId.title,
      ngoName: r.eventId.ngoId?.name || 'NGO',
      date: r.attendedAt || r.createdAt,
      hours: 4,
    }));

  res.json({ success: true, certificates });
});

/**
 * GET /api/volunteer/certificates/:certificateId/download
 * Generates and returns a PDF certificate for the volunteer (on-demand).
 */
export const downloadCertificate = asyncHandler(async (req, res) => {
  const { certificateId } = req.params;
  const volunteerId = req.user._id;
  const volunteerName = req.user.name || 'Volunteer';

  const reg = await Registration.findOne({
    _id: certificateId,
    volunteerId,
    status: 'attended',
  })
    .populate({ path: 'eventId', populate: { path: 'ngoId', select: 'name organization' } })
    .lean();

  if (!reg || !reg.eventId) {
    return res.status(404).json({
      success: false,
      message: 'Certificate not found or you do not have access to it.',
    });
  }

  const event = reg.eventId;
  const ngoName = event.ngoId?.organization || event.ngoId?.name || 'NGO';

  const pdfBuffer = await generateCertificate({
    volunteerName,
    eventName: event.title,
    eventDate: reg.attendedAt || event.date || reg.createdAt,
    ngoName,
  });

  const sanitizedEventName = (event.title || 'Event').replace(/[^a-z0-9]/gi, '_').slice(0, 40);
  const filename = `Certificate_${sanitizedEventName}.pdf`;

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.send(pdfBuffer);
});

export const getEvents = asyncHandler(async (req, res) => {
  const volunteerId = req.user._id;

  const regs = await Registration.find({
    volunteerId,
    status: { $in: ['pending', 'approved', 'role_offered', 'confirmed', 'attended'] },
  })
    .populate({
      path: 'eventId',
      populate: { path: 'ngoId', select: 'name' },
    })
    .lean();

  const registered = [];
  const completed = [];

  for (const r of regs) {
    if (!r.eventId) continue;
    const ev = {
      ...r.eventId,
      id: r.eventId._id,
      ngoName: r.eventId.ngoId?.name || 'NGO',
      appliedRole: r.appliedRole || null,
      offeredRole: r.offeredRole || null,
      registrationStatus: r.status,
      registrationId: r._id,
    };
    if (r.status === 'attended') {
      completed.push(ev);
    } else {
      registered.push(ev);
    }
  }

  res.json({
    success: true,
    registered,
    completed,
  });
});
