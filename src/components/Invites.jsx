// src/components/Invites.jsx
// Tantangan duel langsung ke teman.
//  - <InviteHost />            : pasang sekali di App. Menampilkan tantangan yang MASUK (Terima / Tolak).
//  - <ChallengeButton user />  : tombol "Tantang" di daftar teman + modal "menunggu jawaban".
//  - usePresence(ids)          : status online / sedang duel untuk daftar teman.
import clsx from 'clsx';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Loader2, Swords, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { getLoadout } from '../lib/loadout.js';
import { sfx } from '../lib/sfx.js';
import { emitAck, getSocket } from '../lib/socket.js';
import { alertDialog } from './Dialog.jsx';

const REASONS = {
  declined: 'Tantanganmu ditolak.',
  expired: 'Tidak ada jawaban, tantangan hangus.',
  offline: 'Lawan sudah offline.',
  busy: 'Lawan sedang berduel dengan pemain lain.',
  cancelled: null, // dibatalkan sendiri: tidak perlu pemberitahuan
};

const BTN_PRIMARY =
  'flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#ffd35a] via-[#f9981a] to-[#e2650c] text-base font-black text-white shadow-[0_4px_0_#7a3405] transition [text-shadow:0_1px_2px_rgba(122,52,5,.8)] hover:brightness-110 active:translate-y-1 active:shadow-[0_0_0_#7a3405] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-yellow-300 disabled:cursor-wait disabled:opacity-60';
const BTN_GHOST =
  'flex h-12 flex-1 items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/[0.06] text-sm font-bold text-white/85 transition hover:bg-white/[0.12] focus-visible:outline focus-visible:outline-2 focus-visible:outline-yellow-300 disabled:opacity-50';

function useCountdown(endsAt) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(t);
  }, []);
  return Math.max(0, Math.ceil((endsAt - now) / 1000));
}

// bar waktu + sisa detik
function Ring({ endsAt, total }) {
  const left = useCountdown(endsAt);
  const pct = Math.min(100, (left * 1000 * 100) / total);
  return (
    <div className="space-y-1.5">
      <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
        <div className="h-full rounded-full bg-yellow-300 transition-[width] duration-300" style={{ width: `${pct}%` }} />
      </div>
      <p className="text-center text-[11px] font-bold tabular-nums text-white/50">{left} detik</p>
    </div>
  );
}

