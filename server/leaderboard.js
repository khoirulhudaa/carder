// server/leaderboard.js
// Papan peringkat global:
//   1. Top 100 pemain dengan poin terbanyak per musim (1 musim = 3 bulan kalender: Q1..Q4).
//   2. Top 10 kartu dengan winrate tertinggi (musim ini atau semua waktu).
//
// Pasang di app.js:
//   import { createLeaderboardRouter } from './leaderboard.js';
//   app.use('/api/leaderboard', createLeaderboardRouter({ User, jwtSecret }));
//
// Duel online (PvP) dicatat server sendiri: panggil recordPvpDuel() dari duelServer.js
// saat pemenang sudah pasti (lihat contoh di bagian bawah file).
import express from 'express';
import { rateLimit } from 'express-rate-limit';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { CARDS } from '../src/data/cards.js';

const COOKIE = 'token';

// ---------------------------------------------------------------------
//  Aturan (ubah angkanya di sini)
// ---------------------------------------------------------------------
export const RULES = {
  tzOffsetHours: 7, // musim berganti tengah malam WIB
  topPlayers: 100,
  topCards: 10,
  minCardPlays: 20, // kartu baru masuk daftar winrate setelah dipakai sekian duel
  minDuelSeconds: 45, // duel vs komputer yang lebih singkat dari ini tidak dihitung
  aiWin: { mudah: 5, normal: 15, sulit: 30 }, // poin menang vs komputer; kalah = 0
  pvpWin: 40, // menang duel online
  pvpLoss: -10, // kalah duel online (poin tidak pernah di bawah 0)
};

// ---------------------------------------------------------------------
//  Musim: 3 bulan kalender (Jan-Mar, Apr-Jun, Jul-Sep, Okt-Des), waktu WIB
// ---------------------------------------------------------------------
export function seasonOf(date = new Date()) {
  const hour = 3600 * 1000;
  const local = new Date(date.getTime() + RULES.tzOffsetHours * hour);
  const year = local.getUTCFullYear();
  const q = Math.floor(local.getUTCMonth() / 3);
  return {
    key: `${year}-Q${q + 1}`,
    label: `Q${q + 1} ${year}`,
    start: new Date(Date.UTC(year, q * 3, 1) - RULES.tzOffsetHours * hour),
    end: new Date(Date.UTC(year, q * 3 + 3, 1) - RULES.tzOffsetHours * hour),
  };
}

// ---------------------------------------------------------------------
//  Model
// ---------------------------------------------------------------------
const { Schema } = mongoose;
const model = (name, schema) => mongoose.models[name] || mongoose.model(name, schema);

// skor satu pemain di satu musim
const scoreSchema = new Schema({
  season: { type: String, required: true },
  user: { type: Schema.Types.ObjectId, required: true },
  points: { type: Number, default: 0, min: 0 },
  wins: { type: Number, default: 0 },
  losses: { type: Number, default: 0 },
});
scoreSchema.index({ season: 1, user: 1 }, { unique: true });
scoreSchema.index({ season: 1, points: -1, wins: -1, losses: 1 });
export const SeasonScore = model('SeasonScore', scoreSchema);

// statistik satu kartu di satu musim: dipakai berapa duel, menang berapa
const cardSchema = new Schema({
  season: { type: String, required: true },
  cardId: { type: String, required: true },
  played: { type: Number, default: 0 },
  won: { type: Number, default: 0 },
});
cardSchema.index({ season: 1, cardId: 1 }, { unique: true });
export const CardStat = model('CardStat', cardSchema);

// tiket sekali pakai untuk duel vs komputer: dibuat saat duel mulai, dipakai saat selesai
const ticketSchema = new Schema({
  user: { type: Schema.Types.ObjectId, required: true },
  difficulty: { type: String, required: true },
  deck: [String],
  used: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
});
ticketSchema.index({ createdAt: 1 }, { expireAfterSeconds: 6 * 3600 });
ticketSchema.index({ user: 1, used: 1 });
export const DuelTicket = model('DuelTicket', ticketSchema);

