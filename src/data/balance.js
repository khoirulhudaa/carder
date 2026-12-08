import { TUNE } from './tune.js';
// src/data/balance.js — SATU-SATUNYA tempat mengatur angka balancing.
// Dipanggil paling akhir di cards.js:  applyBalance(ALL_CARDS, TOKENS);
//
// Aturan inti
//  - ATK dasar   : C 20-40 | R 40-60 | E 60-80 | L 80-100 | Gold 100
//  - Skill 1 target: C <=50 | R <=70 | E <=80 | L <=150 | Gold <=200
//  - Serangan area, efek masuk arena, sihir, relik: jauh lebih kecil
//  - Biaya energi mengikuti damage (serangan biasa memakai biaya yang sama)
//  - Skill >=100 membuang 1 energi, >=130 membuang 2, 200 membuang 3
//  - Tidak ada lagi "hancurkan langsung" monster lawan

// ---------- angka yang boleh diubah ----------
const ATK = { C: [20, 40], R: [40, 60], E: [60, 80], L: [80, 100], G: [100, 100] };
const DEF = { C: [0, 20], R: [10, 20], E: [20, 30], L: [20, 40], G: [30, 40] };
const HP = { C: [60, 90], R: [90, 110], E: [120, 150], L: [190, 240], G: [250, 280] };
const SKILL_MAX = { C: 50, R: 70, E: 80, L: 150, G: 200 };
const SKILL_BONUS = { C: 10, R: 10, E: 10, L: 50, G: 0 }; // damage skill = ATK + bonus
const AOE = { C: 10, R: 20, E: 20, L: 40, G: 60 };
const SPELL_HIT = { C: 30, R: 40, E: 60, L: 80 };
const SPELL_AOE = { C: 10, R: 10, E: 20, L: 30 };
const TRAP_HIT = { C: 30, R: 40, E: 60, L: 70 };
const RELIC = { C: [10, 10, 20], R: [10, 10, 30], E: [20, 20, 30], L: [20, 20, 40] }; // atk, def, hp
const FIELD = { C: 10, R: 10, E: 20, L: 20 };

// skill khusus kartu Gold: [target, efek, energi dibuang]
const d = (to, n) => ({ op: 'dmg', to, n });
const GOLD_SKILL = {
  api_ifrit: ['enemyMonster', [d('T', 200)], 3],
  api_surtr: [null, [d('allEnemy', 60), { op: 'burn', to: 'randEnemy', n: 20 }], 1],
  air_poseidon: [null, [d('allEnemy', 50), { op: 'stun', to: 'randEnemy' }], 1],
  air_tiamat: ['enemyMonster', [d('T', 150), { op: 'stun', to: 'T' }], 2],
  tnh_atlas: ['enemyMonster', [d('T', 170), d('allBench', 20)], 2],
  tnh_gaia: [null, [{ op: 'shield', to: 'allAlly' }, { op: 'buff', to: 'allAlly', def: 10 }], 1],
  agn_zephyros: ['enemyMonster', [d('T', 180), { op: 'draw', n: 1 }], 2],
  agn_aeolus: [null, [d('allEnemy', 60), { op: 'forceSwap' }], 1],
  ptr_zeus: ['enemyMonster', [d('T', 200), { op: 'drainEnergy', to: 'T', n: 1 }], 3],
  ptr_indra: [null, [{ op: 'volley', to: 'randEnemy', n: 40, times: 5 }], 1],
  alm_yggdrasil: ['enemyMonster', [d('T', 160), { op: 'token', id: 'tkn_sulur' }], 1],
  alm_cernunnos: ['enemyMonster', [d('T', 180), { op: 'buff', to: 'src', def: 10 }], 1],
  chy_helios: ['enemyMonster', [d('T', 200)], 3],
  chy_aurelia: ['enemyMonster', [d('T', 160), { op: 'buff', to: 'allAlly', atk: 10 }], 1],
  glp_hades: [null, [d('allEnemy', 60), { op: 'revive', max: 3 }], 1],
  glp_nyx: [null, [d('allEnemy', 50), { op: 'discard', n: 1 }], 1],
};

