import express from 'express';
import {
  getEvents,
  getEventVolunteers,
  getAttendanceCode,
  getVolunteerProfile,
  getVolunteerRecommendations,
  getLiveMapData,
} from '../controllers/coordinator.controller.js';
import {
  assignTask,
  getCoordinatorTasks,
  reviewTask,
} from '../controllers/task.controller.js';
import {
  submitReport,
  getReportByEvent,
  sendReportToAdmin,
  getEventStats,
} from '../controllers/report.controller.js';
import { protect } from '../middlewares/auth.middleware.js';
import { allowRoles } from '../middlewares/role.middleware.js';

const router = express.Router();

router.use(protect, allowRoles('coordinator'));

router.get('/volunteer/:volunteerId', getVolunteerProfile);
router.get('/events/:eventId/volunteers', getEventVolunteers);
router.get('/events/:eventId/recommendations', getVolunteerRecommendations);
router.get('/events/:eventId/attendance-code', getAttendanceCode);
router.get('/events/:eventId/live-map', getLiveMapData);
router.get('/events/:eventId/stats', getEventStats);
router.get('/events/:eventId/report', getReportByEvent);
router.post('/events/:eventId/report', submitReport);
router.put('/events/:eventId/report/send', sendReportToAdmin);
router.get('/tasks', getCoordinatorTasks);
router.get('/events/:eventId/tasks', getCoordinatorTasks);
router.post('/events/:eventId/tasks', assignTask);
router.patch('/tasks/:taskId/review', reviewTask);
router.get('/events', getEvents);

export default router;
