// Animasi flip kartu / koin khusus mobile. Dipasang lewat portal ke <body>
// dan memakai style inline, jadi tidak bisa tertutup atau tersembunyi oleh layout duel.
import { createPortal } from 'react-dom';

const WARNA = {
  green: { bg: '#16a34a', label: 'HIJAU' },
  yellow: { bg: '#eab308', label: 'KUNING' },
  red: { bg: '#dc2626', label: 'MERAH' },
};

export default function MobileFlip({ item }) {
  if (!item) return null;
  const coins = item.type === 'coins';
  const w = WARNA[item.color] || WARNA.yellow;
  return createPortal(
    <div
      role="status"
      style={{
        position: 'fixed', inset: 0, zIndex: 10000, pointerEvents: 'none',
        display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(3,22,52,.6)',
      }}
    >
      <style>{'@keyframes mflip{from{transform:rotateY(540deg) scale(.6)}to{transform:rotateY(0) scale(1)}}'}</style>
      {coins ? (
        <div key={item.id} style={{ textAlign: 'center', color: '#fff', fontWeight: 800 }}>
          <div style={{ display: 'flex', gap: 12 }}>
            {(item.results || []).map((aktif, i) => (
              <div
                key={i}
                style={{
                  width: 72, height: 72, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
                  background: aktif ? '#facc15' : '#475569', color: '#0f172a', fontSize: 30, animation: 'mflip .6s ease-out',
                }}
              >
                {aktif ? '★' : '✕'}
              </div>
            ))}
          </div>
          <p style={{ marginTop: 12, fontSize: 20 }}>{item.value} koin aktif</p>
        </div>
      ) : (
        <div
          key={item.id}
          style={{
            width: 140, height: 196, borderRadius: 14, border: '5px solid #fff', background: w.bg, color: '#fff',
            display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24, fontWeight: 900,
            animation: 'mflip .6s ease-out', textShadow: '0 2px 4px rgba(0,0,0,.6)',
          }}
        >
          {w.label}
        </div>
      )}
    </div>,
    document.body,
  );
}