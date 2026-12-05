import clsx from 'clsx';
import { Check, ChevronDown } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { ALL_CARDS } from '../data/cards.js';
import { KEYWORDS } from '../data/effects.js';
import { ABILITIES } from '../engine/abilities.js';

// opsi dibaca otomatis dari kartu yang ada, jadi ability baru ikut muncul sendiri
const GROUPS = [
  {
    key: 'ability',
    title: 'Ability',
    opts: [
      { id: '*', label: 'Punya ability' },
      ...[...new Set(ALL_CARDS.map((c) => c.ability).filter(Boolean))]
        .map((k) => ({ id: k, label: ABILITIES[k]?.name ?? k })),
    ],
  },
  {
    key: 'kw',
    title: 'Keyword',
    opts: [...new Set(ALL_CARDS.flatMap((c) => c.kw || []))]
      .map((k) => ({ id: k, label: KEYWORDS[k]?.name ?? k })),
  },
  {
    key: 'fx',
    title: 'Efek',
    opts: [
      { id: 'skill', label: 'Skill', test: (c) => !!c.skill },
      { id: 'summon', label: 'Saat dipanggil', test: (c) => !!c.onSummon?.length },
      { id: 'death', label: 'Deathrattle', test: (c) => !!c.onDeath?.length },
      { id: 'start', label: 'Awal giliran', test: (c) => !!c.onStart?.length },
    ],
  },
];

const EMPTY = { ability: [], kw: [], fx: [] };

const HIT = {
  ability: (c, id) => (id === '*' ? !!c.ability : c.ability === id),
  kw: (c, id) => (c.kw || []).includes(id),
  fx: (c, id) => GROUPS[2].opts.find((o) => o.id === id).test(c),
};

// hook: dipakai di dalam useFilters()
export function useAbilityFilter() {
  const [sel, setSel] = useState(EMPTY);
  const count = sel.ability.length + sel.kw.length + sel.fx.length;
  return {
    sel,
    count,
    toggle: (key, id) => setSel((s) => ({
      ...s,
      [key]: s[key].includes(id) ? s[key].filter((x) => x !== id) : [...s[key], id],
    })),
    reset: () => setSel(EMPTY),
    // dalam satu grup = ATAU, antar grup = DAN
    test: (c) => GROUPS.every(({ key }) => !sel[key].length || sel[key].some((id) => HIT[key](c, id))),
  };
}

// tampil seperti <select>, tapi bisa pilih banyak
export default function AbilitySelect({ ab, className }) {
  const [open, setOpen] = useState(false);
  const boxRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const away = (e) => { if (!boxRef.current?.contains(e.target)) setOpen(false); };
    const esc = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', away);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('pointerdown', away);
      document.removeEventListener('keydown', esc);
    };
  }, [open]);

  const first = GROUPS.flatMap((g) => g.opts.filter((o) => ab.sel[g.key].includes(o.id)))[0];
  const text = ab.count === 0 ? 'Semua kemampuan' : ab.count === 1 ? first.label : `${ab.count} kemampuan`;

  return (
    <div ref={boxRef} className="relative">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={clsx('flex items-center justify-between gap-2 text-left', className ?? 'tcg-select')}
      >
        <span className="truncate">{text}</span>
        <ChevronDown size={14} className={clsx('shrink-0 transition', open && 'rotate-180')} />
      </button>

      {open && (
        <div className="panel absolute left-0 top-full z-30 mt-1 max-h-[60vh] w-64 overflow-y-auto p-1.5" role="listbox" aria-multiselectable>
          {GROUPS.map(({ key, title, opts }) => (
            <div key={key} className="py-1">
              <p className="px-2 pb-0.5 text-[10px] font-extrabold uppercase tracking-wide text-white/60">{title}</p>
              {opts.map((o) => {
                const on = ab.sel[key].includes(o.id);
                return (
                  <button
                    key={o.id}
                    type="button"
                    role="option"
                    aria-selected={on}
                    onClick={() => ab.toggle(key, o.id)}
                    className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-sm font-semibold text-white hover:bg-white/15"
                  >
                    <span className={clsx('grid h-4 w-4 shrink-0 place-items-center rounded-sm border', on ? 'border-yellow-300 bg-yellow-300 text-slate-900' : 'border-white/50')}>
                      {on && <Check size={12} strokeWidth={4} />}
                    </span>
                    {o.label}
                  </button>
                );
              })}
            </div>
          ))}
          <div className="sticky bottom-0 -mx-1.5 -mb-1.5 flex justify-end border-t border-white/20 bg-[#0a1c4a] p-1.5">
            <button type="button" className="btn btn-sm" disabled={ab.count === 0} onClick={ab.reset}>Reset</button>
          </div>
        </div>
      )}
    </div>
  );
}