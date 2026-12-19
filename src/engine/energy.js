// src/engine/energy.js — sistem energi bertipe ala Pokémon TCG Pocket (murni, tanpa React).
// Biaya skill = array tipe: ['api', 'any', 'any']. 'any' = bintang ★ (energi apa saja).
// Kompatibel dengan data lama: skill.cost berupa angka n  ->  [elemen kartu, any × (n-1)].
import { CARDS } from '../data/cards.js';
import { ACTIVE } from './constants.js';

export const ANY = 'any';

// Biaya skill sebuah kartu dalam bentuk array tipe.
export function skillCost(d, sk = d?.skill) {
  if (!sk) return [];
  if (Array.isArray(sk.energy)) return sk.energy; // biaya bertipe hasil generator di cards.js
  if (Array.isArray(sk.cost)) return sk.cost;
  const n = sk.cost || 0;
  if (n <= 0) return [];
  const first = d.element && d.element !== 'netral' ? d.element : ANY;
  return [first, ...Array(n - 1).fill(ANY)];
}

// Apakah energi yang menempel (array tipe) cukup untuk membayar biaya?
export function canPay(attached = [], cost = []) {
  const pool = {};
  attached.forEach((t) => { pool[t] = (pool[t] || 0) + 1; });
  let any = 0;
  for (const c of cost) {
    if (c === ANY) { any += 1; continue; }
    if (pool[c] > 0) pool[c] -= 1;
    else return false;
  }
  const left = Object.values(pool).reduce((a, b) => a + b, 0);
  return left >= any;
}

// Profil energi deck: daftar [elemen, peluang], diurutkan dari yang terbanyak.
// Elemen dominan deck (mis. api) selalu jadi MAYORITAS (minimal 70%); sisanya dibagi
// sesuai porsi elemen lain di deck. Monster bobot 1, kartu non-monster bobot 0.5, netral diabaikan.
export function deckEnergyTypes(ids) {
  const w = {};
  ids.forEach((id) => {
    const d = CARDS[id];
    if (!d?.element || d.element === 'netral') return;
    w[d.element] = (w[d.element] || 0) + (d.type === 'monster' ? 1 : 0.5);
  });
  const entries = Object.entries(w).sort((a, b) => b[1] - a[1]);
  if (!entries.length) return [['netral', 1]];
  if (entries.length === 1) return [[entries[0][0], 1]];
  const total = entries.reduce((s, [, v]) => s + v, 0);
  const top = Math.max(0.6, entries[0][1] / total);
  const rest = total - entries[0][1];
  return entries.map(([el, v], i) => [el, i === 0 ? top : ((1 - top) * v) / rest]);
}

// Tarik 1 energi acak sesuai profil. Mendukung format lama (array string = peluang sama rata).
export function pickEnergy(profile, rand) {
  if (!profile?.length) return 'netral';
  if (typeof profile[0] === 'string') return profile[rand(profile.length)];
  let r = rand(1000) / 1000;
  for (const [el, p] of profile) {
    r -= p;
    if (r < 0) return el;
  }
  return profile[0][0];
}

// Kantong energi: 10 energi sesuai profil deck, ditarik tanpa pengembalian.
// Elemen dominan dijamin jadi mayoritas di setiap putaran kantong.
export const BAG_SIZE = 10;

export function buildEnergyBag(profile, rand) {
  if (!profile?.length) return ['netral'];
  const prof = typeof profile[0] === 'string'
    ? profile.map((el) => [el, 1 / profile.length])
    : profile;

  // jatah per elemen (metode sisa terbesar, jumlah total pas BAG_SIZE)
  const rows = prof.map(([el, p], i) => {
    const raw = p * BAG_SIZE;
    return { el, i, n: Math.floor(raw + 1e-9), frac: raw - Math.floor(raw + 1e-9) };
  });
  let left = BAG_SIZE - rows.reduce((s, r) => s + r.n, 0);
  [...rows].sort((a, b) => b.frac - a.frac || a.i - b.i).slice(0, Math.max(0, left)).forEach((r) => { r.n += 1; });

  const bag = rows.flatMap((r) => Array(r.n).fill(r.el));
  for (let i = bag.length - 1; i > 0; i--) { // shuffle
    const j = rand(i + 1);
    [bag[i], bag[j]] = [bag[j], bag[i]];
  }
  return bag;
}

// Energi bertipe yang masih KURANG untuk skill monster di Active + Bench saat ini.
// Active bobot ×2, Bench ×1. Energi yang sudah menempel dihitung sebagai terpenuhi.
// Hasil: profil [[elemen, peluang]] dengan kebutuhan papan jadi mayoritas (70%),
// sisanya mengikuti profil deck. Kalau tidak ada kebutuhan -> null (pakai kantong biasa).
export const BOARD_NEED_SHARE = 0.7;

export function boardEnergyProfile(p) {
  const cnt = (arr, t) => arr.filter((x) => x === t).length;
  const need = {};
  (p.monsters || []).forEach((m, slot) => {
    if (!m) return;
    const d = CARDS[m.id];
    if (!d?.skill) return;
    const cost = skillCost(d);
    const have = m.energy || [];
    [...new Set(cost.filter((t) => t !== ANY))].forEach((t) => {
      const miss = cnt(cost, t) - cnt(have, t);
      if (miss > 0) need[t] = (need[t] || 0) + miss * (slot === ACTIVE ? 2 : 1);
    });
  });
  const entries = Object.entries(need);
  if (!entries.length) return null;

  const total = entries.reduce((s, [, v]) => s + v, 0);
  const mix = {};
  entries.forEach(([el, v]) => { mix[el] = (BOARD_NEED_SHARE * v) / total; });

  // sisa peluang dibagi sesuai profil deck
  const base = p.energyTypes?.length
    ? (typeof p.energyTypes[0] === 'string'
      ? p.energyTypes.map((el) => [el, 1 / p.energyTypes.length])
      : p.energyTypes)
    : [['netral', 1]];
  base.forEach(([el, pr]) => { mix[el] = (mix[el] || 0) + (1 - BOARD_NEED_SHARE) * pr; });

  return Object.entries(mix).sort((a, b) => b[1] - a[1]);
}

// Ambil 1 energi: kalau ada skill yang kekurangan energi di Active/Bench, tarik
// dengan peluang berat ke elemen itu. Kalau tidak ada, pakai kantong deck seperti biasa.
export function drawEnergy(p, rand) {
  const need = boardEnergyProfile(p);
  if (need) return pickEnergy(need, rand);
  if (!p.energyBag?.length) p.energyBag = buildEnergyBag(p.energyTypes, rand);
  return p.energyBag.pop();
}

// Buang n energi: utamakan tipe `el`, kalau kurang ambil energi lain. Kartu tidak ikut terbuang.
export function discardEnergy(m, el, n) {
  if (!m.energy) return 0;
  let removed = 0;
  for (let i = 0; i < n && m.energy.length; i++) {
    let idx = el === ANY ? -1 : m.energy.lastIndexOf(el);
    if (idx < 0) idx = m.energy.length - 1;
    m.energy.splice(idx, 1);
    removed += 1;
  }
  return removed;
}

export const MAX_RETREAT = 2;
const RETREAT_BY_RARITY = { C: 1, R: 1, E: 2, L: 2 }; // L tadinya 3 -> jadi 2
export function retreatCost(d) {
  if (!d || d.type !== 'monster') return [];
  const raw = Number.isInteger(d.retreat) ? d.retreat : (RETREAT_BY_RARITY[d.rarity] ?? 1);
  return Array(Math.min(raw, MAX_RETREAT)).fill(ANY);
}