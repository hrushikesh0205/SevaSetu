import crypto from 'crypto';
import { Event } from '../models/Event.model.js';
import { Registration } from '../models/Registration.model.js';
import { Feedback } from '../models/Feedback.model.js';
import { User } from '../models/User.model.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { getVolunteerRecommendationsForEvent } from '../modules/ml/volunteerRanking.service.js';

function generateAttendanceCode() {
  return crypto.randomBytes(8).toString('hex').toUpperCase();
}

export const getEventVolunteers = asyncHandler(async (req, res) => {
  const event = await Event.findOne({
    _id: req.params.eventId,
    coordinatorId: req.user._id,
  });
  if (!event) {
    return res.status(404).json({
      success: false,
      message: 'Event not found or not assigned to you',
    });
  }

  const regs = await Registration.find({
    eventId: event._id,
    status: { $in: ['pending', 'approved', 'role_offered', 'confirmed', 'attended', 'rejected', 'declined'] },
  })
    .populate('volunteerId', 'name email skills experienceLevel')
    .sort({ createdAt: -1 })
    .lean();

  const volunteerIds = regs
    .map((r) => r?.volunteerId?._id)
    .filter(Boolean);

  const feedbackList = volunteerIds.length
    ? await Feedback.find({
        eventId: event._id,
        volunteerId: { $in: volunteerIds },
      }).lean()
    : [];

  const feedbackByVolunteerId = new Map(
    feedbackList.map((f) => [String(f.volunteerId), {
      id: f._id,
      rating: f.rating,
      workDone: f.workDone,
      problemNoticed: f.problemNoticed,
      improvements: f.improvements,
      images: f.images || [],
      submittedAt: f.submittedAt,
      updatedAt: f.updatedAt,
      eventData: f.eventData,
      userData: f.userData,
    }])
  );

  const volunteers = regs.map((r) => ({
    id: r._id,
    volunteerId: r.volunteerId?._id,
    name: r.volunteerId?.name,
    email: r.volunteerId?.email,
    skills: r.volunteerId?.skills || [],
    experienceLevel: r.volunteerId?.experienceLevel || null,
    appliedRole: r.appliedRole || null,
    offeredRole: r.offeredRole || null,
    status: r.status,
    attendedAt: r.attendedAt,
    markedAt: r.markedAt,
    markedLocation: r.markedLocation,
    markedMethod: r.markedMethod,
    geofenceSession: r.geofenceSession || null,
    volunteerFeedback: feedbackByVolunteerId.get(String(r.volunteerId?._id)) || null,
  }));

  res.json({ success: true, data: volunteers });
});

export const getEvents = asyncHandler(async (req, res) => {
  const events = await Event.find({ coordinatorId: req.user._id })
    .populate('ngoId', 'name')
    .sort({ date: -1 })
    .lean();

  const result = [];
  for (const ev of events) {
    const count = await Registration.countDocuments({
      eventId: ev._id,
      status: { $in: ['pending', 'approved', 'role_offered', 'confirmed', 'attended'] },
    });
    result.push({
      ...ev,
      id: ev._id,
      ngoName: ev.ngoId?.name || 'NGO',
      volunteersRegistered: count,
    });
  }

  res.json({
    success: true,
    data: result,
  });
});

export const getAttendanceCode = asyncHandler(async (req, res) => {
  const event = await Event.findOne({
    _id: req.params.eventId,
    coordinatorId: req.user._id,
  });
  if (!event) {
    return res.status(404).json({
      success: false,
      message: 'Event not found or not assigned to you',
    });
  }

  let code = event.attendanceCode;
  if (!code) {
    code = generateAttendanceCode();
    let exists = await Event.findOne({ attendanceCode: code });
    while (exists) {
      code = generateAttendanceCode();
      exists = await Event.findOne({ attendanceCode: code });
    }
    event.attendanceCode = code;
    await event.save();
  }

  res.json({ success: true, data: { code, eventId: event._id } });
});

