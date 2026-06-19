import mongoose from 'mongoose';

const donationNeedSchema = new mongoose.Schema(
  {
    ngoId: {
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
    urgency: {
      type: String,
      enum: ['low', 'medium', 'high'],
      default: 'medium',
    },
    location: {
      type: String,
      trim: true,
    },
    imageUrl: {
      type: String,
      trim: true,
    },
    neededBy: {
      type: Date,
    },
    status: {
      type: String,
      enum: ['open', 'fulfilled', 'closed'],
      default: 'open',
    },
  },
  { timestamps: true }
);

donationNeedSchema.index({ ngoId: 1, createdAt: -1 });
donationNeedSchema.index({ status: 1, createdAt: -1 });

export const DonationNeed = mongoose.model('DonationNeed', donationNeedSchema);