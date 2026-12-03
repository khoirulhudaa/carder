import clsx from 'clsx';
import { useId } from 'react';

// Punggung kartu bergaya referensi: bingkai perak, latar biru berputar,
// bola merah-putih di tengah, dan kilauan bintang. Tanpa teks.
// Ukuran mengikuti font-size induk (10em × 16em).
const SPARKLES = [
  { x: 20, y: 38, s: 5, c: '#ffffff' },
  { x: 74, y: 30, s: 6.5, c: '#a8ffd8' },
  { x: 84, y: 62, s: 4, c: '#ffffff' },
  { x: 14, y: 80, s: 7, c: '#ff8ad8' },
  { x: 88, y: 98, s: 6, c: '#ffe27a' },
  { x: 26, y: 120, s: 4.5, c: '#ffffff' },
  { x: 70, y: 128, s: 7, c: '#ffb0f0' },
  { x: 48, y: 22, s: 3.5, c: '#ffffff' },
  { x: 52, y: 140, s: 3.5, c: '#a8ffd8' },
];

const star = (s) =>
  `M0 ${-s} Q0 0 ${s} 0 Q0 0 0 ${s} Q0 0 ${-s} 0 Q0 0 0 ${-s} Z`;

export default function CardBackFace({ className }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const u = (n) => `${uid}${n}`;
  const url = (n) => `url(#${u(n)})`;

  return (
    <div className={clsx('relative shrink-0 select-none', className)} style={{ width: '10em', height: '16em' }}>
      {/* bingkai perak */}
      <div
        className="absolute inset-0 rounded-[0.6em] p-[0.55em]"
        style={{ background: 'linear-gradient(145deg,#f4f6fa,#a9b2c0 40%,#e8ecf2 60%,#8d97a8)' }}
      >
        <div className="relative h-full w-full overflow-hidden rounded-[0.25em]">
          <svg viewBox="0 0 100 160" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" aria-hidden>
            <defs>
              <radialGradient id={u('bg')} cx="50%" cy="50%" r="75%">
                <stop offset="0%" stopColor="#2fa8ff" />
                <stop offset="45%" stopColor="#1456d6" />
                <stop offset="100%" stopColor="#0a1f7a" />
              </radialGradient>
              <radialGradient id={u('glow')} cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#8fe4ff" stopOpacity="0.8" />
                <stop offset="100%" stopColor="#8fe4ff" stopOpacity="0" />
              </radialGradient>
              <linearGradient id={u('red')} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#7fd0ff" />
                <stop offset="100%" stopColor="#3b8cf0" />
                </linearGradient>
                <linearGradient id={u('white')} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#1e3fa8" />
                <stop offset="100%" stopColor="#0a1650" />
                </linearGradient>
                <radialGradient id={u('btn')} cx="40%" cy="35%" r="70%">
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="100%" stopColor="#9fd8ff" />
                </radialGradient>
              <clipPath id={u('clip')}><circle cx="50" cy="82" r="24" /></clipPath>
            </defs>

            {/* latar biru */}
            <rect width="100" height="160" fill={url('bg')} />

            {/* pusaran: lengkung tipis berputar */}
            <g fill="none" stroke="#bfe9ff" strokeLinecap="round">
              <path d="M-10 30 C30 10 90 20 110 60" strokeWidth="5" opacity="0.14" />
              <path d="M-10 70 C20 40 80 40 110 90" strokeWidth="7" opacity="0.12" />
              <path d="M-10 120 C30 90 90 100 110 130" strokeWidth="6" opacity="0.14" />
              <path d="M10 160 C40 120 90 130 110 150" strokeWidth="5" opacity="0.12" />
              <path d="M-10 100 C20 130 70 150 110 110" strokeWidth="4" opacity="0.1" />
            </g>

            {/* cahaya di belakang bola */}
            <circle cx="50" cy="82" r="40" fill={url('glow')} opacity="0.55" />

            {/* bayangan bola */}
            <ellipse cx="50" cy="110" rx="18" ry="2.5" fill="#000" opacity="0.3" />

            {/* bola: atas biru terang, bawah biru gelap */}
            <g clipPath={`url(#${u('clip')})`}>
            <rect x="26" y="58" width="48" height="24" fill={url('red')} />
            <rect x="26" y="82" width="48" height="24" fill={url('white')} />
            <ellipse cx="42" cy="68" rx="9" ry="4.5" fill="#ffffff" opacity="0.45" transform="rotate(-20 42 68)" />
            <rect x="26" y="81" width="48" height="2" fill="#ffffff" opacity="0.85" />
            </g>
            <circle cx="50" cy="82" r="24" fill="none" stroke="#e8f4ff" strokeWidth="1.6" />
            <circle cx="50" cy="82" r="5" fill="#0a1650" />
            <circle cx="50" cy="82" r="3" fill={url('btn')} />

            {/* kilauan bintang */}
            {SPARKLES.map((p, i) => (
              <g key={i} transform={`translate(${p.x} ${p.y})`}>
                <circle r={p.s * 1.1} fill={p.c} opacity="0.22" />
                <path d={star(p.s)} fill={p.c} />
              </g>
            ))}
          </svg>
        </div>
      </div>
    </div>
  );
}