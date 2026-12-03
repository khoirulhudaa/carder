import clsx from 'clsx';
import { useId } from 'react';

// Punggung kartu: minimalis & modern. Tanpa teks.
// Latar navy gradasi, cincin tipis, orb dua warna dengan inti segi enam.
// Ukuran mengikuti font-size induk (10em × 16em).
export default function CardBackFace({ className }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const u = (n) => `${uid}${n}`;
  const url = (n) => `url(#${u(n)})`;

  return (
    <div className={clsx('relative shrink-0 select-none', className)} style={{ width: '10em', height: '16em' }}>
      {/* bingkai emas tipis */}
      <div
        className="absolute inset-0 rounded-[0.6em] p-[0.06em]"
        style={{ background: 'linear-gradient(160deg,#f6e3a1,#b98a2c 45%,#6f4a10 70%,#f1d584)' }}
      >
        <div className="relative h-full w-full overflow-hidden rounded-[0.55em] bg-[#060a1c]">
          <svg viewBox="0 0 100 160" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" aria-hidden>
            <defs>
              <linearGradient id={u('bg')} x1="0" y1="0" x2="0.6" y2="1">
                <stop offset="0%" stopColor="#14214f" />
                <stop offset="55%" stopColor="#0a1233" />
                <stop offset="100%" stopColor="#050818" />
              </linearGradient>
              <radialGradient id={u('glow')} cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#5b8cff" stopOpacity="0.5" />
                <stop offset="60%" stopColor="#5b8cff" stopOpacity="0.12" />
                <stop offset="100%" stopColor="#5b8cff" stopOpacity="0" />
              </radialGradient>
              <linearGradient id={u('top')} x1="0.1" y1="0" x2="0.9" y2="1">
                <stop offset="0%" stopColor="#8fb0ff" />
                <stop offset="100%" stopColor="#3a4fd6" />
              </linearGradient>
              <linearGradient id={u('bot')} x1="0.1" y1="0" x2="0.9" y2="1">
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="100%" stopColor="#aab6d0" />
              </linearGradient>
              <linearGradient id={u('gold')} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#f6e3a1" />
                <stop offset="50%" stopColor="#c9962a" />
                <stop offset="100%" stopColor="#f1d584" />
              </linearGradient>
              <radialGradient id={u('core')} cx="50%" cy="38%" r="70%">
                <stop offset="0%" stopColor="#ecfeff" />
                <stop offset="50%" stopColor="#4fe3ff" />
                <stop offset="100%" stopColor="#0b72c4" />
              </radialGradient>
              <linearGradient id={u('gloss')} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#ffffff" stopOpacity="0.55" />
                <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
              </linearGradient>
              <clipPath id={u('clip')}><circle cx="50" cy="80" r="17" /></clipPath>
            </defs>

            {/* latar */}
            <rect width="100" height="160" fill={url('bg')} />

            {/* garis diagonal samar */}
            <g stroke="#8fa8ff" strokeWidth="0.25" opacity="0.12">
              {Array.from({ length: 14 }, (_, i) => {
                const x = -60 + i * 14;
                return <path key={i} d={`M${x} 170 L${x + 110} -10`} />;
              })}
            </g>

            {/* cahaya di tengah */}
            <circle cx="50" cy="80" r="52" fill={url('glow')} />

            {/* cincin konsentris */}
            <g fill="none" stroke="#9db4ff">
              <circle cx="50" cy="80" r="26" strokeWidth="0.5" opacity="0.55" />
              <circle cx="50" cy="80" r="34" strokeWidth="0.35" opacity="0.35" strokeDasharray="1.2 2.8" />
              <circle cx="50" cy="80" r="44" strokeWidth="0.3" opacity="0.25" />
              <circle cx="50" cy="80" r="56" strokeWidth="0.25" opacity="0.15" />
            </g>

            {/* titik penanda di cincin */}
            <g fill={url('gold')}>
              <circle cx="50" cy="36" r="1.1" />
              <circle cx="50" cy="124" r="1.1" />
              <circle cx="6" cy="80" r="1.1" />
              <circle cx="94" cy="80" r="1.1" />
            </g>

            {/* orb */}
            <ellipse cx="50" cy="102" rx="16" ry="2" fill="#000" opacity="0.35" />
            <circle cx="50" cy="80" r="19" fill={url('gold')} />
            <circle cx="50" cy="80" r="18" fill="#070d26" />
            <g clipPath={`url(#${u('clip')})`}>
              <rect x="33" y="63" width="34" height="17" fill={url('top')} />
              <rect x="33" y="80" width="34" height="17" fill={url('bot')} />
              <rect x="33" y="77.4" width="34" height="5.2" fill="#070d26" />
              <ellipse cx="43" cy="70" rx="9" ry="4.6" fill={url('gloss')} transform="rotate(-18 43 70)" />
              <circle cx="50" cy="80" r="17" fill="none" stroke="#000" strokeWidth="2.5" opacity="0.18" />
            </g>

            {/* inti segi enam */}
            <polygon points="50,73 56,76.5 56,83.5 50,87 44,83.5 44,76.5" fill={url('gold')} />
            <polygon points="50,74.6 54.7,77.3 54.7,82.7 50,85.4 45.3,82.7 45.3,77.3" fill="#070d26" />
            <polygon points="50,75.9 53.6,78 53.6,82 50,84.1 46.4,82 46.4,78" fill={url('core')} />

            {/* sudut ornamen tipis */}
            <g fill="none" stroke={url('gold')} strokeWidth="0.7" opacity="0.8">
              <path d="M6 14 V6 H14" /><path d="M94 14 V6 H86" />
              <path d="M6 146 V154 H14" /><path d="M94 146 V154 H86" />
            </g>
          </svg>
        </div>
      </div>
    </div>
  );
}