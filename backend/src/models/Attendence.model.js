import mongoose from 'mongoose';

const attendenceSchema = new mongoose.Schema(
  {
    eventId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Event',
      required: true,
      index: true,
    },
    eventTitle: {
      type: String,
      trim: true,
    },
    volunteerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    volunteerName: {
      type: String,
      trim: true,
    },
    sampledAt: {
      type: Date,
      required: true,
      index: true,
    },
    latitude: {
      type: Number,
    },
    longitude: {
      type: Number,
    },
    distanceMeters: {
      type: Number,
    },
    isInside: {
      type: Boolean,
      default: false,
    },
    source: {
      type: String,
      enum: ['initial_checkin', 'periodic_sample'],
      required: true,
    },
  },
  {
    timestamps: true,
    collection: 'attendence',
  }
);

export const Attendence = mongoose.model('Attendence', attendenceSchema);
