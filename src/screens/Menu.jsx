import clsx from 'clsx';
import { motion, useReducedMotion } from 'framer-motion';
import {
  BookOpen,
  ChevronLeft, ChevronRight,
  Coins, Zap,
  Globe, Layers,
  Library, LogOut,
  RotateCcw, ShoppingBag, Swords, Trophy, Users, Volume2, VolumeX
} from 'lucide-react';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import Card from '../components/Card.jsx';
import { PACK_PRICE } from '../engine/constants.js';
import { api } from '../lib/api.js';
import { sfx } from '../lib/sfx.js';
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

// ukuran ikon yang dikecilkan (bawaan: kotak besar 80/128px, kotak kecil 44/56px)
// batas koin: 1 miliar. Dipakai untuk garis progress di strip info.
const MAX_GOLD = 1_000_000_000;

const ICON_BIG = 'h-12 w-12 sm:h-[4.5rem] sm:w-[4.5rem]';

// tiga kartu di kotak featured: tiap menu featured punya trio sendiri
// (kartu tengah = paling menonjol, tampil paling depan)
const FANS = {
  online: ['glp_nyx', 'ptr_susanoo', 'api_penyihir'],
  collection: ['api_pemanah', 'ptr_siput', 'api_penyembur'],
  friends: ['api_phoenix', 'alm_lebah', 'api_pendekar'],
};

// pose kartu: diam vs. saat kotak di-hover (melebar, naik, dan membesar)
const FAN_REST = [
  { x: 0, y: 8, rotate: -6, scale: 1 },
  { x: 0, y: -8, rotate: 0, scale: 1.05 },
  { x: 0, y: 8, rotate: 6, scale: 1 },
];
const FAN_HOT = [
  { x: -22, y: -14, rotate: -13, scale: 1.2 },
  { x: 0, y: -30, rotate: 0, scale: 1.32 },
  { x: 22, y: -14, rotate: 13, scale: 1.2 },
];

function CardFan({ cards, hot }) {
  const reduce = useReducedMotion();
  return (
    <div aria-hidden className="absolute right-3 top-3 flex items-end gap-1 -rotate-[15deg] sm:bottom-[-42px] sm:top-auto sm:right-[-40px] sm:gap-2">
      {cards.map((id, i) => (
        // lapisan luar: berpindah pose (spring); lapisan dalam: melayang pelan selama di-hover
        <motion.div
          key={id}
          className={clsx('drop-shadow-xl', i === 1 && 'z-10')}
          style={{ transformOrigin: '50% 100%' }}
          initial={false}
          animate={hot ? FAN_HOT[i] : FAN_REST[i]}
          transition={{ type: 'spring', stiffness: 230, damping: 17, delay: hot ? i * 0.04 : 0 }}
        >
          <motion.div
            animate={hot && !reduce ? { y: [0, -9, 0], rotate: [0, i === 1 ? 0 : (i - 1) * 2.5, 0] } : { y: 0, rotate: 0 }}
            transition={hot && !reduce
              ? { duration: 1.6, ease: 'easeInOut', repeat: Infinity, delay: 0.4 + i * 0.2 }
              : { duration: 0.25 }}
          >
            <Card
              id={id}
              size="sm"
              className="!text-[8px] sm:!text-[length:clamp(8px,min(1.2vw,2.1vh),19px)]"
            />
          </motion.div>
        </motion.div>
      ))}
    </div>
  );
}

