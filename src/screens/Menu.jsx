import { useEffect, useMemo, useState } from 'react';
import {
  BookOpen, ChevronRight, Coins, Combine, Layers, Library, RotateCcw,
  ShoppingBag, Sparkles, Swords, Volume2, VolumeX,
} from 'lucide-react';
import clsx from 'clsx';
import { useStore } from '../store/useStore.js';
import { ALL_CARDS } from '../data/cards.js';
import { PACK_PRICE } from '../engine/constants.js';
import { sfx } from '../lib/sfx.js';
import PageBg from '../components/HexField.jsx';

const TIPS = [
  'Kalahkan 4 monster lawan untuk memenangkan duel.',
  'Kumpulkan 3 kartu yang sama untuk membuka Fusi Skill.',
  'Gacha: Legenda dijamin muncul paling lambat di tarikan ke-40.',
  'Giliran pertama belum boleh menyerang, siapkan pertahananmu.',
  'Cocokkan elemen monster dengan kelemahan lawan untuk damage lebih besar.',
];

const PANEL = 'rounded-2xl border border-white/10 bg-[#0b1740]/85';
const PRESS = 'transition hover:bg-[#16265c] active:scale-[0.97] focus-visible:outline focus-visible:outline-2 focus-visible:outline-yellow-300';

function IconButton({ label, onClick, children, className }) {
  return (
    <button onClick={onClick} aria-label={label} title={label} className={clsx(PANEL, PRESS, 'grid h-10 w-10 shrink-0 place-items-center !rounded-full', className)}>
      {children}
    </button>
  );
}

function Bar({ value }) {
  return (
    <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
      <div className="h-full rounded-full bg-yellow-300" style={{ width: `${Math.min(100, value)}%` }} />
    </div>
  );
}

