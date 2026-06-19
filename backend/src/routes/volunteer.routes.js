import express from 'express';
import { getStats, getEvents, getCertificates, downloadCertificate } from '../controllers/volunteer.controller.js';
import { getVolunteerTasks, submitTask, uploadTaskProof } from '../controllers/task.controller.js';
import { protect } from '../middlewares/auth.middleware.js';
import { allowRoles } from '../middlewares/role.middleware.js';

const router = express.Router();

router.use(protect, allowRoles('volunteer'));

router.get('/stats', getStats);
router.get('/events', getEvents);
router.get('/certificates', getCertificates);
router.get('/certificates/:certificateId/download', downloadCertificate);
router.get('/tasks', getVolunteerTasks);
router.post('/tasks/:taskId/submit', (req, res, next) => {
	uploadTaskProof(req, res, (err) => {
		if (err) {
			return res.status(400).json({ success: false, message: err.message || 'Proof upload failed' });
		}
		next();
	});
}, submitTask);

export default router;
