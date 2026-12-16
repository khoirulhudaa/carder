// src/screens/OnlineLobby.jsx
import clsx from 'clsx';
import { Check, Copy, Globe, KeyRound, Layers, Loader2, Swords, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import PageShell, { BTN, BTN_ON, BTN_PINK } from '../components/PageShell.jsx';
import { getLoadout } from '../lib/loadout.js';
import { sfx } from '../lib/sfx.js';
import { emitAck, getSocket } from '../lib/socket.js';
import { validateDeck } from '../engine/deck.js';
import { useStore } from '../store/useStore.js';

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
    const onDown = (reason) => {
      console.warn('[duel] terputus:', reason);
      setConnected(false);
      // antrean / room di server ikut hilang saat koneksi putus
      if (['queue', 'host', 'busy'].includes(statusRef.current)) setStatus('idle');
    };
    const onFail = (err) => {
      console.error('[duel] gagal konek:', err.message, err.description, err.context?.status);
      setError(err.message === 'Belum login'
        ? 'Sesi habis, silakan login ulang'
        : `Tidak bisa terhubung ke server duel (${err.message})`);
    };

    // bagian ini yang hilang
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
    <PageShell title="Duel Online" onBack={onBack}>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="flex min-h-full items-center justify-center py-2">
          <div className="w-[94vw] md:max-w-md bg-[#eef1f9] text-[#17235c] shadow-2xl">
            <div className="flex items-center gap-3 border-b-4 border-pink-500 bg-[#1f2f7a] px-5 py-4 text-white">
              <Globe size={24} className="text-[#35f2c0]" aria-hidden />
              <p className="flex-1 text-lg font-black uppercase leading-none tracking-tight">Arena Online</p>
              <p className="flex items-center gap-1.5 text-xs font-bold">
                <span className={clsx('h-2 w-2 rounded-full', connected ? 'bg-emerald-400' : 'bg-red-400')} />
                {connected ? 'Terhubung' : 'Menghubungkan…'}
              </p>
            </div>

            <div className="space-y-4 p-5">
              <button
                onClick={() => { sfx.click(); onDeck(); }}
                disabled={status !== 'idle'}
                className={clsx(BTN, 'h-12 w-full bg-slate-300 px-4 flex justify-between')}
              >
                <div className='w-max flex items-center mt-[2.5px] gap-x-1'>
                  <Layers size={15} className="shrink-0" />
                  <span className="min-w-0 flex-1 truncate text-left">{deck ? deck.name : 'Belum ada deck'}</span>
                </div>
                <span className="shrink-0 mt-[2px] tabular-nums">{deck ? deck.cards.length : 0} kartu</span>
              </button>

              {error && <p role="alert" className="border-l-4 border-red-600 bg-red-100 px-3 py-2.5 text-xs font-bold text-red-700">{error}</p>}

              {status === 'queue' && (
                <section className="space-y-4 text-center" aria-live="polite">
                  <Loader2 size={36} className="mx-auto animate-spin text-pink-500" />
                  <div>
                    <p className="text-lg font-black uppercase">Mencari lawan…</p>
                    <p className="text-sm tabular-nums text-[#17235c]/60">{mmss}</p>
                  </div>
                  <button onClick={cancel} className={clsx(BTN, 'h-12 w-full')}><X size={17} /> Batal</button>
                </section>
              )}

              {status === 'host' && (
                <section className="space-y-4 text-center" aria-live="polite">
                  <p className="text-sm text-[#17235c]/70">Bagikan kode ini ke temanmu</p>
                  <button
                    onClick={copy}
                    title="Salin kode"
                    aria-label={`Salin kode room ${code}`}
                    className={clsx(BTN_ON, 'mx-auto px-5 py-3 font-mono !text-3xl !tracking-[0.3em]')}
                  >
                    {code}
                    {copied ? <Check size={18} className="text-emerald-300" /> : <Copy size={18} className="text-white/60" />}
                  </button>
                  <p className="flex items-center justify-center gap-2 text-sm text-[#17235c]/70">
                    <Loader2 size={14} className="animate-spin text-pink-500" /> Menunggu lawan bergabung…
                  </p>
                  <button onClick={cancel} className={clsx(BTN, 'h-12 w-full')}><X size={17} /> Tutup room</button>
                </section>
              )}

              {status === 'found' && (
                <section className="space-y-3 text-center" aria-live="polite">
                  <Swords size={36} className="mx-auto text-pink-500" />
                  <p className="text-lg font-black uppercase">Lawan ditemukan!</p>
                  <p className="text-sm text-[#17235c]/60">Menyiapkan arena…</p>
                </section>
              )}

              {(status === 'idle' || status === 'busy') && (
                <>
                  <div className="flex items-center gap-3 text-[11px] font-bold uppercase tracking-widest text-[#17235c]/50">
                    <span className="h-px flex-1 bg-[#17235c]/20" />
                    cari lawan acak
                    <span className="h-px flex-1 bg-[#17235c]/20" />
                  </div>

                  <div className="space-y-2">
                    <button onClick={findMatch} disabled={!ready} className={clsx(BTN_PINK, 'h-14 w-full !text-lg !font-black')}>
                      {status === 'busy' ? <Loader2 size={18} className="animate-spin" /> : <Swords size={18} />} Cari Lawan
                    </button>
                  </div>


                  <div className="flex items-center gap-3 text-[11px] font-bold uppercase tracking-widest text-[#17235c]/50">
                    <span className="h-px flex-1 bg-[#17235c]/20" />
                    buat room baru
                    <span className="h-px flex-1 bg-[#17235c]/20" />
                  </div>


                  <div className="space-y-2">
                    <button onClick={host} disabled={!ready} className={clsx(BTN_ON, 'h-12 w-full')}>
                      <KeyRound size={16} /> Buat Room
                    </button>
                    <div className="flex items-center gap-3 py-1.5 text-[11px] font-bold uppercase tracking-widest text-[#17235c]/50">
                      <span className="h-px flex-1 bg-[#17235c]/20" />
                      gabung sekarang
                      <span className="h-px flex-1 bg-[#17235c]/20" />
                    </div>
                    <form onSubmit={join} className="flex gap-2">
                      <input
                        value={joinCode}
                        onChange={(e) => { setJoinCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5)); setError(''); }}
                        placeholder="KODE"
                        aria-label="Kode room"
                        autoCapitalize="characters"
                        autoComplete="off"
                        spellCheck={false}
                        className="h-12 min-w-0 flex-1 border-2 border-pink bg-slate-300 px-4 text-center font-mono text-md font-black tracking-[0.3em] text-[#17235c] outline-none placeholder:text-[#17235c]/60 focus:border-pink-500"
                      />
                      <button type="submit" disabled={!ready || joinCode.length !== 5} className={clsx(BTN, 'h-12 shrink-0 px-5')}>
                        Gabung
                      </button>
                    </form>
                  </div>

                  {hint && <p className="text-center text-xs font-bold text-[#17235c]/55">{hint}</p>}
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </PageShell>
  );
}