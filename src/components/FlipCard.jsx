// Animasi flip kartu & lempar koin (desktop dan mobile), diletakkan di dalam area duel.
// Kartu berbalik dari punggung biru ke punggung berwarna hasil flip, tanpa teks.
import CardBackFace from './cardBackFace.jsx';

const CSS = `
@keyframes fc-fade{from{opacity:0}to{opacity:1}}
@keyframes fc-flip{0%{transform:rotateY(0) scale(.7)}100%{transform:rotateY(900deg) scale(1)}}
@keyframes fc-coin{from{transform:rotateY(720deg) scale(.6)}to{transform:rotateY(0) scale(1)}}
`;
const SISI = { position: 'absolute', inset: 0, backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' };
const NAMA = { green: 'hijau', yellow: 'kuning', red: 'merah' };

export default function FlipCard({ item }) {
  if (!item) return null;
  const coins = item.type === 'coins';
  return (
    <div
      key={item.id}
      role="status"
      aria-label={coins ? `${item.value} koin aktif` : `Flip kartu: ${NAMA[item.color]}`}
      style={{
        position: 'absolute', inset: 0, zIndex: 60, pointerEvents: 'none', background: 'rgba(0,0,0,.6)',
        display: 'flex', alignItems: 'center', justifyContent: 'center', animation: 'fc-fade .2s ease-out',
      }}
    >
      <style>{CSS}</style>
      {coins ? (
        <div style={{ display: 'flex', gap: 12 }}>
          {(item.results || []).map((aktif, i) => (
            <div
              key={i}
              style={{
                width: 72, height: 72, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
                background: aktif ? '#facc15' : '#475569', color: '#0f172a', fontSize: 30, animation: 'fc-coin .6s ease-out',
              }}
            >
              {aktif ? '★' : '✕'}
            </div>
          ))}
        </div>
      ) : (
        <div style={{ perspective: 900, fontSize: 'clamp(13px, 2.6vh, 22px)' }}>
          {/* 900deg = 2,5 putaran, berhenti di sisi berwarna */}
          <div style={{ position: 'relative', width: '10em', height: '16em', transformStyle: 'preserve-3d', animation: 'fc-flip .75s cubic-bezier(.2,.7,.2,1) forwards' }}>
            <div style={SISI}><CardBackFace /></div>
            <div style={{ ...SISI, transform: 'rotateY(180deg)' }}><CardBackFace tone={item.color} /></div>
          </div>
        </div>
      )}
    </div>
  );
}