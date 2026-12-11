import clsx from 'clsx';
import { Eraser, Info, Plus, Save, Trash2, Wand2, ChevronLeft, Pencil, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import CardGrid from '../components/CardGrid.jsx';
import Header from '../components/Header.jsx';
// import CardModal from '../components/CardModal.jsx';
import CardDetailModal from '../components/cardDetailModal.jsx';
import { FilterBar, useFilters } from '../components/Filters.jsx';
import PageBg from '../components/HexField.jsx';
import PendantBox, { MAX_PENDANTS, PendantPicker } from '../components/PendantBox.jsx';
import { RETIRED_CARDS, getPendant } from '../data/pendants.js';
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

const PAGE = 18; // kartu per halaman (ubah sesuai kolom grid)

// grid & baris deck tidak dirender ulang kalau datanya sama
const MemoGrid = memo(CardGrid);
const DeckRow = memo(function DeckRow({ id, n, onRemove, onInfo }) {
  const c = CARDS[id];
  return (
    <div className="flex items-center gap-1">
      <button onClick={() => onRemove(id)} className="flex min-w-0 flex-1 items-center gap-2 rounded-md px-2 py-1 text-left text-sm hover:bg-white/15">
        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-white/50 bg-black/30 text-[11px] font-bold text-white">{c.cost}</span>
        <span className="flex-1 truncate font-semibold" style={{ color: RARITY[c.rarity].color }}>{c.name}</span>
        <i className="h-2 w-2 shrink-0 rounded-full" style={{ background: ELEMENTS[c.element].color }} />
        <span className="w-6 text-right font-extrabold">×{n}</span>
      </button>
      <button onClick={() => onInfo(id)} className="rounded-full p-1.5 text-white/70 hover:bg-white/15 hover:text-white" aria-label="Detail">
        <Info size={14} />
      </button>
    </div>
  );
});

// kartu spell netral sudah jadi pendant: buang dari isi deck lama
// (deck lama dengan satu `pendant` otomatis dipindah ke daftar `pendants`)
const clean = (d) => ({
  ...d,
  cards: d.cards.filter((id) => !RETIRED_CARDS.has(id)).slice(0, DECK_MAX),
  pendants: (d.pendants || (d.pendant ? [d.pendant] : [])).filter((id) => getPendant(id)).slice(0, MAX_PENDANTS),
});

const blank = () => ({ id: 'd' + Date.now(), name: 'Deck Baru', cards: [], pendants: [] });

export default function DeckBuilder({ onBack }) {
  const { collection, decks, activeDeck, saveDeck, deleteDeck, setActiveDeck } = useStore();
  const [cur, setCur] = useState(() => {
    const d = decks.find((x) => x.id === activeDeck) || decks[0];
    return d ? clean(d) : blank();
  });
  const [saved, setSaved] = useState(JSON.stringify(cur));
  const [tab, setTab] = useState('koleksi');
  const [info, setInfo] = useState(null);
  const [hoverPd, setHoverPd] = useState(null); // pendant yang sedang di-hover
  const [pickPendant, setPickPendant] = useState(false);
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
  const base = validateDeck(cur.cards, collection);
  const check = cur.cards.length > DECK_MAX
    ? { ok: false, errors: [`Maksimal ${DECK_MAX} kartu`, ...base.errors] }
    : base;
  const dirty = JSON.stringify(cur) !== saved;

  const curRef = useRef(cur);
  curRef.current = cur;

  const say = useCallback((m) => { setToast(m); setTimeout(() => setToast(''), 1800); }, []);

  const add = useCallback((id) => {
    const c = CARDS[id];
    const cards = curRef.current.cards;
    const have = collection[id] || 0;
    const n = cards.filter((x) => x === id).length;
    if (cards.length >= DECK_MAX) return say(`Deck penuh (${DECK_MAX})`);
    if (have === 0) return say('Kamu belum punya kartu ini');
    if (n >= copyLimit(c)) return say(`Batas ${copyLimit(c)} salinan untuk kartu ${RARITY[c.rarity].name}`);
    if (n >= have) return say('Salinan di koleksimu habis');
    sfx.click();
    setCur((d) => (d.cards.length >= DECK_MAX ? d : { ...d, cards: [...d.cards, id] }));
  }, [collection, say]);

  const remove = useCallback((id) => {
    const i = curRef.current.cards.lastIndexOf(id);
    if (i < 0) return;
    sfx.click();
    setCur((d) => ({ ...d, cards: d.cards.filter((_, k) => k !== i) }));
  }, []);

  const load = (id) => {
    if (dirty && !window.confirm('Perubahan belum disimpan. Pindah deck?')) return;
    const d = decks.find((x) => x.id === id);
    if (!d) return;
    const next = clean(d);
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
    const next = rest[0] ? clean(rest[0]) : blank();
    setCur(next);
    setSaved(JSON.stringify(next));
  };
  const fill = (el) => {
    const ids = autoDeck([el], DECK_MAX, collection).slice(0, DECK_MAX);
    setCur((d) => ({ ...d, cards: ids }));
    say(ids.length < DECK_MIN ? `Koleksi ${ELEMENTS[el].name} belum cukup (${ids.length} kartu)` : 'Deck diisi otomatis');
  };

  const list = f.apply(collection).filter((c) => passes(c, abSel) && !RETIRED_CARDS.has(c.id));

  // pagination: hanya satu halaman yang dirender
  const sig = `${list.length}|${list[0]?.id}|${list[list.length - 1]?.id}`;
  const [pg, setPg] = useState({ sig, n: 1 });
  const pages = Math.max(1, Math.ceil(list.length / PAGE));
  const pageNo = Math.min(pg.sig === sig ? pg.n : 1, pages); // filter berubah -> balik ke halaman 1
  const goPage = (n) => { sfx.click(); setPg({ sig, n: Math.min(pages, Math.max(1, n)) }); };

  const scrollRef = useRef(null);
  useEffect(() => { scrollRef.current?.scrollTo(0, 0); }, [sig, pageNo]);

  const pageIds = list.slice((pageNo - 1) * PAGE, pageNo * PAGE).map((c) => c.id);
  const pageKey = pageIds.join(',');
  const gridItems = useMemo(() => pageIds.map((id) => {
    const have = collection[id] || 0;
    const left = have - (counts[id] || 0);
    return { id, badge: have ? `${left}/${have}` : '0', dim: left <= 0 };
  }), [pageKey, collection, counts]); // eslint-disable-line react-hooks/exhaustive-deps
  const sorted = useMemo(
  () => Object.keys(counts).sort((a, b) => CARDS[a].cost - CARDS[b].cost || CARDS[a].name.localeCompare(CARDS[b].name)),
    [counts],
  );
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
        </div>
          <div ref={scrollRef} className="tcg-paper min-h-0 flex-1 overflow-y-auto rounded-md">
            <MemoGrid items={gridItems} onPick={add} onInfo={setInfo} />
            {list.length === 0 && <p className="p-8 text-center text-sm text-white/70">Tidak ada kartu yang cocok.</p>}
          </div>

          {pages > 1 && (
            <div className="flex shrink-0 items-center justify-center gap-1.5 text-xs">
              <button className="btn btn-sm" disabled={pageNo === 1} onClick={() => goPage(1)} aria-label="Halaman pertama"><ChevronsLeft size={14} /></button>
              <button className="btn btn-sm" disabled={pageNo === 1} onClick={() => goPage(pageNo - 1)} aria-label="Sebelumnya"><ChevronLeft size={14} /></button>
              <span className="min-w-[5.5rem] text-center font-bold tabular-nums text-white">
                {pageNo} / {pages}
                <span className="block text-[10px] font-normal text-white/60">{list.length} kartu</span>
              </span>
              <button className="btn btn-sm" disabled={pageNo === pages} onClick={() => goPage(pageNo + 1)} aria-label="Berikutnya"><ChevronRight size={14} /></button>
              <button className="btn btn-sm" disabled={pageNo === pages} onClick={() => goPage(pages)} aria-label="Halaman terakhir"><ChevronsRight size={14} /></button>
            </div>
          )}
        </section>

        {/* deck */}
        <aside className={clsx('panel flex min-h-0 flex-col gap-2 p-3 lg:w-80 xl:w-96', tab !== 'deck' ? 'hidden lg:flex' : 'flex-1 lg:flex-none')}>
          <div className="flex gap-2">
            <select value={isSaved ? cur.id : ''} onChange={(e) => load(e.target.value)} className="tcg-select min-w-0 flex-1 !px-5 !py-2">
              {!isSaved && <option value="">belum disimpan</option>}
              {decks.map((d) => (
                <option key={d.id} value={d.id} className="!text-white">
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

         {/* slot pendant: hover = deskripsi langsung muncul, ketuk = pilih / ganti */}
          <div className="relative rounded-md border border-white/25 bg-black/30 p-2">
            <div className="flex items-center gap-3">
              {Array.from({ length: MAX_PENDANTS }, (_, i) => {
                const id = cur.pendants?.[i];
                return (
                  <div
                    key={i}
                    onMouseEnter={() => id && setHoverPd(id)}
                    onMouseLeave={() => setHoverPd(null)}
                  >
                    <PendantBox id={id} size={44} onClick={() => { sfx.click(); setHoverPd(null); setPickPendant(true); }} />
                  </div>
                );
              })}

              {/* semua slot terisi: tampilkan 1 slot ekstra bertanda pensil untuk mengedit */}
              {(cur.pendants?.length || 0) >= MAX_PENDANTS && (
                <button
                  type="button"
                  onClick={() => { sfx.click(); setHoverPd(null); setPickPendant(true); }}
                  aria-label="Edit pendant"
                  title="Edit pendant"
                  className="grid h-[41.5px] w-[41.5px] shrink-0 place-items-center rounded-[18%] border-2 border-dashed border-white/60 bg-white/20 text-white/80 transition hover:border-yellow-300 hover:text-yellow-200 hover:brightness-110"
                >
                  <Pencil size={18} />
                </button>
              )}
            </div>

            {/* tooltip selebar kotak pendant, supaya tidak terpotong di tepi panel */}
            {hoverPd && getPendant(hoverPd) && (
              <div className="pointer-events-none absolute inset-x-0 top-full z-30 mt-1 rounded-md border border-yellow-200/60 bg-[#0a1c4a]/95 p-2.5 text-[11px] text-justify leading-snug text-white shadow-2xl">
                <p className="mb-0.5 font-extrabold text-justify text-yellow-200">
                  {getPendant(hoverPd).name} <span className="font-normal text-white/60">· Rank {getPendant(hoverPd).rank}</span>
                </p>
                <p className='text-justify'>{getPendant(hoverPd).desc}</p>
                {getPendant(hoverPd).flavor && <p className="mt-1 italic text-white/55">{getPendant(hoverPd).flavor}</p>}
              </div>
            )}

            {(cur.pendants || []).map((id) => (
              <p key={id} className="mt-1.5 text-[11px] leading-snug text-white/80">
                <b className="text-yellow-200">{getPendant(id)?.name}</b> · {getPendant(id)?.desc}
              </p>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-x-3 text-xs">
            <span className={clsx('font-extrabold', check.ok ? 'text-green-300' : 'text-yellow-300')}>
              {cur.cards.length}/{DECK_MIN}–{DECK_MAX} kartu
            </span>
            <span className="text-white/70">
              {typeCount('monster')} monster · {typeCount('spell')} sihir · {typeCount('relic')} relik · {typeCount('trap')} jebakan · {typeCount('field')} medan
            </span>
          </div>

          <div className="tcg-strip min-h-[7rem] flex-1 overflow-y-auto !p-1">
            {sorted.length === 0 && <p className="p-4 text-center text-xs text-white/70">Ketuk kartu di koleksi untuk menambah, atau pakai “Isi otomatis”.</p>}
            {sorted.map((id) => (
              <DeckRow key={id} id={id} n={counts[id]} onRemove={remove} onInfo={setInfo} />
            ))}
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
                <option key={e.id} value={e.id} className="!text-white">{e.name}</option>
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
      {pickPendant && (
        <PendantPicker
          value={cur.pendants}
          onClose={() => setPickPendant(false)}
          onPick={(ids) => { setCur((d) => ({ ...d, pendants: ids || [] })); setPickPendant(false); }}
        />
      )}
    </div>
  );
}