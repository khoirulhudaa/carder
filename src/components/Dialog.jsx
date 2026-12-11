// src/components/Dialog.jsx
// Pengganti window.confirm / window.alert dengan modal bergaya game.
//
// Pasang SEKALI di main.jsx:   <App /> <DialogHost />
// Pakai di mana saja:
//   if (await confirmDialog({ title: 'Keluar?', message: '...' })) { ... }
//   await alertDialog({ title: 'Gagal', message: err.message, tone: 'danger' });
import clsx from 'clsx';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, CircleHelp, Info } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { sfx } from '../lib/sfx.js';

let push = null;   // diisi oleh DialogHost
const waiting = []; // dialog yang dipanggil sebelum DialogHost siap
let seq = 0;

function open(opts) {
  return new Promise((resolve) => {
    const item = { ...opts, id: ++seq, resolve };
    if (push) push(item);
    else waiting.push(item);
  });
}

export const confirmDialog = (opts) => open({ kind: 'confirm', ...opts });
export const alertDialog = (opts) => open({ kind: 'alert', ...opts });

const TONES = {
  default: { Icon: CircleHelp, ring: 'from-yellow-200/60 via-white/10 to-cyan-300/40', badge: 'from-[#ffe27a] via-[#f9981a] to-[#e2650c]' },
  danger: { Icon: AlertTriangle, ring: 'from-red-300/70 via-white/10 to-red-500/40', badge: 'from-[#ff9a8a] via-[#ef4444] to-[#991b1b]' },
  info: { Icon: Info, ring: 'from-cyan-200/60 via-white/10 to-sky-400/40', badge: 'from-[#a5f3fc] via-[#0ea5e9] to-[#0c4a6e]' },
};

const BTN = 'h-11 flex-1 rounded-xl text-sm font-black transition active:translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-yellow-300';

function DialogBox({ item, onClose }) {
  const tone = TONES[item.tone] || TONES.default;
  const { Icon } = tone;
  const okRef = useRef(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const isConfirm = item.kind === 'confirm';

  useEffect(() => {
    const prevFocus = document.activeElement;
    okRef.current?.focus();
    const onKey = (e) => {
      if (e.key === 'Escape') { e.preventDefault(); closeRef.current(false); }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      prevFocus?.focus?.();
    };
  }, []);

  return (
    <motion.div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[#030a24]/75 p-4 backdrop-blur-sm"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18 }}
      onPointerDown={(e) => { if (e.target === e.currentTarget) onClose(false); }}
    >
      <motion.div
        role={isConfirm ? 'alertdialog' : 'dialog'}
        aria-modal="true"
        aria-labelledby="dlg-title"
        aria-describedby={item.message ? 'dlg-msg' : undefined}
        className="relative w-full max-w-sm"
        initial={{ opacity: 0, y: 16, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 8, scale: 0.97 }}
        transition={{ type: 'spring', damping: 24, stiffness: 320 }}
      >
        <div className={clsx('absolute -top-7 left-1/2 z-10 grid h-14 w-14 -translate-x-1/2 rotate-45 place-items-center rounded-2xl bg-gradient-to-br shadow-[0_0_28px_rgba(0,0,0,.45)] ring-4 ring-[#0b1740]', tone.badge)}>
          <Icon size={24} className="-rotate-45 text-white drop-shadow" />
        </div>
        <div className={clsx('rounded-[24px] bg-gradient-to-b p-px shadow-[0_24px_60px_rgba(0,0,0,.55)]', tone.ring)}>
          <div className="space-y-5 rounded-[23px] bg-[#0a1338]/95 px-5 pb-5 pt-11 text-center text-white">
            <div className="space-y-1.5">
              <h2 id="dlg-title" className="text-lg font-black tracking-tight">{item.title}</h2>
              {item.message && <p id="dlg-msg" className="text-sm leading-relaxed text-white/70">{item.message}</p>}
            </div>
            <div className="flex gap-2">
              {isConfirm && (
                <button className={clsx(BTN, 'border border-white/20 bg-white/[0.06] text-white/85 hover:bg-white/[0.12]')} onClick={() => onClose(false)}>
                  {item.cancelText || 'Batal'}
                </button>
              )}
              <button
                ref={okRef}
                onClick={() => onClose(true)}
                className={clsx(
                  BTN,
                  'text-white [text-shadow:0_1px_2px_rgba(0,0,0,.5)] hover:brightness-110',
                  item.tone === 'danger'
                    ? 'bg-gradient-to-b from-[#f87171] to-[#b91c1c] shadow-[0_3px_0_#7f1d1d]'
                    : 'bg-gradient-to-b from-[#ffd35a] via-[#f9981a] to-[#e2650c] shadow-[0_3px_0_#7a3405]',
                )}
              >
                {item.okText || (isConfirm ? 'Ya' : 'Oke')}
              </button>
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

export function DialogHost() {
  const [queue, setQueue] = useState([]);

  useEffect(() => {
    push = (item) => setQueue((q) => [...q, item]);
    if (waiting.length) setQueue((q) => [...q, ...waiting.splice(0)]);
    return () => { push = null; };
  }, []);

  const current = queue[0];
  const close = (value) => {
    if (!current) return;
    sfx.click();
    current.resolve(current.kind === 'confirm' ? value : undefined);
    setQueue((q) => q.slice(1));
  };

  return (
    <AnimatePresence>
      {current && <DialogBox key={current.id} item={current} onClose={close} />}
    </AnimatePresence>
  );
}