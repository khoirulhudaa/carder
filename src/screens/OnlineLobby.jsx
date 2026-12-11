// src/screens/OnlineLobby.jsx
import clsx from 'clsx';
import { ArrowLeft, Check, Copy, Globe, KeyRound, Layers, Loader2, Swords, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import PageBg from '../components/HexField.jsx';
import { sfx } from '../lib/sfx.js';
import { emitAck, getSocket } from '../lib/socket.js';
import { useStore } from '../store/useStore.js';

const PANEL = 'rounded-2xl border border-white/50 bg-[#0b1740]/85';
const PRESS = 'transition hover:bg-[#16265c] active:scale-[0.97] focus-visible:outline focus-visible:outline-2 focus-visible:outline-yellow-300 disabled:cursor-not-allowed disabled:opacity-50';
const BIG = 'flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#ffd35a] via-[#f9981a] to-[#e2650c] py-3.5 text-base font-black text-white shadow-[0_4px_0_#7a3405] transition [text-shadow:0_1px_2px_rgba(122,52,5,.8)] hover:brightness-110 active:translate-y-1 active:shadow-none disabled:cursor-not-allowed disabled:opacity-50';

// Navigasi ke layar duel TIDAK dilakukan di sini: App mendengarkan event 'duel:start'.
export default function OnlineLobby({ onBack, onDeck, pendants = [] }) {
  const { decks, activeDeck } = useStore();
  const deck = decks.find((d) => d.id === activeDeck) || decks[0];
  const [status, setStatus] = useState('idle'); // idle | busy | queue | host | found
  const [code, setCode] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [error, setError] = useState('');
  const [connected, setConnected] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [copied, setCopied] = useState(false);
  const statusRef = useRef(status);
  statusRef.current = status;

  useEffect(() => {
    const s = getSocket();
    const onUp = () => { setConnected(true); setError(''); };
    const onDown = () => {
      setConnected(false);
      // antrean / room di server ikut hilang saat koneksi putus
      if (['queue', 'host', 'busy'].includes(statusRef.current)) setStatus('idle');
    };
    const onFail = (err) => setError(err.message === 'Belum login' ? 'Sesi habis, silakan login ulang' : 'Tidak bisa terhubung ke server duel');
    setConnected(s.connected);
    s.on('connect', onUp);
    s.on('disconnect', onDown);
    s.on('connect_error', onFail);
    return () => {
      s.off('connect', onUp);
      s.off('disconnect', onDown);
      s.off('connect_error', onFail);
      if (['queue', 'host'].includes(statusRef.current)) s.emit('mm:cancel');
    };
  }, []);

  useEffect(() => {
    if (status !== 'queue') return undefined;
    setElapsed(0);
    const t = setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => clearInterval(t);
  }, [status]);

  const loadout = () => ({ deck: deck?.cards ?? [], pendants });

  const call = async (event, data, onOk) => {
    sfx.click();
    setError('');
    setStatus('busy');
    const r = await emitAck(event, data);
    if (!r?.ok) { setError(r?.error || 'Gagal'); setStatus('idle'); return; }
    onOk(r);
  };

  const findMatch = () => call('mm:queue', loadout(), (r) => setStatus(r.matched ? 'found' : 'queue'));
  const host = () => call('mm:host', loadout(), (r) => { setCode(r.code); setStatus('host'); });
  const join = (e) => {
    e.preventDefault();
    const c = joinCode.trim().toUpperCase();
    if (c.length !== 5) { setError('Kode room terdiri dari 5 karakter'); return; }
    call('mm:join', { ...loadout(), code: c }, () => setStatus('found'));
  };
  const cancel = () => {
    sfx.click();
    getSocket().emit('mm:cancel');
    setStatus('idle');
    setCode('');
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch { /* clipboard ditolak browser */ }
  };

  const ready = connected && !!deck && status === 'idle';
  const mmss = `${Math.floor(elapsed / 60)}:${String(elapsed % 60).padStart(2, '0')}`;

  return (
    <div className="page-root no-select relative h-[100dvh] w-full overflow-hidden text-white">
      <PageBg />
      <img src="/bg3.jpg" alt="" aria-hidden className="pointer-events-none absolute inset-0 h-full w-full object-cover" />
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#060c28]/70 via-[#060c28]/55 to-[#060c28]/85" />

      <div className="absolute inset-0 z-10 overflow-y-auto">
        <div className="mx-auto flex min-h-full w-full max-w-md flex-col gap-4 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-[max(0.75rem,env(safe-area-inset-top))]">
          <header className="flex items-center gap-2">
            <button onClick={() => { sfx.click(); onBack(); }} aria-label="Kembali" className={clsx(PANEL, PRESS, 'grid h-12 w-12 place-items-center')}>
              <ArrowLeft size={18} />
            </button>
            <div className={clsx(PANEL, 'flex h-12 flex-1 items-center gap-2 px-4')}>
              <Globe size={18} className="text-yellow-300" />
              <span className="font-black">Duel Online</span>
              <span className="ml-auto flex items-center gap-1.5 text-xs font-bold text-white/70">
                <span className={clsx('h-2 w-2 rounded-full', connected ? 'bg-emerald-400' : 'bg-red-400')} />
                {connected ? 'Terhubung' : 'Menghubungkan…'}
              </span>
            </div>
          </header>

          <button onClick={() => { sfx.click(); onDeck(); }} disabled={status !== 'idle'} className={clsx(PANEL, PRESS, 'flex items-center gap-2 px-4 py-3 text-sm')}>
            <Layers size={15} className="shrink-0 text-yellow-300" />
            <span className="min-w-0 flex-1 truncate text-left font-bold">{deck ? deck.name : 'Belum ada deck'}</span>
            <span className="shrink-0 text-xs tabular-nums text-white/60">{deck ? deck.cards.length : 0} kartu</span>
          </button>

          {error && <p role="alert" className="rounded-xl border border-red-400/40 bg-red-500/20 px-3 py-2.5 text-xs font-bold text-red-100">{error}</p>}

          {status === 'queue' && (
            <section className={clsx(PANEL, 'space-y-4 p-6 text-center')}>
              <Loader2 size={36} className="mx-auto animate-spin text-yellow-300" />
              <div>
                <p className="text-lg font-black">Mencari lawan…</p>
                <p className="text-sm tabular-nums text-white/60">{mmss}</p>
              </div>
              <button onClick={cancel} className={clsx(PANEL, PRESS, 'mx-auto flex items-center gap-2 px-5 py-2.5 text-sm font-bold')}>
                <X size={15} /> Batal
              </button>
            </section>
          )}

          {status === 'host' && (
            <section className={clsx(PANEL, 'space-y-4 p-6 text-center')}>
              <p className="text-sm text-white/70">Bagikan kode ini ke temanmu</p>
              <button onClick={copy} className="mx-auto flex items-center gap-3 rounded-xl bg-black/40 px-5 py-3 font-mono text-3xl font-black tracking-[0.3em] text-yellow-300" title="Salin kode">
                {code}
                {copied ? <Check size={18} className="text-emerald-300" /> : <Copy size={18} className="text-white/60" />}
              </button>
              <p className="flex items-center justify-center gap-2 text-sm text-white/70"><Loader2 size={14} className="animate-spin" /> Menunggu lawan bergabung…</p>
              <button onClick={cancel} className={clsx(PANEL, PRESS, 'mx-auto flex items-center gap-2 px-5 py-2.5 text-sm font-bold')}>
                <X size={15} /> Tutup room
              </button>
            </section>
          )}

          {status === 'found' && (
            <section className={clsx(PANEL, 'space-y-3 p-6 text-center')}>
              <Swords size={36} className="mx-auto text-yellow-300" />
              <p className="text-lg font-black">Lawan ditemukan!</p>
              <p className="text-sm text-white/60">Menyiapkan arena…</p>
            </section>
          )}

          {(status === 'idle' || status === 'busy') && (
            <>
              <section className={clsx(PANEL, 'space-y-3 p-4')}>
                <p className="text-sm font-bold text-white/80">Lawan pemain acak</p>
                <button onClick={findMatch} disabled={!ready} className={BIG}>
                  {status === 'busy' ? <Loader2 size={18} className="animate-spin" /> : <Swords size={18} />} Cari Lawan
                </button>
              </section>

              <section className={clsx(PANEL, 'space-y-3 p-4')}>
                <p className="text-sm font-bold text-white/80">Main dengan teman</p>
                <button onClick={host} disabled={!ready} className={clsx(PANEL, PRESS, 'flex w-full items-center justify-center gap-2 py-3 text-sm font-bold')}>
                  <KeyRound size={16} className="text-yellow-300" /> Buat Room
                </button>
                <form onSubmit={join} className="flex gap-2">
                  <input
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5))}
                    placeholder="KODE"
                    aria-label="Kode room"
                    autoCapitalize="characters"
                    className="h-12 min-w-0 flex-1 rounded-xl border border-white/10 bg-white/[0.06] px-4 text-center font-mono text-lg font-black tracking-[0.3em] outline-none placeholder:text-white/30 focus:border-yellow-300/80"
                  />
                  <button type="submit" disabled={!ready || joinCode.length !== 5} className={clsx(PANEL, PRESS, 'px-5 text-sm font-bold')}>Gabung</button>
                </form>
              </section>
            </>
          )}
        </div>
      </div>
    </div>
  );
}