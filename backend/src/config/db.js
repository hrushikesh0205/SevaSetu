import mongoose from 'mongoose';

const uri = process.env.MONGO_URI || process.env.MONGODB_URI;

if (!uri) {
  throw new Error('MONGO_URI or MONGODB_URI must be defined in .env');
}

export const connectDB = async () => {
  try {
    if (mongoose.connection.readyState >= 1) return;
    await mongoose.connect(uri);
    console.log('MongoDB connected');
  } catch (err) {
    console.error('MongoDB connection failed:', err.message);
    // In serverless (Vercel), avoid process.exit - throw instead
    if (process.env.VERCEL) {
      throw err;
    }
    process.exit(1);
  }
};
