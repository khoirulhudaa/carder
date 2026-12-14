// AI lawan: mensimulasikan tiap aksi 1 langkah ke depan dan memilih yang skornya terbaik.
import { CARDS } from '../data/cards.js';
import { reduce, legalActions, needsOpening, statsOf, opp, canAttachEnergy, MAX_TURN } from './engine.js';
import { skillCost, canPay } from './energy.js';
import { aiMoveEnergy } from './abilities.js';

const NOISE = { mudah: 24, normal: 8, sulit: 1 };

function boardValue(s, side) {
  const p = s.players[side];
  let v = 0;
  p.monsters.forEach((m, slot) => {
    if (!m) return;
    const st = statsOf(s, side, slot);
    v += st.atk + st.def * 0.35 + m.hp * 0.75;
    if (slot === 0) v += 12;
    if (m.shield || (m.pdShield || 0) >= s.turn) v += 22;
    if (st.kw.includes('taunt')) v += 10;
    if (st.kw.includes('lifesteal')) v += 12;
    if (st.kw.includes('pierce')) v += 12;
    if (m.burn > 0) v -= 16;
    if (m.stun > 0 || m.frozen) v -= 20;
    if (m.asleep) v -= 20;
    v += (m.energy?.length || 0) * 6; // energi yang menempel bernilai
    const d = CARDS[m.id];
    if (d.skill) v += canPay(m.energy, skillCost(d)) ? 14 : -10;
  });
  if (p.field) v += 22;
  v += p.traps.filter(Boolean).length * 34;
  return v;
}

export function evaluate(s, side) {
  if (s.winner) return s.winner === side ? 1e6 : -1e6;
  const me = s.players[side];
  const fo = s.players[opp(side)];
  // 8 giliran terakhir: LP jadi penentu kemenangan, jadi bobotnya dinaikkan
  const lpWeight = s.turn >= MAX_TURN - 8 ? 1.8 : 0.85;
  return (
    (me.lp - fo.lp) * lpWeight +
    ((me.prizes?.length || 0) - (fo.prizes?.length || 0)) * 120 +
    boardValue(s, side) -
    boardValue(s, opp(side)) +
    (me.hand.length - fo.hand.length) * 14
  );
}

// Pilih monster yang paling pantas menerima energi giliran ini.
function chooseAttachSlot(s, side) {
  const mons = s.players[side].monsters;
  const slots = mons.map((m, i) => (m ? i : -1)).filter((i) => i >= 0);
  if (!slots.length) return null;
  // 90 = tanpa skill, 80 = skill sudah bisa dipakai, selain itu = kekurangan energi (makin kecil makin prioritas)
  const missing = (i) => {
    const m = mons[i];
    const d = CARDS[m.id];
    if (!d.skill) return 90;
    const c = skillCost(d);
    return canPay(m.energy, c) ? 80 : c.length - m.energy.length;
  };
  slots.sort((x, y) => missing(x) - missing(y) || (x === 0 ? -1 : 0) - (y === 0 ? -1 : 0));
  return slots[0];
}

// Kartu pengintai tidak mengubah papan, jadi skornya diberi bonus agar AI mau memainkannya.
// Tidak berguna kalau efek yang sama sudah aktif giliran ini atau tidak ada yang bisa dilihat.
function peekBonus(s, side, a) {
  if (a.type !== 'PLAY') return 0;
  const card = s.players[side].hand.find((c) => c.uid === a.uid);
  const op = CARDS[card?.id]?.fx?.[0]?.op;
  const me = s.players[side];
  const foe = s.players[opp(side)];
  if (op === 'itemLuck') return !me.itemLuck && me.deck.length ? 30 : 0;
  if (op === 'hideBoon') return !me.hideBoon ? 30 : 0;
  if (op === 'hideBench') {
    const hasBench = me.monsters.some((m, i) => m && i > 0);
    return hasBench && (me.hideBench || 0) <= s.turn ? 30 : 0;
  }
  if (op === 'cleanseSight') {
    const hid = (p) => p.hideBoon || (p.hideBench || 0) > s.turn;
    return hid(foe) && !hid(me) ? 30 : 0;
  }
  if (op === 'peekHand') return me.peekHand !== s.turn && foe.hand.length ? 30 : 0;
  if (op === 'peekDeck') return me.peekDeck?.turn !== s.turn && foe.deck.length ? 30 : 0;
  return 0;
}

export function chooseAction(s, side, difficulty = 'normal') {
  const END = { type: 'END_TURN', side };

  // Boon: selama pemain belum memilih, AI tidak melakukan apa pun yang berarti
  if (s.boonOffer) return END;

  if (s.promote === side) {
    const opts = legalActions(s, side);
    const sc = (a) => { const m = s.players[side].monsters[a.slot]; return CARDS[m.id].atk + m.hp; };
    return opts.sort((x, y) => sc(y) - sc(x))[0];
  }

  // pasang energi giliran ini lebih dulu (1x per giliran)
  if (s.active === side && canAttachEnergy(s, side, null).ok) {
    const slot = chooseAttachSlot(s, side);
    if (slot != null) return { type: 'ATTACH', side, slot };
  }

  const move = s.active === side && aiMoveEnergy(s, side, (m) => canPay(m.energy, skillCost(CARDS[m.id])));
  if (move) return move;

  const acts = legalActions(s, side);
  const base = evaluate(s, side);
  const noise = NOISE[difficulty] ?? NOISE.normal;
  const lowLp = s.players[side].lp < 200;
  // monster pembuka gratis: kalau bisa dipasang, AI wajib memasangnya
  const opening = needsOpening(s, side);
  let best = null;
  let bestScore = -Infinity;

  for (const a of acts) {
    if (a.type === 'END_TURN') continue;
    const ns = reduce(s, a, { sim: true });
    let sc = evaluate(ns, side) - base;
    sc += (s.players[side].mana - ns.players[side].mana) * 2;
    if (a.type === 'PLAY' && a.pos) {
      const d = CARDS[s.players[side].hand.find((c) => c.uid === a.uid).id];
      if (a.pos === 'def') sc += d.def > d.atk || lowLp ? 10 : -5;
    }
    sc += peekBonus(s, side, a);
    sc += (Math.random() - 0.5) * noise;
    if (sc > bestScore) {
      bestScore = sc;
      best = a;
    }
  }
  if (!best || (!opening && bestScore < 3)) return END;
  if (!opening && difficulty === 'mudah' && Math.random() < 0.12) return END;
  return best;
}

// flip-feature