// src/components/EnergyIcon.jsx
import clsx from 'clsx';

export const EL_ICON = { api: '🔥', air: '💧', tanah: '🪨', angin: '🌪️', petir: '⚡', alam: '🌿', cahaya: '✨', gelap: '🌑', netral: '☯️' };
const NAME = { api: 'Api', air: 'Air', tanah: 'Tanah', angin: 'Angin', petir: 'Petir', alam: 'Alam', cahaya: 'Cahaya', gelap: 'Gelap', netral: 'Netral', any: 'Bebas' };
const COLORS = {
  api: ['#ff9a4d', '#c2300a'], air: ['#6dd0ff', '#0a6fb8'], tanah: ['#d4ae78', '#7a5524'],
  angin: ['#a6efd9', '#2a9d8f'], petir: ['#ffe95c', '#c99a00'], alam: ['#7fe897', '#1f8f3f'],
  cahaya: ['#fff6bf', '#e0b400'], gelap: ['#a98be0', '#3b2466'], netral: ['#cbd5e1', '#64748b'],
  any: ['#ffffff', '#cbd5e1'],
};
const SZ = {
  em: 'h-[1.5em] w-[1.5em] text-[0.85em]', // ikut font-size induk (dipakai di kartu)
  sm: 'h-4 w-4 text-[9px]',
  md: 'h-6 w-6 text-sm',
  lg: 'h-11 w-11 text-2xl',
};

// 'any' = lingkaran putih berbintang, seperti di kartu Pokémon TCG
export default function EnergyIcon({ type = 'any', size = 'em', glow, className }) {
  const [a, b] = COLORS[type] || COLORS.netral;
  const star = type === 'any';
  return (
    <span
      role="img"
      aria-label={`Energi ${NAME[type] || type}`}
      title={`Energi ${NAME[type] || type}`}
      className={clsx(
        // PENTING: tidak boleh ada w-full/h-full di sini, itu menimpa ukuran SZ dan membuat ikon melar
        'inline-flex aspect-square shrink-0 select-none items-center justify-center rounded-full border border-white/80 font-black leading-none shadow-[0_1px_3px_rgba(0,0,0,.55)]',
        SZ[size], glow && 'animate-pulse shadow-[0_0_14px_rgba(255,255,255,.8)]', className,
      )}
      style={{ background: `radial-gradient(circle at 35% 30%, ${a}, ${b})`, color: star ? '#475569' : '#fff' }}
    >
      <span className="scale-[80%]">
        {star ? '★' : EL_ICON[type] || '✦'}
      </span>
    </span>
  );
}

// Deretan ikon biaya, mis. [api, any, any]
export function EnergyCost({ cost = [], size = 'em', className }) {
  if (!cost.length) return null;
  return (
    <span className={clsx('inline-flex shrink-0 items-center gap-[0.15em]', className)}>
      {cost.map((t, i) => <EnergyIcon key={i} type={t} size={size} />)}
    </span>
  );
}