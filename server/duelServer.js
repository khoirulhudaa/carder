// server/duelServer.js
// Duel PvP real-time lewat Socket.IO. Server memegang state & menjalankan engine,
// klien hanya mengirim aksi. Fitur: antrean cari lawan, room privat pakai kode,
// timer giliran, reconnect (grace period), kalah otomatis kalau AFK / tidak kembali,
// tantangan langsung ke teman (invite), dan pencatatan poin ke papan peringkat.
//
// Catatan: state disimpan di memori proses ini, jadi jalankan satu instance saja
// (atau pakai sticky session + adapter bila nanti perlu scale-out).
import { randomInt, randomUUID } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { Server } from 'socket.io';
import { CARDS } from '../src/data/cards.js';
import { PENDANT_MAP } from '../src/data/pendants.js';
import { BENCH } from '../src/engine/constants.js';
import { validateDeck } from '../src/engine/deck.js';
import { createGame, reduce } from '../src/engine/engine.js';
import { MAX_PENDANTS } from '../src/engine/pendant.js';
import { flipSide, viewFor } from './duelView.js';
import { RULES, recordPvpDuel } from './leaderboard.js';

// baca cookie dari header "a=1; token=xyz" tanpa library
function parseCookie(header) {
  const out = {};
  for (const part of header.split(';')) {
    const i = part.indexOf('=');
    if (i < 0) continue;
    const key = part.slice(0, i).trim();
    if (!key || key in out) continue;
    try {
      out[key] = decodeURIComponent(part.slice(i + 1).trim());
    } catch {
      out[key] = part.slice(i + 1).trim();
    }
  }
  return out;
}

const TURN_MS = 90_000;       // waktu satu giliran
const PICK_MS = 30_000;       // waktu memilih Boon / Active pengganti
const GRACE_MS = 60_000;      // waktu tunggu kalau koneksi pemain putus
const END_LINGER_MS = 30_000; // match yang selesai disimpan sebentar (untuk reconnect lihat hasil)
const AFK_LIMIT = 3;          // kehabisan waktu giliran 3x berturut-turut = kalah
const INVITE_MS = 30_000;     // tantangan ke teman hangus setelah 30 detik
const MAX_ENGINE_ERRORS = 3;  // engine error beruntun sebelum match dibatalkan
const CODE_ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const SEATS = ['player', 'enemy'];
const PLAY_ACTIONS = new Set(['PLAY', 'ATTACK', 'SKILL', 'ATTACH', 'ABILITY', 'TOGGLE', 'SWAP', 'EVOLVE', 'ULTIMATE', 'END_TURN']);
// aksi yang tidak dihitung "aktif": tidak mereset hitungan AFK
const IDLE_ACTIONS = new Set(['TOGGLE']);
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
  const deck = Array.isArray(data?.deck) ? data.deck.filter((x) => typeof x === 'string').slice(0, 200) : [];
  const user = await User.findById(userId).select('+progress');
  const owned = user?.progress?.collection;
  if (!owned) throw new UserError('Progres belum tersimpan di server. Coba lagi sebentar.');
  if (deck.some((id) => CARDS[id]?.bonus)) throw new UserError('Deck berisi kartu yang tidak valid');
  // aturan yang sama persis dengan DeckBuilder: jumlah kartu, batas salinan, dan koleksi
  const check = validateDeck(deck, owned);
  if (!check.ok) throw new UserError(`Deck tidak valid: ${check.errors[0]}`);
  const raw = Array.isArray(data?.pendants) ? data.pendants : [];
  const pendants = [...new Set(raw.filter((id) => typeof id === 'string' && PENDANT_MAP[id]))].slice(0, MAX_PENDANTS);
  return { deck, pendants };
}

/**
 * Opsi:
 *  - allowedOrigins : daftar origin yang boleh membuka socket (cegah cross-site WebSocket hijacking)
 *  - canInvite(fromId, toId) : hook opsional, mis. cek pertemanan lewat Follow; return false untuk menolak
 *  - record : pencatat hasil PvP (default recordPvpDuel; bisa diganti saat testing)
 */