// bantuan untuk monster berdamage kecil yang belum punya kemampuan
const SUPPORT = {
  api: (c) => { c.onSummon = [{ op: 'burn', to: 'randEnemy', n: 10 }]; },
  air: (c) => { c.reduce = 10; },
  tanah: (c) => { c.reduce = 10; },
  angin: (c) => { c.onSummon = [{ op: 'draw', n: 1 }]; },
  petir: (c) => { c.onStart = [{ op: 'dmg', to: 'randEnemy', n: 10, benchOnly: true }]; },
  alam: (c) => { c.onDeath = [{ op: 'draw', n: 1 }]; },
  cahaya: (c) => { c.kw = [...new Set([...c.kw, 'shield'])]; },
  gelap: (c) => { c.onSummon = [{ op: 'drainEnergy', to: 'randEnemy', n: 1 }]; },
  netral: (c) => { c.onSummon = [{ op: 'draw', n: 1 }]; },
};

// ---------- pembantu ----------
const r10 = (n) => Math.round(n / 10) * 10;
const cap = (n, max) => (n ? Math.min(n, max) : n);
const tierOf = (c) => (c.skin === 'gold' ? 'G' : c.rarity);
const attackCost = (atk) => (atk <= 40 ? 1 : atk <= 60 ? 2 : atk <= 90 ? 3 : 4);
const damageCost = (n) => (n <= 50 ? 1 : n <= 70 ? 2 : n <= 100 ? 3 : 4);

// gabungkan draw ganda, maksimal `maxDraw`
function mergeDraw(list, maxDraw) {
  let total = 0;
  const rest = list.filter((e) => (e.op === 'draw' ? ((total += e.n), false) : true));
  return total ? [...rest, { op: 'draw', n: Math.min(total, maxDraw) }] : rest;
}

// petakan stat lama ke rentang baru, urutan kekuatan dalam satu tingkat tetap
function remap(monsters, key, table) {
  const old = {};
  monsters.forEach((c) => {
    const t = tierOf(c);
    const [lo, hi] = old[t] || [c[key], c[key]];
    old[t] = [Math.min(lo, c[key]), Math.max(hi, c[key])];
  });
  monsters.forEach((c) => {
    const t = tierOf(c);
    const [lo, hi] = old[t];
    const [min, max] = table[t];
    c[key] = r10(hi === lo ? (min + max) / 2 : min + ((c[key] - lo) / (hi - lo)) * (max - min));
  });
}

// ---------- efek pasif / saat dipanggil / saat mati ----------
function passive(list, when) {
  if (!list) return null;
  const out = list.flatMap((e) => {
    switch (e.op) {
      case 'dmg': {
        const max = e.to === 'randEnemy' ? (e.benchOnly ? 10 : 30) : e.to === 'foe' ? 20 : 10;
        return [{ ...e, n: Math.min(e.n, max) }];
      }
      case 'destroy': return [d('randEnemy', 30)];
      case 'bounce': return [{ op: 'drainEnergy', to: 'randEnemy', n: 1 }];
      case 'mana': return [{ op: 'draw', n: 1 }];
      case 'draw': return [{ ...e, n: 1 }];
      case 'burn': return [{ ...e, n: Math.min(e.n, 20), to: e.to === 'allEnemy' ? 'randEnemy' : e.to }];
      case 'stun': return [{ ...e, to: e.to === 'allEnemy' ? 'randEnemy' : e.to }];
      case 'discard': return [{ ...e, n: 1 }];
      case 'buff': return [{ ...e, atk: cap(e.atk, 10), def: cap(e.def, 10), hp: cap(e.hp, 20) }];
      // paksa mundur tiap giliran terlalu kuat: hanya sekali saat dipanggil
      case 'forceSwap': return when === 'start' ? [] : [e];
      default: return [{ ...e }];
    }
  });
  const merged = mergeDraw(out, 1).slice(0, 2);
  return merged.length ? merged : null;
}

