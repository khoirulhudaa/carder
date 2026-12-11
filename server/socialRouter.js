import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import jwt from 'jsonwebtoken';

const MAX_FOLLOWING = 500;
const OBJECT_ID = /^[a-f0-9]{24}$/;

// level dan jumlah menang hanya dibagikan ke sesama mutual
function statsOf(user) {
  const p = user.progress || {};
  const wins = p.stats?.wins || 0;
  const losses = p.stats?.losses || 0;
  const owned = Object.values(p.collection || {}).filter((n) => n > 0).length;
  return { wins, level: 1 + Math.floor((wins * 30 + losses * 10 + owned * 5) / 400) };
}

// data publik saja: email dan password tidak pernah ikut
function card(user, following, follower) {
  return {
    id: String(user._id),
    username: user.username,
    name: user.name,
    avatar: user.avatar || null,
    following,
    follower,
    stats: following && follower ? statsOf(user) : null,
  };
}

export function createSocialRouter({ User, Follow, jwtSecret }) {
  const router = Router();

  router.use(rateLimit({
    windowMs: 60 * 1000,
    limit: 120,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Terlalu cepat. Coba lagi sebentar.' },
  }));

  router.use((req, res, next) => {
    try {
      req.userId = jwt.verify(req.cookies.token || '', jwtSecret).sub;
    } catch {
      return res.status(401).json({ error: 'Belum login' });
    }
    return next();
  });

  // semua relasi saya: mengikuti, pengikut, mutual
  router.get('/', async (req, res) => {
    const me = req.userId;
    const [out, inc] = await Promise.all([
      Follow.find({ from: me }).sort({ createdAt: -1 }).limit(MAX_FOLLOWING).lean(),
      Follow.find({ to: me }).sort({ createdAt: -1 }).limit(MAX_FOLLOWING).lean(),
    ]);
    const following = new Set(out.map((f) => String(f.to)));
    const followers = new Set(inc.map((f) => String(f.from)));
    const all = [...new Set([...followers, ...following])];
    const users = await User.find({ _id: { $in: all } }).select('+progress');
    res.json({
      users: users
        .map((u) => card(u, following.has(String(u._id)), followers.has(String(u._id))))
        .sort((a, b) => a.username.localeCompare(b.username)),
    });
  });

  router.get('/search', async (req, res) => {
    // hanya huruf, angka, _ sehingga aman dipakai sebagai regex
    const q = String(req.query.q ?? '').toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 20);
    if (q.length < 2) return res.json({ users: [] });

    const found = await User.find({ username: { $regex: `^${q}` }, _id: { $ne: req.userId } })
      .select('+progress')
      .limit(20);
    const ids = found.map((u) => u._id);
    const [out, inc] = await Promise.all([
      Follow.find({ from: req.userId, to: { $in: ids } }).lean(),
      Follow.find({ to: req.userId, from: { $in: ids } }).lean(),
    ]);
    const following = new Set(out.map((f) => String(f.to)));
    const followers = new Set(inc.map((f) => String(f.from)));
    return res.json({ users: found.map((u) => card(u, following.has(String(u._id)), followers.has(String(u._id)))) });
  });

  router.post('/follow/:id', async (req, res) => {
    const from = req.userId;
    const to = req.params.id;
    if (!OBJECT_ID.test(to) || to === from) return res.status(400).json({ error: 'Pemain tidak valid' });
    if (!(await User.findById(to))) return res.status(404).json({ error: 'Pemain tidak ditemukan' });
    if ((await Follow.countDocuments({ from })) >= MAX_FOLLOWING) {
      return res.status(400).json({ error: `Batas mengikuti ${MAX_FOLLOWING} pemain` });
    }
    try {
      await Follow.updateOne({ from, to }, { $setOnInsert: { from, to } }, { upsert: true });
    } catch (err) {
      if (err.code !== 11000) throw err; // klik ganda: sudah mengikuti
    }
    return res.json({ ok: true });
  });

  router.delete('/follow/:id', async (req, res) => {
    if (!OBJECT_ID.test(req.params.id)) return res.status(400).json({ error: 'Pemain tidak valid' });
    await Follow.deleteOne({ from: req.userId, to: req.params.id });
    return res.json({ ok: true });
  });

  return router;
}