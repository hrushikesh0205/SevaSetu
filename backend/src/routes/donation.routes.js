import express from 'express';
import {
  approveDonationRequest,
  createDonationNeed,
  createDonationOffer,
  declineDonationRequest,
  getDonationFeed,
  getMyDonationOffers,
  getMyNGODonations,
  requestDonationOffer,
  scheduleDonationPickup,
  uploadDonationImage,
} from '../controllers/donation.controller.js';
import { protect } from '../middlewares/auth.middleware.js';
import { allowRoles } from '../middlewares/role.middleware.js';

const router = express.Router();

router.get('/feed', getDonationFeed);

router.post(
  '/offers',
  protect,
  allowRoles('volunteer'),
  (req, res, next) => {
    uploadDonationImage(req, res, (err) => {
      if (err) return res.status(400).json({ success: false, message: err.message });
      next();
    });
  },
  createDonationOffer
);
router.get('/volunteer', protect, allowRoles('volunteer'), getMyDonationOffers);
router.patch('/requests/:id/approve', protect, allowRoles('volunteer'), approveDonationRequest);
router.patch('/requests/:id/decline', protect, allowRoles('volunteer'), declineDonationRequest);

router.post(
  '/needs',
  protect,
  allowRoles('ngo'),
  (req, res, next) => {
    uploadDonationImage(req, res, (err) => {
      if (err) return res.status(400).json({ success: false, message: err.message });
      next();
    });
  },
  createDonationNeed
);
router.get('/ngo', protect, allowRoles('ngo'), getMyNGODonations);
router.post('/offers/:offerId/request', protect, allowRoles('ngo'), requestDonationOffer);
router.patch('/requests/:id/schedule-pickup', protect, allowRoles('ngo'), scheduleDonationPickup);

export default router;