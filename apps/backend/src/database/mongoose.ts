import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';

export const connectToDatabase = async (): Promise<void> => {
  mongoose.set('strictQuery', true);
  await mongoose.connect(env.MONGODB_URI);
  logger.info('connected to MongoDB');
};

export const disconnectFromDatabase = async (): Promise<void> => {
  await mongoose.disconnect();
  logger.info('disconnected from MongoDB');
};
