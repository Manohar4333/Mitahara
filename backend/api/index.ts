
import type { VercelRequest, VercelResponse } from '@vercel/node';
import mongoose from 'mongoose';

import { createApp } from '../src/app.js';
import { connectDB } from '../src/config/db.js';

const app = createApp();

let dbConnection: Promise<void> | null = null;

const ensureDBConnection = async (): Promise<void> => {
  if (mongoose.connection.readyState === 1) {
    return;
  }

  if (!dbConnection) {
    dbConnection = connectDB().catch((error) => {
      dbConnection = null;
      throw error;
    });
  }

  await dbConnection;
};

export default async function handler(
  req: VercelRequest,
  res: VercelResponse
) {
  try {
    await ensureDBConnection();

    return app(req, res);
  } catch (error) {
    console.error('MITAHARA API Error:', error);

    return res.status(503).json({
      success: false,
      message: 'Database connection failed',
    });
  }
}
