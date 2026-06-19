import multer from 'multer';
import { DonationNeed } from '../models/DonationNeed.model.js';
import { DonationOffer } from '../models/DonationOffer.model.js';
import { DonationRequest } from '../models/DonationRequest.model.js';
import { Notification } from '../modules/notifications/notification.model.js';
import { supabase } from '../config/supabase.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const donationStorage = multer.memoryStorage();
export const uploadDonationImage = multer({
  storage: donationStorage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only images allowed (jpeg, png, webp)'), false);
    }
  },
}).single('image');

async function uploadDonationImageToSupabase(file) {
  if (!file || !file.buffer) return null;

  const ext = (file.originalname.split('.').pop() || 'jpg').toLowerCase();
  const uniqueName = `donation-${Date.now()}-${Math.random().toString(36).slice(2, 10)}.${ext}`;

  const { data, error } = await supabase.storage
    .from('donations')
    .upload(uniqueName, file.buffer, {
      contentType: file.mimetype,
      upsert: false,
    });

  if (error) {
    throw new Error(error.message || 'Donation image upload failed');
  }

  const { data: urlData } = supabase.storage.from('donations').getPublicUrl(data.path);
  return urlData?.publicUrl || null;
}

function sanitizeImageUrl(value) {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  return trimmed || undefined;
}

function formatOffer(offer) {
  return {
    id: offer._id,
    title: offer.title,
    category: offer.category,
    quantity: offer.quantity,
    unit: offer.unit,
    description: offer.description,
    condition: offer.condition,
    location: offer.location,
    imageUrl: offer.imageUrl,
    preferredPickupWindow: offer.preferredPickupWindow,
    status: offer.status,
    selectedRequestId: offer.selectedRequestId,
    createdAt: offer.createdAt,
    donor: offer.donorUserId
      ? {
          id: offer.donorUserId._id ?? offer.donorUserId,
          name: offer.donorUserId.name,
          email: offer.donorUserId.email,
        }
      : null,
  };
}

function formatNeed(need) {
  return {
    id: need._id,
    title: need.title,
    category: need.category,
    quantity: need.quantity,
    unit: need.unit,
    description: need.description,
    urgency: need.urgency,
    location: need.location,
    imageUrl: need.imageUrl,
    neededBy: need.neededBy,
    status: need.status,
    createdAt: need.createdAt,
    ngo: need.ngoId
      ? {
          id: need.ngoId._id ?? need.ngoId,
          name: need.ngoId.name,
          organization: need.ngoId.organization,
          mission: need.ngoId.mission,
          website: need.ngoId.website,
        }
      : null,
  };
}

function formatRequest(request) {
  return {
    id: request._id,
    status: request.status,
    message: request.message,
    pickupSchedule: request.pickupSchedule || null,
    donorDecisionAt: request.donorDecisionAt,
    pickupScheduledAt: request.pickupScheduledAt,
    createdAt: request.createdAt,
    offer: request.offerId
      ? {
          id: request.offerId._id ?? request.offerId,
          title: request.offerId.title,
          quantity: request.offerId.quantity,
          unit: request.offerId.unit,
          status: request.offerId.status,
          imageUrl: request.offerId.imageUrl,
          location: request.offerId.location,
        }
      : null,
    ngo: request.ngoId
      ? {
          id: request.ngoId._id ?? request.ngoId,
          name: request.ngoId.name,
          organization: request.ngoId.organization,
          mission: request.ngoId.mission,
          website: request.ngoId.website,
          verificationStatus: request.ngoId.verificationStatus,
        }
      : null,
    needId: request.needId?._id ?? request.needId ?? null,
  };
}

async function createNotification(payload) {
  await Notification.create(payload);
}

export const getDonationFeed = asyncHandler(async (req, res) => {
  const [offers, needs] = await Promise.all([
    DonationOffer.find({ status: { $in: ['open', 'matched', 'pickup_scheduled'] } })
      .populate('donorUserId', 'name email')
      .sort({ createdAt: -1 })
      .lean(),
    DonationNeed.find({ status: 'open' })
      .populate('ngoId', 'name organization mission website')
      .sort({ createdAt: -1 })
      .lean(),
  ]);

  res.json({
    success: true,
    data: {
      offers: offers.map(formatOffer),
      needs: needs.map(formatNeed),
    },
  });
});

