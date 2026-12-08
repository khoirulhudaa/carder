// Ability tambahan Elementra + flip kartu + lempar koin.
// Modul ini tidak bergantung pada React.
import { CARDS } from '../data/cards.js';
import { ACTIVE, BENCH } from './constants.js';

// ---- angka yang bisa disetel ----
export const FLIP_MULT = { green: 2, yellow: 1, red: 0 }; // peluang tiap warna sama (1/3)
export const COIN_COUNT = 3;
export const SWEEP_BENCH_RATIO = 1; // 0.5 = bangku hanya kena setengah

export const ABILITIES = {
  flip: { name: 'Fate Flip', desc: 'Serangan Aktif: hijau ×2, kuning normal, merah gagal.' },
  moveEnergy: { name: 'Energy Shift', desc: '1x per giliran: pindahkan 1 energi antar monstermu.' },
  doubleEnergy: { name: 'Double Charge', desc: 'Selama di Aktif/Bangku, energi dari Zona Energi terpasang 2x lipat.' },
  sweep: { name: 'Wide Sweep', desc: 'Serangannya mengenai Aktif lawan dan semua Bangku lawan.' },
  benchSynergy: { name: 'Pack Power', desc: 'Damage serangan × jumlah monster Bangkumu yang seelemen (minimal ×1).' },
  coinBurst: { name: 'Coin Burst', desc: `Lempar ${COIN_COUNT} koin: damage × jumlah koin yang muncul aktif.` },
  sleep: { name: 'Lullaby', desc: '1x per giliran: Aktif lawan tidur dan tidak bisa menyerang 1 giliran.' },
};

const other = (side) => (side === 'player' ? 'enemy' : 'player');
const silenced = (m) => m.silence > 0;
export const abilityOf = (m) => (m && !silenced(m) ? CARDS[m.id].ability ?? null : null);
export const hasOnField = (s, side, key) => s.players[side].monsters.some((m) => abilityOf(m) === key);

// ---- Element Link: kartu damage tinggi diperkuat monster seelemen di Bench ----
export const LINK_RARITY = ['E', 'L']; // kartu Gold termasuk di sini
export const LINK_MULT = [1, 1, 1.25, 1.5]; // indeks = jumlah monster Bench seelemen

export function elementLink(s, side, slot) {
  const mons = s.players[side].monsters;
  const m = mons[slot];
  if (!m || silenced(m)) return 1;
  const d = CARDS[m.id];
  // netral tidak ikut; Pack Power sudah punya pengalinya sendiri
  if (d.element === 'netral' || !LINK_RARITY.includes(d.rarity) || d.ability === 'benchSynergy') return 1;
  const n = BENCH.filter((i) => i !== slot && mons[i] && CARDS[mons[i].id].element === d.element).length;
  return LINK_MULT[n] ?? 1;
}

// ---- pengali damage serangan biasa ----
// sim = true (dipakai AI): pakai nilai rata-rata supaya AI tidak "mengintip" hasil acak.
export function rollAttackMods(s, side, slot, { sim = false, random = Math.random } = {}) {
  const p = s.players[side];
  const m = p.monsters[slot];
  const own = abilityOf(m);
  const events = [];
  let mult = elementLink(s, side, slot);

  if (own === 'benchSynergy') {
    const el = CARDS[m.id].element;
    const n = BENCH.filter((i) => i !== slot && p.monsters[i] && CARDS[p.monsters[i].id].element === el).length;
    mult *= Math.max(1, n);
  }
  if (own === 'coinBurst') {
    if (sim) mult *= COIN_COUNT / 2;
    else {
      const results = Array.from({ length: COIN_COUNT }, () => random() < 0.5);
      const heads = results.filter(Boolean).length;
      mult *= heads;
      events.push({ type: 'coins', side, slot, results, value: heads });
    }
  }
  if (hasOnField(s, side, 'flip')) {
    if (sim) mult *= (FLIP_MULT.green + FLIP_MULT.yellow + FLIP_MULT.red) / 3;
    else {
      const color = ['green', 'yellow', 'red'][Math.min(2, Math.floor(random() * 3))];
      mult *= FLIP_MULT[color];
      events.push({ type: 'flip', side, slot, color });
    }
  }
  return { mult, sweep: own === 'sweep', events };
}