// ---------- skill monster ----------
function balanceSkill(c) {
  const t = tierOf(c);
  const sk = c.skill;
  let fx;
  let target = sk.t;
  let discard = 0;
  let aoe = false;

  if (t === 'G' && GOLD_SKILL[c.id]) {
    [target, fx, discard] = GOLD_SKILL[c.id];
    fx = fx.slice(0, c.ability ? 1 : 2).map((e) => ({ ...e }));
    aoe = fx.some((e) => e.to === 'allEnemy' || e.op === 'volley');
  } else {
    const src = sk.fx;
    const base = Math.min(SKILL_MAX[t], c.atk + SKILL_BONUS[t]);
    const has = (op) => src.some((e) => e.op === op);
    // efek tambahan yang kuat dibayar dengan damage lebih kecil
    let hit = base;
    if (has('stun')) hit = base * 0.6;
    else if (has('drainEnergy') || has('bounce')) hit = base * 0.7;
    else if (src.length > 1 && !has('pullEnergy')) hit = base - 10;
    hit = Math.max(20, r10(hit));

    fx = src.map((e) => {
      switch (e.op) {
        case 'dmg':
          if (e.to === 'T' || e.to === 'randBench') return { ...e, n: hit };
          if (e.to === 'allEnemy') { aoe = true; return { ...e, n: AOE[t] }; }
          if (e.to === 'src') return { ...e, n: Math.min(e.n, 20) };
          return { ...e, n: Math.min(e.n, e.to === 'foe' ? 20 : 10) };
        case 'destroy': return d('T', hit);
        case 'volley': return { ...e, n: Math.max(10, Math.floor(base / e.times / 5) * 5) };
        case 'burn': return { ...e, n: Math.min(e.n, 20), to: e.to === 'allEnemy' ? 'randEnemy' : e.to };
        case 'stun': return { ...e, to: e.to === 'allEnemy' ? 'randEnemy' : e.to };
        case 'mana': return { op: 'draw', n: 1 };
        case 'draw': case 'discard': case 'drainEnergy': case 'gainEnergy': return { ...e, n: 1 };
        case 'buff': return { ...e, atk: cap(e.atk, 10), def: cap(e.def, 10), hp: cap(e.hp, 20) };
        case 'tbuff': return { ...e, atk: Math.min(e.atk, 30) };
        case 'heal': return { ...e, n: Math.min(e.n, 40) };
        default: return { ...e };
      }
    });
    fx = mergeDraw(fx, 1);
  }

  // ---------- biaya energi ----------
  const hits = fx.map((e) => {
    if (e.op === 'volley') return e.n * e.times;
    return e.op === 'dmg' && (e.to === 'T' || e.to === 'randBench') ? e.n : 0;
  });
  const biggest = Math.max(0, ...hits);
  let skillN = biggest ? damageCost(biggest) : { C: 1, R: 1, E: 2, L: 3, G: 4 }[t];
  if (aoe) skillN = Math.max(skillN, { C: 2, R: 2, E: 3, L: 3, G: 4 }[t]);
  if (fx.some((e) => ['stun', 'shield', 'bounce', 'revive'].includes(e.op))) skillN = Math.max(skillN, 2);
  const n = t === 'G' ? 4 : Math.max(skillN, attackCost(c.atk));

  if (t !== 'G' && biggest >= 100) discard = biggest >= 130 ? 2 : 1;
  const colored = c.element === 'netral' ? 0 : n >= 3 ? 2 : 1;
  const energy = [...Array(colored).fill(c.element), ...Array(n - colored).fill('any')];

  // target hanya diminta kalau memang ada efek yang memakainya
  if (fx.some((e) => e.to === 'T')) target = target || 'enemyMonster';
  else target = null;

  c.skill = { name: sk.name, cost: n, energy, t: target, fx };
  if (discard) c.skill.discard = { el: 'any', n: discard };
}

// ---------- sihir & jebakan ----------
function balanceSpell(c) {
  const r = c.rarity;
  const isTrap = c.type === 'trap';
  const hit = (isTrap ? TRAP_HIT : SPELL_HIT)[r];
  let fx = c.fx.map((e) => {
    switch (e.op) {
      case 'dmg':
        if (e.to === 'allEnemy') return { ...e, n: SPELL_AOE[r] };
        if (e.to === 'foe') return { ...e, n: Math.min(e.n, 20) };
        return { ...e, n: Math.min(e.n, hit) };
      case 'destroy':
        // mengorbankan monster sendiri (Shadow Offering) tetap berlaku
        if (c.target === 'allyMonster') return { ...e };
        return d(e.to, hit + 10);
      case 'mana': return { op: 'draw', n: 1 };
      case 'draw': return { ...e, n: Math.min(e.n, 2) };
      case 'discard': return { ...e, n: 1 };
      case 'burn': return { ...e, n: Math.min(e.n, 20) };
      case 'stun': return { ...e, to: e.to === 'allEnemy' ? 'randEnemy' : e.to };
      case 'heal': return { ...e, n: Math.min(e.n, e.to === 'allAlly' ? 40 : 60) };
      case 'buff': return { ...e, atk: cap(e.atk, 20), def: cap(e.def, 10), hp: cap(e.hp, 30) };
      case 'tbuff': return { ...e, atk: Math.min(e.atk, 30) };
      default: return { ...e };
    }
  });
  // "Boss's Orders": paksa tukar, bukan mengembalikan ke tangan
  if (c.id === 'trn_bos') { fx = [{ op: 'forceSwap' }]; c.target = null; }
  c.fx = mergeDraw(fx, 2);
}

