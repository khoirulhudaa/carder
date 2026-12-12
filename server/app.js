
import bcrypt from 'bcryptjs';
import cookieParser from 'cookie-parser';
import express from 'express';
import rateLimit from 'express-rate-limit';
import jwt from 'jsonwebtoken';

import FollowModel from './Follow.js';
import { createLeaderboardRouter } from './leaderboard.js';
import { createProgressRouter } from './progressRouter.js';
import { createSocialRouter } from './socialRouter.js';
import testRouter from './testRouter.js';

const COOKIE = 'token';
const WEEK = 7 * 24 * 60 * 60 * 1000;

const USERNAME_RE = /^[a-z0-9_]{3,20}$/;

// Data user yang boleh dikirim ke frontend
const publicUser = (u) => ({
  id: String(u._id),
  username: u.username,
  name: u.name,
  avatar: u.avatar || null,
});

// Hanya menerima string
const str = (v) => (
  typeof v === 'string' ? v : ''
);

export function createApp({
  User,
  Follow = FollowModel,
  jwtSecret,
  verifyGoogle,
  isProd = false,
}) {
  const app = express();

  // ======================================
  // CONFIGURATION
  // ======================================

  if (!jwtSecret) {
    throw new Error('JWT_SECRET belum diatur');
  }

  if (isProd) {
    app.set('trust proxy', 1);
  }

  app.use(express.json({
    limit: '200kb',
  }));

  app.use(cookieParser());

  // ======================================
  // COOKIE CONFIGURATION
  // ======================================

  const cookieOpts = {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd,
    path: '/',
  };

  // ======================================
  // CREATE SESSION
  // ======================================

  const startSession = (res, user, status = 200) => {
    const token = jwt.sign(
      { sub: String(user._id) },
      jwtSecret,
      { expiresIn: '7d' }
    );

    res.cookie(COOKIE, token, {
      ...cookieOpts,
      maxAge: WEEK,
    });

    return res.status(status).json({
      user: publicUser(user),
    });
  };

  // ======================================
  // RATE LIMIT
  // ======================================

  const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 30,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      error: 'Terlalu banyak percobaan. Coba lagi beberapa menit.',
    },
  });

  // ======================================
  // AUTH REGISTER
  // ======================================

  app.post('/api/auth/register', limiter, async (req, res, next) => {
    try {
      const username = str(req.body?.username)
        .trim()
        .toLowerCase();

      const password = str(req.body?.password);

      if (!USERNAME_RE.test(username)) {
        return res.status(400).json({
          error: 'Username 3-20 karakter: huruf, angka, atau _',
        });
      }

      if (
        password.length < 8 ||
        Buffer.byteLength(password) > 72
      ) {
        return res.status(400).json({
          error: 'Password 8-72 karakter',
        });
      }

      const existing = await User.findOne({ username });

      if (existing) {
        return res.status(409).json({
          error: 'Username sudah dipakai',
        });
      }

      const user = await User.create({
        username,
        name: username,
        passwordHash: await bcrypt.hash(password, 12),
      });

      return startSession(res, user, 201);

    } catch (err) {
      if (err.code === 11000) {
        return res.status(409).json({
          error: 'Username sudah dipakai',
        });
      }

      return next(err);
    }
  });

  // ======================================
  // AUTH LOGIN
  // ======================================

  app.post('/api/auth/login', limiter, async (req, res, next) => {
    try {
      const username = str(req.body?.username)
        .trim()
        .toLowerCase();

      const password = str(req.body?.password);

      const user = username
        ? await User.findOne({ username }).select('+passwordHash')
        : null;

      const ok = !!user?.passwordHash &&
        await bcrypt.compare(password, user.passwordHash);

      if (!ok) {
        return res.status(401).json({
          error: 'Username atau password salah',
        });
      }

      return startSession(res, user);

    } catch (err) {
      return next(err);
    }
  });

  // ======================================
  // GOOGLE AUTH
  // ======================================

  app.post('/api/auth/google', limiter, async (req, res, next) => {
    try {
      if (typeof verifyGoogle !== 'function') {
        return res.status(500).json({
          error: 'Google OAuth belum dikonfigurasi',
        });
      }

      let profile;

      try {
        profile = await verifyGoogle(
          str(req.body?.credential)
        );
      } catch (err) {
        console.error('Verifikasi Google gagal:', err.message);

        return res.status(401).json({
          error: 'Login Google gagal',
        });
      }

      if (!profile?.sub) {
        return res.status(401).json({
          error: 'Profil Google tidak valid',
        });
      }

      let user = await User.findOne({
        googleId: profile.sub,
      });

      if (!user) {
        const base = (
          profile.email?.split('@')[0] || 'pemain'
        )
          .toLowerCase()
          .replace(/[^a-z0-9_]/g, '')
          .slice(0, 14) || 'pemain';

        let username = base.length >= 3
          ? base
          : `${base}_user`;

        let attempts = 0;

        while (await User.findOne({ username })) {
          username = `${base.slice(0, 14)}_${Math.floor(
            1000 + Math.random() * 9000
          )}`;

          attempts++;

          if (attempts > 20) {
            throw new Error('Gagal membuat username Google');
          }
        }

        user = await User.create({
          username,
          name: profile.name || username,
          googleId: profile.sub,
          email: profile.email,
          avatar: profile.picture,
        });
      }

      return startSession(res, user);

    } catch (err) {
      if (err.code === 11000) {
        return res.status(409).json({
          error: 'Akun sudah terdaftar',
        });
      }

      return next(err);
    }
  });

  // ======================================
  // AUTH ME
  // ======================================

  app.get('/api/auth/me', async (req, res, next) => {
    try {
      let payload;

      try {
        payload = jwt.verify(
          req.cookies[COOKIE] || '',
          jwtSecret
        );
      } catch {
        return res.status(401).json({
          error: 'Belum login',
        });
      }

      const user = await User.findById(payload.sub);

      if (!user) {
        return res.status(401).json({
          error: 'Belum login',
        });
      }

      return res.json({
        user: publicUser(user),
      });

    } catch (err) {
      return next(err);
    }
  });

  // ======================================
  // AUTH LOGOUT
  // ======================================

  app.post('/api/auth/logout', (req, res) => {
    res.clearCookie(COOKIE, cookieOpts);

    return res.json({
      ok: true,
    });
  });

  // ======================================
  // PROGRESS ROUTER
  // ======================================

  app.use(
    '/api/progress',
    createProgressRouter({
      User,
      jwtSecret,
    })
  );

  // ======================================
  // LEADERBOARD ROUTER
  // ======================================

  app.use(
    '/api/leaderboard',
    createLeaderboardRouter({
      User,
      jwtSecret,
    })
  );

  // ======================================
  // SOCIAL ROUTER
  // ======================================

  app.use(
    '/api/social',
    createSocialRouter({
      User,
      Follow,
      jwtSecret,
    })
  );

  // ======================================
  // TEST ROUTER (DEVELOPMENT ONLY)
  // ======================================

  if (!isProd) {
    app.use('/api/test', testRouter);
  }

  // ======================================
  // 404 HANDLER
  // HARUS SETELAH SEMUA ROUTER
  // ======================================

  app.use('/api', (req, res) => {
    return res.status(404).json({
      success: false,
      error: 'Endpoint tidak ditemukan',
      path: req.originalUrl,
      method: req.method,
    });
  });

  // ======================================
  // GLOBAL ERROR HANDLER
  // HARUS PALING AKHIR
  // ======================================

  app.use((err, req, res, next) => {
    console.error('[EXPRESS ERROR]', err);

    if (res.headersSent) {
      return next(err);
    }

    return res.status(err.status || 500).json({
      success: false,
      error: 'Terjadi kesalahan di server',
    });
  });

  return app;
}
