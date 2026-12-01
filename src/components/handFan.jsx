import clsx from 'clsx';
import { useLayoutEffect, useRef, useState } from 'react';
import Card from './Card.jsx';

const HAND_H = 9.6;   // tinggi kartu tangan dalam satuan --u (kartu bangku = 11.5)
const STEP = 0.75;    // jarak antar kartu: 0.75 = saling menimpa 25%
const HAND_LIFT = 0.18; // seberapa tinggi kartu naik saat disorot/dipilih

export default function HandFan({
  width, cards, selectedUid, canUse, canDrag, onSelect, onHover, onDragStart, onDragEnd,
}) {
  const boxRef = useRef(null);
  const rulerRef = useRef(null);
  const [hoverUid, setHoverUid] = useState(null);
  const [size, setSize] = useState({ box: 0, h: 0, natW: 0, natH: 0 });
  const firstUid = cards[0]?.uid;

  // ukur ukuran asli Card, lalu skalakan agar tingginya mengikuti papan
  useLayoutEffect(() => {
    const box = boxRef.current;
    const ruler = rulerRef.current;
    const natural = box.querySelector('[data-card-natural]');
    const calc = () => setSize({
      box: box.clientWidth,
      h: ruler.offsetHeight,
      natW: natural?.offsetWidth || 0,
      natH: natural?.offsetHeight || 0,
    });
    calc();
    const ro = new ResizeObserver(calc);
    ro.observe(box);
    ro.observe(ruler);
    if (natural) ro.observe(natural);
    return () => ro.disconnect();
  }, [firstUid]);

  const n = cards.length;
  const scale = size.natH ? size.h / size.natH : 1;
  const w = size.natW * scale;
  // kalau kartu makin banyak, tumpukan makin rapat supaya tetap muat
  const step = n > 1 ? Math.max(0, Math.min(w * STEP, (size.box - w - 16) / (n - 1))) : 0;
  const mid = (n - 1) / 2;

  return (
    <div ref={boxRef} className="absolute bottom-2 left-3 z-[5] hidden justify-center lg:flex" style={{ width }}>
      <div
        ref={rulerRef}
        aria-hidden
        className="pointer-events-none invisible absolute left-0 top-0 w-px"
        style={{ height: `calc(var(--u, 12px) * ${HAND_H})` }}
      />

      <div
        className="relative"
        style={{ width: n ? w + step * (n - 1) : 'auto', height: `calc(var(--u, 12px) * ${HAND_H})` }}
      >
        {cards.map((c, i) => {
          const ok = canUse(c);
          const on = selectedUid === c.uid;
          const hovered = hoverUid === c.uid;
          const up = on || hovered;
          const tilt = Math.max(-6, Math.min(6, (i - mid) * 1.5));
          const drop = Math.min(Math.abs(i - mid), 4) * size.h * 0.012;
          return (
            // lapisan luar diam (area hover stabil), lapisan dalam yang bergerak
            <div
              key={c.uid}
              data-hand-uid={c.uid}
              draggable={ok && canDrag}
              onDragStart={(e) => {
                e.dataTransfer.effectAllowed = 'move';
                e.dataTransfer.setData('text/plain', String(c.uid));
                setHoverUid(null);
                onDragStart(c);
              }}
              onDragEnd={onDragEnd}
              onMouseEnter={() => { setHoverUid(c.uid); onHover({ cardId: c.id }); }}
              onMouseLeave={() => { setHoverUid(null); onHover(null); }}
              className={clsx('absolute top-0', ok && 'cursor-grab')}
              style={{ left: i * step, width: w, height: size.h, zIndex: hovered ? 60 : on ? 50 : i }}
            >
              <div
                className="h-full w-full transition-transform duration-150 [filter:drop-shadow(-2px_2px_3px_rgba(0,0,0,.55))]"
                style={{
                  transform: up
                    ? `translateY(${-HAND_LIFT * 100}%) rotate(0deg)`
                    : `translateY(${drop}px) rotate(${tilt}deg)`,
                }}
              >
                <div
                  data-card-natural
                  className={clsx(
                    'absolute left-0 top-0 w-max origin-top-left rounded-lg [&_*]:!shadow-none [&>*]:![transform:none] [&>*]:![translate:none]',
                    on && 'outline outline-[3px] outline-yellow-300',
                    hovered && !on && 'brightness-110',
                    ok && '[&_img]:pointer-events-none',
                  )}
                  style={{ transform: `scale(${scale})` }}
                >
                  <Card id={c.id} size="hand" selected={on} dim={!ok} onClick={() => onSelect(c, on)} />
                </div>
              </div>
            </div>
          );
        })}
        {n === 0 && <p className="whitespace-nowrap px-6 py-6 text-sm text-white/80">Tanganmu kosong</p>}
      </div>
    </div>
  );
}