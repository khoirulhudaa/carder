import clsx from 'clsx';
import {
  BookOpen, ChevronRight, Coins, Combine, Globe, Layers, Library, LogOut, RotateCcw,
  ShoppingBag, Sparkles, Swords, Users, Volume2, VolumeX,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import PageBg from '../components/HexField.jsx';
import { PACK_PRICE } from '../engine/constants.js';
import { api } from '../lib/api.js';
import { sfx } from '../lib/sfx.js';
import { useAuth } from '../store/useAuth.js';
import { useStore } from '../store/useStore.js';

const PANEL = 'rounded-2xl border border-white/50 bg-[#0b1740]/85';
const PRESS = 'transition hover:bg-[#16265c] active:scale-[0.97] focus-visible:outline focus-visible:outline-2 focus-visible:outline-yellow-300';

function IconButton({ label, onClick, children, className }) {
  return (
    <button onClick={onClick} aria-label={label} title={label} className={clsx(PANEL, PRESS, 'grid h-12 w-12 shrink-0 place-items-center !rounded-2xl', className)}>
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
  const user = useAuth((s) => s.user);
  const logout = useAuth((s) => s.logout);

  const owned = Object.keys(collection).filter((id) => collection[id] > 0).length;
  const xp = stats.wins * 30 + stats.losses * 10 + owned * 5;
  const level = 1 + Math.floor(xp / 400);
  const xpNow = xp % 400;
  const champDone = Math.min(8, stats.wins);
  const deck = decks.find((d) => d.id === activeDeck) || decks[0];

  const open = (id) => { sfx.click(); go(id); };

  const onLogout = async () => {
    if (!window.confirm('Keluar dari akun?')) return;
    try { await logout(); } catch (err) { window.alert(err.message); }
  };

  // titik merah di menu Teman: ada pengikut yang belum di-follow balik
  const [newFollower, setNewFollower] = useState(false);
  useEffect(() => {
    let alive = true;
    api('/social')
      .then(({ users }) => { if (alive) setNewFollower(users.some((u) => u.follower && !u.following)); })
      .catch(() => {});
    return () => { alive = false; };
  }, []);

  // pintasan: Spasi = mulai duel
  useEffect(() => {
    const onKey = (e) => {
      if (e.code !== 'Space') return;
      if (['BUTTON', 'INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement?.tagName)) return;
      // jangan mulai duel saat ada dialog terbuka (mis. kartu tantangan masuk)
      if (document.querySelector('[role="dialog"], [role="alertdialog"]')) return;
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
    { id: 'friends', label: 'Teman', icon: Users, dot: newFollower },
    { id: 'rules', label: 'Cara Main', icon: BookOpen },
  ];

  return (
    <div className="page-root no-select relative h-[100dvh] w-full overflow-hidden text-white">
      <PageBg />
      <img src="/bg3.jpg" alt="" aria-hidden className="pointer-events-none absolute inset-0 h-full w-full object-cover" />
      {/* lapisan gelap supaya teks tetap terbaca */}
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#060c28]/60 via-[#060c28]/40 to-[#060c28]/80" />
      <div className="absolute inset-0 z-10 overflow-y-auto overflow-x-hidden">
        <div className="mx-auto flex min-h-full w-full max-w-3xl flex-col gap-3 px-3 pb-[max(1rem,env(safe-area-inset-bottom))] pt-[max(0.75rem,env(safe-area-inset-top))] sm:gap-4 sm:px-4 sm:pt-[max(1rem,env(safe-area-inset-top))]">
          {/* bar atas: profil, koin, suara, reset, keluar */}
          <header className="flex items-center gap-2">
            <div className={clsx(PANEL, 'flex h-12 min-w-0 flex-1 items-center gap-3 px-3 py-2')}>
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-yellow-300 text-sm font-black text-slate-900">{level}</span>
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex justify-between gap-2 whitespace-nowrap text-xs font-bold">
                  <span className="hidden min-w-0 truncate sm:inline">{user?.name || 'Pemain'}</span>
                  <span className="ml-auto tabular-nums text-white/60 sm:ml-0">{xpNow}/400 XP</span>
                </div>
                <Bar value={(xpNow / 400) * 100} />
              </div>
            </div>
            <button onClick={() => open('shop')} className={clsx(PANEL, PRESS, 'flex h-12 shrink-0 items-center gap-1.5 !rounded-2xl px-3 text-sm font-bold tabular-nums')}>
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
            <IconButton label="Keluar" onClick={onLogout}>
              <LogOut size={15} />
            </IconButton>
          </header>

          <main className="flex flex-1 flex-col justify-end gap-4">
            {/* judul + tombol utama */}
            <section className="py-2 text-center sm:py-4">
              <h1 className="text-3xl font-black tracking-tight sm:text-4xl">Duel Juara Elemen</h1>
              <p className="mt-1 text-sm text-white/75">Tantangan berikutnya: Juara #{Math.min(8, champDone + 1)}</p>
              <style>{`
                @keyframes lb-shine { 0% { transform: translateX(-140%) skewX(-20deg); } 60%,100% { transform: translateX(420%) skewX(-20deg); } }
                @keyframes lb-glow { 0%,100% { opacity: .55; transform: scale(1); } 50% { opacity: .95; transform: scale(1.06); } }
                @media (prefers-reduced-motion: reduce) { .lb-anim { animation: none !important; } }
              `}</style>
              {/* tombol utama: selebar wadah di HP, lebih lega di layar besar */}
              <div className="relative mx-auto mt-5 w-[min(92vw,420px)] max-w-full sm:mt-6">
                <span
                  className="lb-anim pointer-events-none absolute -inset-3 rounded-full bg-yellow-300/30 blur-xl"
                  style={{ animation: 'lb-glow 2.4s ease-in-out infinite' }}
                />
                <button
                  onClick={() => open('setup')}
                  className="group relative flex w-full items-center justify-center gap-2 overflow-hidden px-8 py-3.5 text-white transition hover:brightness-110 active:translate-y-0.5 sm:gap-3 sm:px-16 sm:py-4"
                  style={{
                    clipPath: 'polygon(6% 0,94% 0,100% 50%,94% 100%,6% 100%,0 50%)',
                    background: 'linear-gradient(180deg,#ffd35a 0%,#f9981a 50%,#e2650c 100%)',
                  }}
                >
                  <span className="lb-anim pointer-events-none absolute inset-y-0 left-0 w-1/5 bg-gradient-to-r from-transparent via-white/55 to-transparent" style={{ animation: 'lb-shine 3.2s ease-in-out infinite' }} />
                  <Swords size={24} className="shrink-0 drop-shadow" />
                  <span
                    className="whitespace-nowrap text-xl font-black italic leading-none tracking-tight sm:text-3xl"
                    style={{ WebkitTextStroke: '3px #7a3405', paintOrder: 'stroke fill', textShadow: '0 2px 0 #7a3405' }}
                  >
                    MULAI DUEL
                  </span>
                  <span className="absolute right-7 top-1.5 hidden rounded bg-black/55 px-1.5 text-[9px] font-bold text-white/90 sm:block">Space</span>
                </button>
              </div>

              {/* mode multiplayer: online (acak / kode room) dan teman */}
              <div className="mx-auto mt-4 grid w-full max-w-sm grid-cols-2 gap-2">
                <button onClick={() => open('online')} className={clsx(PANEL, PRESS, 'flex items-center justify-center gap-2 px-3 py-3 text-sm font-bold')}>
                  <Globe size={16} className="shrink-0 text-yellow-300" />
                  <span className="truncate">Duel Online</span>
                </button>
                <button onClick={() => open('friends')} className={clsx(PANEL, PRESS, 'relative flex items-center justify-center gap-2 px-3 py-3 text-sm font-bold')}>
                  <Users size={16} className="shrink-0 text-cyan-300" />
                  <span className="truncate">Duel Teman</span>
                  {newFollower && <span className="absolute right-2.5 top-2 h-2 w-2 rounded-full bg-red-500" />}
                </button>
              </div>

              <button
                onClick={() => open('deck')}
                className={clsx(PANEL, PRESS, 'mx-auto mt-2 flex w-max items-center gap-2 px-4 py-3 text-sm')}
              >
                <Layers size={15} className="shrink-0 text-yellow-300" />
                <span className="min-w-0 flex-1 truncate text-left font-bold">{deck ? deck.name : 'Belum ada deck'}</span>
                <span className="shrink-0 text-xs tabular-nums text-white/60">{deck ? deck.cards.length : 0} kartu</span>
                <ChevronRight size={15} className="shrink-0 text-white/60" />
              </button>
            </section>
          </main>

          {/* navigasi */}
          <nav className="grid grid-cols-4 gap-2 sm:grid-cols-7">
            {nav.map(({ id, label, icon: Icon, dot }) => (
              <button key={id} onClick={() => open(id)} className={clsx(PANEL, PRESS, 'relative flex min-h-[64px] flex-col items-center justify-center gap-1 px-1 py-3 text-[11px] font-bold sm:text-xs')}>
                <Icon size={20} className="text-yellow-300" />
                <span className="max-w-full truncate">{label}</span>
                {dot && <span className="absolute right-3 top-2 h-2 w-2 rounded-full bg-red-500" />}
              </button>
            ))}
          </nav>
        </div>
      </div>
    </div>
  );
}