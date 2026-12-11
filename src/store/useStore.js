import { create } from 'zustand';
import { autoDeck, countIds, copyLimit, rollPack } from '../engine/deck.js';
import { CARDS } from '../data/cards.js';
import { PACK_PRICE, ELEMENT_PACK_PRICE, DECK_MAX } from '../engine/constants.js';
import { DIFFICULTIES } from '../data/opponents.js';
import { setMuted } from '../lib/sfx.js';

export const SELL_VALUE = { C: 10, R: 30, E: 80, L: 250 };

// kartu baru yang diberikan sekali ke semua pemain
const NEW_CARDS = ['trn_kabut', 'trn_tirai', 'trn_jernih'];

// beri kartu ke koleksi (penuh sesuai batas salinan) dan masukkan ke deck aktif
// dengan menukar kartu non-monster dari belakang, supaya jumlah kartu deck tidak berubah
function withNewCards(s) {
  const collection = { ...s.collection };
  NEW_CARDS.forEach((id) => {
    if (CARDS[id]) collection[id] = Math.max(collection[id] || 0, copyLimit(CARDS[id]));
  });

  const decks = s.decks.map((d) => {
    if (d.id !== s.activeDeck) return d;
    const toAdd = NEW_CARDS.filter((id) => CARDS[id] && !d.cards.includes(id));
    if (!toAdd.length) return d;
    const cards = [...d.cards];
    for (const id of toAdd) {
      let i = -1;
      for (let k = cards.length - 1; k >= 0; k--) {
        if (CARDS[cards[k]]?.type !== 'monster' && !NEW_CARDS.includes(cards[k])) { i = k; break; }
      }
      if (i < 0) i = cards.length - 1;
      cards[i] = id;
    }
    return { ...d, cards };
  });

  return { collection, decks, grantedNew: true };
}

// preferensi suara milik perangkat, bukan milik akun
const MUTE_KEY = 'elementra-muted';
const readMuted = () => { try { return localStorage.getItem(MUTE_KEY) === '1'; } catch { return false; } };

// field yang disimpan ke akun
export const SAVE_FIELDS = ['started', 'gold', 'collection', 'decks', 'activeDeck', 'grantedNew', 'stats', 'packsOpened'];
export const snapshot = (s) => Object.fromEntries(SAVE_FIELDS.map((k) => [k, s[k]]));

const initial = {
  started: false,
  gold: 0,
  collection: {},
  decks: [],
  activeDeck: null,
  grantedNew: false,
  stats: { wins: 0, losses: 0, streak: 0, best: 0 },
  packsOpened: 0,
};

// nilai jual kelebihan salinan (di atas batas deck)
export function duplicateInfo(collection) {
  let count = 0;
  let value = 0;
  for (const [id, n] of Object.entries(collection)) {
    const c = CARDS[id];
    if (!c) continue;
    const extra = n - copyLimit(c);
    if (extra > 0) {
      count += extra;
      value += extra * SELL_VALUE[c.rarity];
    }
  }
  return { count, value };
}

const clampDeck = (d) => (d.cards.length > DECK_MAX ? { ...d, cards: d.cards.slice(0, DECK_MAX) } : d);

export const useStore = create((set, get) => ({
  ...initial,
  muted: readMuted(),

  // ganti isi store dengan progres akun (null = kosongkan)
  load: (data) => set(() => {
    const next = { ...initial, ...(data ? snapshot({ ...initial, ...data }) : {}) };
    return { ...next, decks: next.decks.map(clampDeck) };
  }),

  startWith: (el) => {
    const ids = autoDeck([el]);
    set({
      started: true,
      gold: 400,
      collection: countIds(ids),
      decks: [{ id: 'd' + Date.now(), name: 'Deck Awal', cards: ids }],
      activeDeck: null,
    });
    set((s) => ({ activeDeck: s.decks[0].id }));
    set((s) => withNewCards(s));
  },

  addCards: (ids) =>
    set((s) => {
      const c = { ...s.collection };
      ids.forEach((i) => { c[i] = (c[i] || 0) + 1; });
      return { collection: c };
    }),

  grantNewCards: () => set((s) => (s.started && !s.grantedNew ? withNewCards(s) : {})),

  buyPack: (element = null) => {
    const s = get();
    const price = element ? ELEMENT_PACK_PRICE : PACK_PRICE;
    if (s.gold < price) return null;
    const ids = rollPack(element);
    const seen = { ...s.collection };
    const isNew = ids.map((id) => {
      const fresh = !(seen[id] > 0);
      seen[id] = (seen[id] || 0) + 1;
      return fresh;
    });
    set({ gold: s.gold - price, collection: seen, packsOpened: s.packsOpened + 1 });
    return { ids, isNew };
  },

  sellDuplicates: () => {
    const s = get();
    const col = { ...s.collection };
    let gain = 0;
    for (const [id, n] of Object.entries(col)) {
      const c = CARDS[id];
      if (!c) continue;
      const lim = copyLimit(c);
      if (n > lim) {
        gain += (n - lim) * SELL_VALUE[c.rarity];
        col[id] = lim;
      }
    }
    set({ collection: col, gold: s.gold + gain });
    return gain;
  },

  saveDeck: (raw) =>
    set((s) => {
      const deck = clampDeck(raw);
      const exists = s.decks.some((d) => d.id === deck.id);
      const decks = exists ? s.decks.map((d) => (d.id === deck.id ? deck : d)) : [...s.decks, deck];
      return { decks, activeDeck: s.activeDeck || deck.id };
    }),

  deleteDeck: (id) =>
    set((s) => {
      const decks = s.decks.filter((d) => d.id !== id);
      return { decks, activeDeck: s.activeDeck === id ? decks[0]?.id ?? null : s.activeDeck };
    }),

  setActiveDeck: (id) => set({ activeDeck: id }),

  finishDuel: (won, difficulty) => {
    const reward = won ? DIFFICULTIES[difficulty]?.reward ?? 100 : 30;
    set((s) => {
      const streak = won ? s.stats.streak + 1 : 0;
      return {
        gold: s.gold + reward,
        stats: {
          wins: s.stats.wins + (won ? 1 : 0),
          losses: s.stats.losses + (won ? 0 : 1),
          streak,
          best: Math.max(s.stats.best || 0, streak),
        },
      };
    });
    return reward;
  },

  toggleMute: () => {
    const m = !get().muted;
    setMuted(m);
    try { localStorage.setItem(MUTE_KEY, m ? '1' : '0'); } catch { /* abaikan */ }
    set({ muted: m });
  },

  resetAll: () => set({ ...initial }),
}));

export { PACK_PRICE, ELEMENT_PACK_PRICE };