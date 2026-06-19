import express from 'express';
import {
  getStats,
  getEvents,
  getRegistrations,
  createCoordinator,
  getCoordinators,
  deleteCoordinator,
} from '../controllers/ngo.controller.js';
import {
  downloadNgoEventReportPdf,
  downloadNgoEventVolunteersCsv,
  downloadEventImprovementReportPdf,
  generateEventImprovementReport,
  getAdminReportByEvent,
  getAdminReports,
  getSavedEventImprovementReport,
} from '../controllers/report.controller.js';
import { protect } from '../middlewares/auth.middleware.js';
import { allowRoles } from '../middlewares/role.middleware.js';

const router = express.Router();

router.use(protect, allowRoles('ngo'));

router.get('/stats', getStats);
router.get('/events', getEvents);
router.get('/registrations', getRegistrations);

router.get('/reports', getAdminReports);
router.get('/reports/events/:eventId/pdf', downloadNgoEventReportPdf);
router.get('/reports/events/:eventId/volunteers.csv', downloadNgoEventVolunteersCsv);
router.get('/reports/:eventId/improvement-analysis', getSavedEventImprovementReport);
router.post('/reports/:eventId/improvement-analysis', generateEventImprovementReport);
router.get('/reports/:eventId/improvement-analysis/pdf', downloadEventImprovementReportPdf);
router.get('/reports/:eventId', getAdminReportByEvent);

router.post('/coordinators', createCoordinator);
router.get('/coordinators', getCoordinators);
router.delete('/coordinators/:id', deleteCoordinator);

export default router;

