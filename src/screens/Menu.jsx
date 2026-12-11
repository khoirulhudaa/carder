import clsx from 'clsx';
import {
  BookOpen, Coins, Combine, Droplet, Flame, Globe, Layers, Leaf, Library, LogOut,
  RotateCcw, ShoppingBag, Swords, Users, Volume2, VolumeX,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { PACK_PRICE } from '../engine/constants.js';
import { api } from '../lib/api.js';
import { sfx } from '../lib/sfx.js';
import Card from '../components/Card.jsx';
import { useAuth } from '../store/useAuth.js';
import { useStore } from '../store/useStore.js';

const TABS = [
  { id: 'main', label: 'Main' },
  { id: 'cards', label: 'Kartu' },
  { id: 'more', label: 'Lainnya' },
];

// gaya bersama untuk bar tab dan bar info pemain
const STRIP = 'flex h-11 w-full bg-white/90';
const SEG = 'flex items-center border-b-4 text-xs font-bold uppercase tracking-wide transition sm:text-sm';
const SEG_ON = 'border-pink-500 bg-[#1f2f7a] text-white';
const SEG_OFF = 'border-transparent text-[#17235c]/70 hover:bg-white';

// tiga kartu di kotak featured: elemen, gold, gradient
const FAN = [
  { id: 'glp_nyx', pos: '-rotate-6 translate-y-2' },          // elemen (Jellycool)
  { id: 'ptr_susanoo', pos: 'z-10 -translate-y-2 scale-105' },    // gold (Zapzeus)
  { id: 'api_penyihir', pos: 'rotate-6 translate-y-2' },        // gradient rainbow (Coatlquaza)
];

function CardFan() {
  return (
    <div aria-hidden className="absolute bottom-4 right-3 flex items-end gap-1 sm:bottom-[-42px] -rotate-[15deg] sm:right-[-40px] sm:gap-2">
      {FAN.map(({ id, pos }) => (
        <div key={id} className={clsx('drop-shadow-xl', pos)}>
          <Card
            id={id}
            size="sm"
            className="!text-[7.5px] sm:!text-[length:clamp(8px,min(1.2vw,2.1vh),19px)]"
          />
        </div>
      ))}
    </div>
  );
}

function Tile({ title, desc, icon: Icon, big, hint, dot, featured, small, onClick, className }) {
  return (
    <button
      onClick={onClick}
      className={clsx(
        'group relative flex flex-col items-start overflow-hidden p-3 text-left shadow-lg transition sm:p-4',
        'hover:!bg-blue-900 hover:!text-white active:scale-[0.98]',
        'focus-visible:outline focus-visible:outline-4 focus-visible:outline-[#35f2c0]',
        featured ? 'bg-[#1b4fd8] text-white' : 'bg-[#eef1f9] text-[#17235c]',
        small ? 'min-h-[104px] sm:min-h-[124px]' : 'min-h-[170px] sm:min-h-[280px]',
        className,
      )}
    >
      <span
        className={clsx(
          'relative z-10 text-lg font-black uppercase leading-[1.05] tracking-tight',
          small ? 'max-w-[70%] sm:text-xl' : 'sm:text-2xl',
          featured && 'text-[#35f2c0]',
        )}
      >
        {title}
      </span>
      {desc && (
        <span className={clsx('relative z-10 mt-1 max-w-[90%] text-xs sm:text-sm', featured ? '!text-white' : 'text-[#17235c]/50 group-hover:!text-white')}>
          {desc}
        </span>
      )}

      {featured ? (
        <CardFan />
      ) : big !== undefined ? (
        <span aria-hidden className="absolute bottom-2 right-3 text-6xl font-black tabular-nums sm:bottom-4 sm:text-8xl">{big}</span>
      ) : (
        <Icon
          aria-hidden
          strokeWidth={1.5}
          className={clsx(
            'absolute bottom-3 right-3 opacity-80 transition group-hover:scale-110',
            small ? 'h-11 w-11 sm:h-14 sm:w-14' : 'h-20 w-20 sm:h-32 sm:w-32',
          )}
        />
      )}

      {hint && <span className="relative z-10 mt-auto hidden rounded bg-[#17235c] px-2 py-0.5 text-[10px] font-bold text-white sm:block">{hint}</span>}
      {dot && <span className="absolute right-2 top-2 h-2.5 w-2.5 rounded-full bg-red-500 ring-2 ring-white" />}
    </button>
  );
}

export default function Menu({ go }) {
  const { gold, stats, muted, toggleMute, resetAll, collection, decks, activeDeck } = useStore();
  const user = useAuth((s) => s.user);
  const logout = useAuth((s) => s.logout);
  const [tab, setTab] = useState('main');

  const owned = Object.keys(collection).filter((id) => collection[id] > 0).length;
  const xp = stats.wins * 30 + stats.losses * 10 + owned * 5;
  const level = 1 + Math.floor(xp / 400);
  const xpNow = xp % 400;
  const deck = decks.find((d) => d.id === activeDeck) || decks[0];

  const open = (id) => { sfx.click(); go(id); };

  const onLogout = async () => {
    if (!window.confirm('Keluar dari akun?')) return;
    try { await logout(); } catch (err) { window.alert(err.message); }
  };

  const onReset = () => {
    if (window.confirm('Hapus semua progres (koleksi, deck, koin) dan mulai dari awal?')) resetAll();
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

  const tile = {
    duel: { key: 'duel', title: 'Mulai Duel', desc: 'Pilih lawan lalu bertanding', icon: Swords, hint: 'SPACE', onClick: () => open('setup') },
    deck: { key: 'deck', title: 'Deck Aktif', desc: deck ? deck.name : 'Belum ada deck', icon: Layers, big: deck ? deck.cards.length : 0, onClick: () => open('deck') },
    online: { key: 'online', title: 'Duel Online', desc: 'Lawan acak atau pakai kode room', icon: Globe, onClick: () => open('online') },
    friends: { key: 'friends', title: 'Duel Teman', icon: Users, dot: newFollower, onClick: () => open('friends') },
    collection: { key: 'collection', title: 'Koleksi', desc: `${owned} kartu berbeda dimiliki`, icon: Library, onClick: () => open('collection') },
    shop: { key: 'shop', title: 'Toko', icon: ShoppingBag, dot: gold >= PACK_PRICE, onClick: () => open('shop') },
    fusion: { key: 'fusion', title: 'Fusi', icon: Combine, onClick: () => open('fusion') },
    rules: { key: 'rules', title: 'Cara Main', desc: 'Pelajari aturan duel', icon: BookOpen, onClick: () => open('rules') },
    sound: { key: 'sound', title: 'Suara', desc: muted ? 'Mati' : 'Nyala', icon: muted ? VolumeX : Volume2, onClick: toggleMute },
    reset: { key: 'reset', title: 'Reset Progres', icon: RotateCcw, onClick: onReset },
    logout: { key: 'logout', title: 'Keluar', icon: LogOut, onClick: onLogout },
  };

  // top: dua kotak tinggi + satu kotak biru lebar; bottom: kotak kecil
  const layout = {
    main: { top: [tile.duel, tile.deck, tile.online], bottom: [tile.friends, tile.collection, tile.shop, tile.fusion] },
    cards: { top: [tile.deck, { ...tile.fusion, desc: 'Gabungkan kartu' }, tile.collection], bottom: [tile.shop] },
    more: { top: [tile.rules, tile.sound, { ...tile.friends, desc: 'Cari dan ikuti pemain' }], bottom: [tile.reset, tile.logout] },
  }[tab];

  const tabDot = { main: newFollower || gold >= PACK_PRICE };

  return (
    <div className="page-root flex justify-center items-center no-select relative h-screen w-screen overflow-hidden text-white">
      <img src="/bg3.jpg" alt="" aria-hidden className="pointer-events-none absolute inset-0 h-full w-full object-cover" />
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#2a3578]/85 via-[#4a5aa8]/65 to-[#1c2560]/90" />

      <div className="absolute h-screen flex justify-center items-center inset-0 z-10 overflow-y-auto overflow-x-hidden">
        <div className="mx-auto flex min-h-[94vh] bg-white/20 w-full max-w-7xl flex-col px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-4">
          <main className="flex flex-1 flex-col py-3">
            {/* tab dan info pemain: sejajar, bentuk dan gaya sama */}
            <div className="mb-2 flex flex-col gap-2 md:flex-row md:justify-between">
              <nav className={clsx(STRIP, 'md:flex-1')}>
                {TABS.map(({ id, label }) => (
                  <button
                    key={id}
                    onClick={() => { sfx.click(); setTab(id); }}
                    aria-pressed={tab === id}
                    className={clsx(SEG, 'relative flex-1 justify-center', tab === id ? SEG_ON : SEG_OFF)}
                  >
                    {label}
                    {tab !== id && tabDot[id] && <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-red-500" />}
                  </button>
                ))}
              </nav>

              <div className={clsx(STRIP, 'md:flex-1')}>
                <div className={clsx(SEG, SEG_ON, 'min-w-0 flex-1 gap-2 px-3')}>
                  <span className="shrink-0 text-[#35f2c0]">LV {level}</span>
                  <span className="truncate">{user?.name || 'Pemain'}</span>
                </div>
                <div className={clsx(SEG, 'flex-1 flex-col justify-center gap-1 border-transparent px-3 text-[#17235c]/70')}>
                  <span className="whitespace-nowrap leading-none tabular-nums">{xpNow}/400 XP</span>
                  <span className="block h-1 w-full bg-[#17235c]/15">
                    <span className="block h-full bg-pink-500" style={{ width: `${(xpNow / 400) * 100}%` }} />
                  </span>
                </div>
                <button onClick={() => open('shop')} aria-label="Koin, buka toko" className={clsx(SEG, SEG_OFF, 'flex-1 justify-center gap-1.5 tabular-nums')}>
                  <Coins size={15} className="text-amber-600" /> {gold.toLocaleString()}
                </button>
              </div>
            </div>

            {/* kotak menu */}
            <div className="grid flex-[2] grid-cols-2 gap-2 sm:grid-cols-4">
              {layout.top.map(({ key, ...t }, i) => (
                <Tile key={key} {...t} featured={i === 2} className={i === 2 ? 'col-span-2 !min-h-[130px] sm:!min-h-[180px]' : undefined} />
              ))}
            </div>
            <div className="mt-2 grid flex-1 grid-cols-2 gap-2 sm:flex">
              {layout.bottom.map(({ key, desc, ...t }) => (
                <Tile key={key} {...t} small className="sm:flex-1" />
              ))}
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}