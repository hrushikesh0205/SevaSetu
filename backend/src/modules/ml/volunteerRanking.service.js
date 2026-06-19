import { Registration } from '../../models/Registration.model.js';
import { Feedback } from '../../models/Feedback.model.js';
import { dummyVolunteerDataset, getDummyVolunteerProfile } from './dummyVolunteerDataset.js';

function normalizeCategory(category) {
  if (!category) return 'community';
  return String(category).toLowerCase().trim();
}

function clamp(value, min = 0, max = 1) {
  return Math.min(max, Math.max(min, value));
}

function scoreVolunteer({ attendanceRate, avgRating, certifications, completedEvents, eventTypeMatch }) {
  const attendanceNorm = clamp((attendanceRate || 0) / 100);
  const ratingNorm = clamp((avgRating || 0) / 10);
  const certNorm = clamp((certifications || 0) / 8);
  const completionNorm = clamp((completedEvents || 0) / 15);
  const eventTypeNorm = clamp((eventTypeMatch || 0) / 10);

  const score =
    attendanceNorm * 0.35 +
    ratingNorm * 0.2 +
    certNorm * 0.2 +
    completionNorm * 0.15 +
    eventTypeNorm * 0.1;

  return Math.round(score * 1000) / 10;
}

export async function getVolunteerRecommendationsForEvent({ event }) {
  const eventCategory = normalizeCategory(event?.category);

  const eventRegistrations = await Registration.find({
    eventId: event._id,
    status: { $in: ['pending', 'approved', 'role_offered', 'confirmed', 'attended'] },
  })
    .populate('volunteerId', 'name email skills experienceLevel age gender')
    .lean();

  const volunteerIds = eventRegistrations
    .map((r) => r?.volunteerId?._id)
    .filter(Boolean);

  const [allRegs, allFeedback] = await Promise.all([
    volunteerIds.length
      ? Registration.find({ volunteerId: { $in: volunteerIds } })
          .select('volunteerId status eventId')
          .lean()
      : [],
    volunteerIds.length
      ? Feedback.find({ volunteerId: { $in: volunteerIds } })
          .select('volunteerId rating')
          .lean()
      : [],
  ]);

  const regsByVolunteer = new Map();
  for (const reg of allRegs) {
    const key = String(reg.volunteerId);
    if (!regsByVolunteer.has(key)) regsByVolunteer.set(key, []);
    regsByVolunteer.get(key).push(reg);
  }

  const feedbackByVolunteer = new Map();
  for (const fb of allFeedback) {
    const key = String(fb.volunteerId);
    if (!feedbackByVolunteer.has(key)) feedbackByVolunteer.set(key, []);
    feedbackByVolunteer.get(key).push(fb.rating || 0);
  }

  const recommendations = eventRegistrations.map((entry, idx) => {
    const volunteer = entry.volunteerId;
    const volunteerId = String(volunteer?._id || '');
    const regs = regsByVolunteer.get(volunteerId) || [];
    const ratings = feedbackByVolunteer.get(volunteerId) || [];

    const joinedEvents = regs.length;
    const attendedEvents = regs.filter((r) => r.status === 'attended').length;
    const attendanceRate = joinedEvents > 0 ? Math.round((attendedEvents / joinedEvents) * 100) : 0;
    const avgRating = ratings.length > 0
      ? Math.round((ratings.reduce((s, r) => s + r, 0) / ratings.length) * 10) / 10
      : 0;

    const dummy = getDummyVolunteerProfile(volunteer?.email) || dummyVolunteerDataset[idx % dummyVolunteerDataset.length] || null;
    const certifications = dummy?.certifications ?? attendedEvents;
    const completedEvents = Math.max(attendedEvents, dummy?.completedEvents || 0);
    const eventTypeMatch = dummy?.eventTypeExperience?.[eventCategory] ?? 5;

    const mlScore = scoreVolunteer({
      attendanceRate: Math.max(attendanceRate, dummy?.attendanceRate || 0),
      avgRating,
      certifications,
      completedEvents,
      eventTypeMatch,
    });

    return {
      volunteerId: volunteer?._id,
      name: volunteer?.name || 'Volunteer',
      email: volunteer?.email || '',
      age: volunteer?.age ?? null,
      gender: volunteer?.gender ?? null,
      skills: volunteer?.skills || [],
      experienceLevel: volunteer?.experienceLevel || null,
      metrics: {
        joinedEvents,
        attendedEvents,
        attendanceRate: Math.max(attendanceRate, dummy?.attendanceRate || 0),
        certifications,
        avgRating,
        completedEvents,
        eventTypeMatch,
      },
      mlScore,
      reason: `High fit for ${eventCategory} events, ${Math.max(attendanceRate, dummy?.attendanceRate || 0)}% attendance, ${certifications} certifications`,
      dummyAugmented: Boolean(dummy),
    };
  });

  recommendations.sort((a, b) => b.mlScore - a.mlScore);
  return recommendations;
}
