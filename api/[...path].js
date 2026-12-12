// api/[...path].js

import mongoose from 'mongoose';
import { OAuth2Client } from 'google-auth-library';

import { createApp } from '../server/app.js';
import User from '../server/User.js';

const {
  MONGODB_URI,
  JWT_SECRET,
  VITE_GOOGLE_CLIENT_ID,
} = process.env;

// Koneksi MongoDB digunakan kembali selama instance Function masih hidup.
let connectionPromise;

async function connectDB() {
  if (mongoose.connection.readyState === 1) {
    return;
  }

  if (!connectionPromise) {
    connectionPromise = mongoose.connect(MONGODB_URI).catch((err) => {
      connectionPromise = null;
      throw err;
    });
  }

  await connectionPromise;
}

const google = new OAuth2Client(VITE_GOOGLE_CLIENT_ID);

async function verifyGoogle(idToken) {
  if (!VITE_GOOGLE_CLIENT_ID) {
    throw new Error('VITE_GOOGLE_CLIENT_ID belum diisi');
  }

  const ticket = await google.verifyIdToken({
    idToken,
    audience: VITE_GOOGLE_CLIENT_ID,
  });

  return ticket.getPayload();
}

// Buat Express app satu kali per instance Function.
const app = createApp({
  User,
  jwtSecret: JWT_SECRET,
  verifyGoogle,
  isProd: true,
});

// Semua request /api/* diteruskan ke Express.
export default async function handler(req, res) {
  try {
    if (!MONGODB_URI || !JWT_SECRET) {
      return res.status(500).json({
        error: 'MONGODB_URI atau JWT_SECRET belum dikonfigurasi',
      });
    }

    await connectDB();

    return app(req, res);
  } catch (err) {
    console.error('Vercel API error:', err);

    return res.status(500).json({
      error: 'Terjadi kesalahan di server',
    });
  }
}