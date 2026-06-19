import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const VALID_ROLES = ['volunteer', 'coordinator', 'ngo', 'admin'];
const NGO_VERIFICATION_STATUSES = ['not_required', 'pending', 'approved', 'rejected'];

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: 6,
      select : false
    },
    role: {
      type: String,
      required: [true, 'Role is required'],
      enum: VALID_ROLES,
    },
    organization: {
      type: String,
      trim: true,
    },
    skills: [String],
    experienceLevel: {
      type: String,
      enum: ['Beginner', 'Intermediate', 'Advanced'],
    },
    preferredRoles: [String],
    age: {
      type: Number,
      min: 13,
      max: 100,
    },
    gender: {
      type: String,
      enum: ['male', 'female', 'other', 'prefer_not_to_say'],
    },
    profileImage: {
      type: String,
      trim: true,
    },
    contactPhone: {
      type: String,
      trim: true,
    },
    website: {
      type: String,
      trim: true,
    },
    mission: {
      type: String,
      trim: true,
    },
    supportingDocument: {
      name: { type: String, trim: true },
      mimeType: { type: String, trim: true },
      size: { type: Number },
      documentUrl: { type: String, trim: true },
      dataUrl: { type: String, trim: true },
      uploadedAt: { type: Date },
    },
    verificationStatus: {
      type: String,
      enum: NGO_VERIFICATION_STATUSES,
      default: 'not_required',
    },
    verificationSubmittedAt: {
      type: Date,
    },
    verifiedAt: {
      type: Date,
    },
    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    verificationNote: {
      type: String,
      trim: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  { timestamps: true }
);

userSchema.pre('save', function (next) {
  if (['ngo', 'coordinator'].includes(this.role) && !this.organization?.trim()) {
    return next(new Error('Organization is required for NGO and coordinator roles'));
  }
  if (this.role === 'coordinator' && !this.createdBy) {
    return next(new Error('createdBy is required for coordinator role'));
  }
  if (this.role === 'ngo') {
    if (!this.verificationStatus || this.verificationStatus === 'not_required') {
      this.verificationStatus = 'pending';
    }
    if (!this.verificationSubmittedAt) {
      this.verificationSubmittedAt = new Date();
    }
  } else if (!this.verificationStatus) {
    this.verificationStatus = 'not_required';
  }
  next();
});

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

userSchema.methods.comparePassword = async function (candidate) {
  return bcrypt.compare(candidate, this.password);
};

export const User = mongoose.model('User', userSchema);
export { VALID_ROLES };
export { NGO_VERIFICATION_STATUSES };
