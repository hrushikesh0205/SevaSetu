import express from 'express';
import {
  getProfile,
  updateProfile,
  updateNGOProfile,
  updateProfilePhoto,
  uploadProfileImage,
} from '../controllers/user.controller.js';
import { protect } from '../middlewares/auth.middleware.js';
import { allowRoles } from '../middlewares/role.middleware.js';

const router = express.Router();

router.use(protect);

router.get('/profile', getProfile);

router.put(
  '/profile',
  allowRoles('volunteer'),
  updateProfile
);

router.put(
  '/profile/ngo',
  allowRoles('ngo'),
  updateNGOProfile
);

router.post(
  '/profile/photo',
  allowRoles('volunteer', 'ngo'),
  (req, res, next) => {
    uploadProfileImage(req, res, (err) => {
      if (err) {
        return res.status(400).json({ success: false, message: err.message || 'Upload failed' });
      }
      next();
    });
  },
  updateProfilePhoto
);

export default router;
