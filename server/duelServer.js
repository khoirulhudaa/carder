// server/duelServer.js
// Duel PvP real-time lewat Socket.IO. Server memegang state & menjalankan engine,
// klien hanya mengirim aksi. Fitur: antrean cari lawan, room privat pakai kode,
// timer giliran, reconnect (grace period), dan kalah otomatis kalau AFK / tidak kembali.
import { randomInt, randomUUID } from 'node:crypto';
import { parse as parseCookie } from 'cookie';
import jwt from 'jsonwebtoken';
import { Server } from 'socket.io';
import { CARDS } from '../src/data/cards.js';
import { PENDANT_MAP } from '../src/data/pendants.js';
import { BENCH } from '../src/engine/constants.js';
import { createGame, reduce } from '../src/engine/engine.js';
import { MAX_PENDANTS } from '../src/engine/pendant.js';
import { flipSide, viewFor } from './duelView.js';

const TURN_MS = 90_000;       // waktu satu giliran
const PICK_MS = 30_000;       // waktu memilih Boon / Active pengganti
const GRACE_MS = 60_000;      // waktu tunggu kalau koneksi pemain putus
const END_LINGER_MS = 30_000; // match yang selesai disimpan sebentar (untuk reconnect lihat hasil)
const AFK_LIMIT = 3;          // kehabisan waktu giliran 3x berturut-turut = kalah
const DECK_MIN = 10;          // sesuaikan dengan aturan deck game-mu
const DECK_MAX = 60;
const CODE_ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const SEATS = ['player', 'enemy'];
const PLAY_ACTIONS = new Set(['PLAY', 'ATTACK', 'SKILL', 'ATTACH', 'ABILITY', 'TOGGLE', 'SWAP', 'EVOLVE', 'ULTIMATE', 'END_TURN']);
const ACTION_KEYS = ['uid', 'slot', 'target', 'pos', 'a', 'b', 'from', 'to', 'id'];

class UserError extends Error {}

// hanya salin field yang dikenal, dan side selalu diisi server (bukan dari klien)
function cleanAction(raw, seat) {
  if (!raw || typeof raw !== 'object' || typeof raw.type !== 'string') return null;
  const a = { type: raw.type, side: seat };
  for (const k of ACTION_KEYS) {
    const v = raw[k];
    if (typeof v === 'number' && Number.isInteger(v)) a[k] = v;
    else if (typeof v === 'string' && v.length <= 64) a[k] = v;
  }
  return a;
}

// siapa yang sedang ditunggu
function pendingOf(s) {
  if (s.winner) return null;
  if (s.boonOffer) return { kind: 'boon', side: s.boonOffer.side || 'player' };
  if (s.promote) return { kind: 'promote', side: s.promote };
  return { kind: 'turn', side: s.active };
}

function allowed(s, seat, a) {
  if (s.winner) return false;
  if (a.type === 'CONCEDE') return true;
  if (s.boonOffer) return a.type === 'BOON' && (s.boonOffer.side || 'player') === seat;
  if (s.promote) return a.type === 'PROMOTE' && s.promote === seat;
  return s.active === seat && PLAY_ACTIONS.has(a.type);
}

// deck dari klien dicek terhadap koleksi yang tersimpan di server
async function loadLoadout(User, userId, data) {
  const deck = Array.isArray(data?.deck) ? data.deck.filter((x) => typeof x === 'string') : [];
  if (deck.length < DECK_MIN || deck.length > DECK_MAX) {
    throw new UserError(`Deck harus berisi ${DECK_MIN}-${DECK_MAX} kartu`);
  }
  const user = await User.findById(userId).select('+progress');
  const owned = user?.progress?.collection;
  if (!owned) throw new UserError('Progres belum tersimpan di server. Coba lagi sebentar.');
  const count = {};
  for (const id of deck) {
    const c = CARDS[id];
    if (!c || c.token || c.bonus) throw new UserError('Deck berisi kartu yang tidak valid');
    count[id] = (count[id] || 0) + 1;
    if (count[id] > (owned[id] || 0)) throw new UserError(`Kamu tidak punya cukup kartu ${c.name}`);
  }
  const raw = Array.isArray(data?.pendants) ? data.pendants : [];
  const pendants = [...new Set(raw.filter((id) => typeof id === 'string' && PENDANT_MAP[id]))].slice(0, MAX_PENDANTS);
  return { deck, pendants };
}

