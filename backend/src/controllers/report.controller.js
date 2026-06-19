import { Event } from '../models/Event.model.js';
import { Registration } from '../models/Registration.model.js';
import { EventReport } from '../models/EventReport.model.js';
import { Feedback } from '../models/Feedback.model.js';
import { NgoImprovementReport } from '../models/NgoImprovementReport.model.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { analyzeNgoImprovement, refineCoordinatorReportDraft } from '../modules/ai/eventReportAnalysis.service.js';
import {
  buildVolunteerCsv,
  formatDate,
  generateNgoEventReportPdf,
  generateNgoImprovementReportPdf,
  slugify,
} from '../utils/generateReportExports.js';

async function buildAutoInsights(event) {
  const regs = await Registration.find({
    eventId: event._id,
    status: { $in: ['pending', 'approved', 'role_offered', 'confirmed', 'attended', 'rejected', 'declined'] },
  })
    .populate('volunteerId', 'name email')
    .lean();

  const feedbackList = await Feedback.find({ eventId: event._id })
    .populate('volunteerId', 'name email')
    .sort({ submittedAt: -1 })
    .lean();

  const totalRegistered = regs.filter((r) => ['pending', 'approved', 'role_offered', 'confirmed', 'attended'].includes(r.status)).length;
  const attended = regs.filter((r) => r.status === 'attended').length;
  const pending = regs.filter((r) => r.status === 'pending').length;
  const rejected = regs.filter((r) => ['rejected', 'declined'].includes(r.status)).length;
  const attendancePercent = totalRegistered > 0 ? Math.round((attended / totalRegistered) * 100) : 0;

  const ratings = feedbackList.map((f) => f.rating).filter((v) => typeof v === 'number');
  const avgRating = ratings.length > 0
    ? Math.round((ratings.reduce((s, n) => s + n, 0) / ratings.length) * 10) / 10
    : null;

  return {
    eventData: {
      title: event.title,
      date: event.date,
      location: event.location,
      mode: event.mode,
      volunteersRequired: event.volunteersRequired || 0,
    },
    registrationStats: {
      totalRegistered,
      attended,
      pending,
      rejected,
      attendancePercent,
    },
    volunteerRegistrations: regs.map((reg) => ({
      id: reg._id,
      volunteerName: reg.volunteerId?.name || 'Volunteer',
      volunteerEmail: reg.volunteerId?.email || '',
      appliedRole: reg.appliedRole || '',
      offeredRole: reg.offeredRole || '',
      status: reg.status || 'pending',
      registeredAt: reg.createdAt,
      attendedAt: reg.attendedAt || reg.markedAt || null,
    })),
    feedbackSummary: {
      totalFeedbacks: feedbackList.length,
      averageRating: avgRating,
    },
    volunteerFeedbacks: feedbackList.map((f) => ({
      id: f._id,
      volunteerId: f.volunteerId?._id || f.volunteerId,
      volunteerName: f.volunteerId?.name || f.userData?.name || 'Volunteer',
      volunteerEmail: f.volunteerId?.email || f.userData?.email || '',
      rating: f.rating,
      workDone: f.workDone || '',
      problemNoticed: f.problemNoticed || '',
      improvements: f.improvements || '',
      submittedAt: f.submittedAt,
      images: f.images || [],
    })),
  };
}

async function buildNgoEventReportBundle({ ngoId, eventId, requireSubmittedReport = false }) {
  const event = await Event.findOne({ _id: eventId, ngoId })
    .populate('coordinatorId', 'name email')
    .lean();

  if (!event) {
    return { event: null, report: null, autoInsights: null };
  }

  const reportQuery = {
    eventId: event._id,
    ...(requireSubmittedReport ? { sentToAdmin: true } : {}),
  };

  const report = await EventReport.findOne(reportQuery)
    .populate('coordinatorId', 'name email')
    .lean();

  const autoInsights = await buildAutoInsights(event);

  return { event, report, autoInsights };
}

