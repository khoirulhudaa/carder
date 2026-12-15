import clsx from 'clsx';
import { useState } from 'react';
import { ABILITY_TEXT, PENDANTS, getPendant } from '../data/pendants.js';
import { MAX_PENDANTS } from '../engine/pendant.js';
export { MAX_PENDANTS };

// Komponen pendant: kotak kecil berisi gambar (maksimal 3 pendant per deck, efek permanen).
// Berdiri sendiri, tidak memakai Card.jsx.

// kotak pendant. size = px. Hanya gambar (tanpa border & badge rank).
// Tanpa id -> slot kosong bertanda "+".
export default function PendantBox({ id, size = 48, onClick, onMouseEnter, onMouseLeave, selected, dim, className }) {
  const p = getPendant(id);
  const [bad, setBad] = useState(null); // src gambar yang gagal dimuat; hanya saat itu emoji dipakai
  const k = (f) => (typeof size === 'number' ? size * f : `calc(${size} * ${f})`);
  return (
    <div
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onClick={onClick}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      onKeyDown={(e) => { if (onClick && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); onClick(); } }}
      aria-label={p ? p.name : 'Empty pendant slot'}
      className={clsx('relative shrink-0 select-none', onClick && 'cursor-pointer hover:brightness-110', dim && 'opacity-40 grayscale', className)}
      style={{ width: size, height: size }}
    >
      {p ? (
        <div
          className="absolute inset-0 overflow-hidden rounded-[18%]"
          style={{ outline: selected ? '2px solid #fde047' : undefined, outlineOffset: selected ? 2 : undefined }}
        >
          {p.img && bad !== p.img ? (
            // gambar langsung dirender (sudah dimuat lebih awal oleh preloadPendantImages), tanpa emoji dulu
            <img
              src={p.img}
              alt={p.name}
              draggable={false}
              decoding="sync"
              onError={() => setBad(p.img)}
              className="absolute inset-0 h-full w-full object-cover"
            />
          ) : (
            // emoji hanya untuk pendant tanpa gambar, atau kalau file gambarnya gagal dimuat
            <span className="absolute inset-0 grid place-items-center" style={{ fontSize: k(0.55) }}>{p.icon}</span>
          )}
        </div>
      ) : (
        <div
          className="absolute inset-0 overflow-hidden rounded-[18%] border border-dashed bg-white/20"
          style={{ borderColor: 'rgba(255,255,255,.6)' }}
        >
          <span className="absolute inset-0 grid place-items-center text-white/70" style={{ fontSize: k(0.5) }}>+</span>
        </div>
      )}
    </div>
  );
}

// popup detail. onUse/canUse/used hanya diberikan untuk pendant milik pemain di layar duel.
export function PendantDetail({ id, onClose, onUse, canUse, used }) {
  const p = getPendant(id);
  if (!p) return null;
  return (
    <div className="fixed inset-0 z-[57] flex items-center justify-center bg-black/70 p-4" onClick={onClose}>
      <div className="panel w-full max-w-xs space-y-3 p-4 text-center" onClick={(e) => e.stopPropagation()}>
        <div className="flex justify-center pb-1 pt-2"><PendantBox id={id} size={96} /></div>
        <p className="text-lg font-extrabold leading-tight">{p.name}</p>
        <p className="text-xs text-white/70">Pendant · Rank {p.rank}</p>
        <p className="text-sm text-white/90">{p.desc}</p>
        {!p.ability && <p className="rounded bg-emerald-300/15 px-2 py-1 text-xs font-bold text-emerald-200">Permanent · active the whole duel</p>}
        {p.ability && <p className="rounded bg-yellow-300/20 px-2 py-1 text-xs font-bold text-yellow-200">{ABILITY_TEXT[p.ability]}</p>}
        <p className="text-xs italic text-white/60">{p.flavor}</p>
        <div className="flex gap-2">
          {p.ability && onUse && (
            <button className="btn btn-primary btn-sm flex-1" disabled={used || !canUse} onClick={onUse}>
              {used ? 'Used' : 'Use'}
            </button>
          )}
          <button className="btn btn-sm flex-1" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  );
}

