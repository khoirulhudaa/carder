// Engine duel Elementra — murni (tanpa React), state berupa objek biasa.
import { BOONS, boonMods, rollOffer } from '../data/boons.js';
import { CARDS } from '../data/cards.js';
import { elementMultiplier } from '../data/elements.js';
import { FLIP_MULT, SWEEP_BENCH_RATIO, abilityActions, attachAmount, elementLink, rollAttackMods, useAbility, wakeAtTurnEnd } from './abilities.js';
import { ACTIVE, BENCH, DECK_MAX, HAND_LIMIT, MONSTER_SLOTS, SLOTS, START_LP } from './constants.js';
import { canPay, deckEnergyTypes, discardEnergy, drawEnergy, pickEnergy, retreatCost, skillCost } from './energy.js';
import { createMechanics, extraFields, filterAttackTargets } from './integrasi.js';
import { PENDANT_MAP } from '../data/pendants.js';
import { MAX_PENDANTS, discountRetreat, pendantMods, randomPendants } from './pendant.js';
import { createPendantProcs } from './pendantProcs.js';

const OPENING_HAND = 6; // kartu awal tiap pemain
export const MAX_TURN = 40;
export const KO_TO_WIN = 4; // mengalahkan 4 monster lawan = menang
export const MAX_BOONS = 3; // maksimal Boon yang bisa dipilih tiap pemain
const BOON_AT_START = false;
const ITEM_LUCK_CHANCE = 0.9; // peluang menarik kartu non-monster
// kartu yang selalu ikut di deck lawan (kosongkan [] kalau tidak mau)
const FOE_EXTRA_CARDS = ['trn_peramal', 'trn_kartografer'];
// 5 kartu baru dimasukkan ke deck pemain untuk dicoba (kosongkan kalau sudah selesai)
const PLAYER_EXTRA_CARDS = ['trn_logistik', 'trn_arsip', 'trn_kurir', 'trn_kronos', 'trn_arloji', 'trn_gema'];

export const opp = (side) => (side === 'player' ? 'enemy' : 'player');
const round10 = (n) => Math.round(n / 10) * 10;
const nid = (s) => ++s.seq;
const rand = (n) => Math.floor(Math.random() * n);

