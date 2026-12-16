import clsx from 'clsx';
import { useLayoutEffect, useRef, useState } from 'react';
import Card from '../components/Card.jsx';
import EnergyIcon from '../components/EnergyIcon.jsx';
import PageShell, { BTN, BTN_ON, BTN_PINK } from '../components/PageShell.jsx';
import { CARDS } from '../data/cards.js';
import { ELEMENTS } from '../data/elements.js';
import { DIFFICULTIES, OPPONENTS, buildEnemyDeck } from '../data/opponents.js';
import { validateDeck } from '../engine/deck.js';
import { sfx } from '../lib/sfx.js';
import { useStore } from '../store/useStore.js';
import PendantBox, { MAX_PENDANTS } from '../components/PendantBox.jsx';
import { RETIRED_CARDS, getPendant } from '../data/pendants.js';

const GAP = 8;
const MIN_SCALE = 0.8; // kartu tidak dikecilkan di bawah ini; selebihnya digulir
const MAX_SCALE = 1.6;
const MOBILE_COLS = 3; // di HP / tablet kecil: kartu deck selalu 3 kolom

// Semua kartu deck. Di desktop ukurannya disesuaikan agar muat; jika terlalu banyak, bisa digulir.
function DeckCards({ ids }) {
  const boxRef = useRef(null);
  const [fit, setFit] = useState(null);
  const [gutter, setGutter] = useState(0); // lebar scrollbar yang dicadangkan; disalin ke sisi kiri supaya konten tepat di tengah

  // kartu kembar digabung dan diurutkan dari biaya termurah
  const counts = ids.reduce((m, id) => m.set(id, (m.get(id) || 0) + 1), new Map());
  const list = [...counts].sort(([a], [b]) => (CARDS[a]?.cost ?? 0) - (CARDS[b]?.cost ?? 0));
  const total = list.length;

  useLayoutEffect(() => {
    const box = boxRef.current;
    const calc = () => {
      const card = box.querySelector('[data-card]');
      if (!card) { setFit(null); return; }
      const w = card.offsetWidth;
      const h = card.offsetHeight;
      const sb = Math.max(0, box.offsetWidth - box.clientWidth);
      setGutter(sb);
      const W = box.clientWidth - sb; // area konten setelah gutter kiri + kanan
      const H = box.clientHeight;
      if (!w || !h || !W) return;

      // HP / tablet: kolom tetap 3, kartu diskalakan agar mengisi penuh lebar panel.
      // Halaman yang menggulir, jadi tinggi tidak membatasi.
      if (!window.matchMedia('(min-width: 1024px)').matches) {
        const cols = MOBILE_COLS;
        // lebar asli (pecahan), dikurangi 1px sebagai pengaman pembulatan
        const Wf = box.getBoundingClientRect().width - sb - gutter - 1;
        const scale = (Wf - GAP * (cols - 1)) / (cols * w);
        if (scale > 0) setFit({ scale, cols, w: w * scale, h: h * scale, mobile: true });
        return;
      }
      if (!H) return;

      let best = null;
      for (let cols = 1; cols <= total; cols += 1) {
        const rows = Math.ceil(total / cols);
        const scale = Math.min(MAX_SCALE, (W - GAP * (cols - 1)) / (cols * w), (H - GAP * (rows - 1)) / (rows * h));
        if (scale > 0 && (!best || scale > best.scale)) best = { scale, cols };
      }

      // terlalu banyak kartu: pakai skala minimum dan biarkan menggulir
      if (!best || best.scale < MIN_SCALE) {
        const cols = Math.max(1, Math.min(total, Math.floor((W + GAP) / (w * MIN_SCALE + GAP))));
        // jumlah kolom dibulatkan ke bawah, jadi kartu dibesarkan sedikit agar kolom mengisi penuh lebar (tanpa sisa di kiri/kanan)
        const fill = (W - GAP * (cols - 1)) / (cols * w);
        best = { scale: Math.min(MAX_SCALE, Math.max(MIN_SCALE, fill)), cols };
      }

      setFit({ scale: best.scale, cols: best.cols, w: w * best.scale, h: h * best.scale });
    };
    calc();
    const ro = new ResizeObserver(calc);
    ro.observe(box);
    return () => ro.disconnect();
  }, [total]);

  return (
    <div
      ref={boxRef}
      className="lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:overflow-x-hidden"
      style={{ scrollbarGutter: 'stable', paddingLeft: gutter }}
    >
      <div
        className="flex flex-wrap justify-center gap-2 lg:min-h-full lg:content-center"
        style={
          fit?.mobile
            ? {
                display: 'grid',
                gridTemplateColumns: `repeat(${fit.cols}, ${fit.w}px)`,
                justifyContent: 'center',
              }
            : fit
              ? { maxWidth: Math.ceil(fit.cols * fit.w + GAP * (fit.cols - 1)) + 1, marginInline: 'auto' }
              : undefined
        }
      >
        {list.map(([id, n]) => (
          <div key={id} className="relative" style={fit ? { width: fit.w, height: fit.h } : undefined}>
            <div data-card className="w-max origin-top-left" style={fit ? { transform: `scale(${fit.scale})` } : undefined}>
              <Card id={id} size="hand" />
            </div>
            {n > 1 && (
              <span className="absolute bottom-1 right-1 rounded-full border border-white/60 bg-black/80 px-1.5 text-[11px] font-black text-white">×{n}</span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export default function DuelSetup({ onBack, onStart }) {
  const { decks, activeDeck, collection, setActiveDeck } = useStore();
  const [oppId, setOppId] = useState('api');
  const [diff, setDiff] = useState('normal');

  // deck selalu deck aktif dari Deck Builder
  const deck = decks.find((d) => d.id === activeDeck) || decks[0];
  // deck lama (satu `pendant`) tetap terbaca
  const deckPendants = (deck?.pendants || (deck?.pendant ? [deck.pendant] : []))
  .filter((id) => getPendant(id))
  .slice(0, MAX_PENDANTS);
  const playable = deck ? deck.cards.filter((id) => !RETIRED_CARDS.has(id)) : [];
  const check = deck ? validateDeck(playable, collection) : { ok: false, errors: ['Belum ada deck'] };
  const opp = OPPONENTS.find((o) => o.id === oppId);

  const start = () => {
    sfx.cast();
    setActiveDeck(deck.id);
    onStart({
      deck: playable,
      pendants: deckPendants,
      enemyPendants: [],
      enemyDeck: buildEnemyDeck(opp, diff).filter((id) => !RETIRED_CARDS.has(id)),
      enemy: opp,
      difficulty: diff,
      playerName: 'Kamu',
    });
  };

  return (
    <PageShell title="Trainer Challenge" onBack={onBack}>
      <div className="min-h-0 w-full flex-1 space-y-2 overflow-y-auto lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:grid-rows-[minmax(0,1fr)] lg:gap-2 lg:space-y-0 lg:overflow-hidden">
       {/* ===== kiri: pilih elemen lawan ===== */}
        <section className="lg:flex lg:min-h-0 lg:flex-col">
          <div className="flex flex-col lg:min-h-0 lg:flex-1">
            {/* grid elemen: mengisi sisa tinggi panel */}
            <div className="grid grid-cols-3 gap-2 lg:min-h-0 lg:flex-1 lg:auto-rows-fr">
              {OPPONENTS.map((o) => {
                const el = o.element ? ELEMENTS[o.element] : null;
                const on = oppId === o.id;
                return (
                  <button
                    key={o.id}
                    onClick={() => { sfx.click(); setOppId(o.id); }}
                    aria-label={el ? el.name : 'Acak'}
                    aria-pressed={on}
                    className={clsx(
                      'relative flex min-h-[84px] flex-col items-center justify-center gap-1.5 overflow-hidden border-b-4 p-2 transition active:scale-95 focus-visible:outline focus-visible:outline-4 focus-visible:outline-[#35f2c0] lg:min-h-0',
                      on
                        ? 'border-pink-500 bg-[#1f2f7a] text-white'
                        : 'border-transparent bg-[#eef1f9] text-[#17235c] hover:bg-blue-900 hover:text-white',
                    )}
                  >
                    {/* cahaya warna elemen di belakang ikon */}
                    <span
                      aria-hidden
                      className="pointer-events-none absolute inset-0 opacity-30"
                      style={{ background: `radial-gradient(circle at 50% 40%, ${el?.color || '#94a3b8'}, transparent 70%)` }}
                    />
                    <span className="relative drop-shadow-[0_2px_4px_rgba(0,0,0,.5)]">
                      <EnergyIcon
                        type={o.element || 'netral'}
                        size="xl"
                        className="h-14 w-14 text-[56px] sm:h-16 sm:w-16 sm:text-[64px] lg:h-[clamp(56px,9vh,96px)] lg:w-[clamp(56px,9vh,96px)] lg:text-[clamp(56px,9vh,96px)]"
                      />
                    </span>
                    <span className="relative text-[11px] font-extrabold uppercase tracking-wide sm:text-xs">
                      {el ? el.name : 'Acak'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* ===== kanan: deck dan kesulitan ===== */}
        <div className="lg:flex lg:min-h-0 lg:flex-col">
          <section className="lg:flex lg:min-h-0 lg:flex-1 lg:flex-col">
            <div className="flex flex-col gap-2 bg-white p-2 lg:min-h-0 lg:flex-1">
              {deckPendants.length > 0 && (
                <div className="flex shrink-0 flex-wrap items-center gap-3 bg-[#1f2f7a] p-1.5 pl-2.5 text-xs">
                  {deckPendants.map((id) => <PendantBox key={id} id={id} size={36} />)}
                  <span className="min-w-0 flex-1 truncate text-white/75">
                    {deckPendants.map((id) => getPendant(id)?.name).join(' · ')}
                  </span>
                </div>
              )}
              {deck
                ? <DeckCards key={deck.id} ids={playable} />
                : <p className="p-4 text-center text-sm text-white/80">Belum ada deck. Buat di Deck Builder.</p>}
            </div>
            {!check.ok && (
              <p className="mt-2 border-l-4 border-pink-500 bg-pink-50 p-2.5 text-xs font-bold text-pink-700">
                Deck belum valid: {check.errors.slice(0, 2).join(' · ')}. Perbaiki di Deck Builder.
              </p>
            )}
          </section>
        </div>
      </div>

      {/* ===== bilah bawah: kolomnya sejajar dengan dua panel di atas ===== */}
      <div className="grid shrink-0 gap-2 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className="flex bg-white/90" role="group" aria-label="Kesulitan">
          {Object.values(DIFFICULTIES).map((d) => (
            <button
              key={d.id}
              onClick={() => { sfx.click(); setDiff(d.id); }}
              title={d.desc}
              aria-pressed={diff === d.id}
              className={clsx(diff === d.id ? BTN_ON : BTN, 'h-14 flex-1 !flex-col !gap-0.5')}
            >
              <span className="text-sm">{d.name}</span>
              <span className="text-[11px] opacity-70">+{d.reward} koin</span>
            </button>
          ))}
        </div>
        <button className={clsx(BTN, 'h-14 !text-2xl !font-black')} disabled={!check.ok} onClick={start}>
          Play!
        </button>
      </div>
    </PageShell>
  );
}