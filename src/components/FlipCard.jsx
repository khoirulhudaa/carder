// Animasi flip kartu & lempar koin (desktop dan mobile), diletakkan di dalam area duel.
// Kartu berbalik dari punggung biru ke punggung berwarna hasil flip, tanpa teks.
import CardBackFace from './cardBackFace.jsx';

// ---- atur kecepatan di sini (milidetik) ----
export const SPIN_MS = 2200; // lama kartu berputar
export const HOLD_MS = 1500; // lama hasil ditahan di layar
export const FLIP_MS = SPIN_MS + HOLD_MS;

const r10 = (n) => Math.round(n / 10) * 10;
const ANGKA = { marginRight: 0, minWidth: '2.4em', textAlign: 'center', fontVariantNumeric: 'tabular-nums' };

// keterangan hasil: m = pengali, base = damage sebelum flip/koin
function Hasil({ m, base }) {
  const [judul, warna] = m === 0 ? ['Gagal, damage jadi 0', '#fca5a5']
    : m > 1 ? [`Damage dikali ${m}`, '#86efac']
      : m < 1 ? [`Damage dikurangi (×${m})`, '#fca5a5']
        : ['Damage tetap sama', '#fde047'];
  return (
    <div style={{ textAlign: 'center', color: '#fff', padding: '0 12px', animation: `fc-fade .3s ease-out ${SPIN_MS}ms both` }}>
      <div style={{ fontSize: 22, fontWeight: 900, color: warna }}>{judul}</div>
      {base > 0 && (
        <>
          {/* angka awal → angka akhir, memakai gaya .ability-badge milik kartu */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, margin: '10px 0 8px' }}>
            <b className="ability-badge" style={{ ...ANGKA, fontSize: 24, opacity: 0.85 }}>{base}</b>
            <span aria-hidden style={{ fontSize: 24, fontWeight: 900 }}>➜</span>
            <b className="ability-badge" style={{ ...ANGKA, fontSize: 36 }}>{r10(base * m)}</b>
          </div>
          <div style={{ fontSize: 11, opacity: 0.75 }}>sebelum bonus elemen & pertahanan</div>
        </>
      )}
    </div>
  );
}

const CSS = `
@keyframes fc-fade{from{opacity:0}to{opacity:1}}
@keyframes fc-flip{0%{transform:rotateY(0) scale(.7)}100%{transform:rotateY(2340deg) scale(1)}}
@keyframes fc-coin{from{transform:rotateY(720deg) scale(.6)}to{transform:rotateY(0) scale(1)}}
`;
const SISI = { position: 'absolute', inset: 0, backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' };
const NAMA = { green: 'hijau', yellow: 'kuning', red: 'merah' };

export default function FlipCard({ item, mult }) {
  if (!item) return null;
  const coins = item.type === 'coins';
  return (
    <div
      key={item.id}
      role="status"
      aria-label={coins ? `${item.value} koin aktif` : `Flip kartu: ${NAMA[item.color]}`}
      style={{
        position: 'absolute', inset: 0, zIndex: 60, background: 'rgba(0,0,0,.85)',
        display: 'flex', flexDirection: 'column', gap: 18, alignItems: 'center', justifyContent: 'center', animation: 'fc-fade .2s ease-out',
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
                background: aktif ? '#facc15' : '#475569', color: '#0f172a', fontSize: 30, animation: `fc-coin ${SPIN_MS}ms cubic-bezier(.2,.7,.2,1)`,
              }}
            >
              {aktif ? '★' : '✕'}
            </div>
          ))}
        </div>
      ) : (
        <div style={{ perspective: 900, fontSize: 'clamp(13px, 2.6vh, 22px)' }}>
          {/* 2340deg = 6,5 putaran, berhenti di sisi belakang */}
          <div style={{ position: 'relative', width: '10em', height: '16em', transformStyle: 'preserve-3d', animation: `fc-flip ${SPIN_MS}ms cubic-bezier(.25,.6,.25,1) forwards` }}>
            <div style={SISI}><CardBackFace /></div>
            <div style={{ ...SISI, transform: 'rotateY(180deg)' }}>
              <CardBackFace />
              {/* warna hasil baru muncul menjelang berhenti, supaya tidak bocor duluan */}
              <div style={{ position: 'absolute', inset: 0, animation: `fc-fade .25s linear ${SPIN_MS - 450}ms both` }}>
                <CardBackFace tone={item.color} />
              </div>
            </div>
          </div>
        </div>
      )}
      <Hasil m={coins ? item.value : mult} base={item.base} />
    </div>
  );
}