import { create } from 'zustand';
import { copyLimit, rollPack } from '../engine/deck.js';
import { ALL_CARDS, CARDS } from '../data/cards.js';
import { PACK_PRICE, ELEMENT_PACK_PRICE, DECK_MAX, DECK_MIN, MIN_WIN_COINS } from '../engine/constants.js';
import { DIFFICULTIES } from '../data/opponents.js';
import { setMuted } from '../lib/sfx.js';

export const SELL_VALUE = { C: 10, R: 30, E: 80, L: 250 };

// kartu baru yang diberikan sekali ke semua pemain: masuk koleksi DAN deck aktif
const NEW_CARDS = ['trn_kabut', 'trn_tirai', 'trn_jernih'];
// hadiah kartu yang masuk koleksi saja (deck tidak diubah)
const GIFT_CARDS = ['trn_kronos', 'trn_gema', 'trn_arloji'];
const GRANTS = [...NEW_CARDS, ...GIFT_CARDS];

// id yang sudah pernah diberikan ke akun ini. Akun lama (grantedNew = true, belum punya
// grantedCards) sudah menerima NEW_CARDS, jadi hanya kartu hadiah yang baru yang menyusul.
const grantedOf = (s) => new Set(s.grantedCards || (s.grantedNew ? NEW_CARDS : []));
const pendingGrants = (s) => {
  const done = grantedOf(s);
  return GRANTS.filter((id) => CARDS[id] && !done.has(id));
};

// jumlah kartu awal per elemen (termasuk netral), masing-masing 1 salinan
// koin awal untuk akun baru
export const STARTER_COINS = 300;

export const STARTER_PER_ELEMENT = 10;
const STARTER_MONSTERS = 5; // dari 10 kartu itu, sebanyak ini diusahakan monster dasar
const RANK = { C: 0, R: 1, E: 2, L: 3 };

// pilih kartu awal untuk satu elemen: Biasa dulu, lalu Langka; tanpa token/fusi/bonus/evolusi
function starterOf(element) {
  const pool = ALL_CARDS.filter((c) => c.element === element && !c.token && !c.fused && !c.bonus
    && !c.evolvesFrom && (c.rarity === 'C' || c.rarity === 'R'));
  const byRarity = (a, b) => RANK[a.rarity] - RANK[b.rarity]; // sort stabil: urutan daftar tetap
  const mons = pool.filter((c) => c.type === 'monster').sort(byRarity);
  const rest = pool.filter((c) => c.type !== 'monster').sort(byRarity);
  const pick = [...mons.slice(0, STARTER_MONSTERS), ...rest.slice(0, STARTER_PER_ELEMENT - STARTER_MONSTERS)];
  const left = [...mons.slice(STARTER_MONSTERS), ...rest.slice(STARTER_PER_ELEMENT - STARTER_MONSTERS)];
  while (pick.length < STARTER_PER_ELEMENT && left.length) pick.push(left.shift());
  return pick.map((c) => c.id);
}

// koleksi awal: 10 kartu per elemen. Deck awal: 10 elemen pilihan + 10 netral + sisanya dari elemen lain.
function buildStarter(el) {
  const elements = [...new Set(ALL_CARDS.map((c) => c.element))];
  const groups = Object.fromEntries(elements.map((e) => [e, starterOf(e)]));
  const collection = {};
  Object.values(groups).flat().forEach((id) => { collection[id] = 1; });

  const order = [...new Set([el, 'netral', ...elements])].filter((e) => groups[e]);
  const deck = [];
  for (const e of order) {
    for (const id of groups[e]) {
      if (deck.length < DECK_MIN) deck.push(id);
    }
  }
  return { collection, deck };
}

// beri kartu ke koleksi (penuh sesuai batas salinan) dan masukkan ke deck aktif
// dengan menukar kartu non-monster dari belakang, supaya jumlah kartu deck tidak berubah
function withNewCards(s) {
  const fresh = pendingGrants(s); // hanya kartu yang belum pernah diberikan ke akun ini
  const collection = { ...s.collection };
  fresh.forEach((id) => {
    collection[id] = Math.max(collection[id] || 0, copyLimit(CARDS[id]));
  });

  const freshDeck = fresh.filter((id) => NEW_CARDS.includes(id));
  const decks = s.decks.map((d) => {
    if (d.id !== s.activeDeck) return d;
    const toAdd = freshDeck.filter((id) => !d.cards.includes(id));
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

  return { collection, decks, grantedNew: true, grantedCards: [...new Set([...grantedOf(s), ...fresh])] };
}

// preferensi suara milik perangkat, bukan milik akun
const MUTE_KEY = 'elementra-muted';
const readMuted = () => { try { return localStorage.getItem(MUTE_KEY) === '1'; } catch { return false; } };

// field yang disimpan ke akun
export const SAVE_FIELDS = ['started', 'gold', 'collection', 'decks', 'activeDeck', 'grantedNew', 'grantedCards', 'stats', 'packsOpened', 'xp', 'level'];
export const snapshot = (s) => Object.fromEntries(SAVE_FIELDS.map((k) => [k, s[k]]));

const initial = {
  started: false,
  gold: 0,
  xp: 0,     // akun baru selalu mulai dari 0
  level: 0,  // akun baru selalu mulai dari 0
  collection: {},
  decks: [],
  activeDeck: null,
  grantedNew: false,
  grantedCards: null, // id kartu hadiah yang sudah diberikan (null = akun lama, lihat grantedOf)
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

// masukkan hasil pack ke koleksi; mengembalikan koleksi baru dan penanda kartu baru
function addPackToCollection(collection, ids) {
  const seen = { ...collection };
  const isNew = ids.map((id) => {
    const fresh = !(seen[id] > 0);
    seen[id] = (seen[id] || 0) + 1;
    return fresh;
  });
  return { seen, isNew };
}

export const useStore = create((set, get) => ({
  ...initial,
  muted: readMuted(),

  // ganti isi store dengan progres akun (null = kosongkan)
  load: (data) => set(() => {
    const next = { ...initial, ...(data ? snapshot({ ...initial, ...data }) : {}) };
    return { ...next, decks: next.decks.map(clampDeck) };
  }),

  startWith: (el) => {
    const { collection, deck } = buildStarter(el);
    set({
      started: true,
      gold: STARTER_COINS,
      xp: 0,
      level: 0,
      collection,
      decks: [{ id: 'd' + Date.now(), name: 'Deck Awal', cards: deck }],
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

  grantNewCards: () => set((s) => (s.started && pendingGrants(s).length ? withNewCards(s) : {})),

  buyPack: (element = null) => {
    const s = get();
    const price = element ? ELEMENT_PACK_PRICE : PACK_PRICE;
    if (s.gold < price) return null;
    const ids = rollPack(element);
    const { seen, isNew } = addPackToCollection(s.collection, ids);
    set({ gold: s.gold - price, collection: seen, packsOpened: s.packsOpened + 1 });
    return { ids, isNew };
  },

  // Pack Standar gratis. Jatah 6 jam dicek server (POST /api/progress/free-pack) sebelum ini dipanggil.
  claimFreePack: () => {
    const s = get();
    const ids = rollPack(null);
    const { seen, isNew } = addPackToCollection(s.collection, ids);
    set({ collection: seen, packsOpened: s.packsOpened + 1 });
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
    // menang selalu minimal MIN_WIN_COINS (150) koin
    const reward = won ? Math.max(MIN_WIN_COINS, DIFFICULTIES[difficulty]?.reward ?? MIN_WIN_COINS) : 30;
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