import { patchPlayer, liveSlots } from './util.js';
import { hasKw } from './util.js';
import { applyTaunt } from './keywords.js';
import { ACTIVE, BENCH } from './constants.js';

export const SWAP_COST = 1;   // = retreat cost
export const isFront = (slot) => slot === ACTIVE; // kompatibilitas nama lama

// Hanya Aktif yang bisa diserang. Keyword 'tembus' boleh menyasar Bangku.
export function filterAttackTargets(g, dSide, attacker, base) {
  if (base[0] === 'direct') return base;
  let slots = base.slice();
  if (g.players[dSide].monsters[ACTIVE] && !hasKw(attacker, 'tembus')) {
    slots = slots.filter((s) => s === ACTIVE);
  }
  return applyTaunt(g, dSide, attacker, slots);
}

export function canSwap(g, side, a, b) {
  const p = g.players[side];
  if (g.active !== side) return { ok: false, reason: 'Bukan giliranmu' };
  if (a === b || ![a, b].includes(ACTIVE) || ![a, b].every((x) => x === ACTIVE || BENCH.includes(x)))
    return { ok: false, reason: 'Tukar hanya antara Aktif dan Bangku' };
  if (!p.monsters[a] && !p.monsters[b]) return { ok: false, reason: 'Tidak ada monster' };
  if (p.swapped) return { ok: false, reason: 'Sudah menukar posisi giliran ini' };
  if (p.mana < SWAP_COST) return { ok: false, reason: `Butuh ${SWAP_COST} energi` };
  return { ok: true };
}

export function swapSlots(g, side, a, b) {
  const chk = canSwap(g, side, a, b);
  if (!chk.ok) return { g, events: [], error: chk.reason };
  const ng = patchPlayer(g, side, (p) => {
    const monsters = p.monsters.slice();
    [monsters[a], monsters[b]] = [monsters[b], monsters[a]];
    return { ...p, monsters, mana: p.mana - SWAP_COST, swapped: true };
  });
  return { g: ng, events: [{ type: 'swap', side, a, b }] };
}

export const resetSwap = (g, side) => patchPlayer(g, side, (p) => ({ ...p, swapped: false }));
export { liveSlots };