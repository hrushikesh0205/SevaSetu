import mongoose from 'mongoose';

const feedbackSchema = new mongoose.Schema(
  {
    eventId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Event',
      required: true,
      index: true,
    },
    volunteerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    eventData: {
      title: { type: String, trim: true },
      date: { type: Date },
      ngoId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      ngoName: { type: String, trim: true },
      location: { type: String, trim: true },
    },
    userData: {
      name: { type: String, trim: true },
      email: { type: String, trim: true },
      role: { type: String, trim: true },
    },
    rating: {
      type: Number,
      required: true,
      min: 0,
      max: 10,
    },
    workDone: {
      type: String,
      required: true,
      trim: true,
    },
    problemNoticed: {
      type: String,
      trim: true,
    },
    improvements: {
      type: String,
      trim: true,
    },
    images: [
      {
        type: String,
        trim: true,
      },
    ],
    submittedAt: {
      type: Date,
      default: Date.now,
    },
    updatedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
    collection: 'feedbacks',
  }
);

feedbackSchema.index({ eventId: 1, volunteerId: 1 }, { unique: true });

export const Feedback = mongoose.model('Feedback', feedbackSchema);
