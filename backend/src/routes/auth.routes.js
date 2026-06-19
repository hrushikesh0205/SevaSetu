import express from 'express';
import { register, login, uploadNGOProof } from '../controllers/auth.controller.js';

const router = express.Router();

router.post('/register', (req, res, next) => {
	uploadNGOProof(req, res, (err) => {
		if (err) {
			return res.status(400).json({ success: false, message: err.message || 'NGO proof upload failed' });
		}
		return register(req, res, next);
	});
});
router.post('/login', login);

export default router;
