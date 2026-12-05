import clsx from 'clsx';
import { Eraser, Info, Plus, Save, SlidersHorizontal, Trash2, Wand2, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import CardGrid from '../components/CardGrid.jsx';
import Header from '../components/Header.jsx';
// import CardModal from '../components/CardModal.jsx';
import { ChevronDown } from 'lucide-react';
import CardDetailModal from '../components/cardDetailModal.jsx';
import { FilterBar, useFilters } from '../components/Filters.jsx';
import PageBg from '../components/HexField.jsx';
import { ALL_CARDS, CARDS } from '../data/cards.js';
import { KEYWORDS } from '../data/effects.js';
import { ELEMENT_LIST, ELEMENTS } from '../data/elements.js';
import { ABILITIES } from '../engine/abilities.js';
import { DECK_MAX, DECK_MIN, RARITY } from '../engine/constants.js';
import { autoDeck, copyLimit, countIds, validateDeck } from '../engine/deck.js';
import { sfx } from '../lib/sfx.js';
import { useStore } from '../store/useStore.js';

// opsi dibuat otomatis dari kartu yang ada, jadi ability baru ikut muncul sendiri
const ABILITY_OPTS = [
  { id: '*', label: 'Punya ability' },
  ...[...new Set(ALL_CARDS.map((c) => c.ability).filter(Boolean))]
    .map((k) => ({ id: k, label: ABILITIES[k]?.name ?? k })),
];
const KEYWORD_OPTS = [...new Set(ALL_CARDS.flatMap((c) => c.kw || []))]
  .map((k) => ({ id: k, label: KEYWORDS[k]?.name ?? k }));
const EFFECT_OPTS = [
  { id: 'skill', label: 'Skill', test: (c) => !!c.skill },
  { id: 'summon', label: 'Saat dipanggil', test: (c) => !!c.onSummon?.length },
  { id: 'death', label: 'Deathrattle', test: (c) => !!c.onDeath?.length },
  { id: 'start', label: 'Awal giliran', test: (c) => !!c.onStart?.length },
];

const GROUPS = [
  { key: 'ability', title: 'Ability', opts: ABILITY_OPTS },
  { key: 'kw', title: 'Keyword', opts: KEYWORD_OPTS },
  { key: 'fx', title: 'Efek', opts: EFFECT_OPTS },
];

const passes = (c, sel) => {
  const hit = {
    ability: (id) => (id === '*' ? !!c.ability : c.ability === id),
    kw: (id) => (c.kw || []).includes(id),
    fx: (id) => EFFECT_OPTS.find((o) => o.id === id).test(c),
  };
  return GROUPS.every(({ key }) => !sel[key].length || sel[key].some(hit[key]));
};

const PAGE = 30; // jumlah kartu per muatan

const blank = () => ({ id: 'd' + Date.now(), name: 'Deck Baru', cards: [] });

export default function DeckBuilder({ onBack }) {
  const { collection, decks, activeDeck, saveDeck, deleteDeck, setActiveDeck } = useStore();
  const [cur, setCur] = useState(() => {
    const d = decks.find((x) => x.id === activeDeck) || decks[0];
    return d ? { ...d, cards: [...d.cards] } : blank();
  });
  const [saved, setSaved] = useState(JSON.stringify(cur));
  const [tab, setTab] = useState('koleksi');
  const [info, setInfo] = useState(null);
  const [toast, setToast] = useState('');
  const f = useFilters();

  const [abSel, setAbSel] = useState({ ability: [], kw: [], fx: [] });
  const [showAb, setShowAb] = useState(false);
  const abCount = abSel.ability.length + abSel.kw.length + abSel.fx.length;
  const toggleAb = (key, id) => setAbSel((s) => ({
    ...s,
    [key]: s[key].includes(id) ? s[key].filter((x) => x !== id) : [...s[key], id],
  }));
  
  const abRef = useRef(null);
  useEffect(() => {
    if (!showAb) return undefined;
    const on = (e) => { if (!abRef.current?.contains(e.target)) setShowAb(false); };
    const esc = (e) => { if (e.key === 'Escape') setShowAb(false); };
    document.addEventListener('pointerdown', on);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('pointerdown', on);
      document.removeEventListener('keydown', esc);
    };
  }, [showAb]);

  const counts = useMemo(() => countIds(cur.cards), [cur.cards]);
  const check = validateDeck(cur.cards, collection);
  const dirty = JSON.stringify(cur) !== saved;

  const say = (m) => { setToast(m); setTimeout(() => setToast(''), 1800); };

  const add = (id) => {
    const c = CARDS[id];
    const have = collection[id] || 0;
    const n = counts[id] || 0;
    if (cur.cards.length >= DECK_MAX) return say(`Deck penuh (${DECK_MAX})`);
    if (have === 0) return say('Kamu belum punya kartu ini');
    if (n >= copyLimit(c)) return say(`Batas ${copyLimit(c)} salinan untuk kartu ${RARITY[c.rarity].name}`);
    if (n >= have) return say('Salinan di koleksimu habis');
    sfx.click();
    setCur((d) => ({ ...d, cards: [...d.cards, id] }));
  };
  const remove = (id) => {
    const i = cur.cards.lastIndexOf(id);
    if (i < 0) return;
    sfx.click();
    setCur((d) => ({ ...d, cards: d.cards.filter((_, k) => k !== i) }));
  };

  const load = (id) => {
    if (dirty && !window.confirm('Perubahan belum disimpan. Pindah deck?')) return;
    const d = decks.find((x) => x.id === id);
    if (!d) return;
    const next = { ...d, cards: [...d.cards] };
    setCur(next);
    setSaved(JSON.stringify(next));
  };
  const create = () => {
    if (dirty && !window.confirm('Perubahan belum disimpan. Buat deck baru?')) return;
    const b = blank();
    setCur(b);
    setSaved('');
  };
  const save = () => {
    saveDeck(cur);
    setSaved(JSON.stringify(cur));
    say(check.ok ? 'Deck tersimpan' : 'Tersimpan (belum valid untuk duel)');
  };
  const del = () => {
    if (!decks.some((d) => d.id === cur.id)) return create();
    if (!window.confirm(`Hapus "${cur.name}"?`)) return;
    deleteDeck(cur.id);
    const rest = decks.filter((d) => d.id !== cur.id);
    const next = rest[0] ? { ...rest[0], cards: [...rest[0].cards] } : blank();
    setCur(next);
    setSaved(JSON.stringify(next));
  };
  const fill = (el) => {
    const ids = autoDeck([el], 30, collection);
    setCur((d) => ({ ...d, cards: ids }));
    say(ids.length < DECK_MIN ? `Koleksi ${ELEMENTS[el].name} belum cukup (${ids.length} kartu)` : 'Deck diisi otomatis');
  };

  const list = f.apply(collection).filter((c) => passes(c, abSel));

  // render bertahap: tambah kartu saat scroll mendekati bawah
  const sig = `${list.length}|${list[0]?.id}|${list[list.length - 1]?.id}`;
  const [page, setPage] = useState({ sig, limit: PAGE });
  const limit = page.sig === sig ? page.limit : PAGE; // filter berubah -> mulai lagi
  const scrollRef = useRef(null);
  const moreRef = useRef(null);
  useEffect(() => { scrollRef.current?.scrollTo(0, 0); }, [sig]);
  useEffect(() => {
    if (!moreRef.current) return undefined;
    const io = new IntersectionObserver(
      ([e]) => { if (e.isIntersecting) setPage({ sig, limit: limit + PAGE }); },
      { root: scrollRef.current, rootMargin: '600px' },
    );
    io.observe(moreRef.current);
    return () => io.disconnect();
  }, [sig, limit]);
  const sorted = Object.keys(counts).sort((a, b) => CARDS[a].cost - CARDS[b].cost || CARDS[a].name.localeCompare(CARDS[b].name));
  const typeCount = (t) => cur.cards.filter((id) => CARDS[id].type === t).length;
  const curve = Array.from({ length: 8 }, (_, i) => cur.cards.filter((id) => Math.min(7, CARDS[id].cost) === i).length);
  const maxCurve = Math.max(1, ...curve);
  const isSaved = decks.some((d) => d.id === cur.id);

  return (
    <div className="page-root flex h-[100dvh] flex-col">
      <PageBg />
      <Header title="Decks" onBack={onBack} compact>
        <div className="flex gap-1 lg:hidden">
          {['koleksi', 'deck'].map((t) => (
            <button key={t} className={clsx('chip', tab === t && 'chip-on')} onClick={() => setTab(t)}>
              {t === 'koleksi' ? 'Koleksi' : `Deck ${cur.cards.length}`}
            </button>
          ))}
        </div>
      </Header>

      <div className="flex min-h-0 flex-1 flex-col gap-3 p-3 lg:flex-row">
        {/* koleksi (Card Library) */}
        <section className={clsx('flex min-h-0 flex-1 flex-col gap-2', tab !== 'koleksi' && 'hidden lg:flex')}>
          <div className="flex flex-wrap items-start gap-2">
          <div className="min-w-0 flex-1">
            <FilterBar f={f} />
          </div>

          <div ref={abRef} className="relative shrink-0">
            <button
              className={clsx('tcg-select flex items-center gap-1.5 !py-2', abCount > 0 && 'ring-2 ring-yellow-300')}
              onClick={() => setShowAb((v) => !v)}
              aria-haspopup="listbox"
              aria-expanded={showAb}
            >
              <SlidersHorizontal size={14} />
              Kemampuan{abCount > 0 && ` (${abCount})`}
              <ChevronDown size={14} className={clsx('transition', showAb && 'rotate-180')} />
            </button>

            {showAb && (
              <div className="panel absolute right-0 top-full z-30 mt-1 max-h-[60vh] w-72 space-y-3 overflow-y-auto p-3">
                {GROUPS.map(({ key, title, opts }) => (
                  <div key={key} className="space-y-1.5">
                    <p className="text-[11px] font-extrabold uppercase tracking-wide text-white/70">{title}</p>
                    <div className="flex flex-wrap gap-1.5">
                      {opts.map((o) => (
                        <button
                          key={o.id}
                          className={clsx('chip', abSel[key].includes(o.id) && 'chip-on')}
                          onClick={() => toggleAb(key, o.id)}
                        >
                          {o.label}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}

                <div className="flex items-center justify-between border-t border-white/20 pt-2 text-xs">
                  <span className="text-white/80">{list.length} kartu</span>
                  <button
                    className="btn btn-sm"
                    disabled={abCount === 0}
                    onClick={() => setAbSel({ ability: [], kw: [], fx: [] })}
                  >
                    <X size={12} /> Reset
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
          <div ref={scrollRef} className="tcg-paper min-h-0 flex-1 overflow-y-auto rounded-md">
            <CardGrid
              items={list.slice(0, limit).map((c) => {
                const have = collection[c.id] || 0;
                const left = have - (counts[c.id] || 0);
                return { id: c.id, badge: have ? `${left}/${have}` : '0', dim: left <= 0 };
              })}
              onPick={add}
              onInfo={setInfo}
            />
            {limit < list.length && <div ref={moreRef} className="h-8" />}
          </div>
        </section>

        {/* deck */}
        <aside className={clsx('panel flex min-h-0 flex-col gap-2 p-3 lg:w-80 xl:w-96', tab !== 'deck' ? 'hidden lg:flex' : 'flex-1 lg:flex-none')}>
          <div className="flex gap-2">
            <select value={isSaved ? cur.id : ''} onChange={(e) => load(e.target.value)} className="tcg-select min-w-0 flex-1 !px-5 !py-2">
              {!isSaved && <option value="">(belum disimpan)</option>}
              {decks.map((d) => (
                <option key={d.id} value={d.id} className="text-black">
                  {d.name}
                  {d.id === activeDeck ? ' (aktif)' : ''}
                </option>
              ))}
            </select>
            <button className="btn btn-sm" onClick={create} title="Deck baru">
              <Plus size={14} />
            </button>
          </div>
          <input
            value={cur.name}
            maxLength={24}
            onChange={(e) => setCur((d) => ({ ...d, name: e.target.value }))}
            className="rounded-md border border-white/40 bg-black/40 px-3 py-1.5 text-sm font-bold text-white outline-none focus:border-yellow-300"
            placeholder="Nama deck"
          />

          <div className="flex flex-wrap items-center justify-between gap-x-3 text-xs">
            <span className={clsx('font-extrabold', check.ok ? 'text-green-300' : 'text-yellow-300')}>
              {cur.cards.length}/{DECK_MIN}–{DECK_MAX} kartu
            </span>
            <span className="text-white/70">
              {typeCount('monster')} monster · {typeCount('spell')} sihir · {typeCount('relic')} relik · {typeCount('trap')} jebakan · {typeCount('field')} medan
            </span>
          </div>

          <div className="flex h-8 items-end gap-1">
            {curve.map((n, i) => (
              <div key={i} className="flex h-full flex-1 flex-col items-center justify-end">
                <div className="w-full rounded-t bg-yellow-300" style={{ height: `${(n / maxCurve) * 100}%`, minHeight: n ? 2 : 0 }} />
              </div>
            ))}
          </div>
          <div className="-mt-1 flex gap-1 text-center text-[9px] text-white/70">
            {curve.map((_, i) => (
              <span key={i} className="flex-1">{i === 7 ? '7+' : i}</span>
            ))}
          </div>

          <div className="tcg-strip min-h-[7rem] flex-1 overflow-y-auto !p-1">
            {sorted.length === 0 && <p className="p-4 text-center text-xs text-white/70">Ketuk kartu di koleksi untuk menambah, atau pakai “Isi otomatis”.</p>}
            {sorted.map((id) => {
              const c = CARDS[id];
              return (
                <div key={id} className="flex items-center gap-1">
                  <button onClick={() => remove(id)} className="flex min-w-0 flex-1 items-center gap-2 rounded-md px-2 py-1 text-left text-sm hover:bg-white/15">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-white/50 bg-black/30 text-[11px] font-bold text-white">{c.cost}</span>
                    <span className="flex-1 truncate font-semibold" style={{ color: RARITY[c.rarity].color }}>{c.name}</span>
                    <i className="h-2 w-2 shrink-0 rounded-full" style={{ background: ELEMENTS[c.element].color }} />
                    <span className="w-6 text-right font-extrabold">×{counts[id]}</span>
                  </button>
                  <button onClick={() => setInfo(id)} className="rounded-full p-1.5 text-white/70 hover:bg-white/15 hover:text-white" aria-label="Detail">
                    <Info size={14} />
                  </button>
                </div>
              );
            })}
          </div>

          {!check.ok && cur.cards.length > 0 && (
            <ul className="space-y-0.5 rounded-md border border-yellow-300/40 bg-black/40 p-2 text-[11px] text-yellow-200">
              {check.errors.slice(0, 3).map((e) => <li key={e}>• {e}</li>)}
            </ul>
          )}

          <div className="flex flex-wrap items-center gap-1.5">
            <select
              value=""
              onChange={(e) => e.target.value && fill(e.target.value)}
              className="tcg-select bg-white flex-1 !py-2"
            >
              <option value="">Isi otomatis…</option>
              {ELEMENT_LIST.map((e) => (
                <option key={e.id} value={e.id} className="text-black">{e.name}</option>
              ))}
            </select>
            <button className="btn btn-sm" onClick={() => setCur((d) => ({ ...d, cards: [] }))} title="Kosongkan">
              <Eraser size={14} />
            </button>
            <button className="btn btn-sm btn-danger" onClick={del} title="Hapus deck">
              <Trash2 size={14} />
            </button>
          </div>
          <div className="flex gap-2">
            <button className="btn btn-primary flex-1" onClick={save} disabled={!dirty && isSaved}>
              <Save size={15} /> Simpan
            </button>
            <button
              className="btn flex-1"
              disabled={!isSaved || dirty || !check.ok}
              onClick={() => { setActiveDeck(cur.id); say('Dijadikan deck aktif'); }}
            >
              <Wand2 size={15} /> Aktifkan
            </button>
          </div>
        </aside>
      </div>

      {toast && (
        <div className="pointer-events-none fixed inset-x-0 bottom-6 z-50 flex justify-center px-4">
          <div className="panel !rounded-full px-4 py-2 text-sm font-bold">{toast}</div>
        </div>
      )}
      <CardDetailModal id={info} onClose={() => setInfo(null)} />
    </div>
  );
}