// Pemilihan Boon khusus mobile (portal ke <body>, style inline).
import { createPortal } from 'react-dom';
import { BOONS } from '../data/boons.js';

export default function MobileBoon({ offer, onPick }) {
  if (!offer) return null;
  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      style={{
        position: 'fixed', inset: 0, zIndex: 9999, overflowY: 'auto', background: 'rgba(3,22,52,.92)',
        display: 'flex', padding: '16px 16px calc(16px + env(safe-area-inset-bottom))',
      }}
    >
      <div style={{ margin: 'auto', width: '100%', maxWidth: 360, color: '#fff', textAlign: 'center' }}>
        <h2 style={{ fontSize: 22, fontWeight: 900, margin: 0 }}>Pilih Boon</h2>
        <p style={{ fontSize: 13, opacity: 0.8, margin: '4px 0 16px' }}>{offer.reason}</p>
        {offer.options.map((id) => {
          const b = BOONS[id] || {};
          const berkat = b.kind === 'blessing';
          return (
            <button
              key={id}
              type="button"
              onClick={() => onPick(id)}
              style={{
                display: 'block', width: '100%', marginBottom: 12, padding: 14, borderRadius: 14, cursor: 'pointer',
                textAlign: 'left', color: '#fff', touchAction: 'manipulation',
                border: `2px solid ${berkat ? '#7dd3fc' : '#fca5a5'}`, background: berkat ? '#075985' : '#7f1d1d',
              }}
            >
              <span style={{ display: 'block', fontSize: 11, fontWeight: 800, opacity: 0.8 }}>
                {berkat ? 'BERKAT — untukmu' : 'KUTUKAN — untuk lawan'}
              </span>
              <span style={{ display: 'block', fontSize: 18, fontWeight: 900 }}>{b.icon} {b.name || id}</span>
              <span style={{ display: 'block', fontSize: 13, opacity: 0.9 }}>{b.desc || b.description || b.text}</span>
            </button>
          );
        })}
      </div>
    </div>,
    document.body,
  );
}