// ---- gandakan energi ----
export const attachAmount = (s, side) => (hasOnField(s, side, 'doubleEnergy') ? 2 : 1);

// ---- ability yang dipakai manual ----
export function canUseAbility(s, side, slot) {
  const no = (reason) => ({ ok: false, reason });
  if (s.winner || s.active !== side || s.promote) return no('Bukan giliranmu');
  const mons = s.players[side].monsters;
  const m = mons[slot];
  const key = abilityOf(m);
  if (key !== 'moveEnergy' && key !== 'sleep') return no('Tidak ada ability aktif');
  if (m.frozen || m.asleep) return no('Monster tidak bisa bergerak');
  if (m.abilityTurn === s.turn) return no('Ability sudah dipakai giliran ini');
  if (key === 'moveEnergy') {
    if (!mons.some((x) => x?.energy?.length)) return no('Tidak ada energi untuk dipindah');
    if (mons.filter(Boolean).length < 2) return no('Butuh 2 monster');
  } else {
    const t = s.players[other(side)].monsters[ACTIVE];
    if (!t) return no('Lawan tidak punya monster Aktif');
    if (t.asleep) return no('Target sudah tidur');
    if (t.sleepGuard) return no('Target baru bangun, belum bisa ditidurkan lagi');
  }
  return { ok: true, key };
}

// a = { type:'ABILITY', side, slot, from?, to? }
export function useAbility(s, a, { emit, log }) {
  const chk = canUseAbility(s, a.side, a.slot);
  if (!chk.ok) return false;
  const mons = s.players[a.side].monsters;
  const m = mons[a.slot];
  if (chk.key === 'moveEnergy') {
    const from = mons[a.from];
    const to = mons[a.to];
    if (!from?.energy?.length || !to || a.from === a.to) return false;
    const el = from.energy.pop();
    (to.energy ||= []).push(el);
    emit(s, { type: 'attach', side: a.side, slot: a.to, el });
    log(s, `Energi ${el} dipindah dari ${CARDS[from.id].name} ke ${CARDS[to.id].name}.`, a.side);
  } else {
    const foe = other(a.side);
    const t = s.players[foe].monsters[ACTIVE];
    t.asleep = true;
    emit(s, { type: 'sleep', side: foe, slot: ACTIVE });
    log(s, `${CARDS[t.id].name} tertidur!`, foe);
  }
  m.abilityTurn = s.turn;
  return true;
}

// panggil di akhir giliran `side`
export function wakeAtTurnEnd(s, side) {
  s.players[side].monsters.forEach((m) => {
    if (!m) return;
    m.sleepGuard = !!m.asleep;
    m.asleep = false;
  });
}

export function abilityActions(s, side) {
  const acts = [];
  const mons = s.players[side].monsters;
  mons.forEach((m, slot) => {
    const chk = m ? canUseAbility(s, side, slot) : { ok: false };
    // moveEnergy diatur terpisah lewat aiMoveEnergy agar AI tidak asal memindah
    if (chk.ok && chk.key === 'sleep') acts.push({ type: 'ABILITY', side, slot });
  });
  return acts;
}

// AI: tarik energi dari Bangku ke Aktif kalau Aktif masih kekurangan
export function aiMoveEnergy(s, side, canPayActive) {
  const mons = s.players[side].monsters;
  if (!mons[ACTIVE] || canPayActive(mons[ACTIVE])) return null;
  const slot = mons.findIndex((m, i) => m && canUseAbility(s, side, i).key === 'moveEnergy');
  const from = BENCH.find((i) => mons[i]?.energy?.length);
  return slot >= 0 && from != null ? { type: 'ABILITY', side, slot, from, to: ACTIVE } : null;
}