export function attachDuelServer(httpServer, {
  User,
  jwtSecret,
  allowedOrigins = null,
  canInvite = async () => true,
  record = recordPvpDuel,
}) {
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
  const inMatch = (uid) => { const m = matchOf(uid); return !!m && !m.ended; };

  // ---------- tantangan langsung ----------
  const invites = new Map(); // id -> { id, from: entry, toId, timer }

  function dropInvite(id, reason) {
    const inv = invites.get(id);
    if (!inv) return;
    clearTimeout(inv.timer);
    invites.delete(id);
    if (reason) {
      const msg = { id, reason, fromId: inv.from.userId, toId: inv.toId };
      io.to(userRoom(inv.from.userId)).emit('invite:closed', msg);
      io.to(userRoom(inv.toId)).emit('invite:closed', msg);
    }
  }
  const dropInvitesOf = (uid, reason, onlyFrom = false) => {
    for (const inv of [...invites.values()]) {
      if (inv.from.userId === uid || (!onlyFrom && inv.toId === uid)) dropInvite(inv.id, reason);
    }
  };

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
    if (m.ended) return;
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
    // kalau engine gagal, pasang timer lagi supaya match tidak menggantung
    if (!apply(m, a) && !m.ended) {
      m.key = null;
      arm(m);
    }
  }

  // bersihkan match; delay > 0 = simpan sebentar supaya pemain yang reconnect masih bisa lihat hasil
  function release(m, delay) {
    setTimeout(() => {
      matches.delete(m.id);
      SEATS.forEach((seat) => {
        if (byUser.get(m.seats[seat]) === m.id) byUser.delete(m.seats[seat]);
      });
    }, delay);
  }

  function close(m) {
    m.ended = true;
    m.deadline = 0;
    clearTimeout(m.timer);
    Object.values(m.grace).forEach(clearTimeout);
  }

  // match dibatalkan karena error server: tidak ada pemenang, tidak ada poin
  function abort(m, reason) {
    if (m.ended) return;
    close(m);
    SEATS.forEach((seat) => io.to(userRoom(m.seats[seat])).emit('duel:aborted', {
      matchId: m.id,
      reason,
      message: 'Duel dibatalkan karena terjadi kesalahan di server. Tidak ada poin yang dihitung.',
    }));
    release(m, 0);
  }

  // catat hasil ke papan peringkat. Duel yang terlalu singkat tidak dihitung
  // (mencegah tukar-menang lewat akun kedua yang langsung menyerah)
  function settle(m) {
    const win = m.state.winner;
    if (!SEATS.includes(win)) return;
    const lose = flipSide(win);
    const notify = (counted) => SEATS.forEach((seat) => {
      io.to(userRoom(m.seats[seat])).emit('duel:ranked', {
        matchId: m.id,
        counted,
        delta: counted ? (seat === win ? RULES.pvpWin : RULES.pvpLoss) : 0,
      });
    });
    if ((Date.now() - m.startedAt) / 1000 < RULES.minDuelSeconds) {
      notify(false);
      return;
    }
    Promise.resolve(record({
      winnerId: m.seats[win],
      loserId: m.seats[lose],
      winnerDeck: m.decks[win],
      loserDeck: m.decks[lose],
    }))
      .then(() => notify(true))
      .catch((err) => { console.error('Peringkat gagal dicatat:', err); notify(false); });
  }

  // return true kalau aksi berhasil diproses
  function apply(m, a) {
    if (m.ended) return false;
    let next;
    try {
      next = reduce(m.state, a);
    } catch (err) {
      // error di engine tidak boleh menjatuhkan seluruh server
      console.error('[duel] engine error', a.type, err);
      if (++m.errors >= MAX_ENGINE_ERRORS) abort(m, 'engine');
      else broadcast(m, 'duel:sync', null);
      return false;
    }
    m.errors = 0;
    m.state = next;
    const over = !!next.winner;
    if (over) close(m);
    else arm(m);
    broadcast(m, 'duel:update', a);
    if (over) {
      release(m, END_LINGER_MS);
      settle(m);
    }
    return true;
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
      decks: { player: p.loadout.deck, enemy: e.loadout.deck },
      state,
      startedAt: Date.now(),
      timer: null, key: null, deadline: 0, turnKey: null, turnDeadline: 0,
      afk: { player: 0, enemy: 0 },
      grace: {},
      errors: 0,
      ended: false,
    };
    matches.set(m.id, m);
    byUser.set(p.userId, m.id);
    byUser.set(e.userId, m.id);
    leaveLobby(p.userId);
    leaveLobby(e.userId);
    dropInvitesOf(p.userId, 'busy');
    dropInvitesOf(e.userId, 'busy');
    arm(m);
    broadcast(m, 'duel:start', null);
  }

  // ---------- autentikasi: pakai cookie JWT yang sama dengan REST API ----------
  io.use(async (socket, next) => {
    try {
      const origin = socket.handshake.headers.origin;
      if (allowedOrigins && origin && !allowedOrigins.includes(origin)) throw new Error('bad origin');
      const cookies = parseCookie(socket.handshake.headers.cookie || '');
      const { sub } = jwt.verify(cookies.token || '', jwtSecret);
      const user = await User.findById(sub);
      if (!user) throw new Error('no user');
      socket.data.user = { id: String(user._id), name: user.name };
      next();
    } catch (err) {
      console.error('[duel] auth gagal:', err.message, socket.handshake.headers.origin);
      next(new Error('Belum login'));
    }
  });

  io.on('connection', (socket) => {
    const { id: uid, name } = socket.data.user;
    socket.join(userRoom(uid));

    // kembali ke duel (refresh / koneksi putus). Match yang sudah selesai juga dikirim
    // selama masa simpan, supaya pemain bisa melihat hasilnya.
    const resume = matchOf(uid);
    if (resume) {
      const seat = seatOf(resume, uid);
      socket.emit('duel:start', payload(resume, seat));
      if (!resume.ended) {
        clearTimeout(resume.grace[uid]);
        delete resume.grace[uid];
        io.to(userRoom(otherOf(resume, seat))).emit('duel:presence', { matchId: resume.id, online: true });
      }
    }

    // batas permintaan per socket untuk semua event ber-ack (matchmaking, invite, presence)
    const limit = { t: Date.now(), n: 0 };
    const handle = (fn) => async (data, ack) => {
      const reply = typeof ack === 'function' ? ack : () => {};
      const now = Date.now();
      if (now - limit.t > 10_000) { limit.t = now; limit.n = 0; }
      if (++limit.n > 20) return reply({ ok: false, error: 'Terlalu cepat, coba lagi sebentar' });
      try {
        return reply({ ok: true, ...(await fn(data || {})) });
      } catch (err) {
        if (!(err instanceof UserError)) console.error('[duel]', err);
        return reply({ ok: false, error: err instanceof UserError ? err.message : 'Terjadi kesalahan di server' });
      }
    };

    const entryFor = async (data) => {
      ensureFree(uid);
      const loadout = await loadLoadout(User, uid, data);
      ensureFree(uid); // cek ulang setelah await
      leaveLobby(uid);
      dropInvitesOf(uid, 'cancelled', true); // masuk antrean/room = tantangan lama dibatalkan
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
      if (rooms.get(code) !== host || !isOnline(host.userId)) throw new UserError('Room sudah tidak tersedia');
      rooms.delete(code);
      startMatch(host, entry);
      return {};
    }));

    socket.on('mm:cancel', handle(async () => { leaveLobby(uid); return {}; }));

    // ----- tantang teman -----
    socket.on('invite:send', handle(async (data) => {
      const toId = typeof data.to === 'string' ? data.to : '';
      if (!toId || toId === uid) throw new UserError('Lawan tidak valid');
      if (!(await canInvite(uid, toId))) throw new UserError('Kamu tidak bisa menantang pemain ini');
      if (!isOnline(toId)) throw new UserError('Temanmu sedang offline');
      if (inMatch(toId)) throw new UserError('Temanmu sedang berduel');
      const entry = await entryFor(data); // sekaligus membatalkan tantangan lama (satu aktif per pemain)
      if (!isOnline(toId) || inMatch(toId)) throw new UserError('Temanmu sudah tidak tersedia');
      const id = randomUUID();
      invites.set(id, { id, from: entry, toId, timer: setTimeout(() => dropInvite(id, 'expired'), INVITE_MS) });
      io.to(userRoom(toId)).emit('invite:new', { id, from: { id: uid, name }, expiresIn: INVITE_MS });
      return { id, expiresIn: INVITE_MS };
    }));

    socket.on('invite:accept', handle(async (data) => {
      const inv = invites.get(data.id);
      if (!inv || inv.toId !== uid) throw new UserError('Tantangan sudah tidak berlaku');
      if (!isOnline(inv.from.userId) || inMatch(inv.from.userId)) {
        dropInvite(inv.id, 'offline');
        throw new UserError('Penantang sudah tidak tersedia');
      }
      const entry = await entryFor(data);
      if (invites.get(data.id) !== inv) throw new UserError('Tantangan sudah tidak berlaku');
      dropInvite(inv.id, null);
      startMatch(inv.from, entry);
      return {};
    }));

    socket.on('invite:decline', handle(async (data) => {
      const inv = invites.get(data.id);
      if (inv?.toId === uid) dropInvite(inv.id, 'declined');
      return {};
    }));

    socket.on('invite:cancel', handle(async (data) => {
      const inv = invites.get(data.id);
      if (inv?.from.userId === uid) dropInvite(inv.id, 'cancelled');
      return {};
    }));

    // status online / sedang duel untuk daftar teman
    socket.on('presence:query', handle(async (data) => {
      const ids = Array.isArray(data.ids) ? data.ids.filter((x) => typeof x === 'string').slice(0, 200) : [];
      return { online: ids.filter(isOnline), busy: ids.filter(inMatch) };
    }));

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
      // hanya aksi bermain nyata (selain TOGGLE) yang mereset hitungan AFK;
      // memilih Boon/Promote tidak boleh dipakai untuk mengulur waktu
      if (PLAY_ACTIONS.has(a.type) && !IDLE_ACTIONS.has(a.type)) m.afk[seat] = 0;
      apply(m, a);
    });

    socket.on('duel:resync', () => {
      const m = matchOf(uid);
      if (m) socket.emit('duel:sync', payload(m, seatOf(m, uid)));
    });

    // klien keluar dari layar hasil: refresh berikutnya tidak perlu membuka duel yang sudah selesai
    socket.on('duel:leave', () => {
      const m = matchOf(uid);
      if (m?.ended && byUser.get(uid) === m.id) byUser.delete(uid);
    });

    socket.on('disconnect', () => {
      leaveLobby(uid, socket.id);
      if (!isOnline(uid)) dropInvitesOf(uid, 'offline');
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