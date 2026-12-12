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

const publicUser = (u) => ({ id: String(u._id), username: u.username, name: u.name, avatar: u.avatar || null });

// hanya terima string, supaya objek seperti {"$ne": null} tidak pernah sampai ke query
const str = (v) => (typeof v === 'string' ? v : '');

export function createApp({ User, Follow = FollowModel, jwtSecret, verifyGoogle, isProd = false }) {
  const app = express();
  if (isProd) app.set('trust proxy', 1); // di belakang reverse proxy
  app.use(express.json({ limit: '200kb' }));
  app.use(cookieParser());

  const cookieOpts = { httpOnly: true, sameSite: 'lax', secure: isProd, path: '/' };

  const startSession = (res, user, status = 200) => {
    const token = jwt.sign({ sub: String(user._id) }, jwtSecret, { expiresIn: '7d' });
    res.cookie(COOKIE, token, { ...cookieOpts, maxAge: WEEK });
    res.status(status).json({ user: publicUser(user) });
  };

  const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 30,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Terlalu banyak percobaan. Coba lagi beberapa menit.' },
  });

  app.post('/api/auth/register', limiter, async (req, res) => {
    const username = str(req.body?.username).trim().toLowerCase();
    const password = str(req.body?.password);
    if (!USERNAME_RE.test(username)) {
      return res.status(400).json({ error: 'Username 3-20 karakter: huruf, angka, atau _' });
    }
    // bcrypt hanya membaca 72 byte pertama
    if (password.length < 8 || Buffer.byteLength(password) > 72) {
      return res.status(400).json({ error: 'Password 8-72 karakter' });
    }
    if (await User.findOne({ username })) {
      return res.status(409).json({ error: 'Username sudah dipakai' });
    }
    try {
      const user = await User.create({ username, name: username, passwordHash: await bcrypt.hash(password, 12) });
      return startSession(res, user, 201);
    } catch (err) {
      if (err.code === 11000) return res.status(409).json({ error: 'Username sudah dipakai' });
      throw err;
    }
  });

  app.post('/api/auth/login', limiter, async (req, res) => {
    const username = str(req.body?.username).trim().toLowerCase();
    const password = str(req.body?.password);
    const user = username ? await User.findOne({ username }).select('+passwordHash') : null;
    const ok = !!user?.passwordHash && (await bcrypt.compare(password, user.passwordHash));
    if (!ok) return res.status(401).json({ error: 'Username atau password salah' });
    return startSession(res, user);
  });

  app.post('/api/auth/google', limiter, async (req, res) => {
    let profile;
    try {
      profile = await verifyGoogle(str(req.body?.credential));
    } catch (err) {
      console.error('Verifikasi Google gagal:', err.message);
      return res.status(401).json({ error: 'Login Google gagal' });
    }

    let user = await User.findOne({ googleId: profile.sub });
    if (!user) {
      // username otomatis dari email; tambah angka acak kalau sudah dipakai
      const base = (profile.email?.split('@')[0] || 'pemain').toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 14) || 'pemain';
      let username = base.length >= 3 ? base : `${base}_user`;
      while (await User.findOne({ username })) username = `${base}_${Math.floor(1000 + Math.random() * 9000)}`;
      user = await User.create({
        username,
        name: profile.name || username,
        googleId: profile.sub,
        email: profile.email,
        avatar: profile.picture,
      });
    }
    return startSession(res, user);
  });

  app.get('/api/auth/me', async (req, res) => {
    let payload;
    try {
      payload = jwt.verify(req.cookies[COOKIE] || '', jwtSecret);
    } catch {
      return res.status(401).json({ error: 'Belum login' });
    }
    const user = await User.findById(payload.sub);
    if (!user) return res.status(401).json({ error: 'Belum login' });
    return res.json({ user: publicUser(user) });
  });

  app.post('/api/auth/logout', (req, res) => {
    res.clearCookie(COOKIE, cookieOpts);
    res.json({ ok: true });
  });

  app.use('/api/progress', createProgressRouter({ User, jwtSecret }));

app.use('/api/progress', createProgressRouter({ User, jwtSecret }));

app.use('/api/leaderboard', createLeaderboardRouter({ User, jwtSecret }));

app.use('/api/social', createSocialRouter({ User, Follow, jwtSecret }));

// Test hanya untuk development
if (!isProd) {
  app.use('/api/test', testRouter);
}

// 404 harus selalu paling bawah
app.use('/api', (req, res) =>
  res.status(404).json({ error: 'Endpoint tidak ditemukan' })
);

app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({
    error: 'Terjadi kesalahan di server'
  });
});

  if (!isProd) app.use('/api/test', testRouter);

  app.use((err, req, res, next) => {
    console.error(err);
    res.status(err.status || 500).json({ error: 'Terjadi kesalahan di server' });
  });

  return app;
}