import clsx from 'clsx';
import { AnimatePresence, motion } from 'framer-motion';
import { forwardRef, useEffect, useRef, useState } from 'react';
import { BOONS } from '../data/boons.js';
import { sfx } from '../lib/sfx.js';
import './card-element.css';
import './card-foil.css';
import './card-silver.css';
import { BADGE_STYLE, EffectBlock } from './Card.jsx';

// Gaya kartu Boon mengikuti Card.jsx: bingkai foil, header, jendela gambar, badge efek, pill bawah.
// Blessing = foil emas + muka biru terang, Curse = foil cosmic + muka ungu gelap.
const STYLE = {
  blessing: { label: 'Blessing', tag: 'gold', side: 'Buffs you' },
  curse: { label: 'Curse', tag: 'cosmic', side: 'Weakens the enemy' },
};

const TAG_GRADIENT = {
  gold: 'linear-gradient(90deg,#b07a00,#ffe27a,#fff8c9,#e0a200,#b07a00)',
  cosmic: 'linear-gradient(90deg,#8a5cff,#ff4fd8,#2cd8ff,#8a5cff)',
};

const FACE = {
  blessing: { '--e1': '#2f8fd8', '--e2': '#0f4a8f', '--et': '#fff', '--es': '#e1f0ff', '--el': '#fff', '--eshade': 'rgba(0,20,70,.55)' },
  curse: { '--e1': '#7b3fc4', '--e2': '#2c0d57', '--et': '#fff', '--es': '#f0e1ff', '--el': '#fff', '--eshade': 'rgba(30,0,60,.6)' },
};

const FONT = { fontFamily: 'var(--font-ui, Inter, system-ui, -apple-system, "Segoe UI", sans-serif)', fontFeatureSettings: '"tnum"' };

// thumbnail dari public/thumbs (dibuat oleh make-thumbs.mjs), sama seperti Card.jsx
const thumbOf = (img) => (img.startsWith('/') ? `/thumbs${img.replace(/\.\w+$/, '.webp')}` : img);

// thumbnail gagal dimuat -> coba gambar asli; kalau asli juga gagal -> sembunyikan
// (yang tampil tinggal gradien + ikon emoji)
const onImgError = (orig) => (e) => {
  const el = e.currentTarget;
  if (el.getAttribute('src') !== orig) el.src = orig;
  else el.style.display = 'none';
};

