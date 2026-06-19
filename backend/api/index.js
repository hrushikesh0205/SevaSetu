/**
 * Vercel serverless entry - all /api/* requests are rewritten here.
 * Express receives the original path (e.g. /api/stats) and routes correctly.
 */
// This file is the main entry point for the backend API when deployed on Vercel.
import app from '../src/app.js';
import { connectDB } from '../src/config/db.js';

connectDB().catch((err) => console.error('MongoDB:', err.message));

export default app;