export const createDonationOffer = asyncHandler(async (req, res) => {
  const { title, category, quantity, unit, description, condition, location, imageUrl, preferredPickupWindow } = req.body;

  if (!title || !category || !quantity) {
    return res.status(400).json({ success: false, message: 'title, category and quantity are required' });
  }

  let uploadedImageUrl = null;
  if (req.file) {
    uploadedImageUrl = await uploadDonationImageToSupabase(req.file);
  }

  const offer = await DonationOffer.create({
    donorUserId: req.user._id,
    title: title.trim(),
    category: category.trim(),
    quantity: Number(quantity),
    unit: unit?.trim() || 'items',
    description: description?.trim() || undefined,
    condition: condition?.trim() || 'Good',
    location: location?.trim() || undefined,
    imageUrl: uploadedImageUrl || sanitizeImageUrl(imageUrl),
    preferredPickupWindow: preferredPickupWindow?.trim() || undefined,
  });

  const populated = await DonationOffer.findById(offer._id)
    .populate('donorUserId', 'name email')
    .lean();

  res.status(201).json({ success: true, data: formatOffer(populated) });
});

export const getMyDonationOffers = asyncHandler(async (req, res) => {
  const offers = await DonationOffer.find({ donorUserId: req.user._id })
    .populate('donorUserId', 'name email')
    .sort({ createdAt: -1 })
    .lean();

  const requests = await DonationRequest.find({ offerId: { $in: offers.map((offer) => offer._id) } })
    .populate('offerId', 'title quantity unit status imageUrl location')
    .populate('ngoId', 'name organization mission website verificationStatus')
    .sort({ createdAt: -1 })
    .lean();

  res.json({
    success: true,
    data: {
      offers: offers.map(formatOffer),
      requests: requests.map(formatRequest),
    },
  });
});

export const createDonationNeed = asyncHandler(async (req, res) => {
  const { title, category, quantity, unit, description, urgency, location, imageUrl, neededBy } = req.body;

  if (!title || !category || !quantity) {
    return res.status(400).json({ success: false, message: 'title, category and quantity are required' });
  }

  let uploadedImageUrl = null;
  if (req.file) {
    uploadedImageUrl = await uploadDonationImageToSupabase(req.file);
  }

  const need = await DonationNeed.create({
    ngoId: req.user._id,
    title: title.trim(),
    category: category.trim(),
    quantity: Number(quantity),
    unit: unit?.trim() || 'items',
    description: description?.trim() || undefined,
    urgency: urgency || 'medium',
    location: location?.trim() || undefined,
    imageUrl: uploadedImageUrl || sanitizeImageUrl(imageUrl),
    neededBy: neededBy ? new Date(neededBy) : undefined,
  });

  const populated = await DonationNeed.findById(need._id)
    .populate('ngoId', 'name organization mission website')
    .lean();

  res.status(201).json({ success: true, data: formatNeed(populated) });
});

export const getMyNGODonations = asyncHandler(async (req, res) => {
  const [needs, requests] = await Promise.all([
    DonationNeed.find({ ngoId: req.user._id })
      .populate('ngoId', 'name organization mission website')
      .sort({ createdAt: -1 })
      .lean(),
    DonationRequest.find({ ngoId: req.user._id })
      .populate('offerId', 'title quantity unit status imageUrl location')
      .populate('ngoId', 'name organization mission website verificationStatus')
      .sort({ createdAt: -1 })
      .lean(),
  ]);

  res.json({
    success: true,
    data: {
      needs: needs.map(formatNeed),
      requests: requests.map(formatRequest),
    },
  });
});

export const requestDonationOffer = asyncHandler(async (req, res) => {
  const { offerId } = req.params;
  const { needId, message } = req.body;

  const offer = await DonationOffer.findById(offerId).populate('donorUserId', 'name email').lean();
  if (!offer) {
    return res.status(404).json({ success: false, message: 'Donation offer not found' });
  }
  if (offer.status !== 'open') {
    return res.status(400).json({ success: false, message: 'This donation offer is no longer open' });
  }

  if (String(offer.donorUserId?._id ?? offer.donorUserId) === String(req.user._id)) {
    return res.status(400).json({ success: false, message: 'You cannot request your own donation offer' });
  }

  let linkedNeedId;
  if (needId) {
    const need = await DonationNeed.findOne({ _id: needId, ngoId: req.user._id });
    if (!need) {
      return res.status(404).json({ success: false, message: 'Linked NGO need not found' });
    }
    linkedNeedId = need._id;
  }

  const request = await DonationRequest.create({
    offerId: offer._id,
    ngoId: req.user._id,
    needId: linkedNeedId,
    message: message?.trim() || undefined,
  });

  await createNotification({
    recipient: offer.donorUserId._id ?? offer.donorUserId,
    sender: req.user._id,
    type: 'DONATION_REQUEST',
    title: 'New donation request received',
    message: `${req.user.organization || req.user.name} requested ${offer.title}.`,
    actionUrl: '/donate',
    referenceType: 'donation_request',
    referenceId: request._id,
  });

  const populated = await DonationRequest.findById(request._id)
    .populate('offerId', 'title quantity unit status imageUrl location')
    .populate('ngoId', 'name organization mission website verificationStatus')
    .lean();

  res.status(201).json({ success: true, data: formatRequest(populated) });
});

