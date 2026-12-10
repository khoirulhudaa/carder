// Popup saat pendant aktif: muncul di dekat slot pendant, lalu naik/turun dan memudar.
import { AnimatePresence, motion } from 'framer-motion';
import { useState } from 'react';
import { getPendant } from '../data/pendants.js';

export const PENDANT_FX_MS = 1500;
const W = 190;

function Art({ pd }) {
  const [broken, setBroken] = useState(false);
  return pd.img && !broken
    ? <img src={pd.img} alt="" onError={() => setBroken(true)} className="h-11 w-11 shrink-0 rounded-md object-cover" />
    : <span className="flex h-11 w-11 shrink-0 items-center justify-center text-2xl">{pd.icon}</span>;
}

export default function PendantFx({ items }) {
  return (
    <div className="pointer-events-none fixed inset-0 z-[55]">
      <AnimatePresence>
        {items.map((f, i) => {
          const pd = getPendant(f.pendant);
          if (!pd) return null;
          const mine = f.side === 'player';
          const cx = f.rect ? f.rect.left + f.rect.width / 2 : window.innerWidth / 2;
          const cy = f.rect ? f.rect.top + f.rect.height / 2 : window.innerHeight / 2;
          const left = Math.max(8, Math.min(window.innerWidth - W - 8, cx - W / 2));
          // pemain: popup di atas slot; lawan: di bawah slot. Ditumpuk kalau lebih dari satu.
          const same = items.slice(0, i).filter((x) => x.side === f.side).length;
          const top = mine ? cy - 90 - same * 58 : cy + 36 + same * 58;
          return (
            <motion.div
              key={f.id}
              initial={{ opacity: 0, scale: 0.4, y: mine ? 40 : -40 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.8, y: mine ? -24 : 24 }}
              transition={{ type: 'spring', stiffness: 420, damping: 24 }}
              className={`absolute flex items-center gap-2 rounded-lg border-2 p-1.5 text-white shadow-[0_0_20px_rgba(0,0,0,.6)] ${mine ? 'border-yellow-300 bg-[#0a1c4a]/95' : 'border-rose-400 bg-[#4a0a1c]/95'}`}
              style={{ left, top, width: W }}
            >
              <Art pd={pd} />
              <div className="min-w-0 leading-tight">
                <div className="truncate text-xs font-black">{pd.name}</div>
                <div className="line-clamp-2 text-[10px] font-bold text-yellow-200">{f.text}</div>
              </div>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}