function Tile({ title, desc, info, icon: Icon, iconClass, fan, big, dot, featured, small, onClick, className }) {
  const [hot, setHot] = useState(false); // hover / fokus: menggerakkan kartu di kotak featured
  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHot(true)}
      onMouseLeave={() => setHot(false)}
      onFocus={() => setHot(true)}
      onBlur={() => setHot(false)}
      className={clsx(
        // mobile: justify-end = judul + deskripsi menumpuk di kiri bawah
        'group relative flex flex-col items-start overflow-hidden p-4 text-left shadow-lg transition max-sm:justify-end sm:p-4',
        'hover:!bg-[#1b4fd8] hover:!text-white active:scale-[0.98]',
        'focus-visible:outline focus-visible:outline-4 focus-visible:outline-[#35f2c0]',
        featured ? 'bg-[#1b4fd8] text-white' : 'bg-[#eef1f9] text-[#17235c]',
        small ? 'sm:min-h-[124px]' : 'sm:min-h-[280px]',
        className,
      )}
    >
      <span
        className={clsx(
          'relative z-10 text-xl font-black uppercase leading-[1.05] tracking-tight',
          small ? 'max-w-[90%] sm:max-w-[70%] sm:text-xl' : 'sm:text-2xl',
          featured && 'text-[#35f2c0]',
        )}
      >
        {title}
      </span>
      {desc && (
        <span className={clsx('relative z-10 mt-1 max-w-[90%] text-sm', info && 'max-sm:hidden', featured ? '!text-white' : 'text-[#17235c]/50 group-hover:!text-white')}>
          {desc}
        </span>
      )}
      {info && (
        <span className={clsx('relative z-10 mt-1 max-w-[90%] text-sm leading-snug line-clamp-2 sm:hidden', featured ? '!text-white' : 'text-[#17235c]/60 group-hover:!text-white')}>
          {info}
        </span>
      )}

      {featured ? (
        <CardFan cards={fan || FANS.online} hot={hot} />
      ) : big !== undefined ? (
        <span
          aria-hidden
          className="absolute left-3 bottom-20 text-5xl font-normal tabular-nums sm:bottom-3 sm:top-auto sm:text-7xl"
        >
          {big}
        </span>
      ) : (
        <Icon
          aria-hidden
          strokeWidth={1.5}
          className={clsx(
            // mobile: kanan atas; sm+: kanan bawah seperti semula
            'absolute left-3 bottom-20 opacity-80 transition group-hover:scale-110 sm:bottom-3 sm:top-auto sm:right-3',
            iconClass || (small ? 'h-10 w-10 sm:h-14 sm:w-14' : 'h-16 w-16 sm:h-32 sm:w-32'),
          )}
        />
      )}
      {/* titik merah: di mobile pindah ke kiri atas supaya tidak menabrak ikon */}
      {dot && <span className="absolute left-2 top-2 h-2.5 w-2.5 rounded-full bg-red-500 ring-2 ring-white sm:left-auto sm:right-2" />}
    </button>
  );
}

// isi modal konfirmasi
const CONFIRM = {
  logout: {
    icon: LogOut,
    title: 'Keluar Akun',
    text: 'Kamu perlu masuk lagi untuk melanjutkan bermain.',
    yes: 'Keluar',
    tone: 'bg-[#1f2f7a] border-pink-500',
  },
  reset: {
    icon: RotateCcw,
    title: 'Reset Progres',
    text: 'Semua koleksi, deck, dan koin akan dihapus. Tindakan ini tidak bisa dibatalkan.',
    yes: 'Hapus Semua',
    tone: 'bg-red-600 border-red-900',
  },
};

