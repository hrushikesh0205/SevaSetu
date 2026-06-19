import express from 'express';
import {
  createEvent,
  updateEvent,
  getEvents,
  getEventById,
  registerForEvent,
  markAttendance,
  markSelfAttendance,
  submitGeofenceSample,
  finalizeVolunteerAttendance,
  submitVolunteerFeedback,
  uploadFeedbackImages,
  patchEventCoordinates,
  upload,
} from '../controllers/event.controller.js';

import { protect, optionalAuth } from '../middlewares/auth.middleware.js';
import { allowRoles } from '../middlewares/role.middleware.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = express.Router();


// ✅ Reusable Upload Middleware
const handleUpload = (req, res, next) => {
  upload(req, res, (err) => {
    if (err) {
      return res.status(400).json({
        success: false,
        message: err.message || 'File upload error',
      });
    }
    next();
  });
};

// ✅ Reusable Feedback Upload Middleware
const handleFeedbackUpload = (req, res, next) => {
  uploadFeedbackImages(req, res, (err) => {
    if (err) {
      return res.status(400).json({
        success: false,
        message: err.message || 'Feedback upload error',
      });
    }
    next();
  });
};


// ===================== ROUTES =====================

// 🔹 Get all events (Public)
router.get('/', getEvents);

// 🔹 Create event (Only NGO)
router.post(
  '/',
  protect,
  allowRoles('ngo'),
  handleUpload,
  asyncHandler(createEvent)
);

// 🔹 Get single event (Public + optional auth)
router.get('/:id', optionalAuth, getEventById);

// 🔹 Update event (NGO + Coordinator)
router.put(
  '/:id',
  protect,
  allowRoles('ngo', 'coordinator'),
  handleUpload,
  asyncHandler(updateEvent)
);

// 🔹 Update only coordinates
router.patch(
  '/:id/coordinates',
  protect,
  allowRoles('ngo', 'coordinator'),
  asyncHandler(patchEventCoordinates)
);

// 🔹 Volunteer registers for event
router.post(
  '/:id/register',
  protect,
  allowRoles('volunteer'),
  asyncHandler(registerForEvent)
);

// 🔹 Coordinator marks attendance
router.put(
  '/:id/attendance',
  protect,
  allowRoles('coordinator'),
  asyncHandler(markAttendance)
);

// 🔹 Volunteer self attendance (Geo-based)
router.post(
  '/:id/self-attendance',
  protect,
  allowRoles('volunteer'),
  asyncHandler(markSelfAttendance)
);

// 🔹 Geo-fencing tracking
router.post(
  '/:id/geofence-sample',
  protect,
  allowRoles('volunteer'),
  asyncHandler(submitGeofenceSample)
);

// 🔹 Finalize attendance (Coordinator)
router.put(
  '/:id/finalize-attendance',
  protect,
  allowRoles('coordinator'),
  asyncHandler(finalizeVolunteerAttendance)
);

// 🔹 Submit feedback
router.post(
  '/:id/feedback',
  protect,
  allowRoles('volunteer'),
  handleFeedbackUpload,
  asyncHandler(submitVolunteerFeedback)
);

export default router;