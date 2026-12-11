// src/screens/OnlineLobby.jsx
import clsx from 'clsx';
import { ArrowLeft, Check, Copy, Globe, KeyRound, Layers, Loader2, Swords, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import PageBg from '../components/HexField.jsx';
import { getLoadout } from '../lib/loadout.js';
import { sfx } from '../lib/sfx.js';
import { emitAck, getSocket } from '../lib/socket.js';
import { validateDeck } from '../engine/deck.js';
import { useStore } from '../store/useStore.js';

const PANEL = 'rounded-2xl border border-white/50 bg-[#0b1740]/85';
const PRESS = 'transition hover:bg-[#16265c] active:scale-[0.97] focus-visible:outline focus-visible:outline-2 focus-visible:outline-yellow-300 disabled:cursor-not-allowed disabled:opacity-50';
const FOCUS = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-yellow-300';
const BIG = `flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#ffd35a] via-[#f9981a] to-[#e2650c] text-base font-black text-white shadow-[0_4px_0_#7a3405] transition [text-shadow:0_1px_2px_rgba(122,52,5,.8)] hover:brightness-110 active:translate-y-1 active:shadow-none disabled:cursor-not-allowed disabled:opacity-50 ${FOCUS}`;
const GHOST = `flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/[0.06] text-sm font-bold text-white/85 transition hover:bg-white/[0.12] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 ${FOCUS}`;
const INPUT = 'h-12 min-w-0 flex-1 rounded-xl border border-white/10 bg-white/[0.06] px-4 text-center font-mono text-lg font-black tracking-[0.3em] text-white outline-none transition placeholder:text-white/30 hover:border-white/25 focus:border-yellow-300/80 focus:bg-white/10 focus:ring-4 focus:ring-yellow-300/15';

const FOUND_TIMEOUT = 15_000; // jaga-jaga kalau 'duel:start' tidak pernah datang

// Navigasi ke layar duel TIDAK dilakukan di sini: App mendengarkan event 'duel:start'.
export default function OnlineLobby({ onBack, onDeck }) {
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
  const aliveRef = useRef(true);

  useEffect(() => {
    aliveRef.current = true;
    return () => { aliveRef.current = false; };
  }, []);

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

  // 'found' tidak boleh macet selamanya
  useEffect(() => {
    if (status !== 'found') return undefined;
    const t = setTimeout(() => {
      setStatus('idle');
      setError('Arena belum siap. Coba lagi.');
    }, FOUND_TIMEOUT);
    return () => clearTimeout(t);
  }, [status]);

  const call = async (event, data, onOk) => {
    sfx.click();
    setError('');
    setStatus('busy');
    const r = await emitAck(event, data);
    if (!aliveRef.current) return; // layar sudah ditutup (mis. duel:start lebih dulu)
    if (!r?.ok) { setError(r?.error || 'Gagal'); setStatus('idle'); return; }
    onOk(r);
  };

  const findMatch = () => call('mm:queue', getLoadout(), (r) => setStatus(r.matched ? 'found' : 'queue'));
  const host = () => call('mm:host', getLoadout(), (r) => { setCode(r.code); setStatus('host'); });
  const join = (e) => {
    e.preventDefault();
    if (!ready) return;
    const c = joinCode.trim().toUpperCase();
    if (c.length !== 5) { setError('Kode room terdiri dari 5 karakter'); return; }
    call('mm:join', { ...getLoadout(), code: c }, () => setStatus('found'));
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
      setTimeout(() => { if (aliveRef.current) setCopied(false); }, 1500);
    } catch { /* clipboard ditolak browser */ }
  };

  const check = deck ? validateDeck(deck.cards) : null;
  const ready = connected && !!check?.ok && status === 'idle';
  const hint = !connected
    ? 'Menunggu koneksi ke server duel…'
    : !deck || !deck.cards.length ? 'Deck masih kosong. Pilih atau isi deck dulu.'
    : !check.ok ? check.errors[0] : '';
  const mmss = `${Math.floor(elapsed / 60)}:${String(elapsed % 60).padStart(2, '0')}`;

  return (
    <div className="page-root no-select relative h-[100dvh] w-full overflow-hidden text-white">
      <PageBg />
      <img src="/bg3.jpg" alt="" aria-hidden className="pointer-events-none absolute inset-0 h-full w-full object-cover" />
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(6,12,40,.35)_0%,rgba(6,12,40,.9)_100%)]" />

      <button
        onClick={() => { sfx.click(); onBack(); }}
        aria-label="Kembali"
        className={clsx(PANEL, PRESS, 'absolute left-3 z-20 grid h-12 w-12 place-items-center')}
        style={{ top: 'max(0.75rem, env(safe-area-inset-top))' }}
      >
        <ArrowLeft size={18} />
      </button>

      <div className="absolute inset-0 z-10 overflow-y-auto overflow-x-hidden">
        <div className="flex min-h-full items-center justify-center px-4 pb-[max(2rem,env(safe-area-inset-bottom))] pt-[max(5rem,calc(env(safe-area-inset-top)+4.5rem))]">
          <div className="relative w-full max-w-[400px]">
            {/* lencana di atas kartu */}
            <div className="absolute -top-8 left-1/2 z-10 grid h-16 w-16 -translate-x-1/2 rotate-45 place-items-center rounded-2xl bg-gradient-to-br from-[#ffe27a] via-[#f9981a] to-[#e2650c] shadow-[0_0_32px_rgba(249,152,26,.55)] ring-4 ring-[#0b1740]">
              <Globe size={28} className="-rotate-45 text-white drop-shadow" />
            </div>

            {/* bingkai gradien */}
            <div className="rounded-[28px] bg-gradient-to-b from-yellow-200/60 via-white/10 to-cyan-300/40 p-px shadow-[0_24px_60px_rgba(0,0,0,.55)]">
              <div className="space-y-5 rounded-[27px] bg-[#0a1338]/85 px-5 pb-6 pt-12 backdrop-blur-xl sm:px-7">
                <div className="text-center">
                  <h1 className="text-2xl font-black tracking-tight">Duel Online</h1>
                  <p className="mt-1 flex items-center justify-center gap-1.5 text-sm text-white/55">
                    <span className={clsx('h-2 w-2 rounded-full', connected ? 'bg-emerald-400' : 'bg-red-400')} />
                    {connected ? 'Terhubung ke server' : 'Menghubungkan…'}
                  </p>
                </div>

                <button
                  onClick={() => { sfx.click(); onDeck(); }}
                  disabled={status !== 'idle'}
                  className={clsx('flex h-12 w-full items-center gap-2 rounded-xl border border-white/20 bg-white/[0.06] px-4 text-sm transition hover:bg-white/[0.12] disabled:cursor-not-allowed disabled:opacity-50', FOCUS)}
                >
                  <Layers size={15} className="shrink-0 text-yellow-300" />
                  <span className="min-w-0 flex-1 truncate text-left font-bold">{deck ? deck.name : 'Belum ada deck'}</span>
                  <span className="shrink-0 text-xs tabular-nums text-white/60">{deck ? deck.cards.length : 0} kartu</span>
                </button>

                {error && <p role="alert" className="rounded-xl border border-red-400/40 bg-red-500/20 px-3 py-2.5 text-xs font-bold text-red-100">{error}</p>}

                {status === 'queue' && (
                  <section className="space-y-4 text-center" aria-live="polite">
                    <Loader2 size={36} className="mx-auto animate-spin text-yellow-300" />
                    <div>
                      <p className="text-lg font-black">Mencari lawan…</p>
                      <p className="text-sm tabular-nums text-white/60">{mmss}</p>
                    </div>
                    <button onClick={cancel} className={GHOST}><X size={17} /> Batal</button>
                  </section>
                )}

                {status === 'host' && (
                  <section className="space-y-4 text-center" aria-live="polite">
                    <p className="text-sm text-white/70">Bagikan kode ini ke temanmu</p>
                    <button
                      onClick={copy}
                      title="Salin kode"
                      aria-label={`Salin kode room ${code}`}
                      className={clsx('mx-auto flex items-center gap-3 rounded-xl bg-black/40 px-5 py-3 font-mono text-3xl font-black tracking-[0.3em] text-yellow-300 transition hover:bg-black/55', FOCUS)}
                    >
                      {code}
                      {copied ? <Check size={18} className="text-emerald-300" /> : <Copy size={18} className="text-white/60" />}
                    </button>
                    <p className="flex items-center justify-center gap-2 text-sm text-white/70">
                      <Loader2 size={14} className="animate-spin text-yellow-300" /> Menunggu lawan bergabung…
                    </p>
                    <button onClick={cancel} className={GHOST}><X size={17} /> Tutup room</button>
                  </section>
                )}

                {status === 'found' && (
                  <section className="space-y-3 text-center" aria-live="polite">
                    <Swords size={36} className="mx-auto text-yellow-300" />
                    <p className="text-lg font-black">Lawan ditemukan!</p>
                    <p className="text-sm text-white/60">Menyiapkan arena…</p>
                  </section>
                )}

                {(status === 'idle' || status === 'busy') && (
                  <>
                    <div className="space-y-2">
                      <p className="text-center text-sm font-bold text-white/70">Lawan pemain acak</p>
                      <button onClick={findMatch} disabled={!ready} className={BIG}>
                        {status === 'busy' ? <Loader2 size={18} className="animate-spin" /> : <Swords size={18} />} Cari Lawan
                      </button>
                    </div>

                    <div className="flex items-center gap-3 text-[11px] font-bold uppercase tracking-widest text-white/40">
                      <span className="h-px flex-1 bg-gradient-to-r from-transparent to-white/25" />
                      atau main dengan teman
                      <span className="h-px flex-1 bg-gradient-to-l from-transparent to-white/25" />
                    </div>

                    <div className="space-y-3">
                      <button onClick={host} disabled={!ready} className={GHOST}>
                        <KeyRound size={16} className="text-yellow-300" /> Buat Room
                      </button>
                      <form onSubmit={join} className="flex gap-2">
                        <input
                          value={joinCode}
                          onChange={(e) => { setJoinCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5)); setError(''); }}
                          placeholder="KODE"
                          aria-label="Kode room"
                          autoCapitalize="characters"
                          autoComplete="off"
                          spellCheck={false}
                          className={INPUT}
                        />
                        <button
                          type="submit"
                          disabled={!ready || joinCode.length !== 5}
                          className={clsx('h-12 shrink-0 rounded-xl border border-white/20 bg-white/[0.06] px-5 text-sm font-bold transition hover:bg-white/[0.12] active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50', FOCUS)}
                        >
                          Gabung
                        </button>
                      </form>
                    </div>

                    {hint && <p className="text-center text-xs font-bold text-white/45">{hint}</p>}
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}