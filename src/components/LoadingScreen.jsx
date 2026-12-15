import { motion, useReducedMotion } from 'framer-motion';
import { useEffect, useId, useState } from 'react';

// Permata heksagonal di tengah punggung kartu (bentuk & warna sama dengan CardBackFace, tanpa kartunya).
const HEX = '50,58 70.8,70 70.8,94 50,106 29.2,94 29.2,70';
const GEM = {
  top: ['#7fd0ff', '#3b8cf0'],
  bottom: ['#1e3fa8', '#0a1650'],
  ring: '#e8f4ff',
  dot: '#0a1650',
  btn: ['#ffffff', '#9fd8ff'],
  glow: '#8fe4ff',
};

function Gem({ className }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const id = (n) => `${uid}${n}`;
  const url = (n) => `url(#${id(n)})`;
  return (
    <svg viewBox="24 52 52 60" className={className} style={{ overflow: 'visible' }} aria-hidden>
      <defs>
        <linearGradient id={id('top')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={GEM.top[0]} />
          <stop offset="100%" stopColor={GEM.top[1]} />
        </linearGradient>
        <linearGradient id={id('bottom')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={GEM.bottom[0]} />
          <stop offset="100%" stopColor={GEM.bottom[1]} />
        </linearGradient>
        <radialGradient id={id('btn')} cx="40%" cy="35%" r="70%">
          <stop offset="0%" stopColor={GEM.btn[0]} />
          <stop offset="100%" stopColor={GEM.btn[1]} />
        </radialGradient>
        <clipPath id={id('clip')}><polygon points={HEX} /></clipPath>
      </defs>

      {/* badan permata */}
      <g clipPath={url('clip')}>
        <rect x="26" y="55" width="48" height="27" fill={url('top')} />
        <rect x="26" y="82" width="48" height="27" fill={url('bottom')} />
        <polygon points="50,58 70.8,70 50,82" fill="#ffffff" opacity="0.18" />
        <polygon points="50,58 29.2,70 50,82" fill="#000000" opacity="0.08" />
        <polygon points="50,106 70.8,94 50,82" fill="#000000" opacity="0.22" />
        <polygon points="50,106 29.2,94 50,82" fill="#ffffff" opacity="0.08" />
        <polygon points="36,68 46,62 44,72" fill="#ffffff" opacity="0.5" />
      </g>

      {/* garis facet */}
      <g stroke={GEM.ring} strokeWidth="0.6" opacity="0.7" fill="none" strokeLinejoin="round">
        <line x1="50" y1="58" x2="50" y2="106" />
        <line x1="29.2" y1="70" x2="70.8" y2="94" />
        <line x1="70.8" y1="70" x2="29.2" y2="94" />
      </g>
      <polygon points={HEX} fill="none" stroke={GEM.ring} strokeWidth="1.6" strokeLinejoin="round" />

      {/* berlian kecil di tengah */}
      <polygon points="50,72 58,82 50,92 42,82" fill={GEM.dot} />
      <polygon points="50,74.5 55.5,82 50,89.5 44.5,82" fill={url('btn')} />
    </svg>
  );
}

export default function LoadingScreen() {
  const reduce = useReducedMotion();
  const [progress, setProgress] = useState(8);

  // perkiraan: naik cepat lalu melambat, berhenti di bawah 100 sampai data siap
  useEffect(() => {
    const t = setInterval(() => setProgress((p) => p + (95 - p) * 0.08), 150);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="page-root flex h-[100dvh] flex-col items-center justify-center gap-8 px-6 text-white">
      {/* hanya permata: melayang pelan dengan cahaya berdenyut */}
      <div className="relative grid h-max w-max place-items-center">
        <motion.span
          aria-hidden
          className="absolute inset-0 rounded-full"
          // style={{ background: 'radial-gradient(circle, rgba(143,228,255,.75), rgba(143,228,255,0) 68%)' }}
          animate={reduce ? undefined : { opacity: [0.55, 1, 0.55], scale: [0.9, 1.1, 0.9] }}
          transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.div
          className="relative"
          animate={reduce ? undefined : { y: [0, -10, 0], scale: [1, 1.05, 1] }}
          transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
        >
          <Gem className="h-40 w-40" />
        </motion.div>
      </div>

      {/* <div className="w-full max-w-xs mt-2">
        <div className="mb-1.5 flex justify-between text-xs font-bold uppercase tracking-wide">
          <span>Memuat…</span>
          <span className="tabular-nums text-[#35f2c0]">{Math.round(progress)}%</span>
        </div>
        <div
          role="progressbar"
          aria-label="Memuat"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progress)}
          className="h-3 overflow-hidden border-2 border-white bg-[#0b1238]/70"
        >
          <div
            className="h-full bg-gradient-to-r from-pink-500 to-[#35f2c0] transition-[width] duration-150"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div> */}
    </div>
  );
}