function emit(s, e) {
  s.fx.push({ id: ++s.fxSeq, ...e });
}
function log(s, text, side) {
  s.log.push({ id: ++s.logSeq, text, side });
  if (s.log.length > 150) s.log.shift();
}
function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = rand(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
const freeSlot = (arr) => arr.findIndex((x) => !x);
// batas tangan + bonus pendant
export const handLimit = (p) => HAND_LIMIT + pendantMods(p).handBonus;
export const isBoonHidden = (s, side) => !!s.players[side].hideBoon;
export const isBenchHidden = (s, side) => (s.players[side].hideBench || 0) > s.turn;

// ---------- Kemampuan pendant baru (dibaca langsung dari rules di pendants.js) ----------
const pdWith = (p, key) => (p.pendants || [])
  .map((id) => ({ id, v: PENDANT_MAP[id]?.rules?.[key] }))
  .filter((x) => x.v);
export const maxBoons = (p) => MAX_BOONS + pdWith(p, 'boonSlot').reduce((n, x) => n + x.v, 0);
// kebal serangan: berlaku saat nomor giliran sama dengan immuneTurn
export const isImmune = (s, side) => (s.players[side].immuneTurn || 0) === s.turn;
const HARMFUL_OPS = new Set(['dmg', 'volley', 'destroy', 'stun', 'burn', 'bounce', 'drainEnergy']);
const pdFire = (s, side, id, text) => emit(s, { type: 'pendant', side, pendant: id, text });

// Barrier pendant: kebal semua damage & efek merugikan selama nomor giliran <= pdShield
export const isShielded = (s, side, slot) => (s.players[side]?.monsters[slot]?.pdShield || 0) >= s.turn;

// Guardian Sigil: Active di bawah ambang HP -> barrier sampai akhir giliran lawan berikutnya (sekali per monster)
function guardCheck(s, side, slot) {
  if (slot !== ACTIVE) return;
  const p = s.players[side];
  const m = p.monsters[slot];
  const pd = pdWith(p, 'guardShield')[0];
  if (!m || !pd || m.guardUsed || isShielded(s, side, slot)) return;
  const line = CARDS[m.id].hp > 120 ? 100 : 50; // base HP di atas 120 -> ambang 100; selain itu -> 50
  if (m.hp >= line) return;
  m.guardUsed = true;
  m.pdShield = s.active === side ? s.turn + 1 : s.turn + 2;
  pdFire(s, side, pd.id, 'Barrier!');
  emit(s, { type: 'shieldup', side, slot });
  log(s, `Barrier melindungi ${CARDS[m.id].name}!`, side);
}

function grantImmunity(s, side, id, why) {
  const p = s.players[side];
  // giliran lawan berikutnya: +1 kalau sekarang giliranmu, +2 kalau sekarang giliran lawan
  const next = s.active === side ? s.turn + 1 : s.turn + 2;
  p.immuneTurn = Math.max(p.immuneTurn || 0, next);
  pdFire(s, side, id, 'Immune!');
  log(s, `${why}: semua monster ${s.names[side]} kebal serangan di giliran lawan berikutnya.`, side);
}

function pendantOnKo(s, side, slot) {
  const p = s.players[side];
  if (slot === ACTIVE) {
    pdWith(p, 'ironActive').forEach(({ id }) => grantImmunity(s, side, id, 'Active gugur'));
  } else if (!BENCH.some((i) => p.monsters[i])) {
    pdWith(p, 'ironBench').forEach(({ id }) => grantImmunity(s, side, id, 'Bench habis'));
  }
}

function pendantTurnStart(s, side) {
  if (s.simNoTraps) return;
  const p = s.players[side];
  const foe = s.players[opp(side)];
  const every = (v) => p.energyCount % v === 0; // energyCount = jumlah giliran milik sendiri

  pdWith(p, 'stealHand').forEach(({ id, v }) => {
    if (!every(v) || !foe.hand.length || p.hand.length >= handLimit(p)) return;
    const [c] = foe.hand.splice(rand(foe.hand.length), 1);
    p.hand.push(c);
    emit(s, { type: 'draw', side });
    pdFire(s, side, id, 'Card stolen');
    log(s, `${s.names[side]} mencuri ${CARDS[c.id].name} dari tangan lawan.`, side);
  });
  pdWith(p, 'stealDeck').forEach(({ id, v }) => {
    if (!every(v) || !foe.deck.length || p.hand.length >= handLimit(p)) return;
    const [c] = foe.deck.splice(rand(foe.deck.length), 1);
    p.hand.push(c);
    emit(s, { type: 'draw', side });
    pdFire(s, side, id, 'Deck raided');
    log(s, `${s.names[side]} mengambil 1 kartu dari deck lawan.`, side);
  });
  pdWith(p, 'tollGate').forEach(({ id, v }) => {
    if (!every(v) || !foe.hand.length) return;
    const [c] = foe.hand.splice(rand(foe.hand.length), 1);
    foe.grave.push(c);
    pdFire(s, side, id, 'Discard!');
    log(s, `${CARDS[c.id].name} dibuang dari tangan lawan.`, opp(side));
  });
  pdWith(p, 'energyThief').forEach(({ id, v }) => {
    const src = foe.monsters[ACTIVE];
    const dst = p.monsters[ACTIVE];
    if (!src?.energy?.length || !dst) return;
    for (let i = 0; i < v && src.energy.length; i++) (dst.energy ||= []).push(src.energy.pop());
    pdFire(s, side, id, 'Energy stolen');
    emit(s, { type: 'attach', side, slot: ACTIVE, el: dst.energy[dst.energy.length - 1] });
    log(s, `${CARDS[dst.id].name} mencuri energi dari Active lawan.`, side);
  });
}

// ---------- Kartu energi bonus ----------
const BONUS_BASE_CHANCE = 0.4;   // normal: 30% tiap awal giliran
const BONUS_TRAIL_CHANCE = 0.8;  // tertinggal >= 2 poin: 60%
const BONUS_TRAIL_GAP = 2;
const BONUS_MAX_PER_DUEL = 2;

// energi yang akan ditambahkan ke monster m oleh kartu energyFill = el ([] = tidak berguna)
export function fillPlan(m, el) {
  if (!m) return [];
  const d = CARDS[m.id];
  if (!d.skill) return [];
  const cost = skillCost(d);
  const have = m.energy || [];
  if (canPay(have, cost)) return [];
  const colored = [...new Set(cost.filter((x) => x !== 'any'))];
  const cnt = (arr, t) => arr.filter((x) => x === t).length;
  if (el === 'any') {
    const bag = [...have];
    const plan = [];
    for (let g = 0; g < cost.length && !canPay(bag, cost); g++) {
      const t = colored.find((c) => cnt(bag, c) < cnt(cost, c)) || 'netral';
      bag.push(t);
      plan.push(t);
    }
    return canPay(bag, cost) ? plan : [];
  }
  if (el === 'netral') {
    const matched = colored.reduce((n, t) => n + Math.min(cnt(have, t), cnt(cost, t)), 0);
    const anyNeed = cost.length - cost.filter((x) => x !== 'any').length;
    const add = anyNeed - (have.length - matched);
    return add > 0 ? Array(add).fill('netral') : [];
  }
  const add = cnt(cost, el) - cnt(have, el);
  return add > 0 ? Array(add).fill(el) : [];
}

function applyFill(s, side, slot, el) {
  const m = s.players[side].monsters[slot];
  const plan = fillPlan(m, el);
  if (!plan.length) return;
  (m.energy ||= []).push(...plan);
  emit(s, { type: 'attach', side, slot, el: plan[0] });
  log(s, `${CARDS[m.id].name} mendapat ${plan.length} energi.`, side);
}

// kartu energi muncul acak di tangan (bukan dari deck); lebih sering kalau tertinggal >= 2 poin
function maybeBonusCard(s, side) {
  if (s.simNoTraps) return;
  const p = s.players[side];
  const pm = pendantMods(p);
  if ((p.bonusCount || 0) >= BONUS_MAX_PER_DUEL + pm.bonusMax) return;
  if (p.hand.length >= handLimit(p)) return;
  const gap = (s.players[opp(side)].prizes?.length || 0) - (p.prizes?.length || 0);
  const chance = Math.min(1, (gap >= BONUS_TRAIL_GAP ? BONUS_TRAIL_CHANCE : BONUS_BASE_CHANCE) + pm.bonusChance);
  if (Math.random() >= chance) return;
  const mons = p.monsters.filter(Boolean);
  const pool = Object.values(CARDS).filter((c) => c.bonus && mons.some((m) => fillPlan(m, c.energyFill).length));
  if (!pool.length) return;
  const c = pool[rand(pool.length)];
  p.hand.push({ uid: nid(s), id: c.id });
  p.bonusCount = (p.bonusCount || 0) + 1;
  emit(s, { type: 'draw', side });
  pendant.queue(s, side, 'draw');
  log(s, `Kartu energi ${c.name} muncul di tangan.`, side);
}

const dominantEnergy = (p) =>
  (Array.isArray(p.energyTypes?.[0]) ? p.energyTypes[0][0] : pickEnergy(p.energyTypes, rand));

// Pastikan tangan awal punya minimal 1 monster yang bisa dipasang; sisanya tetap acak.
// Kalau belum ada, 1 kartu acak di tangan ditukar dengan 1 monster acak dari deck.
function ensureOpeningMonster(p) {
  const basic = (c) => CARDS[c.id].type === 'monster' && !CARDS[c.id].evolvesFrom;
  if (p.hand.some(basic)) return;
  const spots = p.deck.map((c, i) => (basic(c) ? i : -1)).filter((i) => i >= 0);
  if (!spots.length) return; // deck tanpa monster
  const d = spots[rand(spots.length)];
  const h = rand(p.hand.length);
  [p.hand[h], p.deck[d]] = [p.deck[d], p.hand[h]];
}

// ---------------------------------------------------------------------
//  Pembuatan permainan
// ---------------------------------------------------------------------
export function createGame({
  playerDeck, enemyDeck, playerName = 'Kamu', enemyName = 'Lawan',
  playerAvatar = '🧙', enemyAvatar = '👹', first,
  playerPendants = [], enemyPendants = [],
  pvp = false,
}) {
  // lawan komputer selalu punya pendant; di PvP pakai persis pilihan pemain
  const foePendants = pvp || enemyPendants.length ? enemyPendants : randomPendants(MAX_PENDANTS);
  const s = {
    seq: 0, fxSeq: 0, logSeq: 0, turn: 0, active: null, winner: null, reason: null,
    fx: [], log: [], simNoTraps: false,
    pvp,
    // --- sistem Boon ---
    boonOffer: null, // tawaran yang sedang menunggu pilihan pemain
    boonQueue: [], // antrean sisi yang Active-nya mati
    boonSeq: 0,
    names: { player: playerName, enemy: enemyName },
    avatars: { player: playerAvatar, enemy: enemyAvatar },
    players: {},
  };
  const mk = (ids, pendants = []) => ({
    // --- pendant: maksimal 4, aktif otomatis sepanjang duel ---
    pendants: pendants.filter((id) => PENDANT_MAP[id]).slice(0, MAX_PENDANTS),
    revivesUsed: 0, pCount: {}, pTurn: {},
    lp: START_LP, mana: 0, maxMana: 0,
    deck: shuffle(ids.map((id) => ({ uid: nid(s), id }))),
    hand: [], grave: [],
    monsters: Array(MONSTER_SLOTS).fill(null),
    traps: Array(SLOTS).fill(null),
    field: null,
    opened: false, // sudah memasang monster pembuka?
    // --- sistem energi ---
    energyTypes: deckEnergyTypes(ids), // tipe energi yang mungkin muncul
    energyNext: null, // energi giliran ini (belum dipasang)
    attached: false,
    energyBag: [],
    energyUpcoming: null, // energi giliran berikutnya (preview, yang benar-benar akan dipakai)
    energyCount: 0,
    hideBoon: false,   // Boon disembunyikan dari lawan
    hideBench: 0, 
    // --- sistem Boon ---
    boons: [], // Blessing milik sisi ini
    curses: [], // Curse yang menimpa sisi ini (dipilih lawan)'
    prizes: [], // id kartu lawan yang sudah dikalahkan sisi ini
    picks: [], // Boon yang DIPILIH sisi ini (Blessing maupun Curse)
  });
  // deck selalu maksimal DECK_MAX, termasuk kartu tambahan
  const withExtra = (ids, extraIds) => {
    const add = extraIds.filter((id) => CARDS[id] && !ids.includes(id));
    return [...ids.slice(0, DECK_MAX - add.length), ...add];
  };
  s.players.player = mk(pvp ? playerDeck : withExtra(playerDeck, PLAYER_EXTRA_CARDS), playerPendants);
  s.players.enemy = mk(pvp ? enemyDeck : withExtra(enemyDeck, FOE_EXTRA_CARDS), foePendants);

  const starter = first || (Math.random() < 0.5 ? 'player' : 'enemy');
  s.first = starter;
  // tangan awal: + openingDraw milik sendiri, - foeOpeningMinus milik lawan
  const openN = (sd) => Math.max(3, OPENING_HAND + pendantMods(s.players[sd]).openingDraw - pendantMods(s.players[opp(sd)]).foeOpeningMinus);
  drawCards(s, starter, openN(starter));
  drawCards(s, opp(starter), openN(opp(starter)));
  ensureOpeningMonster(s.players.player);
  ensureOpeningMonster(s.players.enemy);
  log(s, `Undian: ${s.names[starter]} mendapat giliran pertama.`, starter);
  ['player', 'enemy'].forEach((sd) => { s.players[sd].energyUpcoming = dominantEnergy(s.players[sd]); });
  startTurn(s, starter);
  s.fx = [];
  s.pQueue = []; // tangan awal tidak memicu pendant
  saveSnapshot(s);
  if (BOON_AT_START) {
    s.boonSeq = 1;
    s.boonOffer = { seq: 1, reason: 'Duel start', options: rollOffer([], []) };
  }
  return s;
}

// ---------------------------------------------------------------------
//  Statistik efektif
// ---------------------------------------------------------------------
export function statsOf(s, side, slot) {
  const p = s.players[side];
  const m = p.monsters[slot];
  const d = CARDS[m.id];
  let atk = d.atk + m.bAtk + m.tAtk;
  let def = d.def + m.bDef;
  const kw = new Set(m.silence > 0 ? [] : d.kw);
  for (const rid of m.equips) {
    const r = CARDS[rid];
    atk += r.atk || 0;
    def += r.def || 0;
    if (!(m.silence > 0)) (r.kw || []).forEach((k) => kw.add(k));
  }
  if (p.field) {
    const a = CARDS[p.field.id].aura;
    if (a && a.el === d.element) {
      atk += a.atk || 0;
      def += a.def || 0;
    }
  }
  // Boon: Blessing milik sisi ini + Curse yang menimpanya (berlaku ke semua monster)
  const bm = boonMods(p);
  atk += bm.atk;
  def += bm.def;
  return { atk: Math.max(0, atk), def: Math.max(0, def), kw: [...kw], element: d.element };
}

// ---------------------------------------------------------------------
//  Dasar-dasar
// ---------------------------------------------------------------------
function setWinner(s, w, reason) {
  if (s.winner) return;
  s.winner = w;
  s.reason = reason;
  log(s, `${s.names[w]} memenangkan duel! (${reason})`, w);
}

// Batas giliran: LP tertinggi menang. Kalau seri, total HP monster. Kalau masih seri,
// yang jalan kedua menang (kompensasi karena giliran pertama tidak menarik kartu).
function endByTurnLimit(s) {
  const lp = (x) => s.players[x].lp;
  const hp = (x) => s.players[x].monsters.reduce((t, m) => t + (m ? m.hp : 0), 0);
  let w;
  if (lp('player') !== lp('enemy')) w = lp('player') > lp('enemy') ? 'player' : 'enemy';
  else if (hp('player') !== hp('enemy')) w = hp('player') > hp('enemy') ? 'player' : 'enemy';
  else w = opp(s.first);
  setWinner(s, w, `Batas ${MAX_TURN} giliran`);
}

// Flip HANYA terjadi kalau minimal satu efek dmg benar-benar punya target.
function flipFx(s, side, list, ctx) {
  if (s.simNoTraps) return list;
  const hasHit = list.some((e) => e.op === 'dmg' && resolveTargets(s, ctx, e.to)
    .some((t) => t.player || s.players[t.side].monsters[t.slot]));
  if (!hasHit) return list;
  const colors = Object.keys(FLIP_MULT);
  const color = colors[rand(colors.length)];
  const mult = FLIP_MULT[color];
  emit(s, { type: 'flip', side, color });
  log(s, `Flip kartu: ${color} (×${mult}).`, side);
  return list.map((e) => (e.op === 'dmg' ? { ...e, n: round10(e.n * mult) } : e));
}

// Kalah kalau sudah pernah memasang monster pembuka tapi sekarang tidak punya monster
// sama sekali (Active kosong DAN Bench kosong). Kalau Bench masih ada, belum kalah.
function checkNoMonsters(s) {
  if (s.winner) return;
  const empty = (side) => {
    const p = s.players[side];
    return p.opened && !p.monsters.some(Boolean);
  };
  const pe = empty('player');
  const ee = empty('enemy');
  if (pe && ee) {
    // keduanya habis bersamaan: LP tertinggi menang, seri -> yang sedang giliran kalah
    const [pl, en] = [s.players.player.lp, s.players.enemy.lp];
    setWinner(s, pl !== en ? (pl > en ? 'player' : 'enemy') : opp(s.active), 'Semua monster habis');
  } else if (pe) setWinner(s, 'enemy', 'Tidak punya monster');
  else if (ee) setWinner(s, 'player', 'Tidak punya monster');
}

// Efek "itemLuck": atur kartu teratas deck supaya 90% non-monster
function applyItemLuck(s, p) {
  if (!p.itemLuck || !p.deck.length) return;
  const wantItem = Math.random() < ITEM_LUCK_CHANCE;
  const pool = p.deck
    .map((c, i) => ((CARDS[c.id].type !== 'monster') === wantItem ? i : -1))
    .filter((i) => i >= 0);
  if (!pool.length) return; // jenis itu sudah habis: ambil kartu teratas biasa
  const [c] = p.deck.splice(pool[rand(pool.length)], 1);
  p.deck.push(c);
}

// ---------- Mesin waktu ----------
// simpan keadaan di awal giliran; cukup 2 giliran terakhir
function saveSnapshot(s) {
  const { history = [], ...rest } = s;
  s.history = [...history.slice(-1), { turn: s.turn, snap: structuredClone({ ...rest, fx: [] }) }];
}

const pastTurn = (s) => (s.history || []).find((h) => h.turn === s.turn - 1);

// giliran mundur untuk kedua pihak, tapi hanya sisi `side` yang dipulihkan
function rewindOwnSide(s, past, side) {
  const back = structuredClone(s);
  back.players[side] = structuredClone(past.snap.players[side]);
  back.turn = past.turn;
  back.active = past.snap.active;
  back.winner = null;
  // lawan tidak boleh menyerang, memasang energi, atau bertukar untuk kedua kalinya
  const foe = back.players[opp(side)];
  foe.attached = true;
  foe.swapped = true;
  foe.monsters.forEach((m) => { if (m) m.acted = true; });
  return back;
}

// kembalikan duel ke awal giliran sebelumnya
function rewindState(s, { side, selfOnly }, uid) {
  const past = pastTurn(s);
  const back = selfOnly ? rewindOwnSide(s, past, side) : structuredClone(past.snap);
  // kartu waktu yang sudah dipakai tidak boleh ikut kembali
  back.spent = [...(s.spent || []), { side, uid }];
  back.spent.forEach((x) => {
    const p = back.players[x.side];
    const card = [...p.hand, ...p.deck].find((c) => c.uid === x.uid);
    if (!card) return;
    p.hand = p.hand.filter((c) => c.uid !== x.uid);
    p.deck = p.deck.filter((c) => c.uid !== x.uid);
    p.grave.push(card);
  });
  back.history = [];
  if (!selfOnly) back.history.push({ turn: past.turn, snap: past.snap });
  back.fxSeq = s.fxSeq; // id animasi & log tetap naik terus
  back.logSeq = s.logSeq;
  back.fx = [];
  delete back.rewind;
  if (selfOnly) saveSnapshot(back); // keadaan campuran ini jadi awal giliran yang baru
  emit(back, { type: 'rewind', side, from: s.turn, to: past.turn });
  log(back, `${back.names[side]} memutar waktu ke awal giliran ${past.turn}.`, side);
  return back;
}

function drawCards(s, side, n) {
  const p = s.players[side];
  let got = 0;
  for (let i = 0; i < n; i++) {
    if (p.deck.length === 0) {
      break; // deck habis: tidak menarik, tidak kalah
    }
    applyItemLuck(s, p);
    const c = p.deck.pop();
    if (p.hand.length < handLimit(p)) {
      p.hand.push(c);
      got += 1;
      emit(s, { type: 'draw', side });
    } else {
      p.grave.push(c);
      log(s, `Tangan penuh — ${CARDS[c.id].name} terbuang.`, side);
    }
  }
  if (got) pendant.queue(s, side, 'draw');
}

function damagePlayer(s, side, n) {
  if (n <= 0 || s.winner) return;
  const p = s.players[side];
  p.lp = Math.max(0, p.lp - n);
  emit(s, { type: 'lpdmg', side, value: n });
  const lb = !p.lastBreathUsed && pdWith(p, 'lastBreath')[0];
  if (p.lp <= 0 && lb) {
    p.lastBreathUsed = true;
    p.lp = Math.ceil(START_LP * 0.25);
    pdFire(s, side, lb.id, 'Last Breath!');
    log(s, `${s.names[side]} bertahan hidup dengan ${p.lp} LP!`, side);
  }
  if (p.lp <= 0) setWinner(s, opp(side), 'LP habis');
}

function healPlayer(s, side, n) {
  if (n <= 0) return;
  s.players[side].lp += n;
  emit(s, { type: 'lpheal', side, value: n });
}

function makeInst(s, id, pos = 'atk') {
  const d = CARDS[id];
  return {
    uid: nid(s), id, pos, hp: d.hp, maxHp: d.hp,
    bAtk: 0, bDef: 0, tAtk: 0, equips: [],
    energy: [], // energi yang menempel (array tipe, mis. ['api', 'api', 'petir'])
    shield: d.kw.includes('shield'),
    stun: 0, frozen: false, burn: 0, burnDmg: 0,
    sick: !d.kw.includes('haste') && !d.kw.includes('sergap'), acted: false,
    ...extraFields(s.turn),
  };
}

function destroyMonster(s, side, slot) {
  const p = s.players[side];
  const m = p.monsters[slot];
  if (!m) return;
  const d = CARDS[m.id];
  // Pendant: monster pertama yang KO kembali ke Bench dengan separuh HP
  if (!d.token && d.type === 'monster' && (p.revivesUsed || 0) < pendantMods(p).reviveOnce) {
    const dst = slot !== ACTIVE ? slot : BENCH.find((i) => !p.monsters[i]);
    if (dst != null) {
      p.revivesUsed = (p.revivesUsed || 0) + 1;
      if (dst !== slot) { p.monsters[slot] = null; p.monsters[dst] = m; }
      m.hp = Math.max(1, Math.ceil(m.maxHp / 2));
      Object.assign(m, { burn: 0, burnDmg: 0, stun: 0, frozen: false, silence: 0, venom: 0 });
      pendant.passive(s, side, 'reviveOnce', `${d.name} revived`);
      emit(s, { type: 'heal', side, slot: dst, value: m.hp });
      log(s, `${d.name} bangkit kembali berkat Pendant!`, side);
      return;
    }
  }
  p.monsters[slot] = null;
  // Boon: monster (bukan token) mati di slot mana pun -> antre pilihan boon
  if (!d.token) (s.boonQueue ||= []).push(side);
  if (!d.token) pendantOnKo(s, side, slot);
  m.equips.forEach((r) => p.grave.push({ uid: nid(s), id: r }));
  emit(s, { type: 'destroy', side, slot, icon: d.icon });
  log(s, `${d.name} hancur.`, side);
  if (!d.token) {
    pendant.queue(s, side, 'allyKo');
    pendant.queue(s, opp(side), 'foeKo');
  }
  // poin: lawan mendapat 1 slot hadiah (token tidak dihitung)
  if (d.type === 'monster' && d.hp > 0 && !d.token) {
    const scorer = opp(side);
    const sp = s.players[scorer];
    (sp.prizes ||= []).push(m.id);
    emit(s, { type: 'ko', side, slot, id: m.id, scorer, index: sp.prizes.length - 1 });
    if (sp.prizes.length >= KO_TO_WIN) setWinner(s, scorer, `Mengalahkan ${KO_TO_WIN} kartu`);
  }
  if (d.onDeath) runFx(s, { side, src: null, element: d.element }, d.onDeath);
}

function damageMonster(s, side, slot, amount, o = {}) {
  const p = s.players[side];
  const m = p.monsters[slot];
  const res = { dealt: 0, killed: false, overflow: 0 };
  if (!m || amount <= 0) return res;
  const d = CARDS[m.id];
  if ((m.pdShield || 0) >= s.turn) {
    emit(s, { type: 'dmg', side, slot, value: 0, mult: 1 });
    log(s, `Barrier ${d.name} menahan semua damage!`, side);
    return res;
  }
  if (m.shield) {
    m.shield = false;
    emit(s, { type: 'shield', side, slot });
    log(s, `Perisai ${d.name} menahan serangan!`, side);
    return res;
  }
  let dmg = amount;
  let mult = 1;
  if (o.element) {
    mult = elementMultiplier(o.element, d.element);
    dmg = round10(dmg * mult);
  }
  const before = m.hp;
  m.hp -= dmg;
  emit(s, { type: 'dmg', side, slot, value: dmg, mult });
  res.dealt = Math.min(dmg, before);
  res.overflow = Math.max(0, dmg - before);
  if (m.hp <= 0 && d.kw.includes('bangkit') && !m.revived && !(m.silence > 0)) {
    m.revived = true;
    m.hp = Math.ceil(m.maxHp / 2);
    emit(s, { type: 'heal', side, slot, value: m.hp });
  } else if (m.hp <= 0) {
    res.killed = true;
    destroyMonster(s, side, slot);
  } else {
    guardCheck(s, side, slot);
  }
  return res;
}

// ---------------------------------------------------------------------
//  Penyelesaian efek
// ---------------------------------------------------------------------
function resolveTargets(s, ctx, to) {
  const me = ctx.side;
  const foe = opp(me);
  const all = (side) => s.players[side].monsters.map((m, slot) => (m ? { side, slot } : null)).filter(Boolean);
  switch (to) {
    case 'T': return ctx.T ? [ctx.T] : [];
    case 'src': return ctx.src != null && s.players[me].monsters[ctx.src] ? [{ side: me, slot: ctx.src }] : [];
    case 'trig': return ctx.trig ? [ctx.trig] : [];
    case 'allEnemy': return all(foe);
    case 'allAlly': return all(me);
    case 'randBench': {
      const a = all(foe).filter((t) => t.slot !== ACTIVE);
      return a.length ? [a[rand(a.length)]] : [];
    }
    case 'allBench': return all(foe).filter((t) => t.slot !== ACTIVE);
    case 'randEnemy': {
      const a = all(foe);
      return a.length ? [a[rand(a.length)]] : [];
    }
    case 'foe': return [{ side: foe, player: true }];
    case 'me': return [{ side: me, player: true }];
    default: return [];
  }
}

function runFx(s, ctx, list) {
  for (const e of list) {
    if (s.winner) return;
    applyOne(s, ctx, e);
  }
}

function applyOne(s, ctx, e) {
  let targets = e.to ? resolveTargets(s, ctx, e.to) : [];
  // kebal: efek merugikan dari lawan tidak mengenai monster (LP tetap bisa kena)
  if (HARMFUL_OPS.has(e.op)) {
    const before = targets.length;
    targets = targets.filter((t) => t.player || t.side === ctx.side || (!isImmune(s, t.side) && !isShielded(s, t.side, t.slot)));
    if (before && !targets.length && e.op !== 'discard') {
      log(s, 'Serangan tidak mempan: target sedang kebal.', opp(ctx.side));
    }
  }
  switch (e.op) {
    case 'dmg':
      for (const t of targets) {
        if (t.player) damagePlayer(s, t.side, e.n);
        else {
          damageMonster(s, t.side, t.slot, e.n, { element: ctx.element });
          mech.react(s, t.side, t.slot, ctx.element);
        }
      }
      break;
    case 'drainEnergy':
      for (const t of targets) {
        const m = s.players[t.side].monsters[t.slot];
        if (!m) continue;
        if (discardEnergy(m, 'any', e.n)) {
          emit(s, { type: 'reaction', side: t.side, slot: t.slot, name: `-${e.n} Energy` });
          log(s, `${CARDS[m.id].name} kehilangan ${e.n} energi.`, t.side);
        }
      }
      break;
    case 'volley': // tembakan acak berulang
      for (let k = 0; k < e.times; k++) {
        if (isImmune(s, opp(ctx.side))) break;
        const t = resolveTargets(s, ctx, 'randEnemy')[0];
        if (!t) break;
        damageMonster(s, t.side, t.slot, e.n, { element: ctx.element });
        mech.react(s, t.side, t.slot, ctx.element);
        if (s.winner) break;
      }
      break;

    case 'forceSwap': { // paksa Active lawan mundur ke Bench
      const side = opp(ctx.side);
      const m = s.players[side].monsters;
      const benches = BENCH.filter((i) => m[i]);
      if (!m[ACTIVE] || !benches.length) break;
      const b = benches[rand(benches.length)];
      [m[ACTIVE], m[b]] = [m[b], m[ACTIVE]];
      emit(s, { type: 'swap', side, a: ACTIVE, b });
      log(s, `${CARDS[m[ACTIVE].id].name} dipaksa maju menjadi Aktif.`, side);
      break;
    }

    case 'search': { // cari kartu dari deck ke tangan
      const p = s.players[ctx.side];
      const hits = p.deck.map((c, i) => ({ c, i })).filter(({ c }) => CARDS[c.id].element === e.el);
      if (!hits.length || p.hand.length >= handLimit(p)) break;
      const pick = hits[rand(hits.length)];
      p.deck.splice(pick.i, 1);
      p.hand.push(pick.c);
      emit(s, { type: 'draw', side: ctx.side });
      pendant.queue(s, ctx.side, 'draw');
      log(s, `${CARDS[pick.c.id].name} dicari dari deck ke tangan.`, ctx.side);
      break;
    }

    case 'pullEnergy': { // pindahkan energi dari Bench ke monster ini
      const p = s.players[ctx.side];
      const dst = p.monsters[ctx.src];
      if (!dst) break;
      let left = e.n;
      for (const i of BENCH) {
        const m = p.monsters[i];
        while (m && i !== ctx.src && m.energy?.length && left > 0) { (dst.energy ||= []).push(m.energy.pop()); left--; }
      }
      if (left < e.n) {
        emit(s, { type: 'attach', side: ctx.side, slot: ctx.src, el: dst.energy[dst.energy.length - 1] });
        log(s, `${CARDS[dst.id].name} menarik ${e.n - left} energi dari Bench.`, ctx.side);
      }
      break;
    }
    case 'gainEnergy':
      for (const t of targets) {
        const m = s.players[t.side].monsters[t.slot];
        if (!m) continue;
        const el = e.el || ctx.element || 'netral';
        (m.energy ||= []).push(...Array(e.n).fill(el));
        emit(s, { type: 'attach', side: t.side, slot: t.slot, el });
      }
      break;
    case 'heal':
      for (const t of targets) {
        if (t.player) healPlayer(s, t.side, e.n);
        else {
          const m = s.players[t.side].monsters[t.slot];
          if (!m) continue;
          const add = Math.min(e.n, m.maxHp - m.hp);
          if (add > 0) {
            m.hp += add;
            emit(s, { type: 'heal', side: t.side, slot: t.slot, value: add });
          }
        }
      }
      break;
    case 'buff':
      for (const t of targets) {
        const m = s.players[t.side].monsters[t.slot];
        if (!m) continue;
        m.bAtk += e.atk || 0;
        m.bDef += e.def || 0;
        if (e.hp) { m.maxHp += e.hp; m.hp += e.hp; }
        emit(s, { type: 'buff', side: t.side, slot: t.slot, value: e.atk || e.def || e.hp });
      }
      break;
    case 'tbuff':
      for (const t of targets) {
        const m = s.players[t.side].monsters[t.slot];
        if (m) { m.tAtk += e.atk; emit(s, { type: 'buff', side: t.side, slot: t.slot, value: e.atk }); }
      }
      break;
    case 'draw':
      drawCards(s, ctx.side, e.n);
      break;
    case 'mana':
      s.players[ctx.side].mana += e.n;
      emit(s, { type: 'mana', side: ctx.side, value: e.n });
      break;
    case 'destroy':
      for (const t of targets) destroyMonster(s, t.side, t.slot);
      break;
    case 'stun':
      for (const t of targets) {
        const m = s.players[t.side].monsters[t.slot];
        if (m) { m.stun = Math.max(m.stun, 1); emit(s, { type: 'stun', side: t.side, slot: t.slot }); }
      }
      break;
    case 'burn':
      for (const t of targets) {
        const m = s.players[t.side].monsters[t.slot];
        if (m) { m.burn = 3; m.burnDmg = e.n; emit(s, { type: 'burn', side: t.side, slot: t.slot }); }
      }
      break;
    case 'shield':
      for (const t of targets) {
        const m = s.players[t.side].monsters[t.slot];
        if (m) { m.shield = true; emit(s, { type: 'shieldup', side: t.side, slot: t.slot }); }
      }
      break;
    case 'token': {
      const p = s.players[ctx.side];
      const slot = freeSlot(p.monsters);
      if (slot < 0) break;
      p.monsters[slot] = makeInst(s, e.id);
      emit(s, { type: 'summon', side: ctx.side, slot });
      log(s, `${CARDS[e.id].name} muncul.`, ctx.side);
      break;
    }
    case 'revive': {
      const p = s.players[ctx.side];
      const slot = freeSlot(p.monsters);
      if (slot < 0) break;
      const opts = p.grave.map((c, i) => ({ c, i })).filter(({ c }) => CARDS[c.id].type === 'monster' && CARDS[c.id].cost <= e.max);
      if (!opts.length) break;
      const pick = opts[rand(opts.length)];
      p.grave.splice(pick.i, 1);
      const d = CARDS[pick.c.id];
      p.monsters[slot] = makeInst(s, pick.c.id);
      emit(s, { type: 'summon', side: ctx.side, slot });
      log(s, `${d.name} bangkit dari kuburan!`, ctx.side);
      if (d.onSummon) runFx(s, { side: ctx.side, src: slot, element: d.element }, d.onSummon);
      break;
    }
    // intip kartu lawan: berlaku selama nomor giliran masih sama (hangus sendiri)
    case 'peekHand':
      s.players[ctx.side].peekHand = s.turn;
      log(s, `${s.names[ctx.side]} melihat semua kartu di tangan lawan.`, ctx.side);
      break;
    case 'peekDeck':
      s.players[ctx.side].peekDeck = { turn: s.turn, n: e.n };
      log(s, `${s.names[ctx.side]} mengintip ${e.n} kartu teratas deck lawan.`, ctx.side);
      break;
    case 'hideBoon':
      s.players[ctx.side].hideBoon = true;
      log(s, `${s.names[ctx.side]} menyembunyikan semua Boon-nya dari lawan.`, ctx.side);
      break;
    case 'hideBench':
      // 1 giliran = 1 giliran lawan, jadi 3 giliran = 6 nomor giliran global
      s.players[ctx.side].hideBench = s.turn + (e.turns ?? 3) * 2;
      log(s, `${s.names[ctx.side]} menyembunyikan Bench-nya selama ${e.turns ?? 3} giliran.`, ctx.side);
      break;
    case 'cleanseSight':
      for (const sd of ['player', 'enemy']) {
        s.players[sd].hideBoon = false;
        s.players[sd].hideBench = 0;
      }
      log(s, 'Semua efek penglihatan dihapus. Semuanya terlihat normal kembali.', ctx.side);
      break;
    case 'itemLuck':
      s.players[ctx.side].itemLuck = true;
      log(s, `${s.names[ctx.side]}: peluang menarik kartu non-monster kini 90%.`, ctx.side);
      break;
    case 'rewind':
      s.rewind = { side: ctx.side, selfOnly: !!e.selfOnly }; // dijalankan di akhir reduce()
      break;
    case 'negate':
      ctx.negated = true;
      break;
    case 'bounce':
      for (const t of targets) {
        const p = s.players[t.side];
        const m = p.monsters[t.slot];
        if (!m) continue;
        const d = CARDS[m.id];
        p.monsters[t.slot] = null;
        m.equips.forEach((r) => p.grave.push({ uid: nid(s), id: r }));
        if (!d.token && p.hand.length < handLimit(p)) p.hand.push({ uid: nid(s), id: m.id });
        else if (!d.token) p.grave.push({ uid: nid(s), id: m.id });
        emit(s, { type: 'bounce', side: t.side, slot: t.slot, icon: d.icon });
        log(s, `${d.name} dikembalikan ke tangan.`, t.side);
      }
      break;
    case 'discard': {
      const p = s.players[opp(ctx.side)];
      for (let i = 0; i < e.n && p.hand.length; i++) {
        const [c] = p.hand.splice(rand(p.hand.length), 1);
        p.grave.push(c);
        log(s, `${CARDS[c.id].name} dibuang dari tangan.`, opp(ctx.side));
      }
      break;
    }
    default:
      break;
  }
}

// ---------------------------------------------------------------------
//  Boon (kartu spesial: 1 Blessing + 1 Curse tiap kali Active mati)
// ---------------------------------------------------------------------
// picker = sisi yang memilih. Blessing menempel ke picker, Curse menempel ke lawan picker.
function applyBoon(s, picker, id) {
  const b = BOONS[id];
  if (!b) return;
  (s.players[picker].picks ||= []).push(id);
  const target = b.kind === 'blessing' ? picker : opp(picker);
  const tp = s.players[target];
  (b.kind === 'blessing' ? (tp.boons ||= []) : (tp.curses ||= [])).push(id);
  const secret = picker === 'enemy' && s.players.enemy.hideBoon;
  emit(s, { type: 'boon', side: target, id, name: secret ? '???' : b.name, kind: b.kind });
  log(s, secret
    ? `${s.names[picker]} memilih sebuah Boon (tersembunyi).`
    : `${s.names[picker]} memilih ${b.kind === 'blessing' ? 'Berkat' : 'Kutukan'} ${b.name}.`, picker);
  if (b.instant) runFx(s, { side: picker, src: null, element: null }, b.instant);
}

// AI memilih boon sendiri: LP lebih rendah -> Blessing (bertahan), selain itu Curse (menyerang)
function aiPickBoon(s, side) {
  const me = s.players[side];
  const foe = s.players[opp(side)];
  const [blessing, curse] = rollOffer(me.boons || [], foe.curses || []);
  applyBoon(s, side, me.lp < foe.lp ? blessing : curse);
}

// Proses antrean: hanya sisi yang kartunya mati yang memilih.
// Kalau keduanya mati bersamaan, keduanya ada di antrean, jadi keduanya dapat giliran.
function settleBoons(s, sim) {
  if (sim || s.winner || s.boonOffer || s.promote) return;
  while (s.boonQueue?.length && !s.winner) {
    const side = s.boonQueue.shift();
    if ((s.players[side].picks?.length || 0) >= maxBoons(s.players[side])) continue; // sudah penuh
    if (side === 'enemy' && !s.pvp) {
      aiPickBoon(s, 'enemy');
      checkNoMonsters(s);
      settlePromote(s, false);
      if (s.promote) return;
      continue;
    }
    const mine = s.players[side];
    const foe = s.players[opp(side)];
    s.boonSeq = (s.boonSeq || 0) + 1;
    s.boonOffer = {
      seq: s.boonSeq,
      side, // server memakai ini untuk tahu siapa yang ditunggu
      reason: 'Your monster was defeated',
      options: rollOffer(mine.boons || [], foe.curses || []),
    };
    return; // tunggu pilihan; sisa antrean diproses setelah aksi BOON
  }
}

// Efek boon permanen yang jalan tiap awal giliran sebuah sisi
function boonTurnStart(s, side) {
  const p = s.players[side];
  const m = p.monsters[ACTIVE];
  if (!m) return;
  const bm = boonMods(p);
  if (bm.regen > 0) {
    const add = Math.min(bm.regen, m.maxHp - m.hp);
    if (add > 0) {
      m.hp += add;
      emit(s, { type: 'heal', side, slot: ACTIVE, value: add });
    }
  }
  if (bm.wither > 0) damageMonster(s, side, ACTIVE, bm.wither, {});
}

// ---------------------------------------------------------------------
//  Jebakan
// ---------------------------------------------------------------------
function fireTrap(s, owner, event, extra) {
  if (s.simNoTraps) return { fired: false, negated: false };
  const p = s.players[owner];
  const i = p.traps.findIndex((t) => t && CARDS[t.id].trigger === event);
  if (i < 0) return { fired: false, negated: false };
  const t = p.traps[i];
  p.traps[i] = null;
  p.grave.push(t);
  const d = CARDS[t.id];
  emit(s, { type: 'trap', side: owner, slot: i, id: d.id });
  emit(s, { type: 'cast', side: owner, id: d.id });
  log(s, `Jebakan ${d.name} aktif!`, owner);
  const ctx = { side: owner, src: null, T: null, element: d.element, negated: false, ...extra };
  runFx(s, ctx, d.fx);
  return { fired: true, negated: ctx.negated };
}

// ---------------------------------------------------------------------
//  Giliran
// ---------------------------------------------------------------------
function startTurn(s, side) {
  s.turn += 1;
  s.active = side;
  const p = s.players[side];
  // p.maxMana = Math.min(MAX_MANA, p.maxMana + 1);
  // p.mana = p.maxMana;
  // energi baru muncul di Zona Energi; yang tidak dipasang giliran lalu hilang
  // state lama (mis. sisa hot-reload) mungkin belum punya energyTypes: hitung dari semua kartu yang dikenal
  if (!p.energyTypes) {
    const known = [...p.deck, ...p.hand, ...p.grave, ...p.monsters.filter(Boolean)];
    p.energyTypes = deckEnergyTypes(known.map((c) => c.id));
  }
  p.attached = false;
  p.energyCount = (p.energyCount || 0) + 1;
  // energi giliran ini = yang tadi dipreview; lalu undi preview untuk giliran berikutnya
  p.energyNext = p.energyUpcoming ?? (p.energyCount === 1 ? dominantEnergy(p) : drawEnergy(p, rand));
  p.energyUpcoming = drawEnergy(p, rand);
  emit(s, { type: 'energy', side });
  log(s, `— Giliran ${s.turn}: ${s.names[side]} —`, side);
  emit(s, { type: 'turn', side });
  // giliran pertama tiap pemain (giliran 1 dan 2) tidak menarik kartu, jadi mulai tepat 6
  if (s.turn > 2) drawCards(s, side, 1);
  if (s.turn > 2) maybeBonusCard(s, side);
  if (s.winner) return;

  mech.onTurnStart(s, side);
  if (s.winner) return;
  p.monsters.forEach((m) => {
    if (!m) return;
    m.sick = false;
    m.acted = false;
    m.tAtk = 0;
    m.frozen = m.stun > 0;
    if (m.stun > 0) m.stun -= 1;
  });
  for (let slot = 0; slot < MONSTER_SLOTS; slot++) {
    const m = p.monsters[slot];
    if (m && m.burn > 0) {
      m.burn -= 1;
      damageMonster(s, side, slot, m.burnDmg, {});
    }
  }
  if (s.winner) return;
  // Boon: regen / wither pada monster Active
  boonTurnStart(s, side);
  if (s.winner) return;
  guardCheck(s, side, ACTIVE); // Active yang sudah terluka sebelum naik ke spot Activez  
  pendant.queue(s, side, 'turn');
  pendantTurnStart(s, side);
  expireFields(s);
  if (p.field) {
    const f = CARDS[p.field.id];
    if (f.onStart) runFx(s, { side, src: null, element: f.element }, f.onStart);
  }
  for (let slot = 0; slot < MONSTER_SLOTS; slot++) {
    const m = p.monsters[slot];
    if (!m) continue;
    const d = CARDS[m.id];
    if (d.onStart) {
      const list = slot === ACTIVE ? d.onStart.filter((e) => !e.benchOnly) : d.onStart;
      if (list.length) runFx(s, { side, src: slot, element: d.element }, list);
    }
  }
}

function settlePromote(s, sim) {
  s.promote = null;
  if (s.winner) return;
  for (const side of ['player', 'enemy']) {
    const m = s.players[side].monsters;
    if (m[ACTIVE] || !BENCH.some((i) => m[i])) continue;
    if (!sim) { s.promote = side; return; }
    // simulasi AI: otomatis pilih bangku terkuat
    const best = BENCH.filter((i) => m[i]).sort((x, y) => (m[y].hp + CARDS[m[y].id].atk) - (m[x].hp + CARDS[m[x].id].atk))[0];
    [m[ACTIVE], m[best]] = [m[best], m[ACTIVE]];
  }
}

// medan hanya bertahan selama monster Active yang memasangnya masih di spot Active
function expireFields(s) {
  for (const side of ['player', 'enemy']) {
    const p = s.players[side];
    if (!p.field || p.monsters[ACTIVE]?.uid === p.field.ownerUid) continue;
    const { uid, id } = p.field;
    p.grave.push({ uid, id });
    p.field = null;
    log(s, `Medan ${CARDS[id].name} lenyap.`, side);
  }
}

function endTurn(s, side) {
  s.players[side].monsters.forEach((m) => { if (m) m.tAtk = 0; });
  mech.onTurnEnd(s, side);
  wakeAtTurnEnd(s, side);
  if (s.winner) return;
  // batas giliran: cek sebelum giliran berikutnya dimulai (tanpa menarik kartu lagi)
  if (s.turn >= MAX_TURN) {
    endByTurnLimit(s);
    return;
  }
  if (s.turn === MAX_TURN - 4) log(s, 'Duel berakhir dalam 4 giliran: LP tertinggi menang.', side);
  startTurn(s, opp(side));
}

// ---------------------------------------------------------------------
//  Validasi
// ---------------------------------------------------------------------
// Fase pembuka: selama belum pernah mengisi spot Aktif, hanya boleh
// memasang 1 monster dasar ke sana (gratis) atau mengakhiri giliran.
export function needsOpening(s, side) {
  const p = s.players[side];
  return !p.opened && !p.monsters[ACTIVE];
}

export function canPlayCard(s, side, uid) {
  if (s.winner) return { ok: false, reason: 'Duel selesai' };
  if (s.boonOffer) return { ok: false, reason: 'Pilih Boon dulu' };
  if (s.active !== side) return { ok: false, reason: 'Bukan giliranmu' };
  const p = s.players[side];
  const e = s.players[opp(side)];
  const c = p.hand.find((x) => x.uid === uid);
  if (!c) return { ok: false, reason: 'Kartu tidak ada di tangan' };
  const d = CARDS[c.id];
  if (d.evolvesFrom) return { ok: false, reason: 'Kartu evolusi: letakkan di atas monster asalnya' };
  if (needsOpening(s, side)) {
    if (d.type !== 'monster') return { ok: false, reason: 'Pasang monster ke spot Aktif dulu' };
    return { ok: true, need: null, opening: true };
  }
  // if (d.cost > p.mana) return { ok: false, reason: 'Energi tidak cukup' };
  if (d.type === 'monster' && freeSlot(p.monsters) < 0) return { ok: false, reason: 'Zona monster penuh' };
  if (d.type === 'trap' && freeSlot(p.traps) < 0) return { ok: false, reason: 'Zona jebakan penuh' };
  if (d.type === 'field' && !p.monsters[ACTIVE]) return { ok: false, reason: 'Butuh monster di spot Aktif' };
  const need = d.type === 'relic' ? 'allyMonster' : d.type === 'spell' ? spellTarget(d) : null;
  if (need === 'enemyMonster' && isImmune(s, opp(side))) return { ok: false, reason: 'Lawan sedang kebal' };
  if (need === 'enemyMonster' && !e.monsters.some(Boolean)) return { ok: false, reason: 'Lawan tak punya monster' };
  if (need === 'allyMonster' && !p.monsters.some(Boolean)) return { ok: false, reason: 'Kamu tak punya monster' };
  if (d.fx?.some((e) => e.op === 'itemLuck') && p.itemLuck) return { ok: false, reason: 'Efeknya sudah aktif' };
  if (d.fx?.some((e) => e.op === 'rewind') && !pastTurn(s)) return { ok: false, reason: 'Belum ada giliran sebelumnya' };
  if (d.energyFill && !p.monsters.some((m) => fillPlan(m, d.energyFill).length)) {
    return { ok: false, reason: 'Tidak ada skill yang butuh energi ini' };
  }
  return { ok: true, need };
}

function spellTarget(d) {
  if (d.target || !d.effect) return d.target;
  return d.effect.op === 'cleanse' ? 'allyMonster' : 'enemyMonster';
}

function actorReady(s, side, slot) {
  if (s.winner || s.active !== side || s.boonOffer) return false;
  const m = s.players[side].monsters[slot];
  return !!m && !m.acted && !m.sick && !m.frozen;
}

export function whyCannotAct(s, side, slot) {
  const m = s.players[side].monsters[slot];
  if (!m) return 'Tidak ada monster';
  if (m.frozen) return 'Monster sedang membeku';
  if (m.sick) return 'Baru dipanggil (belum bisa beraksi)';
  if (m.acted) return 'Sudah beraksi giliran ini';
  return null;
}

// true = serangan biasa juga harus membayar biaya energi yang tertera di kartu (biaya skill)
export const ATTACK_NEEDS_ENERGY = true;

// true = hanya monster Aktif yang boleh menyerang & memakai skill
export const ONLY_ACTIVE_ACTS = false;

// serangan biasa lebih murah 1 energi daripada skill (minimal 1)
export function attackCost(d) {
  const c = skillCost(d);
  return c.slice(0, Math.max(1, c.length - 1));
}

export function canAttack(s, side, slot) {
  if (ONLY_ACTIVE_ACTS && slot !== ACTIVE) return false;
  if (isImmune(s, opp(side))) return false; // lawan sedang kebal serangan
  if (s.turn <= 1 && !pendantMods(s.players[side]).firstStrike) return false;
  if (!actorReady(s, side, slot)) return false;
  const m = s.players[side].monsters[slot];
  if (m.pos !== 'atk') return false;
  if (m.asleep) return false;
  return !ATTACK_NEEDS_ENERGY || canPay(m.energy, attackCost(CARDS[m.id]));
}

export function attackTargets(s, side, slot) {
  const eSide = opp(side);
  const mons = s.players[eSide].monsters.map((m, i) => (m ? i : -1)).filter((i) => i >= 0);
  if (!mons.length) return ['direct'];
  return filterAttackTargets(s, eSide, s.players[side].monsters[slot], mons);
}

export function canSkill(s, side, slot) {
  if (ONLY_ACTIVE_ACTS && slot !== ACTIVE) return { ok: false, reason: 'Hanya monster Aktif' };
  if (!actorReady(s, side, slot)) return { ok: false, reason: whyCannotAct(s, side, slot) || 'Tidak bisa' };
  const m = s.players[side].monsters[slot];
  const sk = CARDS[m.id].skill;
  if (s.turn <= 1 && !pendantMods(s.players[side]).firstStrike) return { ok: false, reason: 'Belum bisa di giliran pertama' };
  if (m.asleep) return { ok: false, reason: 'Monster sedang tidur' };
  if (!sk) return { ok: false, reason: 'Tidak punya skill' };
  // biaya skill dibayar dari energi yang menempel pada monster (bukan mana)
  if (!canPay(m.energy, skillCost(CARDS[m.id]))) return { ok: false, reason: 'Energi belum cukup' };
  if (sk.t === 'enemyMonster' && !s.players[opp(side)].monsters.some(Boolean)) return { ok: false, reason: 'Tidak ada target' };
  if (sk.t === 'allyMonster' && !s.players[side].monsters.some(Boolean)) return { ok: false, reason: 'Tidak ada target' };
  if (sk.t === 'enemyMonster' && isImmune(s, opp(side))) return { ok: false, reason: 'Lawan sedang kebal' };
  return { ok: true, need: sk.t };
}

// Boleh memasang energi giliran ini? (slot null = hanya cek giliran & ketersediaan energi)
export function canAttachEnergy(s, side, slot) {
  if (s.winner || s.active !== side) return { ok: false, reason: 'Bukan giliranmu' };
  if (s.boonOffer) return { ok: false, reason: 'Pilih Boon dulu' };
  const p = s.players[side];
  if (!p.energyNext) return { ok: false, reason: 'Tidak ada energi' };
  if (p.attached) return { ok: false, reason: 'Sudah memasang energi giliran ini' };
  if (slot != null && !p.monsters[slot]) return { ok: false, reason: 'Tidak ada monster' };
  return { ok: true };
}

// ---------------------------------------------------------------------
//  Aksi
// ---------------------------------------------------------------------
// Pendant adaptif: energi berubah jadi elemen yang masih kurang di skill monster
function neededElement(m, fallback) {
  const d = CARDS[m.id];
  if (!d.skill) return fallback;
  const cost = skillCost(d);
  const have = m.energy || [];
  const cnt = (arr, t) => arr.filter((x) => x === t).length;
  const need = [...new Set(cost.filter((x) => x !== 'any'))].find((t) => cnt(have, t) < cnt(cost, t));
  return need || fallback;
}

function doAttach(s, side, slot) {
  if (!canAttachEnergy(s, side, slot).ok) return;
  const p = s.players[side];
  const m = p.monsters[slot];
  const pm = pendantMods(p);
  if (!m.energy) m.energy = [];
  const el = pm.adaptive ? neededElement(m, p.energyNext) : p.energyNext;
  let n = attachAmount(s, side);
  if (pm.emptyBonus && m.energy.length === 0) n += 1;                    // monster tanpa energi: +1
  if (pm.emptyBonus && m.energy.length === 0) pendant.passive(s, side, 'emptyBonus', '+1 energy');
  else if (el !== p.energyNext) pendant.passive(s, side, 'adaptive', 'energy adapted');
  for (let i = n; i > 0; i--) m.energy.push(el);
  p.energyNext = null;
  p.attached = true;
  emit(s, { type: 'attach', side, slot, el });
  log(s, `Energi ${el} dipasang ke ${CARDS[m.id].name}.`, side);
}

function doPlay(s, side, a) {
  const chk = canPlayCard(s, side, a.uid);
  if (!chk.ok) return;
  {
    const c0 = s.players[side].hand.find((x) => x.uid === a.uid);
    const d0 = CARDS[c0.id];
    if (d0.energyFill && !fillPlan(s.players[side].monsters[a.target], d0.energyFill).length) return;
  }
  const p = s.players[side];
  const eSide = opp(side);
  const idx = p.hand.findIndex((c) => c.uid === a.uid);
  const [card] = p.hand.splice(idx, 1);
  const d = CARDS[card.id];
  // if (!chk.opening) p.mana -= d.cost;
  emit(s, { type: 'cast', side, id: d.id, hidden: d.type === 'trap' });

  const targetOk = (tside, slot) => slot != null && !!s.players[tside].monsters[slot];

  if (d.type === 'monster') {
    let slot = a.slot != null && !p.monsters[a.slot] ? a.slot : freeSlot(p.monsters);
    if (chk.opening) { slot = ACTIVE; p.opened = true; }
    const m = makeInst(s, d.id, a.pos === 'def' ? 'def' : 'atk');
    m.uid = card.uid;
    // Pendant: monster pembuka boleh langsung beraksi
    if (chk.opening && pendantMods(p).firstStrike) m.sick = false;
    p.monsters[slot] = m;
    // Bastion Orb: monster yang dipasang di giliran pertama sendiri dapat barrier
    if (p.energyCount === 1) {
      const ob = pdWith(p, 'openingShield')[0];
      if (ob) { m.pdShield = s.turn + 1; pdFire(s, side, ob.id, 'Barrier!'); }
    }
    emit(s, { type: 'summon', side, slot });
    pendant.queue(s, side, 'summon', slot);
    log(s, `${s.names[side]} memanggil ${d.name} (${m.pos === 'atk' ? 'Serang' : 'Bertahan'}).`, side);
    fireTrap(s, eSide, 'summon', { trig: { side, slot } });
    if (s.winner) return;
    if (p.monsters[slot] && p.monsters[slot].uid === card.uid && d.onSummon) {
      runFx(s, { side, src: slot, element: d.element }, d.onSummon);
    }
  } else if (d.type === 'spell') {
    const need = spellTarget(d);
    const tside = need === 'allyMonster' ? side : eSide;
    let T = null;
    if (need) {
      // if (!targetOk(tside, a.target)) { p.hand.splice(idx, 0, card); p.mana += d.cost; return; }
      T = { side: tside, slot: a.target };
    }
    log(s, `${s.names[side]} memainkan ${d.name}.`, side);
    const r = fireTrap(s, eSide, 'spell', {});
    if (r.negated) log(s, `${d.name} dibatalkan!`, side);
    else if (!s.winner) {
      if (d.energyFill) applyFill(s, side, a.target, d.energyFill);
      else if (d.effect) mech.spell(s, side, d.id, a.target);
      else {
        const ctx = { side, src: null, T, element: d.element };
        runFx(s, ctx, d.ability === 'flip' ? flipFx(s, side, d.fx, ctx) : d.fx);
      }
    }
    p.grave.push(card);
  } else if (d.type === 'relic') {
    // if (!targetOk(side, a.target)) { p.hand.splice(idx, 0, card); p.mana += d.cost; return; }
    const m = p.monsters[a.target];
    m.equips.push(d.id);
    if (d.hp) { m.maxHp += d.hp; m.hp += d.hp; }
    if (d.kw.includes('haste')) m.sick = false;
    if (d.kw.includes('shield')) m.shield = true;
    emit(s, { type: 'buff', side, slot: a.target, value: d.atk || d.def || d.hp });
    log(s, `${CARDS[m.id].name} memakai ${d.name}.`, side);
  } else if (d.type === 'trap') {
    const slot = freeSlot(p.traps);
    p.traps[slot] = card;
    emit(s, { type: 'trapset', side, slot });
    log(s, `${s.names[side]} memasang 1 jebakan.`, side);
  } else if (d.type === 'field') {
    if (p.field) p.grave.push({ uid: p.field.uid, id: p.field.id });
    p.field = { ...card, ownerUid: p.monsters[ACTIVE].uid };
    log(s, `${s.names[side]} mengaktifkan medan ${d.name}.`, side);
  }
}

function doAttack(s, side, slot, target) {
  if (!canAttack(s, side, slot)) return;
  if (!attackTargets(s, side, slot).includes(target)) return;
  const me = s.players[side];
  const eSide = opp(side);
  const foe = s.players[eSide];
  const m = me.monsters[slot];
  const d = CARDS[m.id];
  m.acted = true;

  emit(s, { type: 'attack', side, slot, target });
  log(s, `${d.name} menyerang${target === 'direct' ? ' langsung' : ` ${CARDS[foe.monsters[target].id].name}`}!`, side);

  const tr = fireTrap(s, eSide, 'attack', { trig: { side, slot } });
  if (s.winner) return;
  if (tr.negated) { log(s, 'Serangan dibatalkan!', side); return; }
  if (!me.monsters[slot] || me.monsters[slot].uid !== m.uid) return;
  pendant.queue(s, side, 'attack', slot);

  if (d.onAttack) {
    runFx(s, { side, src: slot, element: d.element }, d.onAttack);
    if (s.winner || !me.monsters[slot]) return;
  }

  const A = statsOf(s, side, slot);
  const mods = rollAttackMods(s, side, slot, { sim: s.simNoTraps });
  mods.events.forEach((ev) => {
    emit(s, ev);
    log(s, ev.type === 'flip' ? `Flip kartu: ${ev.color}.` : `Lempar koin: ${ev.value} aktif.`, side);
  });
  if (target === 'direct') {
    const total = round10(A.atk * mods.mult);
    damagePlayer(s, eSide, total);
    if (A.kw.includes('lifesteal')) healPlayer(s, side, total);
    return;
  }
  const t = foe.monsters[target];
  if (!t) return;
  const T = statsOf(s, eSide, target);
  const pierce = A.kw.includes('pierce');
  const raw = round10(A.atk * elementMultiplier(A.element, T.element) * mods.mult);
  let toTarget = t.pos === 'def' && !pierce ? Math.max(0, raw - T.def) : raw;
  const barrier = isShielded(s, eSide, target);
  if (barrier) toTarget = 0;
  const tc = CARDS[t.id];
  if (!(t.silence > 0)) {
    if (tc.reduce) toTarget = Math.max(0, toTarget - tc.reduce);
    if (tc.ward && d.rarity === 'L') {
      toTarget = 0;
      log(s, `${tc.name} kebal serangan ${d.name}!`, eSide);
    }
  }
  const counter = t.pos === 'atk' ? round10(T.atk * elementMultiplier(T.element, A.element)) : 0;

  if (toTarget === 0) {
    emit(s, { type: 'dmg', side: eSide, slot: target, value: 0, mult: 1 });
    log(s, `${CARDS[t.id].name} menahan serangan sepenuhnya.`, eSide);
  }
  // damage 0 karena flip/koin: lewati strike supaya tidak memicu efek apa pun
  const r = mods.mult === 0 || barrier
    ? { dealt: 0, killed: false, overflow: 0 }
    : mech.strike(s, side, slot, eSide, target, toTarget, A.element, elementMultiplier(A.element, T.element));
  if (mods.sweep && mods.mult > 0) {
    foe.monsters.forEach((b, i) => {
      if (!b || i === target || i === ACTIVE) return;
      const bs = statsOf(s, eSide, i);
      let amt = round10(A.atk * mods.mult * SWEEP_BENCH_RATIO);
      if (b.pos === 'def' && !pierce) amt = Math.max(0, amt - bs.def);
      damageMonster(s, eSide, i, amt, { element: A.element });
      mech.react(s, eSide, i, A.element);
    });
    // kalau yang dipilih bukan Aktif, Aktif tetap ikut kena
    const act = foe.monsters[ACTIVE];
    if (target !== ACTIVE && act) {
      damageMonster(s, eSide, ACTIVE, round10(A.atk * mods.mult), { element: A.element });
      mech.react(s, eSide, ACTIVE, A.element);
    }
  }
  if (A.kw.includes('lifesteal')) healPlayer(s, side, r.dealt);
  // kelebihan damage saat menghancurkan monster mengenai LP lawan (Tembus: penuh, lainnya: 50%)
  if (r.killed && r.overflow > 0 && t.pos === 'atk') damagePlayer(s, eSide, round10(r.overflow * (pierce ? 1 : 0.5)));
  else if (pierce && r.killed && r.overflow > 0) damagePlayer(s, eSide, r.overflow);
  if (counter > 0 && me.monsters[slot] && me.monsters[slot].uid === m.uid) {
    damageMonster(s, side, slot, counter, {});
  }
}

function doSkill(s, side, a) {
  const chk = canSkill(s, side, a.slot);
  if (!chk.ok) return;
  const p = s.players[side];
  const m = p.monsters[a.slot];
  const d = CARDS[m.id];
  const sk = d.skill;
  let T = null;
  if (sk.t) {
    const tside = sk.t === 'allyMonster' ? side : opp(side);
    if (a.target == null || !s.players[tside].monsters[a.target]) return;
    T = { side: tside, slot: a.target };
  }
  // energi tidak habis saat skill dipakai (kecuali skill punya `discard`)
  m.acted = true;
  emit(s, { type: 'skill', side, slot: a.slot, name: sk.name });
  log(s, `${d.name} memakai skill ${sk.name}!`, side);
  // Element Link: perbesar damage ke lawan (damage ke diri sendiri tidak ikut)
  const link = elementLink(s, side, a.slot);
  const list = link === 1 ? sk.fx : sk.fx.map((e) => (
    (e.op === 'dmg' && e.to !== 'src') || e.op === 'volley' ? { ...e, n: round10(e.n * link) } : e
  ));
  if (link !== 1) log(s, `Element Link ×${link}!`, side);
  runFx(s, { side, src: a.slot, T, element: d.element }, list);
  if (sk.discard && p.monsters[a.slot] === m) {
    const gone = discardEnergy(m, sk.discard.el, sk.discard.n);
    if (gone) log(s, `${d.name} mengonsumsi ${gone} energi (sisa ${m.energy.length}).`, side);
  }
}

export function reduce(state, a, opts = {}) {
  const s = structuredClone(state);
  s.fx = [];
  if (s.winner) return s;
  // Boon: selama pilihan terbuka, semua aksi diblokir kecuali memilih boon / menyerah
  if (s.boonOffer && a.type !== 'BOON' && a.type !== 'CONCEDE') return s;
  s.simNoTraps = !!opts.sim;
  const side = a.side;
  switch (a.type) {
    case 'PLAY':
      doPlay(s, side, a);
      break;
    case 'ATTACK':
      doAttack(s, side, a.slot, a.target);
      break;
    case 'SKILL':
      doSkill(s, side, a);
      break;
    case 'ATTACH':
      doAttach(s, side, a.slot);
      break;
    case 'ABILITY':
      useAbility(s, a, { emit, log });
      break;
    case 'BOON': {
      const o = s.boonOffer;
      if (!o || !o.options.includes(a.id)) break;
      const picker = o.side || 'player';
      if (a.side !== picker) break; // hanya pemilik tawaran yang boleh memilih
      s.boonOffer = null;
      applyBoon(s, picker, a.id);
      break;
    }
    case 'TOGGLE': {
      if (s.active !== side) break;
      const m = s.players[side].monsters[a.slot];
      if (!m || m.acted) break;
      m.pos = m.pos === 'atk' ? 'def' : 'atk';
      m.acted = true;
      emit(s, { type: 'toggle', side, slot: a.slot });
      log(s, `${CARDS[m.id].name} berpindah ke posisi ${m.pos === 'atk' ? 'Serang' : 'Bertahan'}.`, side);
      break;
    }
    case 'PROMOTE': {
      const m = s.players[side].monsters;
      if (BENCH.includes(a.slot) && m[a.slot]) {
        [m[ACTIVE], m[a.slot]] = [m[a.slot], m[ACTIVE]];
        emit(s, { type: 'swap', side, a: ACTIVE, b: a.slot });
        log(s, `${CARDS[m[ACTIVE].id].name} maju menjadi Aktif.`, side);
      }
      break;
    }
    case 'SWAP': {
      const p = s.players[side];
      if (s.active !== side) break;
      // yang bayar = monster yang meninggalkan Active (retreat, atau "Make Active" dari bench)
      const leaving = (a.a === ACTIVE || a.b === ACTIVE) ? p.monsters[ACTIVE] : null;
      if (leaving) {
        const cost = discountRetreat(retreatCost(CARDS[leaving.id]), p);
        if (!canPay(leaving.energy, cost)) break; // energi kurang -> aksi ditolak
        mech.doExtra(s, a);
        if (p.monsters[ACTIVE]?.uid !== leaving.uid && cost.length) { // swap benar-benar terjadi
          discardEnergy(leaving, 'any', cost.length);
          log(s, `${CARDS[leaving.id].name} membuang ${cost.length} energi untuk mundur.`, side);
        }
      } else mech.doExtra(s, a);
      break;
    }
    case 'EVOLVE':
    case 'ULTIMATE':
      mech.doExtra(s, a);
      break;
    case 'END_TURN':
      if (s.active === side) endTurn(s, side);
      break;
    case 'CONCEDE':
      setWinner(s, opp(side), 'Menyerah');
      break;
    default:
      break;
  }
  if (s.rewind) return rewindState(s, s.rewind, a.uid);
  pendant.settle(s);             // 0) jalankan semua pendant yang terpicu
  expireFields(s);
  checkNoMonsters(s);            // 1) kalah kalau tidak punya monster (sebelum Boon)
  settlePromote(s, !!opts.sim);  // 2) pilih pengganti Active dari Bench
  settleBoons(s, !!opts.sim);    // 3) baru Boon, setelah promote selesai
  s.simNoTraps = false;
  if (s.turn !== state.turn) saveSnapshot(s); // giliran baru dimulai
  return s;
}

// Semua aksi legal untuk sebuah sisi (dipakai AI)
// Catatan: ATTACH sengaja tidak dimasukkan — AI memasang energi lewat aturan khusus di ai.js.
export function legalActions(s, side) {
  const acts = [];
  if (s.promote) {
    if (s.promote === side) {
      s.players[side].monsters.forEach((m, slot) => m && slot !== ACTIVE && acts.push({ type: 'PROMOTE', side, slot }));
    }
    return acts;
  }
  if (s.winner || s.active !== side) return acts;
  const p = s.players[side];
  const e = s.players[opp(side)];
  for (const c of p.hand) {
    const d = CARDS[c.id];
    const chk = canPlayCard(s, side, c.uid);
    if (!chk.ok) continue;
    // komputer tidak memakai kartu pemutar waktu
    if (!s.pvp && side === 'enemy' && d.fx?.some((e) => e.op === 'rewind')) continue;
    if (d.type === 'monster') {
      acts.push({ type: 'PLAY', side, uid: c.uid });
    } else if (chk.need) {
      const pool = chk.need === 'allyMonster' ? p : e;
      pool.monsters.forEach((m, i) => m && acts.push({ type: 'PLAY', side, uid: c.uid, target: i }));
    } else acts.push({ type: 'PLAY', side, uid: c.uid });
  }
  p.monsters.forEach((m, slot) => {
    if (!m) return;
    const sc = canSkill(s, side, slot);
    if (sc.ok) {
      if (sc.need) {
        const pool = sc.need === 'allyMonster' ? p : e;
        pool.monsters.forEach((t, i) => t && acts.push({ type: 'SKILL', side, slot, target: i }));
      } else acts.push({ type: 'SKILL', side, slot });
    }
    if (canAttack(s, side, slot)) {
      for (const t of attackTargets(s, side, slot)) acts.push({ type: 'ATTACK', side, slot, target: t });
    }
  });
  acts.push(...mech.extraActions(s, side));
  acts.push(...abilityActions(s, side));
  acts.push({ type: 'END_TURN', side });
  return acts;
}

const mech = createMechanics({ emit, destroyMonster, actorReady });
const pendant = createPendantProcs({ emit, log, damageMonster, damagePlayer, healPlayer, drawCards, fillPlan, handLimit });
export const canUltimateNow = mech.checkUltimate;
// flip-feature