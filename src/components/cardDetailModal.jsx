import clsx from 'clsx';
import { toPng } from 'html-to-image';
import { AnimatePresence, motion } from 'framer-motion';
import { RotateCcw, RotateCw, X, Download } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { CARDS } from '../data/cards.js';
import { describeCard } from '../data/describe.js';
import { KEYWORDS } from '../data/effects.js';
import { ELEMENTS, elementMultiplier } from '../data/elements.js';
import { labelEN } from '../data/labels.js';
import { RARITY, TYPE_NAMES } from '../engine/constants.js';
import { retreatCost } from '../engine/energy.js';
import Card from './Card.jsx';
import CardBackFace from './cardBackFace.jsx';
import EnergyIcon, { EnergyCost } from './EnergyIcon.jsx';
import { createPortal } from 'react-dom';
import { skillDesc } from '../data/skillText.js';
import { ABILITIES } from '../engine/abilities.js';

// bikin tile noise (PNG) lewat canvas; rgb = '255,255,255' atau '0,0,0'
const makeNoise = (rgb, maxAlpha, size = 160) => {
  const cv = document.createElement('canvas');
  cv.width = size; cv.height = size;
  const ctx = cv.getContext('2d');
  const img = ctx.createImageData(size, size);
  const [r, g, b] = rgb.split(',').map(Number);
  for (let i = 0; i < img.data.length; i += 4) {
    img.data[i] = r; img.data[i + 1] = g; img.data[i + 2] = b;
    img.data[i + 3] = Math.random() * maxAlpha * 255;
  }
  ctx.putImageData(img, 0, 0);
  return cv.toDataURL('image/png');
};

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const isSummon = (l) => /dipanggil/i.test(l.k || '');

const LineBadge = ({ l }) => (
  <b className={clsx(l.skill || isSummon(l) ? 'ability-badge' : 'rarity-badge', '!m-0 shrink-0 !text-[11px]')}>
    {l.raw ? l.k : labelEN(l.k)}
  </b>
);

// susun teks dengan sumber yang sama seperti di Card.jsx
function detailLines(c) {
  if (!c) return [];

  const base = c.desc
    ? [{ k: 'Effect', text: c.desc }]
    : describeCard(c).map((l) => (
        l.skill && l.k.startsWith('Skill') ? { ...l, text: skillDesc(c) } : l
      ));

  const ability = c.ability ? ABILITIES[c.ability] : null;
  const extra = ability
    ? [{ k: `Ability · ${ability.name}`, text: ability.desc, skill: true, raw: true }]
    : [];

  return [...extra, ...base].filter((l) => l.text && l.text !== '.');
}

// tunggu semua gambar & font siap sebelum difoto
const waitReady = async (root) => {
  const imgs = [...root.querySelectorAll('img')];
  imgs.forEach((i) => { i.loading = 'eager'; });
  await Promise.all(
    imgs.map((i) => (i.complete ? null : new Promise((r) => { i.onload = r; i.onerror = r; }))),
  );
  if (document.fonts?.ready) await document.fonts.ready;
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
};

const safeName = (s) => (s || 'card').replace(/[^\p{L}\p{N}._-]+/gu, '_');

// ukuran kartu (em) dan ketebalannya
const W = 10;
const H = 16;
const THICK = 0.2;
const CORNER = 0.6;
// sisi kartu: putih/perak
const EDGE_H = 'linear-gradient(90deg,#9aa3b2,#ffffff 45%,#d9dee7 70%,#8c95a5)';
const EDGE_V = 'linear-gradient(180deg,#9aa3b2,#ffffff 45%,#d9dee7 70%,#8c95a5)';
const EDGE_H_GOLD = 'linear-gradient(90deg,#7a5a14,#f6dc82 45%,#b0852a 70%,#6b4c10)';
const EDGE_V_GOLD = 'linear-gradient(180deg,#7a5a14,#f6dc82 45%,#b0852a 70%,#6b4c10)';

