import mongoose from 'mongoose';
import { env } from './env.js';

let cached = globalThis.__skillswapMongoose;
if (!cached) {
  cached = globalThis.__skillswapMongoose = { conn: null, promise: null };
}

export const connectDB = async () => {
  if (cached.conn && mongoose.connection.readyState === 1) {
    return cached.conn;
  }

  try {
    mongoose.set('strictQuery', true);
    if (!cached.promise) {
      cached.promise = mongoose.connect(env.mongodbUri).then((m) => m);
    }
    cached.conn = await cached.promise;
    if (!process.env.VERCEL) {
      console.log(`MongoDB connected: ${cached.conn.connection.host}/${cached.conn.connection.name}`);
    }
    return cached.conn;
  } catch (error) {
    cached.promise = null;
    console.error('MongoDB connection error:', error.message);
    if (process.env.VERCEL) {
      throw error;
    }
    process.exit(1);
  }
};
