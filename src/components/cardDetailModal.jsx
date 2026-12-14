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

const TOOL_BTN = 'grid h-11 w-12 place-items-center border-b-4 border-transparent bg-white text-[#17235c] transition hover:border-pink-500 hover:bg-[#1f2f7a] hover:text-white active:scale-[0.98] disabled:opacity-50 focus-visible:outline focus-visible:outline-4 focus-visible:outline-[#35f2c0]';
const BOX = 'bg-white p-3';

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
          className="fixed inset-0 z-[60] flex items-center justify-center bg-[#0b1238]/70 p-3 backdrop-blur-sm"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="card-title"
            className="flex max-h-[94dvh] w-full max-w-5xl flex-col overflow-hidden bg-[#eef1f9] text-left shadow-2xl"
            initial={{ scale: 0.94, y: 12 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.94, y: 12 }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* header: sama seperti modal logout */}
            <div className="flex shrink-0 items-center gap-3 border-b-4 border-pink-500 bg-[#1f2f7a] px-5 py-3 text-white">
              <h2 id="card-title" className="min-w-0 flex-1 truncate text-lg font-black uppercase leading-tight tracking-tight">
                {c.name}
              </h2>
              <button className="grid h-8 w-8 shrink-0 place-items-center bg-white/15 transition hover:bg-pink-500" onClick={onClose} aria-label="Tutup">
                <X size={16} />
              </button>
            </div>

            <div className="flex min-h-0 flex-1 flex-col overflow-y-auto md:flex-row md:overflow-hidden">
              {/* kiri: kartu 3D */}
              <div className="flex shrink-0 bg-[#1b4fd8] px-6 py-6 md:w-[26rem] md:overflow-y-auto lg:w-[30rem]">
                <div className="m-auto flex flex-col items-center gap-5">
                  <FlipStage id={id} rot={rot} setRot={setRot} />
                  <div className="flex gap-2">
                    <button className={TOOL_BTN} aria-label="Balik kartu" onClick={() => setRot((r) => ({ x: 0, y: Math.round(r.y / 180) * 180 + 180 }))}>
                      <RotateCw size={16} />
                    </button>
                    <button className={TOOL_BTN} aria-label="Reset posisi" onClick={() => setRot({ x: 0, y: 0 })}>
                      <RotateCcw size={16} />
                    </button>
                    <button className={TOOL_BTN} aria-label="Download kartu" disabled={!!exporting} onClick={() => download(showingBack ? 'back' : 'front')}>
                      <Download size={16} />
                    </button>
                  </div>
                </div>
              </div>

              {/* kanan: detail */}
              <div className="min-h-0 flex-1 space-y-2 p-4 text-[#17235c] md:overflow-y-auto">
                <div className="flex flex-wrap gap-1.5">
                  {[TYPE_NAMES[c.type], ELEMENTS[c.element]?.name, RARITY[c.rarity]?.name, c.race].filter(Boolean).map((t) => (
                    <span key={t} className="border-b-4 border-pink-500 bg-[#1f2f7a] px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-white">{t}</span>
                  ))}
                </div>

                {mon && (
                  <div className="grid grid-cols-3 gap-2 text-center">
                    {[['HP', c.hp], ['ATK', c.atk], ['DEF', c.def]].map(([k, v]) => (
                      <div key={k} className="bg-white py-2">
                        <div className="text-[10px] font-bold text-[#17235c]/60">{k}</div>
                        <div className="text-xl font-black tabular-nums">{v}</div>
                      </div>
                    ))}
                  </div>
                )}

                {mon && (
                  <div className={clsx(BOX, 'flex flex-wrap items-center gap-x-6 gap-y-2 text-xs')}>
                    <span className="flex items-center gap-2">
                      <b className="uppercase text-[#17235c]/60">Retreat</b>
                      {rc.length ? <EnergyCost cost={rc} size="sm" className="!ml-0" /> : <b>Free</b>}
                    </span>
                    <span className="flex items-center gap-2">
                      <b className="uppercase text-[#17235c]/60">Weakness</b>
                      {weak ? <><EnergyIcon type={weak} size="sm" /><b>×{elementMultiplier(weak, c.element)}</b></> : <b>—</b>}
                    </span>
                  </div>
                )}

                {lines.length > 0 && (
                  <div className={clsx(BOX, 'space-y-3 text-sm leading-relaxed')}>
                    {lines.map((l, i) => (
                      <div key={i} className="flex flex-col items-start gap-1.5">
                        <LineBadge l={l} />
                        <p className="text-[#17235c]/80">{l.text}</p>
                      </div>
                    ))}
                  </div>
                )}

                {c.kw?.length > 0 && (
                  <ul className={clsx(BOX, 'space-y-1.5 text-xs leading-snug text-[#17235c]/75')}>
                    {c.kw.map((k) => <li key={k}><b className="text-[#17235c]">{KEYWORDS[k]?.name ?? k}</b> — {KEYWORDS[k]?.desc}</li>)}
                  </ul>
                )}

                {c.flavor && !c.token && <p className="px-1 text-xs italic text-[#17235c]/55">{c.flavor}</p>}
              </div>
            </div>

            {exporting && createPortal(
              <div
                ref={exportRef}
                aria-hidden
                className="export-card pointer-events-none fixed left-0 top-0 -z-10 w-max"
                style={{ fontSize: 27, '--noise-l': `url(${noise.l})`, '--noise-d': `url(${noise.d})` }}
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