export function attachDuelServer(httpServer, { User, jwtSecret }) {
  const io = new Server(httpServer, { serveClient: false });

  const queue = [];         // [{ userId, name, socketId, loadout }]
  const rooms = new Map();  // kode -> entry tuan rumah
  const matches = new Map();
  const byUser = new Map(); // userId -> matchId

  const userRoom = (uid) => `u:${uid}`;
  const isOnline = (uid) => (io.sockets.adapter.rooms.get(userRoom(uid))?.size || 0) > 0;
  const matchOf = (uid) => matches.get(byUser.get(uid));
  const seatOf = (m, uid) => SEATS.find((s) => m.seats[s] === uid) || null;
  const otherOf = (m, seat) => m.seats[flipSide(seat)];

  function ensureFree(uid) {
    const m = matchOf(uid);
    if (m && !m.ended) throw new UserError('Kamu masih punya duel yang sedang berjalan');
  }

  function leaveLobby(uid, socketId) {
    for (let i = queue.length - 1; i >= 0; i--) {
      if (queue[i].userId === uid && (!socketId || queue[i].socketId === socketId)) queue.splice(i, 1);
    }
    for (const [code, e] of rooms) {
      if (e.userId === uid && (!socketId || e.socketId === socketId)) rooms.delete(code);
    }
  }

  function payload(m, seat, action = null) {
    const p = pendingOf(m.state);
    return {
      matchId: m.id,
      state: viewFor(m.state, seat),
      action: action && { ...action, side: action.side === seat ? 'player' : 'enemy' },
      timeLeft: m.deadline ? Math.max(0, m.deadline - Date.now()) : 0,
      waitingFor: p && { kind: p.kind, side: p.side === seat ? 'player' : 'enemy' },
      opponentOnline: isOnline(otherOf(m, seat)),
    };
  }

  const broadcast = (m, event, action) => {
    SEATS.forEach((seat) => io.to(userRoom(m.seats[seat])).emit(event, payload(m, seat, action)));
  };

  // pasang timer hanya saat "yang ditunggu" berubah, supaya tidak bisa diulur dengan aksi kecil
  function arm(m) {
    const s = m.state;
    const p = pendingOf(s);
    if (!p) return;
    const key = `${p.kind}:${p.side}:${s.turn}:${s.boonOffer?.seq ?? ''}`;
    if (key === m.key) return;
    m.key = key;
    const now = Date.now();
    let deadline = now + (p.kind === 'turn' ? TURN_MS : PICK_MS);
    if (p.kind === 'turn') {
      const turnKey = `${p.side}:${s.turn}`;
      // kembali ke giliran yang sama setelah memilih Boon/Active: sisa waktu lanjut
      if (m.turnKey === turnKey) deadline = Math.max(m.turnDeadline, now + 15_000);
      m.turnKey = turnKey;
      m.turnDeadline = deadline;
    }
    m.deadline = deadline;
    clearTimeout(m.timer);
    m.timer = setTimeout(() => onTimeout(m), deadline - now);
  }

  function onTimeout(m) {
    if (m.ended) return;
    const s = m.state;
    const p = pendingOf(s);
    if (!p) return;
    let a;
    if (p.kind === 'boon') {
      const o = s.boonOffer.options;
      a = { type: 'BOON', side: p.side, id: o[randomInt(o.length)] };
    } else if (p.kind === 'promote') {
      a = { type: 'PROMOTE', side: p.side, slot: BENCH.find((i) => s.players[p.side].monsters[i]) };
    } else {
      m.afk[p.side] += 1;
      a = { type: m.afk[p.side] >= AFK_LIMIT ? 'CONCEDE' : 'END_TURN', side: p.side };
    }
    m.key = null;
    apply(m, a);
  }

  function finish(m) {
    m.ended = true;
    m.deadline = 0;
    clearTimeout(m.timer);
    Object.values(m.grace).forEach(clearTimeout);
    setTimeout(() => {
      matches.delete(m.id);
      SEATS.forEach((seat) => {
        if (byUser.get(m.seats[seat]) === m.id) byUser.delete(m.seats[seat]);
      });
    }, END_LINGER_MS);
  }

  function apply(m, a) {
    if (m.ended) return;
    m.state = reduce(m.state, a);
    if (m.state.winner) finish(m);
    else arm(m);
    broadcast(m, 'duel:update', a);
  }

  function startMatch(a, b) {
    const [p, e] = randomInt(2) ? [a, b] : [b, a];
    const state = createGame({
      playerDeck: p.loadout.deck,
      enemyDeck: e.loadout.deck,
      playerName: p.name,
      enemyName: e.name,
      playerPendants: p.loadout.pendants,
      enemyPendants: e.loadout.pendants,
      pvp: true,
    });
    const m = {
      id: randomUUID(),
      seats: { player: p.userId, enemy: e.userId },
      state,
      timer: null, key: null, deadline: 0, turnKey: null, turnDeadline: 0,
      afk: { player: 0, enemy: 0 },
      grace: {},
      ended: false,
    };
    matches.set(m.id, m);
    byUser.set(p.userId, m.id);
    byUser.set(e.userId, m.id);
    leaveLobby(p.userId);
    leaveLobby(e.userId);
    arm(m);
    broadcast(m, 'duel:start', null);
  }

  // ---------- autentikasi: pakai cookie JWT yang sama dengan REST API ----------
  io.use(async (socket, next) => {
    try {
      const cookies = parseCookie(socket.handshake.headers.cookie || '');
      const { sub } = jwt.verify(cookies.token || '', jwtSecret);
      const user = await User.findById(sub);
      if (!user) throw new Error('no user');
      socket.data.user = { id: String(user._id), name: user.name };
      next();
    } catch {
      next(new Error('Belum login'));
    }
  });

  io.on('connection', (socket) => {
    const { id: uid, name } = socket.data.user;
    socket.join(userRoom(uid));

    // kembali ke duel yang masih berjalan (refresh / koneksi putus)
    const resume = matchOf(uid);
    if (resume && !resume.ended) {
      const seat = seatOf(resume, uid);
      clearTimeout(resume.grace[uid]);
      delete resume.grace[uid];
      socket.emit('duel:start', payload(resume, seat));
      io.to(userRoom(otherOf(resume, seat))).emit('duel:presence', { matchId: resume.id, online: true });
    }

    const handle = (fn) => async (data, ack) => {
      const reply = typeof ack === 'function' ? ack : () => {};
      try {
        reply({ ok: true, ...(await fn(data || {})) });
      } catch (err) {
        if (!(err instanceof UserError)) console.error('[duel]', err);
        reply({ ok: false, error: err instanceof UserError ? err.message : 'Terjadi kesalahan di server' });
      }
    };

    const entryFor = async (data) => {
      ensureFree(uid);
      const loadout = await loadLoadout(User, uid, data);
      ensureFree(uid); // cek ulang setelah await
      leaveLobby(uid);
      return { userId: uid, name, socketId: socket.id, loadout };
    };

    socket.on('mm:queue', handle(async (data) => {
      const entry = await entryFor(data);
      const i = queue.findIndex((q) => q.userId !== uid && isOnline(q.userId));
      if (i >= 0) {
        const [other] = queue.splice(i, 1);
        startMatch(other, entry);
        return { matched: true };
      }
      queue.push(entry);
      return { matched: false };
    }));

    socket.on('mm:host', handle(async (data) => {
      const entry = await entryFor(data);
      let code;
      do code = Array.from({ length: 5 }, () => CODE_ABC[randomInt(CODE_ABC.length)]).join('');
      while (rooms.has(code));
      rooms.set(code, entry);
      return { code };
    }));

    socket.on('mm:join', handle(async (data) => {
      const code = typeof data.code === 'string' ? data.code.trim().toUpperCase() : '';
      const host = rooms.get(code);
      if (!host || !isOnline(host.userId)) throw new UserError('Room tidak ditemukan');
      if (host.userId === uid) throw new UserError('Tidak bisa melawan diri sendiri');
      const entry = await entryFor(data);
      if (rooms.get(code) !== host) throw new UserError('Room sudah tidak tersedia');
      rooms.delete(code);
      startMatch(host, entry);
      return {};
    }));

    socket.on('mm:cancel', handle(async () => { leaveLobby(uid); return {}; }));

    // batas sederhana supaya klien tidak bisa membanjiri server dengan aksi
    let bucket = { t: Date.now(), n: 0 };
    socket.on('duel:action', (data) => {
      const now = Date.now();
      if (now - bucket.t > 5000) bucket = { t: now, n: 0 };
      if (++bucket.n > 40) return;
      const m = matchOf(uid);
      if (!m || m.ended) return;
      const seat = seatOf(m, uid);
      const a = cleanAction(data?.action, seat);
      if (!a || !allowed(m.state, seat, a)) {
        socket.emit('duel:sync', payload(m, seat));
        return;
      }
      m.afk[seat] = 0;
      apply(m, a);
    });

    socket.on('duel:resync', () => {
      const m = matchOf(uid);
      if (m) socket.emit('duel:sync', payload(m, seatOf(m, uid)));
    });

    socket.on('disconnect', () => {
      leaveLobby(uid, socket.id);
      const m = matchOf(uid);
      if (!m || m.ended || isOnline(uid)) return; // masih ada tab lain yang terhubung
      const seat = seatOf(m, uid);
      io.to(userRoom(otherOf(m, seat))).emit('duel:presence', { matchId: m.id, online: false, graceMs: GRACE_MS });
      clearTimeout(m.grace[uid]);
      m.grace[uid] = setTimeout(() => {
        delete m.grace[uid];
        if (!isOnline(uid)) apply(m, { type: 'CONCEDE', side: seat });
      }, GRACE_MS);
    });
  });

  return io;
}