export function BoonCardFace({ boon, fontSize = 16, onClick, selected, className }) {
  const st = STYLE[boon.kind];
  const tagStyle = { backgroundImage: TAG_GRADIENT[st.tag] };
  const big = fontSize >= 21;
  const artSrc = boon.img && (big ? boon.img : thumbOf(boon.img));

  // kilau silver mengikuti kursor, sama seperti kartu biasa di Card.jsx
  const handleMove = (e) => {
    const b = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - b.left) / b.width;
    const y = (e.clientY - b.top) / b.height;
    const s = e.currentTarget.style;
    s.setProperty('--mx', `${x * 100}%`);
    s.setProperty('--my', `${y * 100}%`);
    s.setProperty('--rx', `${(0.5 - y) * 8}deg`);
    s.setProperty('--ry', `${(x - 0.5) * 10}deg`);
  };
  const handleLeave = (e) => {
    const s = e.currentTarget.style;
    s.setProperty('--mx', '50%');
    s.setProperty('--my', '50%');
    s.setProperty('--rx', '0deg');
    s.setProperty('--ry', '0deg');
  };

  return (
    <div
      onClick={onClick}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      className={clsx('card3d silver-card relative shrink-0 select-none', onClick && 'cursor-pointer', className)}
      style={{ width: '10em', height: '16em', fontSize, ...FONT }}
    >
      <div
        className="card-inner silver-frame absolute inset-0 rounded-[0.6em] p-[0.28em]"
        style={{ boxShadow: selected ? '0 0 0 0.12em #fff, 0 0 1.2em #fde04788' : 'none' }}
      >
        <div 
          className="elem-face relative flex h-full w-full flex-col overflow-hidden rounded-[0.54em]"
          style={FACE[boon.kind]}
        >
          {/* 1. header: [badge jenis] NAMA ........ ikon */}
          <div className="flex h-[1.5em] shrink-0 items-center gap-[0.35em] px-[0.25em]">
            <div className="flex min-w-0 flex-1 items-center gap-[0.25em]">
              <span className="hdr-badge tag-wrap shrink-0">
                <span className="tag-chip" style={tagStyle}>{st.label.toUpperCase()}</span>
              </span>
              <span className="truncate text-[0.5em] font-bold tracking-[-0.01em]">{boon.name}</span>
            </div>
            <span
              className="flex h-[1.3em] w-[1.3em] shrink-0 items-center justify-center rounded-full bg-white/80 text-[0.7em] leading-none"
              aria-hidden
            >
              {boon.icon}
            </span>
          </div>

          {/* 2. jendela gambar dengan bingkai metalik */}
          <div
            className="art-window mx-[0.3em] mt-[0.1em] shrink-0 overflow-hidden rounded-[0.35em] shadow-[0_0.05em_0.2em_rgba(0,0,0,.35)]"
            style={{ background: 'linear-gradient(135deg,#fff6c9,#d9c27a 35%,#f4efd2 55%,#b9a45c 80%,#fff3b8)' }}
          >
            <div className="relative h-[6.2em] w-full overflow-hidden rounded-[0.25em] bg-[#0d1017] shadow-[inset_0_0_0.2em_rgba(0,0,0,.5)]">
              <img
                src={artSrc}
                onError={onImgError(boon.img)}
                decoding="async"
                alt={boon.name}
                loading="lazy"
                draggable={false}
                className="block h-full w-full scale-[1.1] object-cover"
              />
            </div>
          </div>

          {/* 3. efek: badge + deskripsi */}
          <div className="mx-[0.6em] mt-[1em] flex min-h-0 flex-1 flex-col gap-[0.8em] overflow-hidden text-left text-[0.4em] leading-[1.25]">
            {boon.instantText && <EffectBlock label="Instant" style={BADGE_STYLE.instant} text={boon.instantText} clamp={3} />}
            {boon.passiveText && <EffectBlock label="Duel-long" style={BADGE_STYLE.turn} text={boon.passiveText} />}
            {boon.flavor && !boon.instantText !== !boon.passiveText && (
              <p className="card-desc mt-auto line-clamp-2 pl-1 italic">{boon.flavor}</p>
            )}
          </div>

          {/* 4. pill bawah */}
          <div className="mx-[0.6em] mb-[0.5em] mt-[0.2em] grid h-[1em] shrink-0 grid-cols-2 gap-[0.4em]">
            <div className="info-pill pill-badge"><span className="pill-val truncate">{st.side}</span></div>
            <div className="info-pill pill-badge"><span className="pill-val truncate">Boon</span></div>
          </div>
        </div>
      </div>
    </div>
  );
}

const CHOSEN_MS = 600; // durasi animasi kartu terpilih
const HOLD_MS = 1500;  // jeda setelah animasi selesai, sebelum overlay ditutup

const DUST_COUNT = 120; // jumlah serbuk emas per kartu
const TILT = -0.22;     // kemiringan cincin galaksi (radian)

// satu butir cahaya emas, digambar sekali lalu dipakai berulang
function makeSprite() {
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const x = c.getContext('2d');
  const grad = x.createRadialGradient(16, 16, 0, 16, 16, 16);
  grad.addColorStop(0, 'rgba(255,255,235,1)');
  grad.addColorStop(0.25, 'rgba(255,217,90,.9)');
  grad.addColorStop(1, 'rgba(255,170,0,0)');
  x.fillStyle = grad;
  x.fillRect(0, 0, 32, 32);
  return c;
}

