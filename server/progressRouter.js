import { Router } from 'express';
import jwt from 'jsonwebtoken';

const KEY = /^[\w-]{1,60}$/;
const FREE_PACK_MS = 6 * 60 * 60 * 1000; // 1 pack gratis tiap 6 jam
const num = (v) => (Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);
const ids = (v, max) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string' && KEY.test(x)).slice(0, max) : []);
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);

// hanya field yang dikenal dan bertipe benar yang disimpan
function clean(p) {
  if (!isObj(p) || !isObj(p.collection) || !Array.isArray(p.decks)) return null;
  const collection = {};
  for (const [id, n] of Object.entries(p.collection)) {
    if (KEY.test(id)) collection[id] = num(n);
  }
  const decks = p.decks.filter(isObj).slice(0, 50).map((d) => ({
    id: String(d.id).slice(0, 40),
    name: String(d.name ?? '').slice(0, 24),
    cards: ids(d.cards, 100),
    pendants: ids(d.pendants ?? (d.pendant ? [d.pendant] : []), 10),
  }));
  const s = isObj(p.stats) ? p.stats : {};
  return {
    started: p.started === true,
    gold: num(p.gold),
    xp: num(p.xp),       // akun baru / data lama tanpa xp => 0
    level: num(p.level), // akun baru / data lama tanpa level => 0
    collection,
    decks,
    activeDeck: typeof p.activeDeck === 'string' ? p.activeDeck.slice(0, 40) : null,
    grantedNew: p.grantedNew === true,
    stats: { wins: num(s.wins), losses: num(s.losses), streak: num(s.streak), best: num(s.best) },
    packsOpened: num(p.packsOpened),
  };
}

export function createProgressRouter({ User, jwtSecret }) {
  const router = Router();

  router.use((req, res, next) => {
    try {
      req.userId = jwt.verify(req.cookies.token || '', jwtSecret).sub;
    } catch {
      return res.status(401).json({ error: 'Belum login' });
    }
    return next();
  });

  router.get('/', async (req, res) => {
    const user = await User.findById(req.userId).select('+progress');
    if (!user) return res.status(401).json({ error: 'Belum login' });
    return res.json({ progress: user.progress ?? null, rev: user.progressRev || 0 });
  });

  router.put('/', async (req, res) => {
    const { userId, rev } = req.body ?? {};
    // cegah progres akun A menimpa akun B (misalnya ganti akun di tab lain)
    if (userId !== req.userId) return res.status(403).json({ error: 'Akun sudah berganti' });
    const progress = clean(req.body.progress);
    if (!progress || !Number.isInteger(rev) || rev < 0) return res.status(400).json({ error: 'Data progres tidak valid' });

    // simpan hanya jika belum diubah perangkat lain sejak terakhir dibaca
    const result = await User.updateOne(
      { _id: req.userId, progressRev: rev === 0 ? { $in: [0, null] } : rev },
      { $set: { progress, progressRev: rev + 1 } },
    );
    if (!result.matchedCount) return res.status(409).json({ error: 'Progres lebih baru ada di server' });
    return res.json({ rev: rev + 1 });
  });

  // ---- Pack Gratis: 1x tiap 6 jam, waktu dihitung server ----
  // nextAt = 0 artinya sudah bisa diklaim. `now` dikirim supaya klien bisa menghitung selisih jamnya.
  router.get('/free-pack', async (req, res) => {
    const user = await User.findById(req.userId).select('freePackAt');
    if (!user) return res.status(401).json({ error: 'Belum login' });
    const now = Date.now();
    const next = user.freePackAt ? user.freePackAt.getTime() + FREE_PACK_MS : 0;
    return res.json({ now, nextAt: next > now ? next : 0 });
  });

  router.post('/free-pack', async (req, res) => {
    const now = Date.now();
    // satu operasi atomik: hanya berhasil jika belum pernah klaim atau sudah lewat 6 jam
    const result = await User.updateOne(
      { _id: req.userId, $or: [{ freePackAt: null }, { freePackAt: { $lte: new Date(now - FREE_PACK_MS) } }] },
      { $set: { freePackAt: new Date(now) } },
    );
    if (!result.matchedCount) {
      const user = await User.findById(req.userId).select('freePackAt');
      if (!user) return res.status(401).json({ error: 'Belum login' });
      const next = user.freePackAt ? user.freePackAt.getTime() + FREE_PACK_MS : 0;
      return res.status(429).json({ error: 'Pack gratis belum tersedia', now, nextAt: next });
    }
    return res.json({ now, nextAt: now + FREE_PACK_MS });
  });

  return router;
}