function composeNgoEventReportPayload({ event, report, autoInsights }) {
  const coordinator = report?.coordinatorId || event?.coordinatorId || null;
  return {
    ...(report ? formatReport(report) : {}),
    eventId: event?._id,
    eventTitle: event?.title || 'Event',
    eventDate: event?.date || null,
    eventLocation: event?.location || '',
    eventMode: event?.mode || '',
    eventDescription: event?.description || event?.detailedDescription || '',
    eventVolunteersRequired: event?.volunteersRequired || 0,
    coordinatorName: coordinator?.name || 'Coordinator',
    coordinatorEmail: coordinator?.email || '',
    analytics: {
      totalRegistered: autoInsights?.registrationStats?.totalRegistered || 0,
      attended: autoInsights?.registrationStats?.attended || 0,
      absent: Math.max(
        0,
        (autoInsights?.registrationStats?.totalRegistered || 0) - (autoInsights?.registrationStats?.attended || 0)
      ),
      pending: autoInsights?.registrationStats?.pending || 0,
      rejected: autoInsights?.registrationStats?.rejected || 0,
      attendancePercent: autoInsights?.registrationStats?.attendancePercent || 0,
    },
    feedbackSummary: autoInsights?.feedbackSummary || { totalFeedbacks: 0, averageRating: null },
    volunteerRegistrations: autoInsights?.volunteerRegistrations || [],
    volunteerFeedbacks: autoInsights?.volunteerFeedbacks || [],
    eventData: autoInsights?.eventData || {
      title: event?.title,
      date: event?.date,
      location: event?.location,
      mode: event?.mode,
      volunteersRequired: event?.volunteersRequired || 0,
    },
  };
}

function formatSavedImprovementReport(savedReport) {
  if (!savedReport) return null;
  const raw = savedReport.toObject ? savedReport.toObject() : savedReport;
  return {
    id: raw._id,
    eventId: raw.eventId?._id || raw.eventId,
    sourceReportId: raw.sourceReportId?._id || raw.sourceReportId,
    provider: raw.provider,
    generatedAt: raw.generatedAt,
    updatedAt: raw.updatedAt,
    totalReports: raw.totalReports || 0,
    eventSnapshot: raw.eventSnapshot || {},
    analysis: raw.analysis || {},
    chartData: raw.chartData || {},
  };
}

function buildVolunteerStatusDistribution(volunteers = []) {
  const counts = volunteers.reduce((accumulator, volunteer) => {
    const label = String(volunteer.status || 'unknown').replace(/_/g, ' ');
    accumulator[label] = (accumulator[label] || 0) + 1;
    return accumulator;
  }, {});

  return Object.entries(counts).map(([label, value]) => ({
    label,
    value,
  }));
}

function buildEventImprovementContext({ event, report, autoInsights }) {
  const attendancePercent = autoInsights?.registrationStats?.attendancePercent || 0;
  const registered = autoInsights?.registrationStats?.totalRegistered || 0;
  const volunteersParticipated = report?.totalVolunteersParticipated || 0;
  const fallbackStats = {
    avgAttendanceRate: attendancePercent,
    totalEventsAnalyzed: 1,
    totalVolunteersReached: registered,
    avgVolunteerParticipation: volunteersParticipated,
  };

  return {
    reportPayload: [
      {
        eventTitle: event?.title || 'Event',
        eventDate: event?.date || null,
        category: event?.category || event?.mode || 'Uncategorized',
        summary: report?.summary || '',
        activitiesConducted: report?.activitiesConducted || '',
        challengesFaced: report?.challengesFaced || '',
        impactCreated: report?.impactCreated || '',
        volunteerPerformanceNotes: report?.volunteerPerformanceNotes || '',
        suggestionsForFuture: report?.suggestionsForFuture || '',
        attendancePercent,
        registered,
        volunteersParticipated,
      },
    ],
    fallbackStats,
    chartData: {
      attendanceBreakdown: [
        { label: 'Registered', value: registered },
        { label: 'Attended', value: autoInsights?.registrationStats?.attended || 0 },
        { label: 'Absent', value: Math.max(0, registered - (autoInsights?.registrationStats?.attended || 0)) },
        { label: 'Participated', value: volunteersParticipated },
      ],
      volunteerStatusDistribution: buildVolunteerStatusDistribution(autoInsights?.volunteerRegistrations || []),
    },
  };
}

