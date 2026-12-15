import clsx from 'clsx';
import { ChevronLeft } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { sfx } from '../lib/sfx.js';
import './fifa.css';

// gaya tombol bersama, sama dengan menu utama
const BASE = 'inline-flex items-center justify-center gap-2 border-b-4 text-xs font-bold uppercase tracking-wide transition active:scale-[0.98] disabled:pointer-events-none disabled:opacity-40 focus-visible:outline focus-visible:outline-4 focus-visible:outline-[#35f2c0]';
export const BTN = clsx(BASE, 'border-transparent bg-white text-[#17235c] hover:bg-blue-950 hover:text-white');
export const BTN_ON = clsx(BASE, 'border-pink-500 bg-[#1f2f7a] text-white hover:bg-blue-900');
export const BTN_PINK = clsx(BASE, 'border-pink-800 bg-pink-500 text-white hover:bg-pink-600');
export const BTN_DANGER = clsx(BASE, 'border-red-900 bg-red-600 text-white hover:bg-red-700');

export default function PageShell({ title, onBack, right, children }) {
  return (
    <div className="fifa page-root relative h-[100dvh] w-full overflow-hidden text-white">
      <img src="/bg3.jpg" alt="" aria-hidden className="pointer-events-none absolute inset-0 h-full w-full object-cover" />
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#2a3578]/85 via-[#4a5aa8]/65 to-[#1c2560]/90" />

      <div className="absolute inset-0 z-10 flex items-center justify-center">
        {/* tinggi selalu = tinggi layar (dulu h-max di HP, jadi isi yang lebih tinggi terpotong dan tidak bisa di-scroll) */}
        <div className="flex h-full w-screen flex-col gap-2 bg-white/20">
          <header className="flex h-11 shrink-0 bg-white/90">
            <button onClick={() => { sfx.click(); onBack(); }} aria-label="Kembali" className={clsx(BTN_ON, 'w-12 shrink-0')}>
              <ChevronLeft size={20} />
            </button>
            <h1 className="flex min-w-0 flex-1 items-center px-3 text-sm font-black uppercase tracking-tight text-[#17235c] sm:text-lg">
              <span className="truncate">{title}</span>
            </h1>
            {right}
          </header>
          {children}
        </div>
      </div>
    </div>
  );
}

export function ConfirmModal({ title, text, yes, danger, onYes, onClose }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el.open) el.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      role="alertdialog"
      aria-label={title}
      onClose={onClose}
      className="m-auto w-[min(92vw,420px)] bg-[#eef1f9] p-0 text-[#17235c] shadow-2xl backdrop:bg-[#0b1238]/70 backdrop:backdrop-blur-sm"
    >
      <h2 className={clsx('border-b-4 px-5 py-4 text-lg font-black uppercase leading-none tracking-tight text-white', danger ? 'border-red-900 bg-red-600' : 'border-pink-500 bg-[#1f2f7a]')}>
        {title}
      </h2>
      <p className="px-5 py-5 text-sm leading-relaxed text-[#17235c]/70">{text}</p>
      <div className="flex gap-2 px-5 pb-5">
        <button autoFocus onClick={onClose} className={clsx(BTN, 'h-11 flex-1')}>Batal</button>
        <button onClick={() => { onClose(); onYes(); }} className={clsx(danger ? BTN_DANGER : BTN_ON, 'h-11 flex-1')}>{yes}</button>
      </div>
    </dialog>
  );
}