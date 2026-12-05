import clsx from 'clsx';
import { motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Eye, EyeOff } from 'lucide-react';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import Card from '../components/Card.jsx';
import CardDetailModal from '../components/cardDetailModal.jsx';
import { FilterBar, useFilters } from '../components/Filters.jsx';
import Header from '../components/Header.jsx';
import { ALL_CARDS } from '../data/cards.js';
import { sfx } from '../lib/sfx.js';
import { useStore } from '../store/useStore.js';
import PageBg from '../components/HexField.jsx';

const PAD = 1.2;
const FLIP_MS = 0.85;
const CARD_W = 11;
const CARD_H = 17;
const GAP = 1;
const GRID_WIDE = [4, 2];
const GRID_NARROW = [3, 3];

function useWide() {
  const q = '(min-width: 1024px)';
  const [wide, setWide] = useState(() => typeof window !== 'undefined' && window.matchMedia(q).matches);
  useEffect(() => {
    const m = window.matchMedia(q);
    const h = () => setWide(m.matches);
    m.addEventListener('change', h);
    return () => m.removeEventListener('change', h);
  }, []);
  return wide;
}

// ukur area kosong supaya binder memenuhi layar
function useBox(ref) {
  const [box, setBox] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const calc = () => setBox({ w: el.clientWidth, h: el.clientHeight });
    calc();
    const ro = new ResizeObserver(calc);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return box;
}

/* ---------------- satu kantong plastik ---------------- */
function Pocket({ card, num, have, wiggle, onOpen }) {
  if (!card) {
    return (
      <div className="flex h-full flex-col items-center justify-center">
        <div className="rounded-[0.6em] border border-dashed border-black/10 bg-black/[.03]" style={{ width: `${CARD_W}em`, height: `${CARD_H}em` }} />
        <span className="mt-[0.5em] h-[1em]" />
      </div>
    );
  }

  const glare = (e) => {
    const b = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--gx', `${((e.clientX - b.left) / b.width) * 100}%`);
    e.currentTarget.style.setProperty('--gy', `${((e.clientY - b.top) / b.height) * 100}%`);
  };
  const special = card.rarity === 'E' || card.rarity === 'L';

  return (
    <div className="flex h-full flex-col items-center justify-center">
      <motion.div
        onClick={() => onOpen(card, have)}
        onPointerMove={glare}
        whileHover={{ y: -5, scale: 1.04 }}
        whileTap={{ scale: 0.97 }}
        animate={wiggle ? { x: [0, -5, 5, -4, 4, 0] } : { x: 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 20 }}
        className="group relative cursor-pointer rounded-[0.6em] border border-white/80 bg-white/35 p-[0.5em] shadow-[0_0.15em_0.4em_rgba(0,0,0,.25),inset_0_0_0.6em_rgba(255,255,255,.5)]"
        style={{ width: `${CARD_W}em`, height: `${CARD_H}em` }}
      >
        <Card id={card.id} size="md" dim={!have} glow={have > 0 && special} count={have > 1 ? have : undefined} className="!text-[1em]" />
        {!have && (
          <span className="pointer-events-none absolute inset-0 flex items-center justify-center text-[3em] font-black text-white/30">?</span>
        )}
        <div
          className="pointer-events-none absolute inset-0 rounded-[0.6em] opacity-0 transition-opacity duration-200 group-hover:opacity-100"
          style={{
            background: 'radial-gradient(circle at var(--gx,50%) var(--gy,30%), rgba(255,255,255,.55), transparent 55%), linear-gradient(115deg, transparent 40%, rgba(255,255,255,.25) 50%, transparent 60%)',
            mixBlendMode: 'soft-light',
          }}
        />
        <div className="pointer-events-none absolute inset-0 rounded-[0.6em] bg-gradient-to-br from-white/25 via-transparent to-transparent" />
      </motion.div>
      <span className={clsx('mt-[0.5em] text-[0.9em] font-extrabold tabular-nums tracking-wide', have ? 'text-[#5b4a2a]' : 'text-[#5b4a2a]/40')}>
        No. {String(num).padStart(3, '0')}
      </span>
    </div>
  );
}

