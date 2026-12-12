import clsx from 'clsx';
import { ArrowLeft, Crown, RefreshCw, Swords, Trophy } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import Card from '../components/Card.jsx';
import { CARDS } from '../data/cards.js';
import { fetchLeaderboard } from '../lib/ranked.js';
import { sfx } from '../lib/sfx.js';
import { useAuth } from '../store/useAuth.js';

const cleanDeck = (deck) => [...new Set((Array.isArray(deck) ? deck : [])
  .filter((id) => typeof id === 'string' && Object.hasOwn(CARDS, id)))].slice(0, 60);

// gaya sama dengan Menu.jsx
const STRIP = 'flex h-11 w-full bg-white/90';
const SEG = 'flex items-center border-b-4 text-xs font-bold uppercase tracking-wide transition sm:text-sm';
const SEG_ON = 'border-pink-500 bg-[#1f2f7a] text-white';
const SEG_OFF = 'border-transparent text-[#17235c]/70 hover:bg-white';

const TABS = [
  { id: 'players', label: 'Top Poin', icon: Trophy },
  { id: 'cards', label: 'Top Kartu', icon: Swords },
];

const MEDAL = ['text-[#c98f00]', 'text-[#7d8799]', 'text-[#b0703a]']; // emas, perak, perunggu

// cadangan kalau server belum mengirim aturan; samakan dengan RULES di server/leaderboard.js
const DEFAULT_RULES = {
  aiWin: { mudah: 5, normal: 15, sulit: 30 },
  pvpWin: 40,
  pvpLoss: -10,
  topPlayers: 100,
  topCards: 10,
  minCardPlays: 20,
};

function daysLeft(end) {
  const t = new Date(end).getTime();
  if (Number.isNaN(t)) return 0;
  return Math.max(0, Math.ceil((t - Date.now()) / 86400000));
}

function Rank({ n }) {
  return (
    <span className={clsx('w-10 shrink-0 text-right text-lg font-black tabular-nums', MEDAL[n - 1] || 'text-[#17235c]/60')}>
      {n <= 3 ? <Crown size={15} className="mr-0.5 inline -translate-y-px" aria-hidden /> : null}
      {n}
    </span>
  );
}

function Avatar({ name, src }) {
  return src ? (
    <img src={src} alt="" referrerPolicy="no-referrer" className="h-9 w-9 shrink-0 rounded-full bg-[#17235c]/10 object-cover" />
  ) : (
    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#1f2f7a] text-sm font-black uppercase text-white" aria-hidden>
      {(name || '?').slice(0, 1)}
    </span>
  );
}

function PlayerRow({ p, mine }) {
  return (
    <li className={clsx('flex items-center gap-3 border-b border-[#17235c]/10 px-3 py-2', mine && 'bg-pink-100')}>
      <Rank n={p.rank} />
      <Avatar name={p.name} src={p.avatar} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-bold leading-tight">{p.name}{mine && <span className="ml-1.5 rounded bg-pink-500 px-1.5 py-px text-[10px] font-black uppercase text-white">Kamu</span>}</p>
        <p className="text-[11px] tabular-nums text-[#17235c]/60">{p.wins}M · {p.losses}K</p>
      </div>
      <p className="text-right text-lg font-black tabular-nums leading-none">
        {Number(p.points || 0).toLocaleString()}<span className="ml-1 text-[10px] font-bold text-[#17235c]/50">PT</span>
      </p>
    </li>
  );
}

function CardRow({ c, rank }) {
  const d = CARDS[c.id];
  if (!d) return null;
  const pct = Math.round(c.rate * 1000) / 10;
  return (
    <li className="flex items-center gap-3 border-b border-[#17235c]/10 px-3 py-2">
      <Rank n={rank} />
      <div className="pointer-events-none relative shrink-0" style={{ width: 50, height: 80 }} aria-hidden>
        <Card id={c.id} size="sm" className="!text-[5px]" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-bold leading-tight">{d.name}</p>
        <div className="mt-1.5 h-2 w-full bg-[#17235c]/15">
          <div className="h-full bg-pink-500" style={{ width: `${Math.min(100, pct)}%` }} />
        </div>
        <p className="mt-1 text-[11px] tabular-nums text-[#17235c]/60">{c.won} menang dari {c.played} duel</p>
      </div>
      <p className="text-right text-lg font-black tabular-nums leading-none">{pct}<span className="text-xs">%</span></p>
    </li>
  );
}