export const getVolunteerProfile = asyncHandler(async (req, res) => {
  const { volunteerId } = req.params;
  const volunteer = await User.findById(volunteerId).select('name email role skills experienceLevel preferredRoles profileImage age gender').lean();
  if (!volunteer || volunteer.role !== 'volunteer') {
    return res.status(404).json({ success: false, message: 'Volunteer not found' });
  }

  const regs = await Registration.find({
    volunteerId: volunteer._id,
    status: { $in: ['pending', 'approved', 'role_offered', 'confirmed', 'attended'] },
  })
    .populate({
      path: 'eventId',
      populate: { path: 'ngoId', select: 'name' },
    })
    .sort({ createdAt: -1 })
    .lean();

  const participationHistory = regs
    .filter((r) => r.eventId)
    .map((r) => ({
      id: r._id,
      eventId: r.eventId._id,
      eventTitle: r.eventId.title,
      ngoName: r.eventId.ngoId?.name || 'NGO',
      date: r.eventId.date,
      status: r.status,
      appliedRole: r.appliedRole,
      offeredRole: r.offeredRole,
      attendedAt: r.attendedAt || r.markedAt,
    }));

  const attended = regs.filter((r) => r.status === 'attended').length;
  const totalHours = attended * 4;

  res.json({
    success: true,
    data: {
      id: volunteer._id,
      name: volunteer.name,
      email: volunteer.email,
      profileImage: volunteer.profileImage || null,
      age: volunteer.age ?? null,
      gender: volunteer.gender ?? null,
      skills: volunteer.skills || [],
      experienceLevel: volunteer.experienceLevel || null,
      preferredRoles: volunteer.preferredRoles || [],
      stats: {
        totalEventsJoined: regs.length,
        totalEventsAttended: attended,
        totalHoursVolunteered: totalHours,
      },
      participationHistory,
    },
  });
});

export const getVolunteerRecommendations = asyncHandler(async (req, res) => {
  const event = await Event.findOne({
    _id: req.params.eventId,
    coordinatorId: req.user._id,
  }).lean();

  if (!event) {
    return res.status(404).json({
      success: false,
      message: 'Event not found or not assigned to you',
    });
  }

  const ranked = await getVolunteerRecommendationsForEvent({ event });

  return res.json({
    success: true,
    data: {
      eventId: event._id,
      eventTitle: event.title,
      category: event.category || 'community',
      recommendations: ranked,
    },
  });
});

export const getLiveMapData = asyncHandler(async (req, res) => {
  const event = await Event.findOne({
    _id: req.params.eventId,
    coordinatorId: req.user._id,
  })
    .select('title location coordinates geofence coordinatorId')
    .lean();

  if (!event) {
    return res.status(404).json({
      success: false,
      message: 'Event not found or not assigned to you',
    });
  }

  const regs = await Registration.find({
    eventId: event._id,
    status: { $in: ['confirmed', 'attended'] },
    'geofenceSession.checkInAt': { $ne: null },
  })
    .populate('volunteerId', 'name email profileImage')
    .select('volunteerId status geofenceSession presenceSamples markedAt attendedAt')
    .lean();

  const volunteers = regs
    .map((reg) => {
      const lastSample = Array.isArray(reg.presenceSamples) && reg.presenceSamples.length > 0
        ? reg.presenceSamples[reg.presenceSamples.length - 1]
        : null;

      if (!lastSample || !Number.isFinite(lastSample.lat) || !Number.isFinite(lastSample.lng)) {
        return null;
      }

      return {
        registrationId: reg._id,
        volunteerId: reg.volunteerId?._id,
        name: reg.volunteerId?.name || 'Volunteer',
        email: reg.volunteerId?.email || null,
        profileImage: reg.volunteerId?.profileImage || null,
        status: reg.status,
        lastKnownLocation: {
          lat: lastSample.lat,
          lng: lastSample.lng,
          sampledAt: lastSample.sampledAt,
          isInside: lastSample.isInside,
          distanceMeters: lastSample.distanceMeters,
        },
        geofenceSession: reg.geofenceSession || null,
      };
    })
    .filter(Boolean);

  res.json({
    success: true,
    data: {
      event: {
        id: event._id,
        title: event.title,
        location: event.location,
        geofence: event.geofence || null,
        coordinates: event.coordinates || null,
      },
      volunteers,
      fetchedAt: new Date(),
    },
  });
});
