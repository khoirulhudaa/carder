import clsx from 'clsx';
import { AnimatePresence, motion, useAnimation } from 'framer-motion';
import { forwardRef, useEffect, useRef, useState } from 'react';
import { sfx } from '../lib/sfx.js';
import { BOONS } from '../data/boons.js';
import './card-element.css';
import './card-foil.css';
import { BADGE_STYLE, EffectBlock } from './Card.jsx';
import './card-silver.css';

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
          <div className="mx-[0.25em] mt-[1em] flex min-h-0 flex-1 flex-col gap-[0.8em] overflow-hidden text-left text-[0.4em] leading-[1.25]">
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

const BoonOption = forwardRef(function BoonOption({ boon, onPick, index, chosen, locked }, ref) {
  const left = index === 0;
  const tilt = left ? 15 : -15; // kiri menghadap kanan, kanan menghadap kiri
  const restZ = left ? -3 : 3;
  const [hover, setHover] = useState(false);
  const controls = useAnimation();

  useEffect(() => {
    let cancelled = false;
    const spring = { type: 'spring', stiffness: 110, damping: 18 };

    // kartu terpilih: tegak, membesar, berhenti bergoyang
    if (chosen) {
      controls.start({
        rotateY: 0, rotateZ: 0, scale: 1.15,
        transition: { type: 'spring', stiffness: 160, damping: 14 },
      });
      return () => { cancelled = true; };
    }

    if (hover) {
      controls.start({ rotateY: 0, rotateZ: 0, scale: 1.06, transition: spring });
      return () => { cancelled = true; };
    }

    (async () => {
      await controls.start({ rotateY: tilt, rotateZ: restZ, scale: 1, transition: spring });
      if (cancelled) return;
      controls.start({
        rotateY: [tilt, tilt * 0.6, tilt],
        rotateZ: left ? [-3, -1, -3] : [3, 1, 3],
        transition: { duration: 3.6, ease: 'easeInOut', repeat: Infinity },
      });
    })();

    return () => { cancelled = true; };
  }, [hover, chosen, controls, tilt, restZ, left]);

  return (
    <motion.button
      ref={ref}
      type="button"
      layout
      disabled={locked}
      onClick={() => onPick(boon.id)}
      onHoverStart={() => !locked && setHover(true)}
      onHoverEnd={() => setHover(false)}
      initial={{ opacity: 0, y: 60, x: left ? -40 : 40 }}
      animate={{ opacity: 1, y: 0, x: 0 }}
      exit={{ opacity: 0, scale: 0.8, y: 80, transition: { duration: 0.35 } }}
      whileTap={locked ? undefined : { scale: 0.97 }}
      transition={{
        delay: 0.1 + index * 0.12, type: 'spring', damping: 18,
        layout: { duration: 0.45, ease: 'easeInOut' }, // geser ke tengah
      }}
      className="rounded-[0.8em] text-left focus:outline-none focus-visible:ring-4 focus-visible:ring-yellow-300 disabled:cursor-default"
      style={{ perspective: 900 }}
      aria-label={`${STYLE[boon.kind].label}: ${boon.name}`}
    >
      {/* Lapisan 1: melayang terus */}
      <motion.div
        className="pointer-events-none"
        animate={{ y: [0, -14, 0], x: [0, left ? 4 : -4, 0] }}
        transition={{ duration: 3.6, ease: 'easeInOut', repeat: Infinity, delay: index * 0.5 }}
      >
        {/* Lapisan 2: rotasi */}
        <motion.div
          className="relative"
          style={{ transformStyle: 'preserve-3d' }}
          initial={{ rotateY: tilt * 2, rotateZ: left ? -6 : 6, scale: 1 }}
          animate={controls}
        >
          {/* cahaya kartu terpilih */}
          {chosen && (
            <motion.div
              className="pointer-events-none absolute -inset-3 rounded-[1em]"
              style={{ boxShadow: '0 0 40px 12px rgba(253,224,71,.75)' }}
              initial={{ opacity: 0 }}
              animate={{ opacity: [0, 1, 0.7] }}
              transition={{ duration: CHOSEN_MS / 1000 }}
            />
          )}
          <BoonCardFace
            boon={boon}
            selected={chosen}
            fontSize={Math.min(24, Math.max(13, Math.round(window.innerWidth / 40)))}
          />
        </motion.div>
      </motion.div>
    </motion.button>
  );
});

// Modal pilih 1 dari 2 boon. offer = g.boonOffer ({ options: [blessingId, curseId], reason })
export default function BoonPicker({ offer, onPick }) {
  const [picked, setPicked] = useState(null);
  const timer = useRef(null);

  // tawaran baru -> reset pilihan
  useEffect(() => {
    setPicked(null);
    return () => clearTimeout(timer.current);
  }, [offer?.seq]);

  const choose = (id) => {
    if (picked) return; // cegah klik ganda selama animasi
    sfx.click();
    setPicked(id);
    // animasi terpilih selesai, tunggu 1,5 detik, baru kirim pilihan (overlay tertutup)
    timer.current = setTimeout(() => onPick(id), CHOSEN_MS + HOLD_MS);
  };

  return (
    <AnimatePresence>
      {offer && (
        <motion.div
          key={offer.seq}
          className="fixed inset-0 z-[60] flex flex-col items-center justify-center gap-6 bg-[#031634]/90 p-4 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <div className="flex items-center justify-center gap-x-10">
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