export default function Leaderboard({ onBack }) {
  const myId = useAuth((s) => s.user?.id);
  const [tab, setTab] = useState('players');
  const [scope, setScope] = useState('season'); // daftar kartu: musim ini | semua waktu
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    let alive = true;
    setLoading(true);
    setError('');
    fetchLeaderboard(scope)
      .then((d) => { if (alive) setData(d); })
      .catch((err) => { if (alive) setError(err.message || 'Gagal memuat peringkat'); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [scope]);
  useEffect(() => load(), [load]);

  // aturan dari server digabung dengan default, jadi field yang hilang tidak membuat crash
  const rules = useMemo(() => ({
    ...DEFAULT_RULES,
    ...(data?.rules || {}),
    aiWin: { ...DEFAULT_RULES.aiWin, ...(data?.rules?.aiWin || {}) },
  }), [data]);

  const players = data?.players ?? [];

  // id kartu yang tidak dikenal klien dibuang, lalu dipotong ke jumlah teratas
  const cards = useMemo(
    () => (data?.cards ?? []).filter((c) => CARDS[c.id]).slice(0, rules.topCards),
    [data, rules.topCards],
  );
  const mineInList = players.some((p) => p.id === myId);

  return (
    <div className="page-root no-select relative flex h-screen w-screen items-center justify-center overflow-hidden text-white">
      <img src="/bg3.jpg" alt="" aria-hidden className="pointer-events-none absolute inset-0 h-full w-full object-cover" />
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#2a3578]/85 via-[#4a5aa8]/65 to-[#1c2560]/90" />

    <div className="absolute inset-0 z-10 h-screen items-center flex justify-center overflow-hidden">
        <div className="flex h-[92vh] w-full max-w-7xl flex-col gap-2 bg-white/20 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-4">
        {/* header */}
        <div className={STRIP}>
            <button onClick={() => { sfx.click(); onBack(); }} className={clsx(SEG, SEG_OFF, 'gap-1.5 px-4')} aria-label="Kembali">
            <ArrowLeft size={16} /> <span className="hidden sm:inline">Kembali</span>
            </button>
            <div className={clsx(SEG, SEG_ON, 'min-w-0 flex-1 justify-center gap-2 px-3')}>
            <Trophy size={16} className="shrink-0 text-[#35f2c0]" />
            <span className="truncate">Peringkat Global</span>
            </div>
            <button onClick={() => { sfx.click(); load(); }} disabled={loading} className={clsx(SEG, SEG_OFF, 'px-4 disabled:opacity-50')} aria-label="Muat ulang">
            <RefreshCw size={16} className={loading ? 'animate-spin' : undefined} />
            </button>
        </div>

        {/* tab */}
        <nav className={STRIP}>
            {TABS.map(({ id, label, icon: Icon }) => (
            <button
                key={id}
                onClick={() => { sfx.click(); setTab(id); }}
                aria-pressed={tab === id}
                className={clsx(SEG, 'flex-1 justify-center gap-2', tab === id ? SEG_ON : SEG_OFF)}
            >
                <Icon size={15} /> {label}
            </button>
            ))}
        </nav>

        {/* info musim / pilihan cakupan */}
        <div className="flex min-h-9 flex-wrap items-center justify-between gap-x-3 gap-y-1 bg-[#1f2f7a]/85 px-3 py-1.5 text-xs font-bold">
            {tab === 'players' ? (
            <>
                <span>Musim {data?.season?.label || '…'} · Top {rules.topPlayers}</span>
                {data?.season?.end && <span className="text-[#35f2c0]">Berakhir {daysLeft(data.season.end)} hari lagi</span>}
            </>
            ) : (
            <>
                <span>Top {rules.topCards} winrate · min. {rules.minCardPlays} duel</span>
                <span className="flex gap-1">
                {[['season', 'Musim ini'], ['all', 'Semua waktu']].map(([id, label]) => (
                    <button
                    key={id}
                    onClick={() => { sfx.click(); setScope(id); }}
                    aria-pressed={scope === id}
                    className={clsx('px-2 py-0.5 text-[11px] uppercase transition', scope === id ? 'bg-pink-500 text-white' : 'bg-white/90 text-[#17235c]/70 hover:bg-white')}
                    >
                    {label}
                    </button>
                ))}
                </span>
            </>
            )}
        </div>

        {/* daftar */}
        <div className="min-h-0 flex-1 overflow-y-auto bg-[#eef1f9] text-[#17235c] shadow-lg">
            {error && (
            <div className="p-6 text-center">
                <p role="alert" className="text-sm font-bold text-red-700">{error}</p>
                <button className="btn mt-3" onClick={load}>Coba lagi</button>
            </div>
            )}
            {!error && !data && <p className="p-6 text-center text-sm font-bold text-[#17235c]/60">Memuat…</p>}

            {!error && data && tab === 'players' && (
            players.length ? (
                <ol>{players.map((p) => <PlayerRow key={p.id} p={p} mine={p.id === myId} />)}</ol>
            ) : (
                <p className="p-8 text-center text-sm text-[#17235c]/60">Belum ada pemain yang mencetak poin musim ini. Menangkan duel untuk jadi yang pertama!</p>
            )
            )}

            {!error && data && tab === 'cards' && (
            cards.length ? (
                <ol>{cards.map((c, i) => <CardRow key={c.id} c={c} rank={i + 1} />)}</ol>
            ) : (
                <p className="p-8 text-center text-sm text-[#17235c]/60">Belum ada kartu yang dipakai minimal {rules.minCardPlays} duel. Daftar akan muncul setelah datanya cukup.</p>
            )
            )}
        </div>

        {/* posisi sendiri kalau di luar Top 100 */}
        {tab === 'players' && data && !error && !mineInList && (
            <div className="flex items-center justify-between bg-pink-100 px-3 py-2 text-sm font-bold text-[#17235c]">
            <span>Posisimu</span>
            {data.me?.rank ? (
                <span className="tabular-nums">#{data.me.rank} · {Number(data.me.points || 0).toLocaleString()} PT · {data.me.wins}M {data.me.losses}K</span>
            ) : (
                <span className="text-[#17235c]/60">Belum punya poin musim ini</span>
            )}
            </div>
        )}

        {/* cara dapat poin */}
        {tab === 'players' && (
            <p className="px-1 text-[11px] leading-snug text-white/85">
            Poin: menang vs komputer Mudah +{rules.aiWin.mudah}, Normal +{rules.aiWin.normal}, Sulit +{rules.aiWin.sulit}.
            Duel online menang +{rules.pvpWin}, kalah {rules.pvpLoss}. Poin direset tiap 3 bulan.
            </p>
        )}
        </div>
    </div>
    </div>
  );
}