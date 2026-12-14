export const REWIND_MS = 2600;      // lama animasi
export const REWIND_SWAP_MS = 900;  // saat papan diganti (layar sudah tertutup)

const CSS = `
.rw { position: fixed; inset: 0; z-index: 70; overflow: hidden; display: grid; place-content: center; justify-items: center;
  animation: rwWipe ${REWIND_MS}ms cubic-bezier(.7,0,.2,1) both; }
.rw-bg { position: absolute; inset: 0;
  background: linear-gradient(115deg, #0b1026, #312e81, #7c3aed, #db2777, #0ea5e9, #0b1026);
  background-size: 400% 400%; animation: rwFlow ${REWIND_MS}ms ease-in-out both; }
.rw-aurora { position: absolute; left: 50%; top: 50%; width: 150vmax; height: 150vmax; margin: -75vmax 0 0 -75vmax;
  border-radius: 50%; filter: blur(50px); mix-blend-mode: screen; opacity: .75;
  background: conic-gradient(transparent, #22d3ee 12%, transparent 28%, #a855f7 45%, transparent 60%, #f472b6 76%, transparent 92%);
  animation: rwSpin ${REWIND_MS}ms cubic-bezier(.5,0,.2,1) both; }
.rw-streak { position: absolute; left: 0; width: 70vw; border-radius: 99px; mix-blend-mode: screen;
  background: linear-gradient(90deg, #fff, rgba(103,232,249,.8) 15%, rgba(168,85,247,.45) 55%, transparent);
  animation: rwStreak .7s linear infinite both; }
.rw-shade { position: absolute; inset: 0;
  background: radial-gradient(ellipse at center, rgba(8,8,30,.55), transparent 45%, rgba(5,5,20,.8)); }
.rw-label { position: relative; font-weight: 900; font-style: italic; text-transform: uppercase; line-height: 1; padding: 0 .15em;
  background: linear-gradient(100deg, #67e8f9, #fff 30%, #c4b5fd 55%, #f9a8d4 75%, #67e8f9);
  background-size: 250% 100%; -webkit-background-clip: text; background-clip: text; color: transparent;
  animation: rwShine ${REWIND_MS}ms linear both, rwIn .6s .25s cubic-bezier(.2,.9,.3,1.2) both; }
.rw-title { font-size: clamp(34px, 9vmin, 84px); letter-spacing: .08em; }
.rw-sub { font-size: clamp(16px, 3.4vmin, 30px); letter-spacing: .5em; }
.rw-reel { position: relative; height: 1.1em; overflow: hidden; font-size: clamp(100px, 30vmin, 260px); }
.rw-strip { animation: rwRoll .8s ${REWIND_SWAP_MS - 200}ms cubic-bezier(.7,0,.15,1) both; }
.rw-strip > div { display: block; height: 1.1em; text-align: center; min-width: 2.2ch; }
.rw-line { position: relative; width: min(70vw, 520px); height: 4px; border-radius: 99px;
  background: linear-gradient(90deg, transparent, #67e8f9, #fff, #f9a8d4, transparent);
  animation: rwShrink ${REWIND_MS}ms ease-in-out both; }
@keyframes rwWipe { 0% { clip-path: inset(0 0 0 100%) } 18%, 82% { clip-path: inset(0 0 0 0) } 100% { clip-path: inset(0 100% 0 0) } }
@keyframes rwFlow { from { background-position: 100% 50% } to { background-position: 0% 50% } }
@keyframes rwSpin { from { transform: rotate(0) } to { transform: rotate(-600deg) } }
@keyframes rwStreak { from { transform: translateX(110vw) } to { transform: translateX(-80vw) } }
@keyframes rwShine { from { background-position: 100% 0 } to { background-position: -150% 0 } }
@keyframes rwIn { from { opacity: 0; scale: 1.6; filter: blur(14px) } to { opacity: 1; scale: 1; filter: blur(0) } }
@keyframes rwRoll { from { transform: translateY(-1.1em) } to { transform: translateY(0) } }
@keyframes rwShrink { 0% { transform: scaleX(0) } 30% { transform: scaleX(1) } 100% { transform: scaleX(.15) } }
@media (prefers-reduced-motion: reduce) {
  .rw { animation: none; } .rw-aurora, .rw-streak, .rw-strip, .rw-bg, .rw-line { animation: none; } .rw-streak { display: none; }
}
`;

// [posisi atas %, tebal px, jeda detik]
const STREAKS = [[8, 3, 0], [17, 8, .28], [26, 2, .5], [39, 4, .14], [57, 2, .42], [68, 7, .06], [79, 3, .35], [90, 5, .55]];

export default function RewindFx({ from, to }) {
  return (
    <div className="rw" role="status" aria-label={`Time rewinds to turn ${to}`}>
      <style>{CSS}</style>
      <div className="rw-bg" />
      <div className="rw-aurora" />
      {STREAKS.map(([top, h, d]) => (
        <div key={top} className="rw-streak" style={{ top: `${top}%`, height: h, animationDelay: `${d}s` }} />
      ))}
      <div className="rw-shade" />

      <div className="rw-label rw-title">Time Rewind</div>
      <div className="rw-line" />
      {/* angka giliran bergulir turun: dari `from` ke `to` */}
      <div className="rw-reel" aria-hidden>
        <div className="rw-strip">
          <div><span className="rw-label">{to}</span></div>
          <div><span className="rw-label">{from}</span></div>
        </div>
      </div>
      <div className="rw-label rw-sub">Turn</div>
    </div>
  );
}