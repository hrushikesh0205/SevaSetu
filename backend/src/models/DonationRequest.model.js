import mongoose from 'mongoose';

const pickupScheduleSchema = new mongoose.Schema(
  {
    pickupDate: Date,
    location: { type: String, trim: true },
    notes: { type: String, trim: true },
  },
  { _id: false }
);

const donationRequestSchema = new mongoose.Schema(
  {
    offerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'DonationOffer',
      required: true,
    },
    ngoId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    needId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'DonationNeed',
    },
    message: {
      type: String,
      trim: true,
    },
    status: {
      type: String,
      enum: ['requested', 'approved', 'declined', 'declined_auto', 'pickup_scheduled', 'completed', 'cancelled'],
      default: 'requested',
    },
    pickupSchedule: pickupScheduleSchema,
    donorDecisionAt: Date,
    pickupScheduledAt: Date,
  },
  { timestamps: true }
);

donationRequestSchema.index({ offerId: 1, ngoId: 1 }, { unique: true });
donationRequestSchema.index({ ngoId: 1, createdAt: -1 });
donationRequestSchema.index({ status: 1, createdAt: -1 });

export const DonationRequest = mongoose.model('DonationRequest', donationRequestSchema);