/* ---------------- satu halaman kertas ---------------- */
// side: 'l' | 'r' -> bayangan lipatan di sisi tulang punggung
function PageFace({ items = [], pageNo, side, blank, numOf, collection, wiggleId, onOpen, cols, rows, PW, PH, PER_PAGE }) {
  const slots = Array.from({ length: PER_PAGE }, (_, i) => items[i] || null);
  const fold = side === 'l'
    ? 'linear-gradient(to left, rgba(90,60,10,.28), transparent 9%)'
    : 'linear-gradient(to right, rgba(90,60,10,.28), transparent 9%)';
  return (
    <div
      className="relative flex flex-col overflow-hidden rounded-[0.4em] px-[1em] pb-[0.4em] pt-[0.8em]"
      style={{ width: `${PW}em`, height: `${PH}em`, background: `${fold}, linear-gradient(160deg,#f6eed8,#e8dcbc)` }}
    >
      {!blank && (
        <div
          className="grid min-h-0 flex-1"
          style={{ gridTemplateColumns: `repeat(${cols}, 1fr)`, gridTemplateRows: `repeat(${rows}, 1fr)`, columnGap: `${GAP}em` }}
        >
          {slots.map((c, i) => (
            <Pocket
              key={c ? c.id : `e${i}`}
              card={c}
              num={c ? numOf[c.id] ?? '—' : 0}
              have={c ? collection[c.id] || 0 : 0}
              wiggle={!!c && wiggleId === c.id}
              onOpen={onOpen}
            />
          ))}
        </div>
      )}
      {blank && <div className="flex-1" />}
      <div className="mt-[0.2em] text-center text-[0.8em] font-bold text-[#5b4a2a]/60">{blank ? '' : `— ${pageNo} —`}</div>
      <div className="pointer-events-none absolute inset-0 shadow-[inset_0_0_1.5em_rgba(120,90,30,.25)]" />
    </div>
  );
}

