import clsx from 'clsx';

const HEX_COLS = 40;
const HEX_ROWS = 24;
const HEX_CELLS = Array.from({ length: HEX_ROWS }, (_, r) => (
  <div key={r} className={clsx('hex-row', r % 2 && 'odd')}>
    {Array.from({ length: HEX_COLS }, (_, c) => {
      const d = Math.hypot(c - HEX_COLS / 2, (r - HEX_ROWS / 2) * 1.6) * 35;
      return <i key={c} className="hex" style={{ '--d': `${Math.round(d)}ms` }} />;
    })}
  </div>
));

export function HexField() {
  return <div className="hex-field" aria-hidden>{HEX_CELLS}</div>;
}

// latar halaman menu: sama dengan papan duel
export default function PageBg() {
  return <div className="duel-stage" aria-hidden><HexField /></div>;
}