// versi kecil di layar duel: kotak + nama + tombol Use (kalau punya kemampuan aktif)
export function PendantMini({ id, used, onInfo, onUse, canUse }) {
  const p = getPendant(id);
  if (!p) return null;
  return (
    <div className="flex shrink-0 items-center gap-1.5 rounded-full border border-white/30 bg-black/50 py-1 pl-2.5 pr-1.5">
      <PendantBox id={id} size={30} dim={used} onClick={() => onInfo?.(id)} />
      <span className="hidden min-w-0 flex-1 truncate text-[10px] font-bold text-white lg:block">{p.name}</span>
      {p.ability && onUse && (
        <button className="btn btn-sm !px-2 !py-0.5 text-[10px]" disabled={used || !canUse} onClick={onUse}>
          {used ? 'Used' : 'Use'}
        </button>
      )}
    </div>
  );
}

// pemilih pendant untuk deck builder: maksimal MAX_PENDANTS, tidak boleh kembar.
// Hover = deskripsi langsung muncul; klik = pasang / lepas.
export function PendantPicker({ value = [], onPick, onClose }) {
  const [chosen, setChosen] = useState(() => value.filter(Boolean).slice(0, MAX_PENDANTS));
  const [focus, setFocus] = useState(chosen[0] || PENDANTS[0].id);
  const [hover, setHover] = useState(null);
  const shownId = hover || focus;
  const p = getPendant(shownId);
  const full = chosen.length >= MAX_PENDANTS;
  const toggle = (id) => {
    setFocus(id);
    setChosen((c) => (c.includes(id) ? c.filter((x) => x !== id) : c.length >= MAX_PENDANTS ? c : [...c, id]));
  };
  const hoverProps = (id) => ({
    onMouseEnter: () => id && setHover(id),
    onMouseLeave: () => setHover(null),
  });
  return (
    <div className="fixed inset-0 z-[56] flex items-center justify-center bg-black/70 p-3" onClick={onClose}>
      <div className="panel flex max-h-[85dvh] w-full max-w-xl flex-col gap-3 p-4" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <p className="text-sm font-extrabold">Pilih Pendant</p>
          <span className="text-xs font-bold text-white/70">{chosen.length}/{MAX_PENDANTS}</span>
        </div>
        {/* slot terpasang */}
        <div className="flex gap-3 rounded-md border border-white/25 bg-black/30 p-2">
          {Array.from({ length: MAX_PENDANTS }, (_, i) => (
            <PendantBox
              key={i}
              id={chosen[i]}
              size={48}
              onClick={() => chosen[i] && toggle(chosen[i])}
              {...hoverProps(chosen[i])}
            />
          ))}
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto pr-1">
          <div className="flex flex-wrap gap-3 pl-1.5 pt-1.5">
            {PENDANTS.map((x) => (
              <PendantBox
                key={x.id}
                id={x.id}
                size={52}
                selected={shownId === x.id}
                dim={full && !chosen.includes(x.id)}
                onClick={() => toggle(x.id)}
                {...hoverProps(x.id)}
                className={chosen.includes(x.id) ? 'ring-2 ring-emerald-300 rounded-[18%]' : undefined}
              />
            ))}
          </div>
        </div>
        {/* tinggi minimum supaya jendela tidak naik-turun saat deskripsi berganti */}
        <div className="min-h-[6.5rem] rounded-md border border-white/25 bg-black/35 p-2.5 text-xs leading-snug">
          {p && (
            <>
              <div className="flex items-center gap-2">
                <b className="text-yellow-200">{p.name}</b>
                <span className="text-white/60">· Rank {p.rank}</span>
                {chosen.includes(p.id) && (
                  <span className="ml-auto rounded bg-emerald-300/20 px-1.5 text-[10px] font-bold text-emerald-200">Terpasang</span>
                )}
              </div>
              <p className="mt-1 text-white/90">{p.desc}</p>
              {p.ability && <p className="mt-1 text-yellow-200">{ABILITY_TEXT[p.ability]}</p>}
              {p.flavor && <p className="mt-1 italic text-white/55">{p.flavor}</p>}
            </>
          )}
        </div>
        <div className="flex gap-2">
          <button className="btn btn-sm flex-1" onClick={() => setChosen([])}>Kosongkan</button>
          <button className="btn btn-primary btn-sm flex-1" onClick={() => onPick(chosen)}>Pasang</button>
          <button className="btn btn-sm flex-1" onClick={onClose}>Tutup</button>
        </div>
      </div>
    </div>
  );
}