export const approveDonationRequest = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const request = await DonationRequest.findById(id)
    .populate('offerId')
    .populate('ngoId', 'name organization mission website verificationStatus')
    .lean();
  if (!request) {
    return res.status(404).json({ success: false, message: 'Donation request not found' });
  }

  const offer = await DonationOffer.findOne({ _id: request.offerId._id, donorUserId: req.user._id });
  if (!offer) {
    return res.status(403).json({ success: false, message: 'Not authorized to approve this request' });
  }
  if (offer.status !== 'open') {
    return res.status(400).json({ success: false, message: 'This offer has already been processed' });
  }

  await DonationRequest.updateMany(
    { offerId: offer._id, _id: { $ne: request._id }, status: 'requested' },
    {
      $set: {
        status: 'declined_auto',
        donorDecisionAt: new Date(),
      },
    }
  );

  const approved = await DonationRequest.findByIdAndUpdate(
    request._id,
    { $set: { status: 'approved', donorDecisionAt: new Date() } },
    { new: true }
  )
    .populate('offerId', 'title quantity unit status imageUrl location')
    .populate('ngoId', 'name organization mission website verificationStatus')
    .lean();

  offer.status = 'matched';
  offer.selectedRequestId = request._id;
  await offer.save();

  await createNotification({
    recipient: request.ngoId._id ?? request.ngoId,
    sender: req.user._id,
    type: 'DONATION_APPROVED',
    title: 'Donation request approved',
    message: `${offer.title} has been approved for your NGO. Schedule the pickup next.`,
    actionUrl: '/donate',
    referenceType: 'donation_request',
    referenceId: request._id,
  });

  res.json({ success: true, data: formatRequest(approved) });
});

export const declineDonationRequest = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const request = await DonationRequest.findById(id).populate('offerId').lean();
  if (!request) {
    return res.status(404).json({ success: false, message: 'Donation request not found' });
  }

  const offer = await DonationOffer.findOne({ _id: request.offerId._id, donorUserId: req.user._id });
  if (!offer) {
    return res.status(403).json({ success: false, message: 'Not authorized to decline this request' });
  }

  const declined = await DonationRequest.findByIdAndUpdate(
    request._id,
    { $set: { status: 'declined', donorDecisionAt: new Date() } },
    { new: true }
  )
    .populate('offerId', 'title quantity unit status imageUrl location')
    .populate('ngoId', 'name organization mission website verificationStatus')
    .lean();

  await createNotification({
    recipient: request.ngoId,
    sender: req.user._id,
    type: 'DONATION_DECLINED',
    title: 'Donation request declined',
    message: `${offer.title} was not allocated to your NGO.`,
    actionUrl: '/donate',
    referenceType: 'donation_request',
    referenceId: request._id,
  });

  res.json({ success: true, data: formatRequest(declined) });
});

export const scheduleDonationPickup = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { pickupDate, location, notes } = req.body;

  const request = await DonationRequest.findById(id)
    .populate('offerId')
    .populate('ngoId', 'name organization mission website verificationStatus')
    .lean();
  if (!request) {
    return res.status(404).json({ success: false, message: 'Donation request not found' });
  }
  if (String(request.ngoId._id ?? request.ngoId) !== String(req.user._id)) {
    return res.status(403).json({ success: false, message: 'Not authorized to schedule this pickup' });
  }
  if (request.status !== 'approved') {
    return res.status(400).json({ success: false, message: 'Only approved requests can be scheduled' });
  }

  const updated = await DonationRequest.findByIdAndUpdate(
    request._id,
    {
      $set: {
        status: 'pickup_scheduled',
        pickupSchedule: {
          pickupDate: pickupDate ? new Date(pickupDate) : undefined,
          location: location?.trim() || undefined,
          notes: notes?.trim() || undefined,
        },
        pickupScheduledAt: new Date(),
      },
    },
    { new: true }
  )
    .populate('offerId', 'title quantity unit status imageUrl location donorUserId')
    .populate('ngoId', 'name organization mission website verificationStatus')
    .lean();

  await DonationOffer.findByIdAndUpdate(request.offerId._id, {
    $set: { status: 'pickup_scheduled', selectedRequestId: request._id },
  });

  await createNotification({
    recipient: request.offerId.donorUserId,
    sender: req.user._id,
    type: 'PICKUP_SCHEDULED',
    title: 'Pickup scheduled by NGO',
    message: `${req.user.organization || req.user.name} scheduled pickup for ${request.offerId.title}.`,
    actionUrl: '/donate',
    referenceType: 'donation_request',
    referenceId: request._id,
  });

  res.json({ success: true, data: formatRequest(updated) });
});