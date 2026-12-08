import clsx from 'clsx';
import { useId } from 'react';
import { CARDS } from '../data/cards.js';

// Punggung kartu: bingkai perak/emas, latar berputar, permata heksagonal di tengah,
// dan permukaan kasar (noise). Ukuran mengikuti font-size induk (10em × 16em).
const PALETTE = {
  // warna hasil flip kartu
  green: {
    frame: 'linear-gradient(145deg,#d9ffe4,#1fa855 40%,#9af0b8 60%,#0f6b35)',
    bg: ['#6ee79a', '#16a34a', '#064e22'],
    swirl: '#d1fadf',
    glow: '#86efac',
    top: ['#bbf7d0', '#34d370'],
    bottom: ['#15803d', '#052e16'],
    ring: '#ecfdf3',
    dot: '#052e16',
    btn: ['#ffffff', '#86efac'],
  },
  yellow: {
    frame: 'linear-gradient(145deg,#fffbd1,#e3c100 40%,#fff08a 60%,#a68a00)',
    bg: ['#fff59d', '#facc15', '#8a6d00'],
    swirl: '#fffbe0',
    glow: '#fef08a',
    top: ['#fef9c3', '#fde047'],
    bottom: ['#ca8a04', '#713f12'],
    ring: '#fffde7',
    dot: '#5c4400',
    btn: ['#ffffff', '#fde047'],
  },
  red: {
    frame: 'linear-gradient(145deg,#ffe0e0,#d62828 40%,#ff9d9d 60%,#8a1111)',
    bg: ['#ff7b7b', '#dc2626', '#5f0a0a'],
    swirl: '#ffd5d5',
    glow: '#fca5a5',
    top: ['#fecaca', '#f05252'],
    bottom: ['#b91c1c', '#450a0a'],
    ring: '#fff0f0',
    dot: '#450a0a',
    btn: ['#ffffff', '#fca5a5'],
  },
  blue: {
    frame: 'linear-gradient(145deg,#f4f6fa,#a9b2c0 40%,#e8ecf2 60%,#8d97a8)',
    bg: ['#2fa8ff', '#1456d6', '#0a1f7a'],
    swirl: '#bfe9ff',
    glow: '#8fe4ff',
    top: ['#7fd0ff', '#3b8cf0'],
    bottom: ['#1e3fa8', '#0a1650'],
    ring: '#e8f4ff',
    dot: '#0a1650',
    btn: ['#ffffff', '#9fd8ff'],
  },
  gold: {
    frame: 'linear-gradient(145deg,#fff3b0,#e0a200 40%,#ffe27a 60%,#a86a0c)',
    bg: ['#fff2a8', '#f0b400', '#9a5b00'],
    swirl: '#fff6c9',
    glow: '#ffe27a',
    top: ['#fff3b0', '#ffc81f'],
    bottom: ['#c98500', '#7a4300'],
    ring: '#fff8d0',
    dot: '#5a3000',
    btn: ['#ffffff', '#ffe27a'],
  },
};

// heksagon permata, pusat (50,82), radius 24
const HEX = '50,58 70.8,70 70.8,94 50,106 29.2,94 29.2,70';

