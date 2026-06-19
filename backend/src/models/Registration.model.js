import mongoose from 'mongoose';

const registrationSchema = new mongoose.Schema(
  {
    eventId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Event',
      required: true,
    },
    volunteerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    appliedRole: { type: String, trim: true },
    offeredRole: { type: String, trim: true },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected', 'role_offered', 'declined', 'confirmed', 'attended', 'cancelled'],
      default: 'pending',
    },
    attendedAt: {
      type: Date,
    },
    markedAt: {
      type: Date,
    },
    markedLocation: {
      type: String,
      trim: true,
    },
    markedMethod: {
      type: String,
      enum: ['qr', 'code'],
    },
    geofenceSession: {
      checkInAt: { type: Date },
      initialCheckInMethod: { type: String, enum: ['qr', 'code'] },
      lastSampleAt: { type: Date },
      insideSamples: { type: Number, default: 0 },
      totalSamples: { type: Number, default: 0 },
      presentMinutes: { type: Number, default: 0 },
      presencePercent: { type: Number, default: 0 },
      recommendedPresent: { type: Boolean, default: false },
      coordinatorDecision: {
        type: String,
        enum: ['pending', 'present', 'absent'],
        default: 'pending',
      },
      coordinatorDecisionAt: { type: Date },
      coordinatorDecisionBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    },
    presenceSamples: [
      {
        sampledAt: { type: Date, required: true },
        lat: { type: Number },
        lng: { type: Number },
        distanceMeters: { type: Number },
        isInside: { type: Boolean, required: true },
      },
    ],
    volunteerFeedback: {
      rating: {
        type: Number,
        min: 0,
        max: 10,
      },
      workDone: {
        type: String,
        trim: true,
      },
      improvements: {
        type: String,
        trim: true,
      },
      problemNoticed: {
        type: String,
        trim: true,
      },
      images: [
        {
          type: String,
          trim: true,
        },
      ],
      submittedAt: { type: Date },
      updatedAt: { type: Date },
    },
  },
  { timestamps: true }
);

registrationSchema.index({ eventId: 1, volunteerId: 1 }, { unique: true });
registrationSchema.index({ volunteerId: 1 });
registrationSchema.index({ eventId: 1 });

export const Registration = mongoose.model('Registration', registrationSchema);
