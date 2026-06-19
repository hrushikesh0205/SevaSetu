import { User } from '../models/User.model.js';
import { Event } from '../models/Event.model.js';
import { DonationOffer } from '../models/DonationOffer.model.js';
import { DonationNeed } from '../models/DonationNeed.model.js';
import { DonationRequest } from '../models/DonationRequest.model.js';
import { Notification } from '../modules/notifications/notification.model.js';
import { asyncHandler } from '../utils/asyncHandler.js';

function formatUser(user) {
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
          dataUrl: user.supportingDocument.dataUrl,
          uploadedAt: user.supportingDocument.uploadedAt,
        }
      : null,
    createdAt: user.createdAt,
  };
}

async function createSystemNotification({ recipient, sender, type, title, message, actionUrl, referenceType, referenceId }) {
  await Notification.create({
    recipient,
    sender,
    type,
    title,
    message,
    actionUrl,
    referenceType,
    referenceId,
  });
}

export const getAdminOverview = asyncHandler(async (req, res) => {
  const [volunteers, coordinators, ngos, pendingApplications, events, donationOffers, donationNeeds, donationRequests] = await Promise.all([
    User.countDocuments({ role: 'volunteer' }),
    User.countDocuments({ role: 'coordinator' }),
    User.countDocuments({ role: 'ngo' }),
    User.countDocuments({ role: 'ngo', verificationStatus: 'pending' }),
    Event.countDocuments(),
    DonationOffer.countDocuments(),
    DonationNeed.countDocuments(),
    DonationRequest.countDocuments(),
  ]);

  res.json({
    success: true,
    data: {
      volunteers,
      coordinators,
      ngos,
      pendingApplications,
      events,
      donationOffers,
      donationNeeds,
      donationRequests,
    },
  });
});

export const getAdminUsers = asyncHandler(async (req, res) => {
  const [volunteers, coordinators, ngos] = await Promise.all([
    User.find({ role: 'volunteer' }).select('-password').sort({ createdAt: -1 }).lean(),
    User.find({ role: 'coordinator' }).select('-password').sort({ createdAt: -1 }).lean(),
    User.find({ role: 'ngo' }).select('-password').sort({ createdAt: -1 }).lean(),
  ]);

  res.json({
    success: true,
    data: {
      volunteers: volunteers.map(formatUser),
      coordinators: coordinators.map(formatUser),
      ngos: ngos.map(formatUser),
    },
  });
});

export const getNGOApplications = asyncHandler(async (req, res) => {
  const status = typeof req.query.status === 'string' ? req.query.status : 'pending';
  const filter = { role: 'ngo' };
  if (status !== 'all') {
    filter.verificationStatus = status;
  }

  const applications = await User.find(filter)
    .select('-password')
    .sort({ verificationSubmittedAt: -1, createdAt: -1 })
    .lean();

  res.json({ success: true, data: applications.map(formatUser) });
});

export const approveNGOApplication = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const note = typeof req.body.note === 'string' ? req.body.note.trim() : '';

  const ngo = await User.findOne({ _id: id, role: 'ngo' });
  if (!ngo) {
    return res.status(404).json({ success: false, message: 'NGO application not found' });
  }

  ngo.verificationStatus = 'approved';
  ngo.verifiedAt = new Date();
  ngo.verifiedBy = req.user._id;
  ngo.verificationNote = note || 'Approved by admin';
  await ngo.save();

  await createSystemNotification({
    recipient: ngo._id,
    sender: req.user._id,
    type: 'NGO_APPROVAL',
    title: 'NGO account approved',
    message: 'Your NGO account has been approved. You can now sign in and create events.',
    actionUrl: '/login',
    referenceType: 'ngo_application',
    referenceId: ngo._id,
  });

  res.json({ success: true, data: formatUser(ngo) });
});

export const rejectNGOApplication = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const note = typeof req.body.note === 'string' ? req.body.note.trim() : '';

  const ngo = await User.findOne({ _id: id, role: 'ngo' });
  if (!ngo) {
    return res.status(404).json({ success: false, message: 'NGO application not found' });
  }

  ngo.verificationStatus = 'rejected';
  ngo.verifiedAt = new Date();
  ngo.verifiedBy = req.user._id;
  ngo.verificationNote = note || 'Application rejected by admin';
  await ngo.save();

  await createSystemNotification({
    recipient: ngo._id,
    sender: req.user._id,
    type: 'NGO_REJECTION',
    title: 'NGO account needs changes',
    message: note || 'Your NGO verification was rejected. Please contact admin with updated proof.',
    actionUrl: '/register',
    referenceType: 'ngo_application',
    referenceId: ngo._id,
  });

  res.json({ success: true, data: formatUser(ngo) });
});

export const getAdminEvents = asyncHandler(async (req, res) => {
  const events = await Event.find()
    .populate('ngoId', 'name organization')
    .populate('coordinatorId', 'name email')
    .sort({ createdAt: -1 })
    .lean();

  res.json({ success: true, data: events });
});

export const getAdminDonations = asyncHandler(async (req, res) => {
  const [offers, needs, requests] = await Promise.all([
    DonationOffer.find().populate('donorUserId', 'name email').sort({ createdAt: -1 }).lean(),
    DonationNeed.find().populate('ngoId', 'name organization').sort({ createdAt: -1 }).lean(),
    DonationRequest.find()
      .populate('offerId', 'title status quantity unit')
      .populate('ngoId', 'name organization')
      .sort({ createdAt: -1 })
      .lean(),
  ]);

  res.json({ success: true, data: { offers, needs, requests } });
});