// ---------------------------------------------------------------------
//  Pencatatan
// ---------------------------------------------------------------------
const oid = (id) => new mongoose.Types.ObjectId(String(id));

// tambah/kurangi poin (tidak pernah di bawah 0) dan catat menang/kalah dalam satu operasi atomik
async function addScore(userId, season, delta, won) {
  const filter = { season, user: oid(userId) };
  const update = [{
    $set: {
      points: { $max: [0, { $add: [{ $ifNull: ['$points', 0] }, delta] }] },
      wins: { $add: [{ $ifNull: ['$wins', 0] }, won ? 1 : 0] },
      losses: { $add: [{ $ifNull: ['$losses', 0] }, won ? 0 : 1] },
    },
  }];
  for (let attempt = 0; ; attempt++) {
    try {
      await SeasonScore.collection.updateOne(filter, update, { upsert: true });
      return;
    } catch (err) {
      // dua upsert bersamaan untuk dokumen baru: ulangi sekali
      if (err.code !== 11000 || attempt >= 1) throw err;
    }
  }
}

// hanya id kartu yang benar-benar ada; tiap kartu unik dihitung sekali
const cleanDeck = (deck) => [...new Set((Array.isArray(deck) ? deck : [])
  .filter((id) => typeof id === 'string' && Object.hasOwn(CARDS, id)))].slice(0, 60);

// tiap kartu unik di deck dihitung satu kali per duel
async function addCards(deck, won, season) {
  const ids = cleanDeck(deck);
  if (!ids.length) return;
  await CardStat.bulkWrite(ids.map((cardId) => ({
    updateOne: {
      filter: { season, cardId },
      update: { $inc: { played: 1, won: won ? 1 : 0 } },
      upsert: true,
    },
  })), { ordered: false });
}

/**
 * Catat duel online (PvP). Dipanggil server saat pemenang sudah pasti.
 * winnerId / loserId = _id User; deck = array id kartu yang dipakai tiap pemain.
 */
export async function recordPvpDuel({ winnerId, loserId, winnerDeck = [], loserDeck = [] }) {
  const { key } = seasonOf();
  await Promise.all([
    addScore(winnerId, key, RULES.pvpWin, true),
    addScore(loserId, key, RULES.pvpLoss, false),
    addCards(winnerDeck, true, key),
    addCards(loserDeck, false, key),
  ]);
}

// ---------------------------------------------------------------------
//  Router
// ---------------------------------------------------------------------
const str = (v) => (typeof v === 'string' ? v : '');

