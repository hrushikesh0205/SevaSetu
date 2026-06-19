import { User, VALID_ROLES } from '../models/User.model.js';
import crypto from 'crypto';
import multer from 'multer';
import { supabase } from '../config/supabase.js';
import { generateToken } from '../utils/generateToken.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const NGO_PROOF_BUCKET = 'ngoproof';
const MAX_NGO_PROOF_SIZE = 3 * 1024 * 1024;

const allowedProofMimeTypes = new Set([
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/jpg',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'text/plain',
]);

function sanitizeFileName(name) {
  return String(name || 'proof-document')
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .replace(/_+/g, '_');
}

function parseSupportingDocument(value) {
  if (!value) return null;
  if (typeof value === 'object') return value;
  if (typeof value !== 'string') return null;
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

export const uploadNGOProof = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_NGO_PROOF_SIZE },
  fileFilter: (_req, file, cb) => {
    if (!file?.mimetype || allowedProofMimeTypes.has(file.mimetype)) {
      return cb(null, true);
    }
    cb(new Error('Only PDF, image, DOC, DOCX, or TXT files are allowed for NGO proof upload'));
  },
}).single('supportingDocument');

async function uploadNGOProofToSupabase(file) {
  const uniqueName = `ngo-proofs/${Date.now()}-${crypto.randomBytes(6).toString('hex')}-${sanitizeFileName(file.originalname)}`;

  const { data, error } = await supabase.storage
    .from(NGO_PROOF_BUCKET)
    .upload(uniqueName, file.buffer, {
      contentType: file.mimetype || 'application/octet-stream',
      upsert: false,
    });

  if (error) {
    throw new Error(error.message || 'Failed to upload NGO proof to Supabase');
  }

  const { data: urlData } = supabase.storage.from(NGO_PROOF_BUCKET).getPublicUrl(data?.path || uniqueName);

  return {
    name: file.originalname,
    mimeType: file.mimetype,
    size: file.size,
    documentUrl: urlData?.publicUrl,
    uploadedAt: new Date(),
  };
}

function sanitizeUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    organization: user.organization,
    contactPhone: user.contactPhone,
    website: user.website,
    mission: user.mission,
    verificationStatus: user.verificationStatus,
    verificationSubmittedAt: user.verificationSubmittedAt,
    verifiedAt: user.verifiedAt,
    verificationNote: user.verificationNote,
    supportingDocument: user.supportingDocument
      ? {
          name: user.supportingDocument.name,
          mimeType: user.supportingDocument.mimeType,
          size: user.supportingDocument.size,
          documentUrl: user.supportingDocument.documentUrl,
          uploadedAt: user.supportingDocument.uploadedAt,
        }
      : null,
  };
}

export const register = asyncHandler(async (req, res) => {
  const {
    name,
    email,
    password,
    role,
    organization,
    contactPhone,
    website,
    mission,
  } = req.body;

  const supportingDocument = parseSupportingDocument(req.body.supportingDocument);

  const normalizedEmail = String(email || '').trim().toLowerCase();

  if (!name || !email || !password || !role) {
    return res.status(400).json({
      success: false,
      message: 'Name, email, password and role are required',
    });
  }

  if (!VALID_ROLES.includes(role)) {
    return res.status(400).json({
      success: false,
      message: `Role must be one of: ${VALID_ROLES.join(', ')}`,
    });
  }

  if (['ngo', 'coordinator'].includes(role) && !organization?.trim()) {
    return res.status(400).json({
      success: false,
      message: 'Organization is required for NGO and coordinator roles',
    });
  }

  if (role === 'ngo') {
    if (!contactPhone?.trim() || !mission?.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Contact phone and mission are required for NGO accounts',
      });
    }

    const hasDocument =
      Boolean(req.file) ||
      Boolean(supportingDocument?.documentUrl?.trim()) ||
      Boolean(supportingDocument?.dataUrl?.trim());

    if (!hasDocument) {
      return res.status(400).json({
        success: false,
        message: 'Supporting document is required for NGO verification',
      });
    }
  }

  const exists = await User.findOne({ email: normalizedEmail });
  if (exists) {
    return res.status(400).json({
      success: false,
      message: 'Email already registered',
    });
  }

  let uploadedSupportingDocument;
  if (role === 'ngo') {
    if (req.file) {
      uploadedSupportingDocument = await uploadNGOProofToSupabase(req.file);
    } else {
      uploadedSupportingDocument = {
        name: supportingDocument?.name,
        mimeType: supportingDocument?.mimeType,
        size: supportingDocument?.size,
        documentUrl: supportingDocument?.documentUrl,
        dataUrl: supportingDocument?.dataUrl,
        uploadedAt: new Date(),
      };
    }
  }

  const user = await User.create({
    name,
    email: normalizedEmail,
    password,
    role,
    organization: organization || undefined,
    contactPhone: contactPhone || undefined,
    website: website || undefined,
    mission: mission || undefined,
    supportingDocument: uploadedSupportingDocument,
    verificationStatus: role === 'ngo' ? 'pending' : 'not_required',
    verificationSubmittedAt: role === 'ngo' ? new Date() : undefined,
  });

  if (role === 'ngo') {
    return res.status(201).json({
      success: true,
      pendingApproval: true,
      message: 'NGO application submitted successfully. Please wait for admin approval before signing in.',
      user: sanitizeUser(user),
    });
  }

  const token = generateToken(user._id, user.role);

  res.status(201).json({
    success: true,
    token,
    user: sanitizeUser(user),
  });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const normalizedEmail = String(email || '').trim().toLowerCase();

  if (!email || !password) {
    return res.status(400).json({
      success: false,
      message: 'Email and password are required',
    });
  }

  // const user = await User.findOne({ email: email.toLowerCase() }).select("+password");
  const user = await User.findOne({ email: normalizedEmail }).select('+password');
  if (!user) {
    return res.status(401).json({
      success: false,
      message: 'Invalid credentials',
    });
  }

  const match = await user.comparePassword(password);
  if (!match) {
    return res.status(401).json({
      success: false,
      message: 'Invalid credentials',
    });
  }

  if (user.role === 'ngo' && user.verificationStatus !== 'approved') {
    const messageMap = {
      pending: 'Your NGO application is pending admin approval.',
      rejected: 'Your NGO application was rejected. Please contact admin or submit updated documents.',
    };

    return res.status(403).json({
      success: false,
      verificationStatus: user.verificationStatus,
      message: messageMap[user.verificationStatus] || 'Your NGO account is not approved yet.',
    });
  }

  const token = generateToken(user._id, user.role);

  res.json({
    success: true,
    token,
    user: sanitizeUser(user),
  });
});