/* ---------------- halaman koleksi ---------------- */
export default function Collection({ onBack }) {
  const collection = useStore((s) => s.collection);
  const f = useFilters();
  const wide = useWide();
  const [cols, rows] = wide ? GRID_WIDE : GRID_NARROW;
  const PER_PAGE = cols * rows;
  const PW = cols * CARD_W + (cols - 1) * GAP + 3;
  const PH = rows * (CARD_H + 2.2) + 3;
  const stageRef = useRef(null);
  const box = useBox(stageRef);

  const [info, setInfo] = useState(null);
  const [view, setView] = useState(0);
  const [flip, setFlip] = useState(null); // { dir, to }
  const [showMissing, setShowMissing] = useState(true);
  const [wiggleId, setWiggleId] = useState(null);

  const numOf = useMemo(() => Object.fromEntries(ALL_CARDS.map((c, i) => [c.id, i + 1])), []);
  const filtered = f.apply(collection);
  const list = showMissing ? filtered : filtered.filter((c) => collection[c.id] > 0);

  const owned = ALL_CARDS.filter((c) => collection[c.id] > 0).length;
  const totalCopies = Object.values(collection).reduce((a, b) => a + b, 0);
  const pct = Math.round((owned / ALL_CARDS.length) * 100);
  const complete = owned === ALL_CARDS.length;

  const perView = PER_PAGE * (wide ? 2 : 1);
  const totalViews = Math.max(1, Math.ceil(list.length / perView));
  const sig = `${list.length}|${list[0]?.id}|${list[list.length - 1]?.id}|${wide}`;

  useEffect(() => { setView(0); setFlip(null); }, [sig]);
  const cur = Math.min(view, totalViews - 1);

  const items = (v, s) => list.slice(v * perView + s * PER_PAGE, v * perView + s * PER_PAGE + PER_PAGE);
  const pageNo = (v, s) => v * (wide ? 2 : 1) + s + 1;

  const goTo = useCallback((n) => {
    if (flip) return;
    const to = Math.max(0, Math.min(totalViews - 1, n));
    if (to === cur) return;
    sfx.flip?.();
    setFlip({ dir: to > cur ? 1 : -1, to });
  }, [flip, cur, totalViews]);

  const finish = () => {
    if (!flip) return;
    setView(flip.to);
    setFlip(null);
  };

  useEffect(() => {
    const on = (e) => {
      if (info) return;
      if (e.key === 'ArrowRight') goTo(cur + 1);
      if (e.key === 'ArrowLeft') goTo(cur - 1);
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, [cur, goTo, info]);

  const open = (c, have) => {
    if (flip) return;
    if (have > 0) { sfx.click?.(); setInfo(c.id); }
    else { setWiggleId(c.id); setTimeout(() => setWiggleId(null), 450); }
  };

  // ukuran 1em binder: memenuhi area stage
  const coverW = (wide ? PW * 2 : PW) + PAD * 2;
  const coverH = PH + PAD * 2;
  const unit = box.w
    ? Math.max(5, Math.min((box.w - (wide ? 110 : 16)) / coverW, (box.h - 12) / coverH, 60))
    : 10;

  const faceProps = { numOf, collection, wiggleId, onOpen: open, cols, rows, PW, PH, PER_PAGE };

  // halaman dasar (yang terlihat di bawah lembar yang sedang berputar)
  const baseL = flip ? (flip.dir > 0 ? cur : flip.to) : cur;
  const baseR = flip ? (flip.dir > 0 ? flip.to : cur) : cur;

  // lembar yang berputar
  let leaf = null;
  if (flip) {
    const fwd = flip.dir > 0;
    const sheet = (it, ps, side, blank) => <PageFace items={it} pageNo={ps} side={side} blank={blank} {...faceProps} />;
    let front; let back; let from; let toA; let left; let origin; let rev = false;
    if (wide) {
      origin = fwd ? 'left center' : 'right center';
      left = fwd ? `${PW}em` : '0em';
      from = 0; toA = fwd ? -180 : 180;
      front = fwd ? sheet(items(cur, 1), pageNo(cur, 1), 'r') : sheet(items(cur, 0), pageNo(cur, 0), 'l');
      back = fwd ? sheet(items(flip.to, 0), pageNo(flip.to, 0), 'l') : sheet(items(flip.to, 1), pageNo(flip.to, 1), 'r');
    } else {
      origin = 'left center';
      left = '0em';
      if (fwd) { from = 0; toA = -180; front = sheet(items(cur, 0), pageNo(cur, 0), 'r'); }
      else { from = -180; toA = 0; rev = true; front = sheet(items(flip.to, 0), pageNo(flip.to, 0), 'r'); }
      back = sheet([], 0, 'l', true);
    }
    const dur = FLIP_MS;
    leaf = (
      <motion.div
        key={`${cur}-${flip.to}`}
        className="pointer-events-none absolute top-0 z-30"
        style={{ left, width: `${PW}em`, height: `${PH}em`, transformOrigin: origin, transformStyle: 'preserve-3d', willChange: 'transform' }}
        initial={{ rotateY: from }}
        animate={{ rotateY: toA }}
        transition={{ duration: dur, ease: [0.45, 0.05, 0.25, 1] }}
        onAnimationComplete={finish}
      >
        <div className="absolute inset-0" style={{ backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' }}>
          {front}
          <motion.div
            className="absolute inset-0 bg-black"
            initial={{ opacity: rev ? 0.5 : 0 }}
            animate={{ opacity: rev ? 0 : 0.5 }}
            transition={{ duration: dur, ease: 'easeIn' }}
          />
        </div>
        <div className="absolute inset-0" style={{ backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}>
          {back}
          <motion.div
            className="absolute inset-0 bg-black"
            initial={{ opacity: rev ? 0 : 0.5 }}
            animate={{ opacity: rev ? 0.5 : 0 }}
            transition={{ duration: dur, ease: 'easeOut' }}
          />
        </div>
      </motion.div>
    );
  }

  return (
    <div className="page-root flex h-[100dvh] flex-col">
      <PageBg />
      <Header title="Card Library" onBack={onBack} />

      <div className="shrink-0 space-y-2 border-b-2 border-cyan-400/50 bg-[#0a2f63]/90 p-3">
        <div className="flex items-center gap-3 text-xs text-white">
          <span className="whitespace-nowrap"><b>{owned}</b>/{ALL_CARDS.length} unik · {totalCopies} total</span>
          <div className="h-2.5 flex-1 overflow-hidden rounded-full border border-white/30 bg-black/50">
            <motion.div className="h-full bg-gradient-to-r from-yellow-200 to-green-400" initial={false} animate={{ width: `${pct}%` }} transition={{ type: 'spring', stiffness: 80, damping: 18 }} />
          </div>
          <b className="tabular-nums">{pct}%</b>
          <button className={clsx('chip', showMissing && 'chip-on')} onClick={() => setShowMissing((v) => !v)}>
            {showMissing ? <Eye size={12} /> : <EyeOff size={12} />} Kosong
          </button>
        </div>
        <FilterBar f={f} />
      </div>

      {/* meja */}
      <div
        ref={stageRef}
        className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden"
        style={{ background: 'radial-gradient(ellipse at 50% 40%, rgba(255,255,255,.16), transparent 70%)' }}
      >
        <button className="btn btn-sm absolute left-3 top-1/2 z-40 hidden -translate-y-1/2 !p-2 sm:inline-flex" onClick={() => goTo(cur - 1)} disabled={cur === 0 || !!flip} aria-label="Halaman sebelumnya">
          <ChevronLeft size={18} />
        </button>
        <button className="btn btn-sm absolute right-3 top-1/2 z-40 hidden -translate-y-1/2 !p-2 sm:inline-flex" onClick={() => goTo(cur + 1)} disabled={cur >= totalViews - 1 || !!flip} aria-label="Halaman berikutnya">
          <ChevronRight size={18} />
        </button>

        {/* binder */}
        <div style={{ fontSize: `${unit}px` }}>
          <div
            className="relative rounded-[1.2em] shadow-[0_1.5em_3em_rgba(0,0,0,.6),inset_0_0.1em_0_rgba(255,255,255,.2)]"
            style={{ padding: `${PAD}em`, background: 'linear-gradient(145deg,#24427f,#0f214d 60%,#0a1635)' }}
          >
            <div className="pointer-events-none absolute inset-[0.4em] rounded-[0.9em] border border-dashed border-yellow-300/50" />

            {/* halaman */}
            <div className="relative" style={{ width: `${wide ? PW * 2 : PW}em`, height: `${PH}em`, perspective: '3200px' }}>
              <div className="absolute inset-0 flex">
                <PageFace items={items(baseL, 0)} pageNo={pageNo(baseL, 0)} side={wide ? 'l' : 'r'} {...faceProps} />
                {wide && <PageFace items={items(baseR, 1)} pageNo={pageNo(baseR, 1)} side="r" {...faceProps} />}
              </div>

              {/* lipatan tulang punggung */}
              {wide && (
                <div
                  className="pointer-events-none absolute inset-y-0 left-1/2 z-20 w-[3em] -translate-x-1/2"
                  style={{ background: 'linear-gradient(90deg, transparent, rgba(60,40,5,.35) 50%, transparent)' }}
                />
              )}

              {/* cincin binder */}
              {[18, 50, 82].map((t) => (
                <i
                  key={t}
                  className={clsx(
                    'pointer-events-none absolute z-40 h-[1.3em] w-[2.6em] -translate-y-1/2 rounded-full border-[0.28em] border-slate-200 shadow-[0_0.1em_0.25em_rgba(0,0,0,.6)]',
                    wide ? 'left-1/2 -translate-x-1/2' : '-left-[1.6em]',
                  )}
                  style={{ top: `${t}%`, background: 'linear-gradient(180deg,#64748b,#cbd5e1)' }}
                />
              ))}

              {leaf}

              {list.length === 0 && (
                <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/50 text-[1.4em] font-bold text-white">
                  Tidak ada kartu yang cocok dengan filter.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* navigasi bawah */}
      <div className="flex shrink-0 items-center gap-3 border-t-2 border-cyan-400/50 bg-[#0a2f63]/90 px-4 py-2 text-xs text-white">
        <button className="btn btn-sm sm:!hidden" onClick={() => goTo(cur - 1)} disabled={cur === 0 || !!flip} aria-label="Sebelumnya"><ChevronLeft size={16} /></button>
        <input
          type="range" min={0} max={totalViews - 1} value={cur}
          onChange={(e) => goTo(Number(e.target.value))}
          className="h-1.5 flex-1 cursor-pointer accent-yellow-300"
          aria-label="Geser halaman"
        />
        <span className="w-24 text-center font-bold tabular-nums">{cur + 1} / {totalViews}</span>
        <button className="btn btn-sm sm:!hidden" onClick={() => goTo(cur + 1)} disabled={cur >= totalViews - 1 || !!flip} aria-label="Berikutnya"><ChevronRight size={16} /></button>
      </div>

      {complete && (
        <div className="pointer-events-none fixed inset-x-0 top-16 z-40 flex justify-center">
          <div className="panel !rounded-full px-5 py-2 text-sm font-extrabold text-yellow-200">🏆 Koleksi lengkap!</div>
        </div>
      )}

      <CardDetailModal id={info} onClose={() => setInfo(null)} />
    </div>
  );
}