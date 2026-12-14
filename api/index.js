// path.js
import mongoose from 'mongoose';
import { OAuth2Client } from 'google-auth-library';

import { createApp } from '../server/app.js';
import User from '../server/User.js';

const {
  MONGODB_URI,
  JWT_SECRET,
  VITE_GOOGLE_CLIENT_ID,
} = process.env;

// ======================================
// MONGODB CONNECTION
// ======================================

let connectionPromise = null;

async function connectDB() {
  if (mongoose.connection.readyState === 1) {
    return;
  }

  if (!MONGODB_URI) {
    throw new Error('MONGODB_URI belum diatur');
  }

  if (!connectionPromise) {
    connectionPromise = mongoose.connect(MONGODB_URI)
      .then(() => {
        console.log('MongoDB berhasil terhubung');
      })
      .catch((err) => {
        connectionPromise = null;
        console.error('MongoDB connection error:', err);
        throw err;
      });
  }

  await connectionPromise;
}

// ======================================
// GOOGLE OAUTH
// ======================================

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

// ======================================
// EXPRESS APP
// ======================================

const app = createApp({
  User,
  jwtSecret: JWT_SECRET,
  verifyGoogle,
  isProd: true,
});

// ======================================
// VERCEL SERVERLESS HANDLER
// ======================================

export default async function handler(req, res) {
  console.log(
    '[VERCEL API]',
    req.method,
    req.url
  );

  try {
    // Periksa environment variables
    if (!MONGODB_URI || !JWT_SECRET) {
      console.error('Missing environment variables');

      return res.status(500).json({
        success: false,
        error: 'MONGODB_URI atau JWT_SECRET belum diatur',
      });
    }

    // Pastikan koneksi database aktif
    await connectDB();

    // ==================================
    // NORMALISASI URL
    // ==================================

    const originalUrl = req.url || '/';

    if (!originalUrl.startsWith('/api/')) {
      req.url = `/api${originalUrl.startsWith('/')
        ? originalUrl
        : `/${originalUrl}`}`;
    }

    console.log(
      '[EXPRESS REQUEST]',
      req.method,
      req.url
    );

    // ==================================
    // TERUSKAN KE EXPRESS
    // ==================================

    return app(req, res);

  } catch (err) {
    console.error('[VERCEL API ERROR]', err);

    if (res.headersSent) {
      return;
    }

    return res.status(500).json({
      success: false,
      error: 'Terjadi kesalahan di server',
      message: process.env.NODE_ENV === 'development'
        ? err.message
        : undefined,
    });
  }
}
