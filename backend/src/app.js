import express from 'express';
import cors from 'cors';

import authRoutes from './routes/auth.routes.js';
import userRoutes from './routes/user.routes.js';
import eventRoutes from './routes/event.routes.js';
import volunteerRoutes from './routes/volunteer.routes.js';
import ngoRoutes from './routes/ngo.routes.js';
import coordinatorRoutes from './routes/coordinator.routes.js';
import adminRoutes from './routes/admin.routes.js';
import donationRoutes from './routes/donation.routes.js';
import statsRoutes from './routes/stats.routes.js';
import registrationRoutes from './routes/registration.routes.js';
import notificationRoutes from './modules/notifications/notification.routes.js';
import chatbotRoutes from './modules/chatbot/chatbot.routes.js';
import certificateRoutes from './routes/certificate.routes.js';
import { errorHandler } from './middlewares/error.middleware.js';

const app = express();


app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/volunteer', volunteerRoutes);
app.use('/api/ngo', ngoRoutes);
app.use('/api/coordinator', coordinatorRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/donations', donationRoutes);
app.use('/api/stats', statsRoutes);
app.use('/api/registrations', registrationRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/chatbot', chatbotRoutes);
app.use('/api/certificates', certificateRoutes);

app.use(errorHandler);

export default app;