function ConfirmModal({ type, onClose, onConfirm }) {
  const { icon: Icon, title, text, yes, tone } = CONFIRM[type];
  const ref = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  // showModal: fokus terkunci di dalam modal dan Esc otomatis menutup
  useEffect(() => {
    const el = ref.current;
    if (!el.open) el.showModal();
  }, []);

  const submit = async () => {
    setBusy(true);
    setError('');
    try {
      await onConfirm();
      onClose();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  const btn = 'h-11 flex-1 border-b-4 text-xs font-bold uppercase tracking-wide transition active:scale-[0.98] disabled:opacity-50 focus-visible:outline focus-visible:outline-4 focus-visible:outline-[#35f2c0] sm:text-sm';

  return (
    <dialog
      ref={ref}
      role="alertdialog"
      aria-labelledby="confirm-title"
      aria-describedby="confirm-text"
      onClose={onClose}
      onCancel={(e) => { if (busy) e.preventDefault(); }}
      className="m-auto w-[min(92vw,420px)] bg-[#eef1f9] p-0 text-[#17235c] shadow-2xl backdrop:bg-[#0b1238]/70 backdrop:backdrop-blur-sm"
    >
      <div className={clsx('flex items-center gap-3 border-b-4 px-5 py-4 text-white', tone)}>
        <Icon size={22} strokeWidth={2.5} aria-hidden />
        <h2 id="confirm-title" className="text-lg font-black uppercase leading-none tracking-tight">{title}</h2>
      </div>
      <div className="px-5 py-5">
        <p id="confirm-text" className="text-sm leading-relaxed text-[#17235c]/70">{text}</p>
        {error && <p role="alert" className="mt-3 bg-red-100 px-3 py-2 text-xs font-bold text-red-700">{error}</p>}
      </div>
      <div className="flex gap-2 px-5 pb-5">
        <button autoFocus disabled={busy} onClick={onClose} className={clsx(btn, 'border-transparent bg-white text-[#17235c]/70 hover:bg-blue-900 hover:text-white')}>
          Batal
        </button>
        <button disabled={busy} onClick={submit} className={clsx(btn, 'text-white hover:brightness-110', tone)}>
          {busy ? 'Memproses...' : yes}
        </button>
      </div>
    </dialog>
  );
}

export default function Menu({ go }) {
  const { gold, stats, muted, toggleMute, resetAll, collection, decks, activeDeck } = useStore();
  const user = useAuth((s) => s.user);
  const logout = useAuth((s) => s.logout);
  const [tab, setTab] = useState('main');
  const activeRef = useRef(0);
  const [dragging, setDragging] = useState(false);
  const drag = useRef({ down: false, x: 0, left: 0, moved: false });
  const [isMobile, setIsMobile] = useState(() => window.matchMedia('(max-width: 639px)').matches);
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 639px)');
    const on = () => setIsMobile(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);

  const owned = Object.keys(collection).filter((id) => collection[id] > 0).length;
  const xp = stats.wins * 30 + stats.losses * 10 + owned * 5;
  const level = 1 + Math.floor(xp / 400);
  const xpNow = xp % 400;
  const goldPct = Math.min(100, Math.max(0, (gold / MAX_GOLD) * 100));
  const deck = decks.find((d) => d.id === activeDeck) || decks[0];

  const open = (id) => { sfx.click(); go(id); };

  // modal konfirmasi: null | 'logout' | 'reset'
  const [confirm, setConfirm] = useState(null);
  const ask = (type) => { sfx.click(); setConfirm(type); };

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
    duel: { key: 'duel', title: 'Mulai Duel', desc: 'Pilih lawan lalu bertanding', info: 'Pilih lawan dan mulai bertanding', icon: Swords, iconClass: ICON_BIG, onClick: () => open('setup') },
    deck: { key: 'deck', title: 'Deck Aktif', desc: deck ? deck.name : 'Belum ada deck', info: deck ? `${deck.name} · ${deck.cards.length} kartu` : 'Belum ada deck', icon: Layers, big: deck ? deck.cards.length : 0, onClick: () => open('deck') },
    online: { key: 'online', title: 'Duel Online', desc: 'Lawan acak atau pakai kode room', info: 'Lawan acak atau pakai kode room', icon: Globe, fan: FANS.online, onClick: () => open('online') },
    friends: { key: 'friends', title: 'Duel Teman', info: 'Cari, ikuti, dan tantang temanmu', icon: Users, fan: FANS.friends, dot: newFollower, onClick: () => open('friends') },
    collection: { key: 'collection', title: 'Koleksi', desc: `${owned} kartu berbeda dimiliki`, info: `${owned} kartu berbeda dimiliki`, icon: Library, fan: FANS.collection, onClick: () => open('collection') },
    shop: { key: 'shop', title: 'Toko', info: 'Beli pack kartu dengan koinmu', icon: ShoppingBag, dot: gold >= PACK_PRICE, iconClass: ICON_BIG, onClick: () => open('shop') },
    leaderboard: { key: 'leaderboard', title: 'Peringkat', info: 'Lihat pemain terbaik', icon: Trophy, onClick: () => open('leaderboard') },
    rules: { key: 'rules', title: 'Cara Main', desc: 'Pelajari aturan duel', info: 'Pelajari aturan duel', icon: BookOpen, iconClass: ICON_BIG, onClick: () => open('rules') },
    sound: { key: 'sound', title: 'Suara', desc: muted ? 'Mati' : 'Nyala', info: muted ? 'Suara mati, ketuk untuk menyalakan' : 'Suara nyala, ketuk untuk mematikan', icon: muted ? VolumeX : Volume2, iconClass: ICON_BIG, onClick: toggleMute },
    reset: { key: 'reset', title: 'Reset Progres', info: 'Hapus koleksi, deck, dan koin', icon: RotateCcw, onClick: () => ask('reset') },
    logout: { key: 'logout', title: 'Keluar', info: 'Keluar dari akunmu', icon: LogOut, onClick: () => ask('logout') },
  };

  const layout = {
    main: { top: [tile.duel, tile.deck, tile.online], bottom: [tile.friends, tile.collection, tile.shop, tile.leaderboard] },
    cards: { top: [tile.deck, tile.shop, tile.collection], bottom: [tile.reset] },
    more: { top: [tile.rules, tile.sound, { ...tile.friends, desc: 'Cari dan ikuti pemain', info: 'Cari dan ikuti pemain' }], bottom: [tile.logout] },
  }[tab];

  const slides = (() => {
    const items = [
      ...layout.top.map((t, i) => ({ t, featured: i === 2 })),
      ...layout.bottom.map((t) => ({ t, featured: false })),
    ];

    // tab Main di mobile: pasangan Mulai Duel + Deck Aktif jadi slide ke-2
    if (tab === 'main') {
      const order = ['online', 'friends', 'duel', 'deck', 'collection', 'shop', 'leaderboard'];
      items.sort((a, b) => order.indexOf(a.t.key) - order.indexOf(b.t.key));
    }

    const out = [];
    for (let i = 0; i < items.length; i += 2) out.push(items.slice(i, i + 2));
    return out;
  })();

  const tabDot = { main: newFollower || gold >= PACK_PRICE };

  const scroller = useRef(null);
  const [active, setActive] = useState(0);
  const [count, setCount] = useState(0);
  const [edge, setEdge] = useState({ left: false, right: true });

  // hitung kartu yang paling dekat ke tengah, lalu atur scale/opacity tiap kartu
  const update = useCallback(() => {
    const el = scroller.current;
    if (!el) return;
    const box = el.getBoundingClientRect();
    const cx = box.left + box.width / 2;
    const slides = [...el.querySelectorAll('[data-slide]')];
    let best = 0, bestD = Infinity;
    slides.forEach((s, i) => {
      const r = s.getBoundingClientRect();
      const d = Math.abs(r.left + r.width / 2 - cx);
      if (d < bestD) { bestD = d; best = i; }
      const k = Math.min(1, d / (r.width + 8));
      s.style.setProperty('--s', (1 - 0.06 * k).toFixed(3)); // tetangga ~0.94
      s.style.setProperty('--o', (1 - 0.3 * k).toFixed(3));  // tetangga masih jelas
    });
    setActive(best);
    activeRef.current = best;
    setCount(slides.length);
    setEdge({
      left: el.scrollLeft > 8,
      right: el.scrollLeft < el.scrollWidth - el.clientWidth - 8,
    });
  }, []);

  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    let raf = 0;
    const onScroll = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(update); };
    el.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [update]);

  // tab Main mulai dari slide ke-2, tab lain dari slide pertama
  useLayoutEffect(() => {
    const el = scroller.current;
    if (!el) return;
    if (isMobile) {
      const start = tab === 'main' ? 1 : 0;
      const target = el.querySelectorAll('[data-slide]')[start];
      target?.scrollIntoView({ behavior: 'instant', inline: 'center', block: 'nearest' });
    } else {
      el.scrollTo({ left: 0 });
    }
    update();
  }, [tab, isMobile, update]);

  // cari slide yang paling dekat ke tengah, langsung dari DOM
  const nearestIndex = () => {
    const el = scroller.current;
    const slides = [...el.querySelectorAll('[data-slide]')];
    const box = el.getBoundingClientRect();
    const cx = box.left + box.width / 2;
    let best = 0, bestD = Infinity;
    slides.forEach((s, i) => {
      const r = s.getBoundingClientRect();
      const d = Math.abs(r.left + r.width / 2 - cx);
      if (d < bestD) { bestD = d; best = i; }
    });
    return { slides, best, box };
  };

  // geser agar slide ke-i berada tepat di tengah
  const goSlide = (i) => {
    const el = scroller.current;
    if (!el) return;
    const { slides, box } = nearestIndex();
    const s = slides[i];
    if (!s) return;
    const r = s.getBoundingClientRect();
    const delta = (r.left + r.width / 2) - (box.left + box.width / 2);
    el.scrollTo({ left: el.scrollLeft + delta, behavior: 'smooth' });
  };

  const step = (dir) => {
    sfx.click();
    const { slides, best } = nearestIndex();
    goSlide(Math.max(0, Math.min(slides.length - 1, best + dir)));
  };

