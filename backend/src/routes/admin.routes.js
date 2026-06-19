import express from 'express';
import {
  approveNGOApplication,
  getAdminDonations,
  getAdminEvents,
  getAdminOverview,
  getAdminUsers,
  getNGOApplications,
  rejectNGOApplication,
} from '../controllers/admin.controller.js';
import { protect } from '../middlewares/auth.middleware.js';
import { allowRoles } from '../middlewares/role.middleware.js';

const router = express.Router();

router.use(protect, allowRoles('admin'));

router.get('/overview', getAdminOverview);
router.get('/users', getAdminUsers);
router.get('/applications', getNGOApplications);
router.patch('/applications/:id/approve', approveNGOApplication);
router.patch('/applications/:id/reject', rejectNGOApplication);
router.get('/events', getAdminEvents);
router.get('/donations', getAdminDonations);

export default router;