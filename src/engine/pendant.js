// Aturan PASIF pendant + undian pendant lawan. Murni, dipakai engine.js dan UI.
import { PENDANT_MAP, PENDANTS } from '../data/pendants.js';

export const MAX_PENDANTS = 4;

const KEYS = [
  'emptyBonus', 'adaptive', 'retreatDiscount', 'bonusChance', 'bonusMax', 'handBonus',
  'firstStrike', 'openingDraw', 'reviveOnce', 'foeOpeningMinus',
];

// Jumlahkan semua aturan pasif. Boolean dihitung 1, jadi aman dipakai sebagai "if (mods.x)".
export function pendantMods(player) {
  const mods = Object.fromEntries(KEYS.map((k) => [k, 0]));
  for (const id of player?.pendants || []) {
    const rules = PENDANT_MAP[id]?.rules || {};
    for (const [k, v] of Object.entries(rules)) mods[k] = (mods[k] || 0) + (v === true ? 1 : v);
  }
  return mods;
}

// N pendant acak tanpa kembar (dipakai untuk lawan)
export function randomPendants(n = MAX_PENDANTS) {
  const pool = PENDANTS.map((p) => p.id);
  const out = [];
  while (out.length < n && pool.length) out.push(...pool.splice(Math.floor(Math.random() * pool.length), 1));
  return out;
}

// biaya retreat setelah diskon pendant
export const discountRetreat = (cost, player) => {
  const d = pendantMods(player).retreatDiscount;
  return d > 0 ? cost.slice(0, Math.max(0, cost.length - d)) : cost;
};