/**
 * POST /api/coordinator/events/:eventId/report
 * Coordinator submits (or updates) a report for their assigned event.
 */
export const submitReport = asyncHandler(async (req, res) => {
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

  const {
    summary,
    totalVolunteersParticipated,
    activitiesConducted,
    challengesFaced,
    impactCreated,
    volunteerPerformanceNotes,
    suggestionsForFuture,
  } = req.body;

  if (!summary || !summary.trim()) {
    return res.status(400).json({
      success: false,
      message: 'Event summary is required',
    });
  }

  const rawDraft = {
    summary: summary?.trim() || '',
    totalVolunteersParticipated: parseInt(totalVolunteersParticipated, 10) || 0,
    activitiesConducted: activitiesConducted?.trim() || '',
    challengesFaced: challengesFaced?.trim() || '',
    impactCreated: impactCreated?.trim() || '',
    volunteerPerformanceNotes: volunteerPerformanceNotes?.trim() || '',
    suggestionsForFuture: suggestionsForFuture?.trim() || '',
  };

  // Refine structure/language only. The prompt explicitly blocks adding new data or suggestions.
  let refinedDraft = rawDraft;
  try {
    const { refined } = await refineCoordinatorReportDraft({
      eventData: {
        title: event.title,
        date: event.date,
        location: event.location,
        mode: event.mode,
      },
      reportDraft: rawDraft,
    });
    refinedDraft = refined;
  } catch {
    refinedDraft = rawDraft;
  }

  // Upsert: create or update report
  const report = await EventReport.findOneAndUpdate(
    { eventId: event._id, coordinatorId: req.user._id },
    {
      summary: refinedDraft.summary,
      totalVolunteersParticipated: refinedDraft.totalVolunteersParticipated,
      activitiesConducted: refinedDraft.activitiesConducted,
      challengesFaced: refinedDraft.challengesFaced,
      impactCreated: refinedDraft.impactCreated,
      volunteerPerformanceNotes: refinedDraft.volunteerPerformanceNotes,
      suggestionsForFuture: refinedDraft.suggestionsForFuture,
    },
    { upsert: true, new: true, runValidators: true }
  );

  res.json({ success: true, data: formatReport(report) });
});

/**
 * GET /api/coordinator/events/:eventId/report
 * Get the report for a specific event (coordinator only for their events).
 */
export const getReportByEvent = asyncHandler(async (req, res) => {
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

  const report = await EventReport.findOne({
    eventId: event._id,
    coordinatorId: req.user._id,
  }).lean();

  res.json({ success: true, data: report ? formatReport(report) : null });
});

/**
 * PUT /api/coordinator/events/:eventId/report/send
 * Mark the report as "sent to admin".
 */
export const sendReportToAdmin = asyncHandler(async (req, res) => {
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

  const report = await EventReport.findOne({
    eventId: event._id,
    coordinatorId: req.user._id,
  });

  if (!report) {
    return res.status(404).json({
      success: false,
      message: 'No report found. Please submit a report first.',
    });
  }

  if (report.sentToAdmin) {
    return res.status(400).json({
      success: false,
      message: 'Report has already been sent to admin',
    });
  }

  report.sentToAdmin = true;
  report.sentAt = new Date();
  await report.save();

  res.json({ success: true, data: formatReport(report) });
});