// Serbuk emas mengelilingi kartu: kanvas belakang + depan supaya terasa 3D
function GalaxyDust({ boost }) {
  const backRef = useRef(null);
  const frontRef = useRef(null);
  const boostRef = useRef(boost);
  boostRef.current = boost;

  useEffect(() => {
    const back = backRef.current;
    const front = frontRef.current;
    const bctx = back.getContext('2d');
    const fctx = front.getContext('2d');
    const sprite = makeSprite();
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const dust = Array.from({ length: DUST_COUNT }, (_, i) => ({
      ring: i % 5 < 3, // 60% cincin galaksi, sisanya halo di sekeliling kartu
      a: Math.random() * Math.PI * 2,
      r: 0.85 + Math.random() * 0.3,
      jitter: Math.random() - 0.5,
      speed: 0.25 + Math.random() * 0.4,
      size: 3 + Math.random() * Math.random() * 8,
      phase: Math.random() * Math.PI * 2,
    }));
    let raf = 0;
    let last = performance.now();

    const draw = (now) => {
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      const W = back.offsetWidth;
      const H = back.offsetHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      [[back, bctx], [front, fctx]].forEach(([cv, ctx]) => {
        if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) {
          cv.width = Math.round(W * dpr);
          cv.height = Math.round(H * dpr);
        }
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, W, H);
        ctx.globalCompositeOperation = 'lighter';
      });

      const cardW = W / 1.9;
      const cardH = H / 1.4;
      const fast = boostRef.current ? 2.8 : 1;

      dust.forEach((p) => {
        p.a += p.speed * dt * fast;
        const sin = Math.sin(p.a);
        let x = Math.cos(p.a) * cardW * (p.ring ? 0.8 : 0.66) * p.r;
        let y = sin * cardH * (p.ring ? 0.17 : 0.6) * p.r;
        let size = p.size;
        let ctx = bctx;
        if (p.ring) {
          y += p.jitter * cardH * 0.06;
          [x, y] = [
            x * Math.cos(TILT) - y * Math.sin(TILT),
            x * Math.sin(TILT) + y * Math.cos(TILT),
          ];
          size *= 1 + 0.35 * sin; // yang di depan tampak lebih besar
          if (sin > 0) ctx = fctx;
        }
        ctx.globalAlpha = 0.3 + 0.7 * Math.abs(Math.sin(now / 500 + p.phase)); // kelap-kelip
        ctx.drawImage(sprite, W / 2 + x - size / 2, H / 2 + y - size / 2, size, size);
      });

      if (!still) raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, []);

  const box = { left: '-45%', top: '-20%', width: '190%', height: '140%' };
  return (
    <>
      <canvas ref={backRef} className="pointer-events-none absolute z-0" style={box} aria-hidden />
      <canvas ref={frontRef} className="pointer-events-none absolute z-20" style={box} aria-hidden />
    </>
  );
}

// HP: dua kartu ditumpuk vertikal, jadi ukurannya dibatasi oleh tinggi layar.
// Desktop: sama seperti sebelumnya (berdasarkan lebar).
function boonFontSize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  if (w < 1024) {
    // tinggi kartu = 16em; dua kartu + jarak + judul harus muat di tinggi layar
    const byHeight = (h - 120) / 2 / 16;
    const byWidth = (w - 48) / 10;
    return Math.max(10, Math.min(18, Math.floor(Math.min(byHeight, byWidth))));
  }
  return Math.min(24, Math.max(13, Math.round(w / 40)));
}

const BoonOption = forwardRef(function BoonOption({ boon, onPick, index, chosen, locked }, ref) {
  return (
    <motion.button
      ref={ref}
      type="button"
      layout
      disabled={locked}
      onClick={() => onPick(boon.id)}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1, }} // delay hanya saat muncul
      exit={{ opacity: 0, scale: 0.8, transition: { duration: 0.35 } }}
      whileHover={locked ? undefined : { scale: 1.05, transition: { duration: 0.12 } }}
      whileTap={locked ? undefined : { scale: 0.97, transition: { duration: 0.08 } }}
      transition={{
        duration: 0.12, // kembali ke ukuran semula
        layout: { duration: 0.45, ease: 'easeInOut' }, // geser ke tengah
      }}
      className="rounded-[0.8em] text-left focus:outline-none focus-visible:ring-4 focus-visible:ring-yellow-300 disabled:cursor-default"
      aria-label={`${STYLE[boon.kind].label}: ${boon.name}`}
    >
      <motion.div className="pointer-events-none relative" animate={{ scale: chosen ? 1.12 : 1 }}>
        <GalaxyDust boost={chosen} />
        {/* cahaya kartu terpilih */}
        {chosen && (
          <motion.div
            className="absolute -inset-3 rounded-[1em]"
            style={{ boxShadow: '0 0 40px 12px rgba(253,224,71,.75)' }}
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 1, 0.7] }}
            transition={{ duration: CHOSEN_MS / 1000 }}
          />
        )}
        <div className="relative z-10">
          <BoonCardFace
            boon={boon}
            selected={chosen}
            fontSize={boonFontSize()}
          />
        </div>
      </motion.div>
    </motion.button>
  );
});

