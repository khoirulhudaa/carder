// Penghubung engine.js (state diubah langsung) dengan modul baru (fungsi murni).
// Letakkan di folder engine/, sejajar dengan engine.js.
import { CARDS } from '../data/cards.js';
import { ACTIVE, BENCH } from './constants.js';
import { registerCards, liveSlots } from './util.js';
import { hurt, applyElementHit } from './reactions.js';
import { resolveStrike } from './keywords.js';
import { canSwap, swapSlots, filterAttackTargets } from './lanes.js';
import { canEvolve, evolve } from './evolution.js';
import { gainCharge, canUltimate, useUltimate } from './charge.js';
import { resolveSpell } from './spell.js';

registerCards(CARDS);

export { filterAttackTargets };

/** Field tambahan untuk setiap monster baru. */
export const extraFields = (turn) => ({
  charge: 0, venom: 0, silence: 0, revived: false, ultUsed: false,
  marks: [], summonedTurn: turn,
});

export function createMechanics({ emit, destroyMonster, actorReady }) {
  /** Salin isi `next` ke objek lama tanpa mengganti referensinya. */
  function sync(p, next) {
    if (p === next) return;
    const arr = p.monsters;
    const old = arr.slice();
    next.monsters.forEach((m, i) => {
      const same = m && old.find((o) => o && o.uid === m.uid);
      arr[i] = same ? Object.assign(same, m) : m;
    });
    Object.assign(p, next, { monsters: arr });
  }

  /** Salin hasil modul ke state. Kematian dialihkan ke destroyMonster
   *  supaya kuburan, relik, dan onDeath tetap diproses. */
    /** Salin hasil modul ke state. Semua kematian dialihkan ke destroyMonster
   *  supaya poin, animasi, relik, dan onDeath tetap diproses. */
  function apply(s, res) {
    if (res.error) return false;
    const events = res.events || [];
    const sides = ['player', 'enemy'];
    const has = (type, side, slot) =>
      events.some((e) => e.type === type && e.side === side && e.slot === slot);

    // catat monster yang ada SEBELUM hasil modul disalin
    const before = [];
    sides.forEach((side) => s.players[side].monsters.forEach((m, slot) => {
      if (m) before.push({ side, slot, m, uid: m.uid });
    }));

    sides.forEach((side) => sync(s.players[side], res.g.players[side]));

    // mati = ada event destroy, HP habis, atau hilang bukan karena bounce/evolve
    const dead = [];
    before.forEach(({ side, slot, m, uid }) => {
      const now = s.players[side].monsters.findIndex((x) => x?.uid === uid);
      if (has('destroy', side, slot)) dead.push({ side, slot, m });
      else if (now >= 0) {
        if (s.players[side].monsters[now].hp <= 0) dead.push({ side, slot: now, m });
      } else if (!has('bounce', side, slot) && !has('evolve', side, slot)) {
        dead.push({ side, slot, m });
      }
    });

    // kembalikan dulu ke slotnya, baru diproses destroyMonster
    dead.forEach(({ side, slot, m }) => { s.players[side].monsters[slot] = m; });
    events.filter((e) => e.type !== 'destroy').forEach((e) => emit(s, e));
    dead.forEach(({ side, slot }) => destroyMonster(s, side, slot));
    return true;
  }

  const react = (s, side, slot, element) => apply(s, applyElementHit(s, side, slot, element));

  const charge = (s, side, slot) => {
    if (s.players[side].monsters[slot]) apply(s, { g: gainCharge(s, side, slot) });
  };

  /** Serangan monster ke monster. Pengganti damageMonster di doAttack. */
  function strike(s, aSide, aSlot, dSide, dSlot, base, element, mult) {
    const target = s.players[dSide].monsters[dSlot];
    const hpBefore = target.hp;
    const targetUid = target.uid; 
    const attackerUid = s.players[aSide].monsters[aSlot].uid;
    const res = resolveStrike(s, aSide, aSlot, dSide, dSlot, base);
    const hit = res.events.find((e) => e.type === 'dmg' && e.side === dSide && e.slot === dSlot);
    if (hit) hit.mult = mult;
    apply(s, res);
    const killed = s.players[dSide].monsters[dSlot]?.uid !== targetUid;

    react(s, dSide, dSlot, element);
    charge(s, dSide, dSlot);
    if (s.players[aSide].monsters[aSlot]?.uid === attackerUid) charge(s, aSide, aSlot);

    return {
      dealt: res.dealt,
      killed,
      overflow: killed ? Math.max(0, base - hpBefore) : 0,
    };
  }

  /** Awal giliran: reset tukar posisi dan racun menggigit. */
  function onTurnStart(s, side) {
    s.players[side].swapped = false;
    liveSlots(s, side).forEach((slot) => {
      const m = s.players[side].monsters[slot];
      if (!m || !(m.venom > 0)) return;
      const events = [];
      const g = hurt(s, side, slot, Math.min(m.venom, 2) * 10, events); // racun maksimal 20
      apply(s, { g, events });
    });
  }

  /** Bungkam dikurangi di AKHIR giliran pemiliknya. */
  function onTurnEnd(s, side) {
    s.players[side].monsters.forEach((m) => {
      if (m && m.silence > 0) m.silence -= 1;
    });
  }

  /** Sihir berformat baru (punya `effect`). */
  function spell(s, side, cardId, target) {
    const res = resolveSpell(s, side, cardId, target, CARDS);
    // 'cast' sudah dikirim engine
    apply(s, { ...res, events: res.events.filter((e) => e.type !== 'cast') });
  }

  function checkUltimate(s, side, slot) {
    if (!actorReady(s, side, slot)) return { ok: false, reason: 'Monster belum bisa beraksi' };
    return canUltimate(s, side, slot);
  }

  /** Aksi SWAP {a,b}, EVOLVE {slot,uid}, ULTIMATE {slot}. */
  function doExtra(s, a) {
    if (a.type === 'SWAP') apply(s, swapSlots(s, a.side, a.a, a.b));
    else if (a.type === 'EVOLVE') apply(s, evolve(s, a.side, a.slot, a.uid));
    else if (a.type === 'ULTIMATE' && checkUltimate(s, a.side, a.slot).ok) {
      apply(s, useUltimate(s, a.side, a.slot));
    }
  }

  /** Aksi tambahan untuk AI. */
  function extraActions(s, side) {
    const acts = [];
    const p = s.players[side];
    BENCH.map((i) => [ACTIVE, i]).forEach(([a, b]) => {
      if (canSwap(s, side, a, b).ok) acts.push({ type: 'SWAP', side, a, b });
    });
    p.monsters.forEach((m, slot) => {
      if (!m) return;
      p.hand.forEach((c) => {
        if (canEvolve(s, side, slot, c.uid).ok) acts.push({ type: 'EVOLVE', side, slot, uid: c.uid });
      });
      if (checkUltimate(s, side, slot).ok) acts.push({ type: 'ULTIMATE', side, slot });
    });
    return acts;
  }

  return { react, strike, onTurnStart, onTurnEnd, spell, doExtra, extraActions, checkUltimate };
}