/**
 * GET /api/coordinator/events/:eventId/stats
 * Get real-time statistics for an event (volunteer counts, attendance).
 */
export const getEventStats = asyncHandler(async (req, res) => {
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
    status: { $in: ['pending', 'approved', 'role_offered', 'confirmed', 'attended'] },
  })
    .select('status')
    .lean();

  const totalRegistered = regs.length;
  const attended = regs.filter((r) => r.status === 'attended').length;
  const approved = regs.filter((r) => ['approved', 'confirmed'].includes(r.status)).length;
  const pending = regs.filter((r) => r.status === 'pending').length;
  const absent = totalRegistered - attended;
  const attendancePercent = totalRegistered > 0 ? Math.round((attended / totalRegistered) * 100) : 0;

  res.json({
    success: true,
    data: {
      totalRegistered,
      attended,
      approved,
      pending,
      absent,
      attendancePercent,
      volunteersRequired: event.volunteersRequired || 0,
    },
  });
});

export const analyzeReportWithAI = asyncHandler(async (_req, res) => {
  return res.status(410).json({
    success: false,
    message: 'Coordinator AI analysis endpoint is deprecated. Reports are auto-refined on save without adding new suggestions/data.',
  });
});

/**
 * GET /api/ngo/reports
 * Admin/NGO gets all reports that have been sent to them.
 */
export const getAdminReports = asyncHandler(async (req, res) => {
  // Find all events owned by this NGO
  const events = await Event.find({ ngoId: req.user._id }).select('_id').lean();
  const eventIds = events.map((e) => e._id);
  const savedImprovementReports = await NgoImprovementReport.find({
    ngoId: req.user._id,
    eventId: { $in: eventIds },
  })
    .select('_id eventId generatedAt updatedAt')
    .lean();

  const savedImprovementByEventId = new Map(
    savedImprovementReports.map((item) => [
      String(item.eventId),
      {
        id: item._id,
        generatedAt: item.generatedAt,
        updatedAt: item.updatedAt,
      },
    ])
  );

  // Find all reports for those events that have been sent
  const reports = await EventReport.find({
    eventId: { $in: eventIds },
    sentToAdmin: true,
  })
    .populate({
      path: 'eventId',
      select: 'title date location mode bannerImage volunteersRequired',
    })
    .populate({
      path: 'coordinatorId',
      select: 'name email',
    })
    .sort({ sentAt: -1 })
    .lean();

  const formatted = await Promise.all(
    reports.map(async (report) => {
      const autoInsights = report.eventId ? await buildAutoInsights(report.eventId) : null;
      const improvementMeta = report.eventId ? savedImprovementByEventId.get(String(report.eventId._id || report.eventId)) : null;
      return {
        ...composeNgoEventReportPayload({ event: report.eventId, report, autoInsights }),
        eventBannerImage: report.eventId?.bannerImage || null,
        improvementReport: improvementMeta || null,
      };
    })
  );

  res.json({ success: true, data: formatted });
});

/**
 * GET /api/ngo/reports/:eventId
 * Admin/NGO gets a specific report for an event.
 */
export const getAdminReportByEvent = asyncHandler(async (req, res) => {
  const { event, report, autoInsights } = await buildNgoEventReportBundle({
    ngoId: req.user._id,
    eventId: req.params.eventId,
    requireSubmittedReport: true,
  });

  if (!event) {
    return res.status(404).json({
      success: false,
      message: 'Event not found or not owned by you',
    });
  }

  if (!report) {
    return res.json({ success: true, data: null });
  }

  res.json({
    success: true,
    data: composeNgoEventReportPayload({ event, report, autoInsights }),
  });
});

