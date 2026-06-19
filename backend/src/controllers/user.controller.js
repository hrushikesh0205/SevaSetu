import multer from 'multer';
import { User } from '../models/User.model.js';
import { supabase } from '../config/supabase.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const profileStorage = multer.memoryStorage();
export const uploadProfileImage = multer({
  storage: profileStorage,
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only images allowed (jpeg, png, webp)'), false);
    }
  },
}).single('profileImage');

function parseArrayField(val) {
  if (Array.isArray(val)) return val;
  if (typeof val === 'string') {
    try {
      const parsed = JSON.parse(val);
      return Array.isArray(parsed) ? parsed : [parsed];
    } catch {
      return val.split(/\n|,/).map((s) => s.trim()).filter(Boolean);
    }
  }
  return val ? [val] : [];
}

const VALID_EXPERIENCE_LEVELS = ['Beginner', 'Intermediate', 'Advanced'];
const VALID_GENDERS = ['male', 'female', 'other', 'prefer_not_to_say'];

export const getProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id)
    .select('-password')
    .lean();

  if (!user) {
    return res.status(404).json({ success: false, message: 'User not found' });
  }

  res.json({
    success: true,
    data: {
      ...user,
      id: user._id,
    },
  });
});

export const updateProfile = asyncHandler(async (req, res) => {
  if (req.user.role !== 'volunteer') {
    return res.status(403).json({
      success: false,
      message: 'Only volunteers can update profile skills',
    });
  }

  const { skills, experienceLevel, preferredRoles, age, gender } = req.body;

  const updates = {};
  if (skills !== undefined) {
    updates.skills = parseArrayField(skills);
  }
  if (experienceLevel !== undefined) {
    const level = typeof experienceLevel === 'string' ? experienceLevel.trim() : '';
    if (level && VALID_EXPERIENCE_LEVELS.includes(level)) {
      updates.experienceLevel = level;
    } else if (level === '' || level === null) {
      updates.experienceLevel = null;
    }
  }
  if (preferredRoles !== undefined) {
    updates.preferredRoles = parseArrayField(preferredRoles);
  }
  if (age !== undefined) {
    const parsedAge = Number(age);
    if (Number.isNaN(parsedAge) || parsedAge < 13 || parsedAge > 100) {
      return res.status(400).json({
        success: false,
        message: 'Age must be a number between 13 and 100',
      });
    }
    updates.age = parsedAge;
  }
  if (gender !== undefined) {
    const normalized = typeof gender === 'string' ? gender.trim().toLowerCase() : '';
    if (!normalized) {
      updates.gender = null;
    } else if (VALID_GENDERS.includes(normalized)) {
      updates.gender = normalized;
    } else {
      return res.status(400).json({
        success: false,
        message: 'Invalid gender value',
      });
    }
  }
  if (req.body.profileImage !== undefined) {
    const val = typeof req.body.profileImage === 'string' ? req.body.profileImage.trim() : '';
    updates.profileImage = val || null;
  }

  if (Object.keys(updates).length === 0) {
    const user = await User.findById(req.user._id).select('-password').lean();
    return res.json({
      success: true,
      data: { ...user, id: user._id },
    });
  }

  const user = await User.findByIdAndUpdate(
    req.user._id,
    { $set: updates },
    { new: true, runValidators: true }
  )
    .select('-password')
    .lean();

  res.json({
    success: true,
    data: {
      ...user,
      id: user._id,
    },
  });
});

export const updateNGOProfile = asyncHandler(async (req, res) => {
  if (req.user.role !== 'ngo') {
    return res.status(403).json({
      success: false,
      message: 'Only NGOs can update this profile',
    });
  }

  const { name, organization, mission, website, contactPhone } = req.body;

  const updates = {};

  if (name !== undefined) {
    const trimmed = typeof name === 'string' ? name.trim() : '';
    if (trimmed) updates.name = trimmed;
  }

  if (organization !== undefined) {
    const trimmed = typeof organization === 'string' ? organization.trim() : '';
    if (!trimmed) {
      return res.status(400).json({
        success: false,
        message: 'Organization cannot be empty',
      });
    }
    updates.organization = trimmed;
  }

  if (mission !== undefined) {
    updates.mission = typeof mission === 'string' ? mission.trim() || null : null;
  }

  if (website !== undefined) {
    updates.website = typeof website === 'string' ? website.trim() || null : null;
  }

  if (contactPhone !== undefined) {
    updates.contactPhone = typeof contactPhone === 'string' ? contactPhone.trim() || null : null;
  }

  if (Object.keys(updates).length === 0) {
    const user = await User.findById(req.user._id).select('-password').lean();
    return res.json({
      success: true,
      data: { ...user, id: user._id },
    });
  }

  const user = await User.findByIdAndUpdate(
    req.user._id,
    { $set: updates },
    { new: true, runValidators: true }
  )
    .select('-password')
    .lean();

  res.json({
    success: true,
    data: {
      ...user,
      id: user._id,
    },
  });
});

async function uploadProfilePhotoToSupabase(file) {
  if (!file || !file.buffer) return null;
  const ext = (file.originalname.split('.').pop() || 'jpg').toLowerCase();
  const uniqueName = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}.${ext}`;

  const { data, error } = await supabase.storage
    .from('profile')
    .upload(uniqueName, file.buffer, {
      contentType: file.mimetype,
      upsert: false,
    });

  if (error) {
    throw new Error(error.message || 'Profile image upload failed');
  }

  const { data: urlData } = supabase.storage.from('profile').getPublicUrl(data.path);
  return urlData?.publicUrl || null;
}

export const updateProfilePhoto = asyncHandler(async (req, res) => {
  if (!['volunteer', 'ngo'].includes(req.user.role)) {
    return res.status(403).json({
      success: false,
      message: 'Only volunteers and NGOs can update profile photo',
    });
  }

  if (!req.file) {
    return res.status(400).json({
      success: false,
      message: 'No image file provided',
    });
  }

  const url = await uploadProfilePhotoToSupabase(req.file);
  if (!url) {
    return res.status(500).json({
      success: false,
      message: 'Failed to upload profile image',
    });
  }

  const user = await User.findByIdAndUpdate(
    req.user._id,
    { $set: { profileImage: url } },
    { new: true, runValidators: true }
  )
    .select('-password')
    .lean();

  res.json({
    success: true,
    data: {
      ...user,
      id: user._id,
    },
  });
});
