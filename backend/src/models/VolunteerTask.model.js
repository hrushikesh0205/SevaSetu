import mongoose from 'mongoose';

const volunteerTaskSchema = new mongoose.Schema(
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
    volunteerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 140,
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: 2000,
    },
    dueAt: {
      type: Date,
      default: null,
    },
    priority: {
      type: String,
      enum: ['low', 'medium', 'high'],
      default: 'medium',
    },
    status: {
      type: String,
      enum: ['assigned', 'submitted', 'accepted', 'rejected'],
      default: 'assigned',
    },
    submission: {
      message: {
        type: String,
        trim: true,
        default: '',
        maxlength: 3000,
      },
      proofUrl: {
        type: String,
        trim: true,
        default: '',
      },
      submittedAt: {
        type: Date,
        default: null,
      },
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
    reviewNote: {
      type: String,
      trim: true,
      default: '',
      maxlength: 1000,
    },
  },
  { timestamps: true }
);

volunteerTaskSchema.index({ eventId: 1, volunteerId: 1, createdAt: -1 });
volunteerTaskSchema.index({ volunteerId: 1, status: 1, createdAt: -1 });
volunteerTaskSchema.index({ coordinatorId: 1, createdAt: -1 });

export const VolunteerTask = mongoose.model('VolunteerTask', volunteerTaskSchema);
