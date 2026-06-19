import mongoose from 'mongoose';

const eventReportSchema = new mongoose.Schema(
  {
    eventId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Event',
      required: true,
    },
    coordinatorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    summary: {
      type: String,
      trim: true,
      required: [true, 'Event summary is required'],
    },
    totalVolunteersParticipated: {
      type: Number,
      default: 0,
    },
    activitiesConducted: {
      type: String,
      trim: true,
    },
    challengesFaced: {
      type: String,
      trim: true,
    },
    impactCreated: {
      type: String,
      trim: true,
    },
    volunteerPerformanceNotes: {
      type: String,
      trim: true,
    },
    suggestionsForFuture: {
      type: String,
      trim: true,
    },
    sentToAdmin: {
      type: Boolean,
      default: false,
    },
    sentAt: {
      type: Date,
    },
  },
  { timestamps: true }
);

eventReportSchema.index({ eventId: 1, coordinatorId: 1 }, { unique: true });
eventReportSchema.index({ eventId: 1 });
eventReportSchema.index({ coordinatorId: 1 });

export const EventReport = mongoose.model('EventReport', eventReportSchema);