// ---------- setelan per kartu (hasil simulasi, lihat tune.js) ----------
// level +1..+4 = diperkuat, -1..-4 = dilemahkan
const SKILL_CEIL = { C: 60, R: 80, E: 100, L: 150, G: 200 };
function applyTune(monsters) {
  monsters.forEach((c) => {
    const lv = TUNE[c.id];
    if (!lv) return;
    const t = tierOf(c);
    c.hp = Math.max(50, c.hp + lv * 10);
    if (Math.abs(lv) >= 2) c.atk = Math.min(t === 'G' ? 110 : 100, Math.max(20, c.atk + Math.trunc(lv / 2) * 10));
    if (!c.skill) return;
    c.skill = {
      ...c.skill,
      fx: c.skill.fx.map((e) => (e.op === 'dmg' && (e.to === 'T' || e.to === 'randBench')
        ? { ...e, n: Math.min(SKILL_CEIL[t], Math.max(20, e.n + Math.trunc(lv / 2) * 10)) } : e)),
    };
  });
}

// ---------- koreksi kartu pendukung yang menyimpang di simulasi ----------
const SUPPORT_FIX = {
  tr_arus: (c) => { c.fx = [{ op: 'negate' }, { op: 'drainEnergy', to: 'trig', n: 1 }]; },
  sp_gerhana: (c) => { c.fx = [d('T', 60), d('allEnemy', 20)]; },
  sp_inferno: (c) => { c.fx = c.fx.map((e) => (e.op === 'dmg' ? { ...e, n: 20 } : e)); },
  rl_trisula: (c) => { c.kw = c.kw.filter((k) => k !== 'shield'); },
  rl_mutiara: (c) => { c.kw = c.kw.filter((k) => k !== 'shield'); },
  sp_bangkit: (c) => { c.fx = [{ op: 'revive', max: 10 }, { op: 'draw', n: 1 }]; },
};

export function applyBalance(cards, tokens = {}) {
  const monsters = cards.filter((c) => c.type === 'monster');
  remap(monsters, 'atk', ATK);
  remap(monsters, 'def', DEF);
  remap(monsters, 'hp', HP);

  monsters.forEach((c) => {
    if (c.reduce) c.reduce = 10;
    const hadSwap = c.onStart?.some((e) => e.op === 'forceSwap');
    c.onSummon = passive(hadSwap ? [{ op: 'forceSwap' }, ...(c.onSummon || [])] : c.onSummon, 'summon');
    c.onStart = passive(c.onStart, 'start');
    c.onDeath = passive(c.onDeath, 'death');
    c.onAttack = passive(c.onAttack, 'attack');
    if (c.skill) balanceSkill(c);

    const helped = c.ability || c.reduce || c.ward || c.onSummon || c.onStart || c.onDeath || c.onAttack;
    if (!helped && c.atk <= 60) (SUPPORT[c.element] || SUPPORT.netral)(c);
  });

  applyTune(monsters);

  cards.forEach((c) => {
    if (c.type === 'spell' || c.type === 'trap') {
      if (c.fx) balanceSpell(c);
    } else if (c.type === 'relic') {
      const [atk, def, hp] = RELIC[c.rarity];
      c.atk = cap(c.atk, atk);
      c.def = cap(c.def, def);
      c.hp = cap(c.hp, hp);
    } else if (c.type === 'field') {
      const max = FIELD[c.rarity];
      if (c.aura) {
        c.aura = { ...c.aura, atk: cap(c.aura.atk, max), def: cap(c.aura.def, max) };
        const bonus = [c.aura.atk && `+${c.aura.atk} ATK`, c.aura.def && `+${c.aura.def} DEF`].filter(Boolean).join(', ');
        c.flavor = `Monster ${c.aura.el} ${bonus}.`;
      }
      c.onStart = passive(c.onStart, 'field');
    }
  });

  cards.forEach((c) => SUPPORT_FIX[c.id]?.(c));

  Object.values(tokens).forEach((c) => {
    c.atk = Math.min(c.atk, 30);
    c.def = Math.min(c.def, 10);
    c.hp = Math.min(c.hp, 50);
  });
}