// drag dengan mouse (sentuhan sudah native)
const onPointerDown = (e) => {
  if (e.pointerType !== 'mouse' || e.button !== 0) return;
  const el = scroller.current;
  drag.current = { down: true, x: e.clientX, left: el.scrollLeft, moved: false };
};

const onPointerMove = (e) => {
  const d = drag.current;
  if (!d.down) return;
  const dx = e.clientX - d.x;
  if (!d.moved && Math.abs(dx) > 6) {
    d.moved = true;
    setDragging(true); // matikan snap selama drag
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  if (d.moved) scroller.current.scrollLeft = d.left - dx;
};
const endDrag = () => {
  const d = drag.current;
  if (!d.down) return;
  d.down = false;
  if (d.moved) {
    setDragging(false);
    requestAnimationFrame(() => goSlide(nearestIndex().best)); // rapikan ke kartu terdekat
  }
};

// klik: abaikan kalau habis drag; di mobile, klik kartu samping = pindah ke tengah dulu
const onClickCapture = (e) => {
  if (drag.current.moved) {
    e.preventDefault(); e.stopPropagation();
    drag.current.moved = false;
    return;
  }
  if (!window.matchMedia('(max-width: 639px)').matches) return;
  const slides = [...scroller.current.querySelectorAll('[data-slide]')];
  const i = slides.indexOf(e.target.closest('[data-slide]'));
  if (i >= 0 && i !== activeRef.current) {
    e.preventDefault(); e.stopPropagation();
    goSlide(i);
  }
};

  return (
    <div className="page-root flex justify-center items-center no-select relative h-dvh w-screen overflow-hidden text-white">
      <img src="/bg3.jpg" alt="" aria-hidden className="pointer-events-none absolute inset-0 h-full w-full object-cover" />
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#2a3578]/85 via-[#4a5aa8]/65 to-[#1c2560]/90" />

      <div className="absolute inset-0 z-10 flex h-dvh items-center justify-center overflow-x-hidden max-sm:overflow-y-hidden sm:overflow-y-auto">
        <div className="mx-auto flex min-h-[94vh] max-sm:h-full max-sm:min-h-0 bg-white/20 w-full max-w-7xl flex-col px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-4">
            <main className="flex min-h-0 flex-1 flex-col py-2 sm:py-3">
            {/* tab dan info pemain: sejajar, bentuk dan gaya sama */}
            <div className="mb-2 flex shrink-0 flex-col gap-2 md:flex-row md:justify-between">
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

              {/* HP: nama satu baris penuh, XP dan koin berdampingan di bawahnya; sm ke atas: tiga kolom sejajar */}
              <div className="grid w-full min-w-0 grid-cols-2 bg-white/90 sm:flex sm:h-11 md:flex-1">
                <div className={clsx(SEG, SEG_ON, 'col-span-2 h-10 min-w-0 gap-2 px-3 sm:h-auto sm:flex-1')}>
                  <span className="shrink-0 text-[#35f2c0]">LV {level}</span>
                  <span className="min-w-0 truncate">{user?.name || 'Pemain'}</span>
                </div>
                {/* teks XP seukuran nama; progress = garis bawah sel (seperti border-bottom pada LV), terisi sesuai persen */}
                <div className={clsx(SEG, 'relative h-10 min-w-0 justify-center px-3 text-[#17235c]/70 max-sm:gap-1.5 sm:h-auto sm:flex-1')}>
                  <Zap size={15} aria-hidden className="shrink-0 text-pink-500 md:mr-1.5" />
                  <span className="whitespace-nowrap tabular-nums">{xpNow}/400 XP</span>
                  <span
                    role="progressbar"
                    aria-label="XP"
                    aria-valuemin={0}
                    aria-valuemax={400}
                    aria-valuenow={xpNow}
                    className="absolute -bottom-1 inset-x-0 h-1 bg-[#17235c]/15 max-sm:hidden"
                  >
                    <span className="block h-full bg-pink-500 transition-[width] duration-300" style={{ width: `${(xpNow / 400) * 100}%` }} />
                  </span>
                </div>
                <button
                  onClick={() => open('shop')}
                  aria-label="Koin, buka toko"
                  className={clsx(SEG, SEG_OFF, 'relative h-10 justify-center gap-1.5 px-3 tabular-nums sm:h-auto sm:flex-1')}
                >
                  <span aria-hidden className="absolute -bottom-1 left-0 top-0 w-px bg-[#17235c]/20 max-sm:hidden" />
                  <Coins size={15} className="shrink-0 text-amber-600" /> {gold.toLocaleString()}
                  {/* garis bawah = progress menuju batas koin (1 miliar), seperti garis XP */}
                  <span
                    role="progressbar"
                    aria-label="Koin menuju batas maksimal"
                    aria-valuemin={0}
                    aria-valuemax={MAX_GOLD}
                    aria-valuenow={Math.min(gold, MAX_GOLD)}
                    className="absolute -bottom-1 inset-x-0 h-1 bg-[#17235c]/15 max-sm:hidden"
                  >
                    <span className="block h-full bg-amber-500 transition-[width] duration-300" style={{ width: `${goldPct}%` }} />
                  </span>
                </button>
              </div>
            </div>

            {/* kotak menu: mobile = carousel, sm+ = layout asli (grid atas + baris bawah) */}
            <div className="relative flex min-h-0 flex-1 flex-col max-sm:mt-2">
              <div
                ref={scroller}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={endDrag}
                onPointerCancel={endDrag}
                onClickCapture={onClickCapture}
                className={clsx(
                  'flex min-h-0 flex-1 items-stretch gap-2 overflow-x-auto overflow-y-hidden px-[12vw] max-sm:py-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden',
                  'max-sm:cursor-grab max-sm:active:cursor-grabbing',
                  dragging ? 'snap-none' : 'snap-x snap-mandatory',
                  'sm:cursor-auto sm:snap-none sm:flex-col sm:items-stretch sm:gap-0 sm:overflow-visible sm:p-0',
                )}
              >
                {isMobile ? (
                  slides.map((pair) => (
                    <div
                      key={pair.map(({ t }) => t.key).join('-')}
                      data-slide
                      className="flex h-full w-[76vw] shrink-0 snap-center flex-col gap-2 [transform:scale(var(--s,1))] [opacity:var(--o,1)]"
                    >
                      {pair.map(({ t: { key, ...t }, featured }) => (
                        <Tile key={key} {...t} small featured={featured} className="min-h-0 w-full flex-1" />
                      ))}
                    </div>
                  ))
                ) : (
                  <>
                    <div className="sm:grid sm:flex-[2] sm:grid-cols-4 sm:gap-2">
                      {layout.top.map(({ key, ...t }, i) => (
                        <Tile
                          key={key}
                          {...t}
                          featured={i === 2}
                          className={i === 2 ? 'sm:col-span-2 sm:!min-h-[180px]' : undefined}
                        />
                      ))}
                    </div>
                    {layout.bottom.length > 0 && (
                      <div className="sm:mt-2 sm:flex sm:flex-1 sm:gap-2">
                        {layout.bottom.map(({ key, desc, ...t }) => (
                          <Tile key={key} {...t} small className="sm:flex-1" />
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>

              {/* panah geser (mobile saja): tanpa gradient, hanya tombol */}
              <div className={clsx('pointer-events-none absolute inset-y-0 left-2 top-6 flex items-center transition-opacity sm:hidden', edge.left ? 'opacity-100' : 'opacity-0')}>
                <button
                  onClick={() => step(-1)}
                  disabled={!edge.left}
                  aria-label="Menu sebelumnya"
                  className="pointer-events-auto flex h-10 w-10 items-center justify-center rounded-none bg-[#1f2f7a]/70 text-[#35f2c0] active:scale-90 disabled:pointer-events-none"
                >
                  <ChevronLeft size={22} strokeWidth={3} />
                </button>
              </div>
              <div className={clsx('pointer-events-none absolute inset-y-0 right-2 top-6 flex items-center justify-end transition-opacity sm:hidden', edge.right ? 'opacity-100' : 'opacity-0')}>
                <button
                  onClick={() => step(1)}
                  disabled={!edge.right}
                  aria-label="Menu berikutnya"
                  className="pointer-events-auto flex h-10 w-10 items-center justify-center rounded-none bg-[#1f2f7a]/70 text-[#35f2c0] active:scale-90 disabled:pointer-events-none"
                >
                  <ChevronRight size={22} strokeWidth={3} />
                </button>
              </div>

              {/* pagination kotak (mobile saja) */}
              <div className="flex shrink-0 justify-center gap-2 pb-1 pt-2 sm:hidden" role="tablist" aria-label="Posisi menu">
                {Array.from({ length: count }, (_, i) => (
                  <button
                    key={i}
                    role="tab"
                    aria-selected={i === active}
                    aria-label={`Menu ${i + 1}`}
                    onClick={() => goSlide(i)}
                    className={clsx(
                      'h-2.5 w-2.5 transition',
                      i === active ? 'scale-125 bg-[#35f2c0]' : 'bg-white/40 hover:bg-white/70',
                    )}
                  />
                ))}
              </div>
            </div>
          </main>
        </div>
      </div>

      {confirm && (
        <ConfirmModal
          type={confirm}
          onClose={() => setConfirm(null)}
          onConfirm={confirm === 'logout' ? logout : resetAll}
        />
      )}
    </div>
  );
}