export const getSavedEventImprovementReport = asyncHandler(async (req, res) => {
  const event = await Event.findOne({ _id: req.params.eventId, ngoId: req.user._id }).select('_id').lean();

  if (!event) {
    return res.status(404).json({
      success: false,
      message: 'Event not found or not owned by you',
    });
  }

  const saved = await NgoImprovementReport.findOne({
    ngoId: req.user._id,
    eventId: req.params.eventId,
  }).lean();

  res.json({ success: true, data: formatSavedImprovementReport(saved) });
});

export const generateEventImprovementReport = asyncHandler(async (req, res) => {
  const ngoId = req.user._id;
  const { event, report, autoInsights } = await buildNgoEventReportBundle({
    ngoId,
    eventId: req.params.eventId,
    requireSubmittedReport: true,
  });

  if (!event) {
    return res.status(404).json({
      success: false,
      message: 'Event not found or not owned by you',
    });
  }

  if (!report) {
    return res.status(400).json({
      success: false,
      message: 'No submitted event report found for this event yet.',
    });
  }

  const { reportPayload, fallbackStats, chartData } = buildEventImprovementContext({ event, report, autoInsights });

  const { analysis, provider } = await analyzeNgoImprovement(
    {
      ngoContext: {
        ngoId: String(ngoId),
        totalReports: 1,
        eventId: String(event._id),
        eventTitle: event.title,
      },
      reports: reportPayload,
    },
    fallbackStats
  );

  const generatedAt = new Date();
  const saved = await NgoImprovementReport.findOneAndUpdate(
    { ngoId, eventId: event._id },
    {
      ngoId,
      eventId: event._id,
      sourceReportId: report._id,
      eventSnapshot: {
        title: event.title,
        date: event.date,
        location: event.location,
        mode: event.mode,
      },
      provider,
      analysis,
      chartData,
      totalReports: 1,
      generatedAt,
    },
    { upsert: true, new: true, runValidators: true }
  ).lean();

  return res.json({
    success: true,
    data: {
      ...formatSavedImprovementReport(saved),
      cached: false,
    },
  });
});

export const downloadNgoEventReportPdf = asyncHandler(async (req, res) => {
  const { event, report, autoInsights } = await buildNgoEventReportBundle({
    ngoId: req.user._id,
    eventId: req.params.eventId,
    requireSubmittedReport: false,
  });

  if (!event) {
    return res.status(404).json({ success: false, message: 'Event not found or not owned by you' });
  }

  const payload = composeNgoEventReportPayload({ event, report, autoInsights });
  const pdfBuffer = await generateNgoEventReportPdf(payload);
  const filename = `${slugify(event.title, 'event-report')}-report.pdf`;

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.send(pdfBuffer);
});

export const downloadNgoEventVolunteersCsv = asyncHandler(async (req, res) => {
  const { event, autoInsights } = await buildNgoEventReportBundle({
    ngoId: req.user._id,
    eventId: req.params.eventId,
    requireSubmittedReport: false,
  });

  if (!event) {
    return res.status(404).json({ success: false, message: 'Event not found or not owned by you' });
  }

  const csv = buildVolunteerCsv(autoInsights?.volunteerRegistrations || []);
  const filename = `${slugify(event.title, 'volunteers')}-volunteers-${formatDate(new Date()).replace(/\s+/g, '-')}.csv`;
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.send(csv);
});

export const downloadEventImprovementReportPdf = asyncHandler(async (req, res) => {
  const saved = await NgoImprovementReport.findOne({
    ngoId: req.user._id,
    eventId: req.params.eventId,
  }).lean();

  if (!saved) {
    return res.status(404).json({ success: false, message: 'No saved improvement report found for this event. Generate it first.' });
  }

  const pdfBuffer = await generateNgoImprovementReportPdf(saved);
  const filename = `${slugify(saved.eventSnapshot?.title || 'event-improvement-report', 'event-improvement-report')}.pdf`;
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.send(pdfBuffer);
});

function formatReport(report) {
  const r = report.toObject ? report.toObject() : report;
  return {
    ...r,
    id: r._id,
  };
}