// Kartu 3D bertebal: seret untuk memutar, lepas -> snap ke depan/belakang.
function FlipStage({ id, rot, setRot }) {
  const [drag, setDrag] = useState(false);
  const start = useRef(null);

  const onDown = (e) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    start.current = { x: e.clientX, y: e.clientY, rx: rot.x, ry: rot.y };
    setDrag(true);
  };
  const onMove = (e) => {
    if (!start.current) return;
    const dx = e.clientX - start.current.x;
    const dy = e.clientY - start.current.y;
    setRot({ y: start.current.ry + dx * 0.6, x: clamp(start.current.rx - dy * 0.4, -40, 40) });
  };
  const onUp = () => {
    if (!start.current) return;
    start.current = null;
    setDrag(false);
    setRot((r) => ({ x: 0, y: Math.round(r.y / 180) * 180 }));
  };

  const hide = { backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' };
  const gold = CARDS[id]?.skin === 'gold' || CARDS[id]?.foil === 'gold';
  const edgeH = gold ? EDGE_H_GOLD : EDGE_H;
  const edgeV = gold ? EDGE_V_GOLD : EDGE_V;
  const edge = { position: 'absolute', left: '50%', top: '50%' };
  const sideV = { ...edge, width: `${THICK}em`, height: `${H - CORNER * 2}em`, marginLeft: `${-THICK / 2}em`, marginTop: `${-(H - CORNER * 2) / 2}em`, background: edgeH };
  const sideH = { ...edge, width: `${W - CORNER * 2}em`, height: `${THICK}em`, marginLeft: `${-(W - CORNER * 2) / 2}em`, marginTop: `${-THICK / 2}em`, background: edgeV };

  return (
    <div
      className="relative touch-none select-none text-[19px] sm:text-[24px] lg:text-[28px]"
      style={{ width: `${W}em`, height: `${H}em`, perspective: '1400px', cursor: drag ? 'grabbing' : 'grab' }}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
    >
      <div
        className="absolute inset-0"
        style={{
          transformStyle: 'preserve-3d',
          transform: `rotateX(${rot.x}deg) rotateY(${rot.y}deg)`,
          transition: drag ? 'none' : 'transform .55s cubic-bezier(.2,.8,.2,1)',
        }}
      >
        {/* sisi samping: kiri, kanan, atas, bawah */}
        <div aria-hidden style={{ ...sideV, transform: `rotateY(-90deg) translateZ(${W / 2}em)` }} />
        <div aria-hidden style={{ ...sideV, transform: `rotateY(90deg) translateZ(${W / 2}em)` }} />
        <div aria-hidden style={{ ...sideH, transform: `rotateX(90deg) translateZ(${H / 2}em)` }} />
        <div aria-hidden style={{ ...sideH, transform: `rotateX(-90deg) translateZ(${H / 2}em)` }} />

        {/* depan */}
        <div className="absolute inset-0 [&>*]:![transform:none] [&>*]:![translate:none]" style={{ ...hide, transform: `translateZ(${THICK / 2}em)` }}>
          <Card id={id} className="!text-[1em]" />
        </div>
        {/* belakang */}
        <div className="absolute inset-0" style={{ ...hide, transform: `rotateY(180deg) translateZ(${THICK / 2}em)` }}>
          <CardBackFace
            id={id}
            gold={CARDS[id]?.skin === 'gold' || CARDS[id]?.foil === 'gold'}
            className="!text-[1em]"
          />
        </div>
      </div>
    </div>
  );
}