export default function Menu({ go }) {
  const { gold, stats, muted, toggleMute, resetAll, collection, decks, activeDeck } = useStore();
  const [tipIdx, setTipIdx] = useState(() => Math.floor(Math.random() * TIPS.length));

  const totalCards = useMemo(() => ALL_CARDS.filter((c) => !c.fused && !c.token).length, []);
  const owned = Object.keys(collection).filter((id) => collection[id] > 0).length;
  const ownedPct = totalCards ? Math.min(100, Math.round((owned / totalCards) * 100)) : 0;
  const games = stats.wins + stats.losses;
  const winRate = games ? Math.round((stats.wins / games) * 100) : 0;
  const xp = stats.wins * 30 + stats.losses * 10 + owned * 5;
  const level = 1 + Math.floor(xp / 400);
  const xpNow = xp % 400;
  const champDone = Math.min(8, stats.wins);
  const deck = decks.find((d) => d.id === activeDeck) || decks[0];

  const missions = [
    { label: 'Menang 3 duel', cur: stats.wins, max: 3 },
    { label: 'Mainkan 5 duel', cur: games, max: 5 },
    { label: 'Kumpulkan 20 kartu', cur: owned, max: 20 },
  ];

  const open = (id) => { sfx.click(); go(id); };

  // pintasan: Spasi = mulai duel
  useEffect(() => {
    const onKey = (e) => {
      if (e.code !== 'Space') return;
      if (['BUTTON', 'INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement?.tagName)) return;
      e.preventDefault();
      sfx.click();
      go('setup');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go]);

  const nav = [
    { id: 'deck', label: 'Decks', icon: Layers },
    { id: 'collection', label: 'Koleksi', icon: Library },
    { id: 'shop', label: 'Toko', icon: ShoppingBag, dot: gold >= PACK_PRICE },
    { id: 'gacha', label: 'Gacha', icon: Sparkles },
    { id: 'fusion', label: 'Fusi', icon: Combine },
    { id: 'rules', label: 'Cara Main', icon: BookOpen },
  ];

  return (
    <div className="page-root no-select relative h-[100dvh] w-full overflow-hidden text-white">
      <PageBg />
      <img src="/bg3.jpg" alt="" aria-hidden className="pointer-events-none absolute inset-0 h-full w-full object-cover" />
      {/* lapisan gelap supaya teks tetap terbaca */}
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#060c28]/60 via-[#060c28]/20 to-[#060c28]/85" />
      <div className="absolute inset-0 z-10 overflow-y-auto">
        <div className="mx-auto flex min-h-full w-full max-w-3xl flex-col gap-4 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))]">
          {/* bar atas: profil, koin, suara, reset */}
          <header className="flex items-center gap-2">
            <div className={clsx(PANEL, 'flex min-w-0 flex-1 items-center gap-3 px-3 py-2')}>
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-yellow-300 text-sm font-black text-slate-900">{level}</span>
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex justify-between gap-2 whitespace-nowrap text-xs font-bold">
                  <span className="hidden sm:inline">Pemain</span>
                  <span className="tabular-nums text-white/60">{xpNow}/400 XP</span>
                </div>
                <Bar value={(xpNow / 400) * 100} />
              </div>
            </div>
            <button onClick={() => open('shop')} className={clsx(PANEL, PRESS, 'flex h-10 items-center gap-1.5 !rounded-full px-3 text-sm font-bold tabular-nums')}>
              <Coins size={15} className="text-yellow-300" /> {gold.toLocaleString()}
            </button>
            <IconButton label="Suara" onClick={toggleMute}>
              {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
            </IconButton>
            <IconButton
              label="Reset progres"
              className="!hidden sm:!grid"
              onClick={() => { if (window.confirm('Hapus semua progres (koleksi, deck, koin) dan mulai dari awal?')) resetAll(); }}
            >
              <RotateCcw size={15} className="text-red-300" />
            </IconButton>
          </header>

          <main className="flex flex-1 flex-col justify-center gap-4">
            {/* judul + tombol utama */}
            <section className="py-4 text-center">
              <h1 className="text-3xl font-black tracking-tight sm:text-4xl">Duel Juara Elemen</h1>
              <p className="mt-1 text-sm text-white/75">Tantangan berikutnya: Juara #{Math.min(8, champDone + 1)}</p>
              <button
                onClick={() => open('setup')}
                className="mx-auto mt-4 flex w-full max-w-sm items-center justify-center gap-3 rounded-2xl bg-gradient-to-b from-yellow-300 to-amber-500 py-4 text-xl font-black text-slate-900 shadow-lg transition hover:brightness-110 active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
              >
                <Swords size={24} /> MULAI DUEL
              </button>
              <button
                onClick={() => open('deck')}
                className={clsx(PANEL, PRESS, 'mx-auto mt-2 flex w-full max-w-sm items-center gap-2 px-4 py-2.5 text-sm')}
              >
                <Layers size={15} className="shrink-0 text-yellow-300" />
                <span className="min-w-0 flex-1 truncate text-left font-bold">{deck ? deck.name : 'Belum ada deck'}</span>
                <span className="text-xs tabular-nums text-white/60">{deck ? deck.cards.length : 0} kartu</span>
                <ChevronRight size={15} className="text-white/60" />
              </button>
            </section>

            <div className="grid gap-3 sm:grid-cols-2">
              {/* rekor + jalur juara */}
              <section className={clsx(PANEL, 'space-y-3 p-4')}>
                <div className="grid grid-cols-3 text-center">
                  {[
                    ['Menang', `${winRate}%`],
                    ['Beruntun', stats.streak || 0],
                    ['Koleksi', `${ownedPct}%`],
                  ].map(([label, value]) => (
                    <div key={label}>
                      <div className="text-xl font-black tabular-nums">{value}</div>
                      <div className="text-[11px] text-white/60">{label}</div>
                    </div>
                  ))}
                </div>
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs font-bold">
                    <span>Jalur Juara</span>
                    <span className="tabular-nums text-white/60">{champDone}/8</span>
                  </div>
                  <div className="flex gap-1">
                    {Array.from({ length: 8 }, (_, i) => (
                      <span key={i} className={clsx('h-2 flex-1 rounded-full', i < champDone ? 'bg-yellow-300' : 'bg-white/10')} />
                    ))}
                  </div>
                </div>
              </section>

              {/* target */}
              <section className={clsx(PANEL, 'space-y-2.5 p-4')}>
                {missions.map((m) => {
                  const cur = Math.min(m.cur, m.max);
                  return (
                    <div key={m.label} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className={clsx('font-bold', cur >= m.max && 'text-green-300')}>{m.label}</span>
                        <span className="tabular-nums text-white/60">{cur >= m.max ? '✓' : `${cur}/${m.max}`}</span>
                      </div>
                      <Bar value={(cur / m.max) * 100} />
                    </div>
                  );
                })}
              </section>
            </div>

            <button
              onClick={() => setTipIdx((i) => (i + 1) % TIPS.length)}
              className="px-4 text-center text-xs text-white/70 transition hover:text-white"
              title="Tips berikutnya"
            >
              💡 {TIPS[tipIdx]}
            </button>
          </main>

          {/* navigasi */}
          <nav className="grid grid-cols-3 gap-2 sm:grid-cols-6">
            {nav.map(({ id, label, icon: Icon, dot }) => (
              <button key={id} onClick={() => open(id)} className={clsx(PANEL, PRESS, 'relative flex flex-col items-center gap-1 py-3 text-xs font-bold')}>
                <Icon size={20} className="text-yellow-300" />
                {label}
                {dot && <span className="absolute right-3 top-2 h-2 w-2 rounded-full bg-red-500" />}
              </button>
            ))}
          </nav>
        </div>
      </div>
    </div>
  );
}