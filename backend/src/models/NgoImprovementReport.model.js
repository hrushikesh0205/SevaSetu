import mongoose from 'mongoose';

const ngoImprovementReportSchema = new mongoose.Schema(
  {
    ngoId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    eventId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Event',
      required: true,
      index: true,
    },
    sourceReportId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'EventReport',
    },
    eventSnapshot: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    provider: {
      type: String,
      trim: true,
      default: 'gemini-direct',
    },
    analysis: {
      type: mongoose.Schema.Types.Mixed,
      required: true,
    },
    chartData: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    totalReports: {
      type: Number,
      default: 0,
    },
    generatedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
    collection: 'improvementreport',
  }
);

ngoImprovementReportSchema.index({ ngoId: 1, eventId: 1 }, { unique: true });

export const NgoImprovementReport = mongoose.model('NgoImprovementReport', ngoImprovementReportSchema);