export default function CardDetailModal({ id, onClose }) {
  const c = id ? CARDS[id] : null;
  const [rot, setRot] = useState({ x: 0, y: 0 });

  useEffect(() => { setRot({ x: 0, y: 0 }); }, [id]);
  useEffect(() => {
    if (!id) return undefined;
    const on = (e) => { if (e.key === 'Escape') onClose?.(); };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, [id, onClose]);

  const mon = c?.type === 'monster';
  const weak = mon ? Object.keys(ELEMENTS).find((k) => k !== c.element && elementMultiplier(k, c.element) > 1) : null;
  const rc = mon ? retreatCost(c) : [];
  const lines = detailLines(c);
  const showingBack = Math.abs(Math.round(rot.y / 180)) % 2 === 1;

  const exportRef = useRef(null);
  const [exporting, setExporting] = useState(null); // null | 'front' | 'back'
  const gold = c?.skin === 'gold' || c?.foil === 'gold';

  const [noise, setNoise] = useState({ l: '', d: '' });
  const download = (side) => {
    setNoise({ l: makeNoise('255,255,255', 0.14), d: makeNoise('0,0,0', 0.14) });
    setExporting(side);
  };

  useEffect(() => {
    if (!exporting || !exportRef.current) return undefined;
    let cancelled = false;
    (async () => {
      try {
        const node = exportRef.current;
        await waitReady(node);
        const url = await toPng(node, { pixelRatio: 3, cacheBust: true, style: { transform: 'none', margin: 0 } });
        if (cancelled) return;
        const a = document.createElement('a');
        a.href = url;
        a.download = `${safeName(c.name)}-${exporting}.png`;
        a.click();
      } catch (err) {
        console.error('Gagal download kartu:', err);
      } finally {
        if (!cancelled) setExporting(null);
      }
    })();
    return () => { cancelled = true; };
  }, [exporting, c]);

  return (
    <AnimatePresence>
      {c && (
        <motion.div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-3 backdrop-blur-sm"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            className="panel relative flex max-h-[94dvh] w-full max-w-5xl flex-col overflow-y-auto md:flex-row md:overflow-hidden"
            initial={{ scale: 0.94, y: 12 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.94, y: 12 }}
            onClick={(e) => e.stopPropagation()}
          >
            <button className="btn btn-sm absolute right-3 top-3 z-10 !p-1.5" onClick={onClose} aria-label="Close"><X size={14} /></button>

            {/* kiri: kartu 3D */}
            <div className="flex shrink-0 flex-col items-center justify-center gap-6 bg-black/25 px-6 py-10 md:w-[26rem] lg:w-[30rem]">
              <FlipStage id={id} rot={rot} setRot={setRot} />
              <div className="flex items-center gap-2">
                <button className="btn btn-sm" onClick={() => setRot((r) => ({ x: 0, y: Math.round(r.y / 180) * 180 + 180 }))}>
                  <RotateCw size={14} /> 
                </button>
                <button className="btn btn-sm" onClick={() => setRot({ x: 0, y: 0 })}><RotateCcw size={14} /> 
                </button>
                <button className="btn btn-sm active:scale-[0.98] duration-100" disabled={!!exporting} onClick={() => download(showingBack ? 'back' : 'front')}>
                  <Download size={14} /> 
                </button>
              </div>
            </div>

            {/* kanan: detail */}
            <div className="min-h-0 flex-1 space-y-3 p-5 md:overflow-y-auto md:p-6">
              <div className="pr-10">
                <h2 className="text-2xl font-extrabold leading-tight tracking-tight">{c.name}</h2>
                <div className="mt-2 flex flex-wrap gap-1.5 text-[11px]">
                  {[TYPE_NAMES[c.type], ELEMENTS[c.element]?.name, RARITY[c.rarity]?.name, c.race].filter(Boolean).map((t) => (
                    <span key={t} className="rounded-full border border-white/30 bg-black/30 px-2.5 py-0.5 font-bold text-white">{t}</span>
                  ))}
                </div>
              </div>

              {mon && (
                <div className="grid grid-cols-3 gap-2 text-center">
                  {[['HP', c.hp], ['ATK', c.atk], ['DEF', c.def]].map(([k, v]) => (
                    <div key={k} className="rounded-md border border-white/25 bg-black/35 py-2">
                      <div className="text-[10px] font-bold text-white/60">{k}</div>
                      <div className="text-lg font-black tabular-nums">{v}</div>
                    </div>
                  ))}
                </div>
              )}

              {mon && (
                <div className="flex flex-wrap items-center gap-x-6 gap-y-2 rounded-md border border-white/25 bg-black/35 px-3 py-2 text-xs">
                  <span className="flex items-center gap-2">
                    <b className="text-white/70">Retreat</b>
                    {rc.length ? <EnergyCost cost={rc} size="sm" className="!ml-0" /> : <b>Free</b>}
                  </span>
                  <span className="flex items-center gap-2">
                    <b className="text-white/70">Weakness</b>
                    {weak ? <><EnergyIcon type={weak} size="sm" /><b>×{elementMultiplier(weak, c.element)}</b></> : <b>—</b>}
                  </span>
                </div>
              )}

              {lines.length > 0 && (
                <div className="space-y-2.5 rounded-md border border-white/25 bg-black/35 p-3 text-sm leading-snug">
                  {lines.map((l, i) => (
                    <div key={i} className="flex flex-col gap-y-2.5 items-start">
                      <LineBadge l={l} />
                      <span className="min-w-0 flex-1 text-white/90">{l.text}</span>
                    </div>
                  ))}
                </div>
              )}

              {c.kw?.length > 0 && (
                <ul className="space-y-1.5 rounded-md border border-white/25 bg-black/35 p-3 text-xs leading-snug text-white/75">
                  {c.kw.map((k) => <li key={k}><b className="text-white">{KEYWORDS[k]?.name ?? k}</b> — {KEYWORDS[k]?.desc}</li>)}
                </ul>
              )}

              {c.flavor && !c.token && <p className="text-xs italic text-white/55">{c.flavor}</p>}
            </div>

            {exporting && c && createPortal(
              <div
                ref={exportRef}
                aria-hidden
                className="export-card pointer-events-none fixed left-0 top-0 -z-10 w-max"
                style={{
                  fontSize: 27,
                  '--noise-l': `url(${noise.l})`,
                  '--noise-d': `url(${noise.d})`,
                }}
              >
                {exporting === 'front'
                  ? <Card id={id} size="xl" />
                  : <CardBackFace id={id} gold={gold} className="!text-[1em]" />}
              </div>,
              document.body,
            )}

          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}