export default function CardBackFace({ className, gold = false, id, tone }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const u = (n) => `${uid}${n}`;
  const url = (n) => `url(#${u(n)})`;
  const card = id != null ? CARDS[id] : null;
  const isGold = !tone && (gold || card?.skin === 'gold' || card?.foil === 'gold');
  const P = PALETTE[tone] || (isGold ? PALETTE.gold : PALETTE.blue);

  return (
    <div className={clsx('relative shrink-0 select-none', className)} style={{ width: '10em', height: '16em' }}>
      {/* 1. bingkai + latar */}
      <div className="absolute inset-0 rounded-[0.6em] p-[0.55em]" style={{ background: P.frame }}>
        <div className="relative h-full w-full overflow-hidden rounded-[0.25em]">
          <svg viewBox="0 0 100 160" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" aria-hidden>
            <defs>
              <radialGradient id={u('bg')} cx="50%" cy="50%" r="75%">
                <stop offset="0%" stopColor={P.bg[0]} />
                <stop offset="45%" stopColor={P.bg[1]} />
                <stop offset="100%" stopColor={P.bg[2]} />
              </radialGradient>
              <radialGradient id={u('glow')} cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor={P.glow} stopOpacity="0.8" />
                <stop offset="100%" stopColor={P.glow} stopOpacity="0" />
              </radialGradient>
              <linearGradient id={u('shine')} x1="0" y1="0" x2="1" y2="1">
                <stop offset="30%" stopColor="#fff" stopOpacity="0" />
                <stop offset="50%" stopColor="#fff" stopOpacity="0.55" />
                <stop offset="70%" stopColor="#fff" stopOpacity="0" />
              </linearGradient>
            </defs>

            {/* latar */}
            <rect width="100" height="160" fill={url('bg')} />

            {/* pusaran */}
            <g fill="none" stroke={P.swirl} strokeLinecap="round">
              <path d="M-10 30 C30 10 90 20 110 60" strokeWidth="5" opacity="0.14" />
              <path d="M-10 70 C20 40 80 40 110 90" strokeWidth="7" opacity="0.12" />
              <path d="M-10 120 C30 90 90 100 110 130" strokeWidth="6" opacity="0.14" />
              <path d="M10 160 C40 120 90 130 110 150" strokeWidth="5" opacity="0.12" />
              <path d="M-10 100 C20 130 70 150 110 110" strokeWidth="4" opacity="0.1" />
            </g>

            {/* kilau diagonal khusus emas */}
            {isGold && <rect width="100" height="160" fill={url('shine')} />}

            {/* cahaya di belakang permata */}
            <circle cx="50" cy="82" r="40" fill={url('glow')} opacity="0.55" />
          </svg>
        </div>
      </div>

      {/* 2. permukaan kasar: menutupi seluruh kartu termasuk bingkai */}
      <svg
        viewBox="0 0 100 160"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 h-full w-full rounded-[0.6em]"
        aria-hidden
      >
        <defs>
          {/* relief kasar (emboss) */}
          <filter id={u('rough')} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
            <feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="3" seed="11" result="n" />
            <feDiffuseLighting in="n" lightingColor="#ffffff" surfaceScale="2.2" diffuseConstant="1.05" result="l">
              <feDistantLight azimuth="45" elevation="58" />
            </feDiffuseLighting>
          </filter>
          {/* butiran halus: bintik terang & gelap */}
          <filter id={u('grain')} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
            <feTurbulence type="fractalNoise" baseFrequency="2.4" numOctaves="2" seed="3" result="g" />
            <feColorMatrix
              in="g"
              type="matrix"
              values="0 0 0 0 0
                      0 0 0 0 0
                      0 0 0 0 0
                      0 0 0 -2.2 1.35"
            />
          </filter>
        </defs>
        <rect width="100" height="160" filter={url('rough')} style={{ mixBlendMode: 'overlay' }} opacity={isGold ? 0.7 : 0.6} />
        <rect width="100" height="160" filter={url('grain')} style={{ mixBlendMode: 'multiply' }} opacity="0.35" />
      </svg>

      {/* 3. permata: di atas tekstur, jadi tidak tertimpa */}
      <div className="pointer-events-none absolute inset-[0.55em] overflow-hidden rounded-[0.25em]">
        <svg viewBox="0 0 100 160" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" aria-hidden>
          <defs>
            <linearGradient id={u('red')} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={P.top[0]} />
              <stop offset="100%" stopColor={P.top[1]} />
            </linearGradient>
            <linearGradient id={u('white')} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={P.bottom[0]} />
              <stop offset="100%" stopColor={P.bottom[1]} />
            </linearGradient>
            <radialGradient id={u('btn')} cx="40%" cy="35%" r="70%">
              <stop offset="0%" stopColor={P.btn[0]} />
              <stop offset="100%" stopColor={P.btn[1]} />
            </radialGradient>
            <clipPath id={u('clip')}><polygon points={HEX} /></clipPath>
          </defs>

          {/* badan permata */}
          <g clipPath={url('clip')}>
            <rect x="26" y="55" width="48" height="27" fill={url('red')} />
            <rect x="26" y="82" width="48" height="27" fill={url('white')} />
            <polygon points="50,58 70.8,70 50,82" fill="#ffffff" opacity="0.18" />
            <polygon points="50,58 29.2,70 50,82" fill="#000000" opacity="0.08" />
            <polygon points="50,106 70.8,94 50,82" fill="#000000" opacity="0.22" />
            <polygon points="50,106 29.2,94 50,82" fill="#ffffff" opacity="0.08" />
            <polygon points="36,68 46,62 44,72" fill="#ffffff" opacity="0.5" />
          </g>

          {/* garis facet */}
          <g stroke={P.ring} strokeWidth="0.6" opacity="0.7" fill="none" strokeLinejoin="round">
            <line x1="50" y1="58" x2="50" y2="106" />
            <line x1="29.2" y1="70" x2="70.8" y2="94" />
            <line x1="70.8" y1="70" x2="29.2" y2="94" />
          </g>
          <polygon points={HEX} fill="none" stroke={P.ring} strokeWidth="1.6" strokeLinejoin="round" />

          {/* berlian kecil di tengah */}
          <polygon points="50,72 58,82 50,92 42,82" fill={P.dot} />
          <polygon points="50,74.5 55.5,82 50,89.5 44.5,82" fill={url('btn')} />
        </svg>
      </div>
    </div>
  );
}