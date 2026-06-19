import mongoose from 'mongoose';

const donationOfferSchema = new mongoose.Schema(
  {
    donorUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    category: {
      type: String,
      required: true,
      trim: true,
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
    },
    unit: {
      type: String,
      trim: true,
      default: 'items',
    },
    description: {
      type: String,
      trim: true,
    },
    condition: {
      type: String,
      trim: true,
      default: 'Good',
    },
    location: {
      type: String,
      trim: true,
    },
    imageUrl: {
      type: String,
      trim: true,
    },
    preferredPickupWindow: {
      type: String,
      trim: true,
    },
    status: {
      type: String,
      enum: ['open', 'matched', 'pickup_scheduled', 'completed', 'closed'],
      default: 'open',
    },
    selectedRequestId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'DonationRequest',
    },
  },
  { timestamps: true }
);

donationOfferSchema.index({ donorUserId: 1, createdAt: -1 });
donationOfferSchema.index({ status: 1, createdAt: -1 });

export const DonationOffer = mongoose.model('DonationOffer', donationOfferSchema);