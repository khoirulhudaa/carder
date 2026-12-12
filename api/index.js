
import mongoose from 'mongoose';
import { OAuth2Client } from 'google-auth-library';

import { createApp } from '../server/app.js';
import User from '../server/User.js';

const {
  MONGODB_URI,
  JWT_SECRET,
  VITE_GOOGLE_CLIENT_ID,
} = process.env;

const google = new OAuth2Client(VITE_GOOGLE_CLIENT_ID);

async function verifyGoogle(idToken) {
  if (!VITE_GOOGLE_CLIENT_ID) {
    throw new Error('Google Client ID belum diatur');
  }

  const ticket = await google.verifyIdToken({
    idToken,
    audience: VITE_GOOGLE_CLIENT_ID,
  });

  return ticket.getPayload();
}

// Cache koneksi MongoDB antar invocation
let connectionPromise;

async function connectDB() {
  if (mongoose.connection.readyState === 1) return;

  if (!connectionPromise) {
    connectionPromise = mongoose.connect(MONGODB_URI).catch((err) => {
      connectionPromise = null;
      throw err;
    });
  }

  await connectionPromise;
}

const app = createApp({
  User,
  jwtSecret: JWT_SECRET,
  verifyGoogle,
  isProd: true,
});

export default async function handler(req, res) {
  try {
    if (!MONGODB_URI || !JWT_SECRET) {
      throw new Error('Environment variables belum lengkap');
    }

    await connectDB();
    return app(req, res);
  } catch (err) {
    console.error('API error:', err);

    if (!res.headersSent) {
      return res.status(500).json({
        error: 'Terjadi kesalahan di server',
      });
    }
  }
}