// Modal pilih 1 dari 2 boon. offer = g.boonOffer ({ options: [blessingId, curseId], reason })
export default function BoonPicker({ offer, onPick }) {
  const [picked, setPicked] = useState(null);
  const [closedSeq, setClosedSeq] = useState(null); // tawaran yang overlay-nya sudah ditutup
  const timer = useRef(null);
  const pending = useRef(null); // pilihan yang menunggu overlay hilang

  // tawaran baru -> reset pilihan
  useEffect(() => {
    setPicked(null);
    pending.current = null;
    return () => clearTimeout(timer.current);
  }, [offer?.seq]);

  const choose = (id) => {
    if (picked) return; // cegah klik ganda selama animasi
    sfx.click();
    setPicked(id);
    // tahap 1: tampilkan kartu terpilih, lalu tutup overlay (aksi BELUM dikirim)
    timer.current = setTimeout(() => {
      pending.current = id;
      setClosedSeq(offer.seq);
    }, CHOSEN_MS + HOLD_MS);
  };

  // tahap 2: overlay sudah benar-benar hilang -> baru jalankan efek Boon
  const afterClose = () => {
    const id = pending.current;
    if (!id) return;
    pending.current = null;
    onPick(id);
  };

  return (
    <AnimatePresence onExitComplete={afterClose}>
      {offer && offer.seq !== closedSeq && (
        <motion.div
          key={offer.seq}
          className="fixed inset-0 z-[60] flex flex-col items-center justify-center gap-3 overflow-hidden bg-[#031634]/90 p-3 backdrop-blur-sm lg:gap-6 lg:p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.35 } }}
        >
          <div className="flex flex-col items-center justify-center gap-6 lg:flex-row lg:gap-x-24">
            <AnimatePresence mode="popLayout">
              {offer.options
                .filter((id) => !picked || id === picked)
                .map((id) => (
                  <BoonOption
                    key={id}
                    boon={BOONS[id]}
                    index={offer.options.indexOf(id)}
                    chosen={picked === id}
                    locked={!!picked}
                    onPick={choose}
                  />
                ))}
            </AnimatePresence>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// Ikon kecil boon yang aktif pada satu sisi (blessing milik sisi itu + curse yang menimpanya)
export function BoonIcons({ player }) {
  const items = [
    ...(player.boons || []).map((id) => ({ id, kind: 'blessing' })),
    ...(player.curses || []).map((id) => ({ id, kind: 'curse' })),
  ];
  if (!items.length) return null;
  return (
    <div className="flex flex-wrap items-center gap-1">
      {items.map(({ id, kind }, i) => (
        <span
          key={`${id}-${i}`}
          title={`${BOONS[id].name}: ${BOONS[id].desc}`}
          className={clsx(
            'grid h-5 w-5 place-items-center rounded-full border text-[11px] leading-none shadow',
            kind === 'blessing' ? 'border-yellow-200 bg-sky-700' : 'border-fuchsia-300 bg-fuchsia-800',
          )}
        >
          {BOONS[id].icon}
        </span>
      ))}
    </div>
  );
}

// Daftar lengkap boon aktif untuk panel kiri (desktop)
export function BoonList({ g }) {
  const rows = [
    { label: 'You', p: g.players.player },
    { label: g.names.enemy, p: g.players.enemy },
  ];
  if (rows.every(({ p }) => !(p.boons?.length || p.curses?.length))) return null;
  return (
    <div className="space-y-1.5 rounded-md border border-white/25 bg-black/35 p-2.5 text-xs leading-snug">
      <b className="text-yellow-200">Active Boons</b>
      {rows.map(({ label, p }) => {
        const ids = [...(p.boons || []), ...(p.curses || [])];
        if (!ids.length) return null;
        return (
          <div key={label}>
            <p className="font-bold text-white">{label}</p>
            <ul className="space-y-0.5 text-[11px] text-white/80">
              {ids.map((id, i) => (
                <li key={`${id}-${i}`}>
                  <span aria-hidden>{BOONS[id].icon}</span>{' '}
                  <b className={BOONS[id].kind === 'blessing' ? 'text-sky-300' : 'text-fuchsia-300'}>{BOONS[id].name}</b>
                  {' '}— {BOONS[id].desc}
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </div>
  );
}