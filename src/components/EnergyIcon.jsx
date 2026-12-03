// src/components/EnergyIcon.jsx
import clsx from 'clsx';

export const EL_ICON = { api: '🔥', air: '💧', tanah: '🪨', angin: '🌪️', petir: '⚡', alam: '🌿', cahaya: '✨', gelap: '🌑', netral: '⚜️' };
const NAME = { api: 'Api', air: 'Air', tanah: 'Tanah', angin: 'Angin', petir: 'Petir', alam: 'Alam', cahaya: 'Cahaya', gelap: 'Gelap', netral: 'Netral', any: 'Bebas' };
const COLORS = {
  api: ['#ff8a4c', '#e0460f', '#7a1604'],
  air: ['#5cc0ff', '#1f7fe0', '#0a3a8a'],
  tanah: ['#d9a35c', '#a06a2a', '#4f2c0a'],
  angin: ['#5fe0c4', '#1fa88c', '#0b5148'],
  petir: ['#ffe45c', '#e0b000', '#7a5600'],
  alam: ['#7be88a', '#2fa84a', '#0f4d20'],
  cahaya: ['#fff08a', '#f0b800', '#8a5a00'],
  gelap: ['#a98be8', '#6a47b8', '#1e0c3d'],
  netral: ['#b4c0d0', '#6b7a90', '#2b3444'],
  any: ['#cbd5e1', '#7b8aa0', '#2b3444'],
};

const SZ = {
  em: 'h-[0.82em] w-[0.82em] text-[1.5em]',
  pill: 'h-[0.55em] w-[0.55em]',
  sm: 'h-5 w-5 text-[2em]',
  md: 'h-6 w-6 text-sm',
  lg: 'h-11 w-11 text-2xl',
  xl: 'text-[length:inherit]', // ukuran diatur dari luar lewat className (h-* w-* text-*)
};
const GLYPH = { em: '0.5em', pill: '0.5em', sm: '0.5em', md: '0.5em', lg: '0.5em', xl: '0.5em' };

// 'any' = lingkaran putih berbintang, seperti di kartu Pokémon TCG
export default function EnergyIcon({ type = 'any', size = 'em', glow, className }) {
  const [hi, mid, lo] = COLORS[type] || COLORS.netral;
  const star = type === 'any';
  return (
    <span
      role="img"
      aria-label={`Energi ${NAME[type] || type}`}
      title={`Energi ${NAME[type] || type}`}
      className={clsx(
        'relative inline-flex aspect-square shrink-0 select-none items-center justify-center rounded-full leading-none',
        SZ[size], glow && 'animate-pulse', className,
      )}
      style={{
        // cincin gelap hanya untuk ukuran biasa; di badge (pill) tanpa padding
        padding: size === 'pill' ? 0 : 0,
        boxSizing: 'border-box',
        border: '1px solid black',
        background: 'linear-gradient(160deg, #1b2233, #05070d)',
        boxShadow: `0 0 0 ${size === 'pill' ? '0.03em' : '1px'} rgba(255,255,255,.55), 0 0.08em 0.18em rgba(0,0,0,.65)${glow ? ', 0 0 14px rgba(255,255,255,.8)' : ''}`,
      }}
    >
      {/* cakram berwarna */}
      <span
        className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-full"
        style={{
          background: `radial-gradient(circle at 35% 28%, ${hi} 0%, ${mid} 48%, ${lo} 100%)`,
          boxShadow: 'inset 0 0.1em 0.12em rgba(255,255,255,.5), inset 0 -0.14em 0.16em rgba(0,0,0,.5)',
        }}
      >
        {/* kilap kaca di bagian atas */}
        <span
          aria-hidden
          className="absolute rounded-full"
          style={{ top: '5%', left: '16%', width: '68%', height: '42%', background: 'linear-gradient(180deg, rgba(255,255,255,.65), rgba(255,255,255,0))' }}
        />
        {/* simbol putih, seperti referensi */}
        <span
          className="energy-glyph relative font-black"
          style={{
            fontSize: GLYPH[size] || '0.8em',
            filter: 'brightness(0) invert(1) drop-shadow(0 0.06em 0.05em rgba(0,0,0,.7))',
          }}
        >
          {star ? '★' : EL_ICON[type] || '✦'}
        </span>
      </span>
    </span>
  );
}

// Deretan ikon biaya, mis. [api, any, any]
export function EnergyCost({ cost = [], size = 'em', className }) {
  if (!cost.length) return null;
  return (
    <span className={clsx('inline-flex ml-1 shrink-0 items-center gap-[0.15em]', className)}>
      {cost.map((t, i) => <EnergyIcon key={i} type={t} size={size} />)}
    </span>
  );
}