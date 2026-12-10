// Pemicu OTOMATIS pendant. engine.js memasukkan kejadian ke s.pQueue, lalu settle() menjalankannya.
import { PENDANT_MAP, procText } from '../data/pendants.js';
import { CARDS } from '../data/cards.js';
import { ACTIVE, BENCH } from './constants.js';
import { discardEnergy } from './energy.js';

const MAX_PER_TURN = 2;   // batas aktif per pemicu per giliran (cegah rantai tanpa akhir)
const BUFF_CAP = 60;      // total bonus ATK / DEF / HP dari pendant per monster
const DAMAGE_FROM_TURN = 3; // damage pendant baru aktif mulai giliran ke-3

export function createPendantProcs({ emit, log, damageMonster, damagePlayer, healPlayer, drawCards, fillPlan, handLimit }) {
  const opp = (side) => (side === 'player' ? 'enemy' : 'player');
  const rand = (a) => a[Math.floor(Math.random() * a.length)];

  const queue = (s, side, on, slot = null) => { (s.pQueue ||= []).push({ side, on, slot }); };

  // slot monster yang dituju
  function pick(s, side, to, src) {
    const m = s.players[side].monsters;
    const live = m.map((x, i) => (x ? i : -1)).filter((i) => i >= 0);
    if (!live.length) return [];
    if (to === 'all') return live;
    if (to === 'random') return [rand(live)];
    if (to === 'weakest') return [live.reduce((a, b) => (m[b].maxHp - m[b].hp > m[a].maxHp - m[a].hp ? b : a))];
    if (to === 'src') return src != null && m[src] ? [src] : [];
    return m[ACTIVE] ? [ACTIVE] : [];
  }

  // Jalankan 1 efek. true = benar-benar terjadi sesuatu (animasi hanya muncul kalau true).
  function run(s, side, pr, src) {
    const p = s.players[side];
    const foe = opp(side);
    const mons = p.monsters;
    let done = false;
    switch (pr.op) {
      case 'heal':
        pick(s, side, pr.to, src).forEach((slot) => {
          const m = mons[slot];
          const add = Math.min(pr.n, m.maxHp - m.hp);
          if (add > 0) { m.hp += add; emit(s, { type: 'heal', side, slot, value: add }); done = true; }
        });
        return done;
      case 'healLp':
        healPlayer(s, side, pr.n);
        return true;
      case 'dmg':
        if (s.turn < DAMAGE_FROM_TURN) return false;
        pick(s, foe, pr.to, null).forEach((slot) => {
          if (s.winner || !s.players[foe].monsters[slot]) return;
          damageMonster(s, foe, slot, pr.n, {});
          done = true;
        });
        return done;
      case 'dmgLp':
        if (s.turn < DAMAGE_FROM_TURN) return false;
        damagePlayer(s, foe, pr.n);
        return true;
      case 'atk':
      case 'def':
      case 'hp':
        pick(s, side, pr.to, src).forEach((slot) => {
          const m = mons[slot];
          const key = `pd_${pr.op}`;
          const add = Math.min(pr.n, BUFF_CAP - (m[key] || 0));
          if (add <= 0) return;
          m[key] = (m[key] || 0) + add;
          if (pr.op === 'atk') m.bAtk += add;
          else if (pr.op === 'def') m.bDef += add;
          else { m.maxHp += add; m.hp += add; }
          emit(s, { type: 'buff', side, slot, value: add });
          done = true;
        });
        return done;
      case 'shield':
        pick(s, side, pr.to, src).forEach((slot) => {
          if (mons[slot].shield) return;
          mons[slot].shield = true;
          emit(s, { type: 'shieldup', side, slot });
          done = true;
        });
        return done;
      case 'energy': {
        // utamakan monster pemicu / Active, lalu Bench; hanya yang skill-nya masih kurang energi
        const order = [pr.to === 'src' ? src : null, ACTIVE, ...BENCH].filter((i) => i != null);
        const slot = order.find((i) => mons[i] && fillPlan(mons[i], 'any').length);
        if (slot == null) return false;
        const plan = fillPlan(mons[slot], 'any').slice(0, pr.n);
        (mons[slot].energy ||= []).push(...plan);
        emit(s, { type: 'attach', side, slot, el: plan[0] });
        return true;
      }
      case 'pull': {
        const dst = mons[ACTIVE];
        if (!dst || !fillPlan(dst, 'any').length) return false;
        const need = fillPlan(dst, 'any');
        let left = pr.n;
        for (const i of BENCH) {
          const m = mons[i];
          // hanya ambil energi yang memang dibutuhkan Active
          while (m?.energy?.length && left > 0) {
            const k = m.energy.findIndex((el) => need.includes(el));
            if (k < 0) break;
            const [el] = m.energy.splice(k, 1);
            (dst.energy ||= []).push(el);
            need.splice(need.indexOf(el), 1);
            left -= 1;
            done = true;
          }
        }
        if (done) emit(s, { type: 'attach', side, slot: ACTIVE, el: dst.energy[dst.energy.length - 1] });
        return done;
      }
      case 'draw':
        if (!p.deck.length || p.hand.length >= handLimit(p)) return false;
        drawCards(s, side, pr.n);
        return true;
      case 'stun': {
        const m = s.players[foe].monsters[ACTIVE];
        if (!m || m.stun > 0) return false;
        m.stun = 1;
        emit(s, { type: 'stun', side: foe, slot: ACTIVE });
        return true;
      }
      case 'drain': {
        const m = s.players[foe].monsters[ACTIVE];
        if (!m?.energy?.length || !discardEnergy(m, 'any', pr.n)) return false;
        emit(s, { type: 'reaction', side: foe, slot: ACTIVE, name: `-${pr.n} Energy` });
        return true;
      }
      case 'autoSwap': {
        const a = mons[ACTIVE];
        if (!a || a.hp > a.maxHp * 0.35) return false;
        const b = BENCH.filter((i) => mons[i] && mons[i].hp > a.hp).sort((x, y) => mons[y].hp - mons[x].hp)[0];
        if (b == null) return false;
        [mons[ACTIVE], mons[b]] = [mons[b], mons[ACTIVE]];
        emit(s, { type: 'swap', side, a: ACTIVE, b });
        return true;
      }
      default:
        return false;
    }
  }

  // sisipkan event animasi SEBELUM efeknya
  function announce(s, side, id, text, at) {
    s.fx.splice(at, 0, { id: ++s.fxSeq, type: 'pendant', side, pendant: id, text });
    log(s, `Pendant ${PENDANT_MAP[id].name} aktif: ${text}.`, side);
  }

  function fire(s, ev) {
    const p = s.players[ev.side];
    for (const id of p.pendants || []) {
      (PENDANT_MAP[id]?.procs || []).forEach((pr, i) => {
        if (s.winner) return;
        const match = pr.on === ev.on || (pr.on === 'anyKo' && (ev.on === 'allyKo' || ev.on === 'foeKo'));
        if (!match) return;
        const key = `${id}:${i}`;
        const count = ((p.pCount ||= {})[key] || 0) + 1;
        p.pCount[key] = count;
        // 'turn' dihitung dari jumlah giliran milik sendiri
        const n = pr.on === 'turn' ? p.energyCount || 0 : count;
        if (n % (pr.every || 1) !== 0) return;
        const used = (p.pTurn ||= {})[key];
        const times = used?.turn === s.turn ? used.n : 0;
        if (times >= MAX_PER_TURN) return;
        const at = s.fx.length;
        if (!run(s, ev.side, pr, ev.slot)) return;
        p.pTurn[key] = { turn: s.turn, n: times + 1 };
        announce(s, ev.side, id, procText(pr), at);
      });
    }
  }

  function settle(s) {
    let guard = 0;
    while (s.pQueue?.length && !s.winner && guard++ < 60) fire(s, s.pQueue.shift());
    s.pQueue = [];
  }

  // untuk aturan pasif: tampilkan animasi pendant yang memiliki aturan tsb
  function passive(s, side, rule, text) {
    const id = s.players[side].pendants?.find((x) => PENDANT_MAP[x]?.rules[rule]);
    if (id) announce(s, side, id, text, s.fx.length);
  }

  return { queue, settle, passive };
}