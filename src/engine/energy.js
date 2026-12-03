// src/engine/energy.js — sistem energi bertipe ala Pokémon TCG Pocket (murni, tanpa React).
// Biaya skill = array tipe: ['api', 'any', 'any']. 'any' = bintang ★ (energi apa saja).
// Kompatibel dengan data lama: skill.cost berupa angka n  ->  [elemen kartu, any × (n-1)].
import { CARDS } from '../data/cards.js';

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
  const top = Math.max(0.7, entries[0][1] / total);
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

// Buang n energi bertipe `el` (atau 'any' = apa saja) dari sebuah monster.
export function discardEnergy(m, el, n) {
  if (!m.energy) return;
  for (let i = 0; i < n; i++) {
    const idx = el === ANY ? m.energy.length - 1 : m.energy.lastIndexOf(el);
    if (idx < 0) return;
    m.energy.splice(idx, 1);
  }
}

// Biaya retreat = n × 'any' (★). Bisa ditimpa per kartu lewat field `retreat` di cards.js.
const RETREAT_BY_RARITY = { C: 1, R: 1, E: 2, L: 3 };
export function retreatCost(d) {
  if (!d || d.type !== 'monster') return [];
  const n = Number.isInteger(d.retreat) ? d.retreat : (RETREAT_BY_RARITY[d.rarity] ?? 1);
  return Array(n).fill(ANY);
}