export function createLeaderboardRouter({ User, jwtSecret }) {
  const router = express.Router();

  const limiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 40,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Terlalu banyak permintaan. Coba lagi sebentar.' },
  });
  router.use(limiter);

  const auth = (req, res, next) => {
    try {
      req.userId = String(jwt.verify(req.cookies?.[COOKIE] || '', jwtSecret).sub);
      next();
    } catch {
      res.status(401).json({ error: 'Belum login' });
    }
  };

  // --- duel vs komputer: mulai -> tiket ---
  router.post('/start', auth, async (req, res) => {
    const difficulty = str(req.body?.difficulty);
    if (!(difficulty in RULES.aiWin)) return res.status(400).json({ error: 'Tingkat kesulitan tidak dikenal' });
    const deck = cleanDeck(req.body?.deck);
    if (!deck.length) return res.status(400).json({ error: 'Deck kosong' });
    // tiket yang belum terpakai dibatasi supaya koleksi tidak membengkak
    const open = await DuelTicket.find({ user: oid(req.userId), used: false }).sort({ createdAt: 1 }).select('_id');
    if (open.length >= 5) await DuelTicket.deleteMany({ _id: { $in: open.slice(0, open.length - 4).map((t) => t._id) } });
    const ticket = await DuelTicket.create({ user: oid(req.userId), difficulty, deck });
    res.status(201).json({ ticket: String(ticket._id) });
  });

  // --- duel vs komputer: selesai -> poin + statistik kartu ---
  router.post('/finish', auth, async (req, res) => {
    const id = str(req.body?.ticket);
    if (!mongoose.isValidObjectId(id)) return res.status(400).json({ error: 'Tiket tidak valid' });
    // findOneAndUpdate mengembalikan dokumen lama dan menandainya terpakai: satu tiket hanya sekali
    const t = await DuelTicket.findOneAndUpdate(
      { _id: id, user: oid(req.userId), used: false },
      { $set: { used: true } },
    );
    if (!t) return res.status(409).json({ error: 'Tiket tidak valid atau sudah dipakai' });
    const seconds = (Date.now() - t.createdAt.getTime()) / 1000;
    if (seconds < RULES.minDuelSeconds) return res.json({ counted: false, reason: 'Duel terlalu singkat' });

    const won = req.body?.won === true;
    const { key } = seasonOf();
    const delta = won ? RULES.aiWin[t.difficulty] || 0 : 0;
    await Promise.all([addScore(req.userId, key, delta, won), addCards(t.deck, won, key)]);
    res.json({ counted: true, delta, season: key });
  });

  // --- papan peringkat: ?scope=season|all untuk daftar kartu ---
  router.get('/', auth, async (req, res) => {
    const season = seasonOf();
    const scope = req.query.scope === 'all' ? 'all' : 'season';

    const top = await SeasonScore.find({ season: season.key, points: { $gt: 0 } })
      .sort({ points: -1, wins: -1, losses: 1 })
      .limit(RULES.topPlayers)
      .lean();
    const users = await User.find({ _id: { $in: top.map((r) => r.user) } }).select('name avatar').lean();
    const byId = new Map(users.map((u) => [String(u._id), u]));
    const players = top.map((r, i) => {
      const u = byId.get(String(r.user));
      return {
        rank: i + 1,
        id: String(r.user),
        name: u?.name || 'Pemain',
        avatar: u?.avatar || null,
        points: r.points,
        wins: r.wins,
        losses: r.losses,
      };
    });

    // peringkat milik sendiri (juga kalau di luar Top 100)
    let me = null;
    const mine = await SeasonScore.findOne({ season: season.key, user: oid(req.userId) }).lean();
    if (mine) {
      const better = mine.points > 0
        ? await SeasonScore.countDocuments({
          season: season.key,
          $or: [
            { points: { $gt: mine.points } },
            { points: mine.points, wins: { $gt: mine.wins } },
            { points: mine.points, wins: mine.wins, losses: { $lt: mine.losses } },
          ],
        })
        : null;
      me = {
        rank: better === null ? null : better + 1,
        points: mine.points, wins: mine.wins, losses: mine.losses,
      };
    }

    // winrate kartu; diambil lebih banyak dari 10 supaya klien bisa membuang id kartu yang tidak dikenal
    const cards = await CardStat.aggregate([
      { $match: scope === 'all' ? {} : { season: season.key } },
      { $group: { _id: '$cardId', played: { $sum: '$played' }, won: { $sum: '$won' } } },
      { $match: { played: { $gte: RULES.minCardPlays } } },
      { $addFields: { rate: { $divide: ['$won', '$played'] } } },
      { $sort: { rate: -1, played: -1, _id: 1 } },
      { $limit: RULES.topCards * 3 },
    ]);

    res.json({
      season: { key: season.key, label: season.label, start: season.start, end: season.end },
      rules: {
        aiWin: RULES.aiWin, pvpWin: RULES.pvpWin, pvpLoss: RULES.pvpLoss,
        topPlayers: RULES.topPlayers, topCards: RULES.topCards, minCardPlays: RULES.minCardPlays,
      },
      scope,
      players,
      me,
      cards: cards.map((c) => ({ id: c._id, played: c.played, won: c.won, rate: c.rate })),
    });
  });

  return router;
}

/* Contoh di duelServer.js, tepat saat pemenang ditetapkan:

import { recordPvpDuel } from './leaderboard.js';
...
recordPvpDuel({
  winnerId: winnerUserId, loserId: loserUserId,
  winnerDeck: winnerDeckIds, loserDeck: loserDeckIds,
}).catch((err) => console.error('Peringkat gagal dicatat:', err));
*/