// cangkang dialog di tengah layar, gaya kartu login
function DuelDialog({ label, z = 'z-[90]', children }) {
  return (
    <motion.div
      className={clsx(
        'fixed inset-0 flex items-center justify-center bg-[#030a24]/75 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-[max(3rem,env(safe-area-inset-top))] backdrop-blur-sm',
        z,
      )}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <motion.div
        role="alertdialog"
        aria-modal="true"
        aria-label={label}
        className="relative w-full max-w-[360px]"
        initial={{ opacity: 0, y: 18, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 10, scale: 0.97 }}
        transition={{ type: 'spring', damping: 24, stiffness: 320 }}
      >
        {/* lencana di atas kartu */}
        <div className="absolute -top-8 left-1/2 z-10 grid h-16 w-16 -translate-x-1/2 rotate-45 place-items-center rounded-2xl bg-gradient-to-br from-[#ffe27a] via-[#f9981a] to-[#e2650c] shadow-[0_0_32px_rgba(249,152,26,.55)] ring-4 ring-[#0b1740]">
          <Swords size={28} className="-rotate-45 text-white drop-shadow" />
        </div>
        {/* bingkai gradien */}
        <div className="rounded-[28px] bg-gradient-to-b from-yellow-200/60 via-white/10 to-cyan-300/40 p-px shadow-[0_24px_60px_rgba(0,0,0,.55)]">
          <div className="space-y-5 rounded-[27px] bg-[#0a1338]/90 px-5 pb-5 pt-12 text-center text-white backdrop-blur-xl sm:px-7">
            {children}
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/*  Tantangan masuk                                                    */
/* ------------------------------------------------------------------ */
export function InviteHost() {
  const [list, setList] = useState([]); // [{ id, from, endsAt, total }]
  const [busyId, setBusyId] = useState(null);

  useEffect(() => {
    const s = getSocket();
    const onNew = (inv) => {
      sfx.turn?.();
      setList((l) => [...l.filter((x) => x.id !== inv.id), { ...inv, endsAt: Date.now() + inv.expiresIn, total: inv.expiresIn }]);
    };
    const onClosed = ({ id }) => setList((l) => l.filter((x) => x.id !== id));
    const onStart = () => setList([]);
    s.on('invite:new', onNew);
    s.on('invite:closed', onClosed);
    s.on('duel:start', onStart);
    return () => {
      s.off('invite:new', onNew);
      s.off('invite:closed', onClosed);
      s.off('duel:start', onStart);
    };
  }, []);

  // buang yang sudah lewat waktu (kalau event 'closed' terlewat)
  useEffect(() => {
    if (!list.length) return undefined;
    const t = setInterval(() => setList((l) => l.filter((x) => x.endsAt > Date.now())), 1000);
    return () => clearInterval(t);
  }, [list.length]);

  const accept = async (inv) => {
    sfx.click();
    const loadout = getLoadout();
    if (!loadout.deck.length) {
      await alertDialog({ title: 'Belum ada deck', message: 'Buat atau pilih deck dulu sebelum menerima tantangan.', tone: 'info' });
      return;
    }
    const v = validateDeck(loadout.deck);
    if (!v.ok) {
      await alertDialog({ title: 'Deck belum valid', message: v.errors[0], tone: 'info' });
      return;
    }
    setBusyId(inv.id);
    const r = await emitAck('invite:accept', { id: inv.id, ...loadout });
    setBusyId(null);
    if (!r?.ok) {
      setList((l) => l.filter((x) => x.id !== inv.id));
      await alertDialog({ title: 'Gagal menerima', message: r?.error || 'Coba lagi.', tone: 'danger' });
    }
    // berhasil: App pindah ke layar duel lewat 'duel:start'
  };

  const decline = (inv) => {
    sfx.click();
    getSocket().emit('invite:decline', { id: inv.id });
    setList((l) => l.filter((x) => x.id !== inv.id));
  };

  const inv = list[0];

  return (
    <AnimatePresence>
      {inv && (
        <DuelDialog key={inv.id} label={`Tantangan duel dari ${inv.from.name}`}>
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-yellow-300/90">Tantangan Duel</p>
            <h2 className="mt-1 truncate text-2xl font-black tracking-tight">{inv.from.name}</h2>
            <p className="mt-1 text-sm text-white/55">menantangmu berduel!</p>
          </div>

          <Ring endsAt={inv.endsAt} total={inv.total} />

          <div className="flex gap-3">
            <button onClick={() => decline(inv)} disabled={busyId === inv.id} className={BTN_GHOST}>
              <X size={17} /> Tolak
            </button>
            <button onClick={() => accept(inv)} disabled={busyId === inv.id} className={BTN_PRIMARY}>
              {busyId === inv.id ? <Loader2 size={18} className="animate-spin" /> : <Check size={18} />} Terima
            </button>
          </div>

          {list.length > 1 && (
            <p className="text-[11px] font-bold text-white/45">+{list.length - 1} tantangan lain menunggu</p>
          )}
        </DuelDialog>
      )}
    </AnimatePresence>
  );
}

/* ------------------------------------------------------------------ */
/*  Tombol Tantang + modal menunggu jawaban                            */
/* ------------------------------------------------------------------ */
export function ChallengeButton({ user, online = true, busy = false, className }) {
  const [pending, setPending] = useState(null); // { id, endsAt, total }
  const [sending, setSending] = useState(false);
  const pendingRef = useRef(null);
  pendingRef.current = pending;

  const nameRef = useRef(user.name);
  nameRef.current = user.name;

  useEffect(() => {
    const s = getSocket();
    const onClosed = async ({ id, reason }) => {
      if (pendingRef.current?.id !== id) return;
      setPending(null);
      const msg = REASONS[reason];
      if (msg) await alertDialog({ title: nameRef.current, message: msg, tone: reason === 'declined' ? 'danger' : 'info' });
    };
    const onStart = () => setPending(null);
    s.on('invite:closed', onClosed);
    s.on('duel:start', onStart);
    return () => {
      s.off('invite:closed', onClosed);
      s.off('duel:start', onStart);
      // keluar dari layar saat masih menunggu: batalkan
      if (pendingRef.current) s.emit('invite:cancel', { id: pendingRef.current.id });
    };
  }, []);

  const send = async () => {
    sfx.click();
    const loadout = getLoadout();
    if (!loadout.deck.length) {
      await alertDialog({ title: 'Belum ada deck', message: 'Buat atau pilih deck dulu sebelum menantang.', tone: 'info' });
      return;
    }
    setSending(true);
    const r = await emitAck('invite:send', { to: user.id, ...loadout });
    setSending(false);
    if (!r?.ok) {
      await alertDialog({ title: 'Tidak bisa menantang', message: r?.error || 'Coba lagi.', tone: 'danger' });
      return;
    }
    setPending({ id: r.id, endsAt: Date.now() + r.expiresIn, total: r.expiresIn });
  };

  const cancel = () => {
    sfx.click();
    if (pending) getSocket().emit('invite:cancel', { id: pending.id });
    setPending(null);
  };

  const disabled = !online || busy || sending;
  return (
    <>
      <button
        onClick={send}
        disabled={disabled}
        title={!online ? 'Sedang offline' : busy ? 'Sedang berduel' : `Tantang ${user.name}`}
        className={clsx(
          'flex h-9 shrink-0 items-center gap-1.5 rounded-xl px-3 text-xs font-black transition active:translate-y-0.5 disabled:cursor-not-allowed',
          disabled
            ? 'border border-white/15 bg-white/[0.04] text-white/40'
            : 'bg-gradient-to-b from-[#ffd35a] via-[#f9981a] to-[#e2650c] text-white shadow-[0_3px_0_#7a3405] [text-shadow:0_1px_2px_rgba(0,0,0,.5)] hover:brightness-110',
          className,
        )}
      >
        {sending ? <Loader2 size={14} className="animate-spin" /> : <Swords size={14} />}
        {busy ? 'Duel' : 'Tantang'}
      </button>

      <AnimatePresence>
        {pending && (
          <DuelDialog key={pending.id} label={`Menunggu ${user.name}`} z="z-[95]">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-yellow-300/90">Tantangan Terkirim</p>
              <h2 className="mt-1 truncate text-2xl font-black tracking-tight">{user.name}</h2>
              <p className="mt-1 flex items-center justify-center gap-2 text-sm text-white/55">
                <Loader2 size={14} className="animate-spin text-yellow-300" />
                Menunggu jawaban…
              </p>
            </div>

            <Ring endsAt={pending.endsAt} total={pending.total} />

            <button onClick={cancel} className={clsx(BTN_GHOST, 'w-full flex-none')}>
              <X size={17} /> Batalkan
            </button>
          </DuelDialog>
        )}
      </AnimatePresence>
    </>
  );
}

/* ------------------------------------------------------------------ */
/*  Status online teman                                                */
/* ------------------------------------------------------------------ */
export function usePresence(ids, everyMs = 15_000) {
  const key = useMemo(() => [...new Set(ids.filter(Boolean))].sort().join(','), [ids]);
  const [state, setState] = useState({ online: new Set(), busy: new Set() });

  useEffect(() => {
    if (!key) { setState({ online: new Set(), busy: new Set() }); return undefined; }
    let alive = true;
    const s = getSocket();
    const load = async () => {
      const r = await emitAck('presence:query', { ids: key.split(',') });
      if (alive && r?.ok) setState({ online: new Set(r.online), busy: new Set(r.busy) });
    };
    load();
    const t = setInterval(load, everyMs);
    s.on('connect', load);
    return () => { alive = false; clearInterval(t); s.off('connect', load); };
  }, [key, everyMs]);

  return state;
}

// titik status kecil untuk avatar teman
export function PresenceDot({ online, busy }) {
  return (
    <span
      title={busy ? 'Sedang berduel' : online ? 'Online' : 'Offline'}
      className={clsx(
        'inline-block h-2.5 w-2.5 shrink-0 rounded-full ring-2 ring-[#0b1740]',
        busy ? 'bg-orange-400' : online ? 'bg-emerald-400' : 'bg-white/25',
      )}
    />
  );
}