/**
 * Vercel serverless catch-all for /api/* routes.
 * Routes all API requests to the Express backend.
 */
import app from '../src/app.js';
import { connectDB } from '../src/config/db.js';

// Connect to MongoDB on cold start (cached for subsequent invocations)
connectDB().catch((err) => console.error('MongoDB:', err.message));

export default app;
