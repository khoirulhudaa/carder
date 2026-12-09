import { fx } from './effects.js';

const { dmg, heal, draw, discard } = fx;

// teks singkat: [efek instan, efek sepanjang duel]
const SHORT = {
  b_fury:     [null, 'ATK +10.'],
  b_bulwark:  ['Monster pulih 20.', 'DEF +15.'],
  b_spring:   ['+50 LP.', 'Active pulih 15/giliran.'],
  b_insight:  ['Tarik 2 kartu.', null],
  b_vigor:    [null, 'ATK & DEF +5. Active pulih 5/giliran.'],
  b_aegis:    ['+15 LP.', 'DEF +10. Active pulih 5/giliran.'],
  b_surge:    ['Tarik 1 kartu.', 'ATK +8.'],
  b_vitality: ['+35 LP.', 'Active pulih 10/giliran.'],
  b_might:    [null, 'ATK +15, DEF +5.'],
  b_grace:    ['Monster pulih 15, +25 LP.', 'DEF +5.'],
  c_weaken:   [null, 'ATK lawan -10.'],
  c_rust:     [null, 'DEF lawan -15.'],
  c_wither:   [null, 'Active lawan kena 15/giliran.'],
  c_ruin:     ['LP lawan -40, monsternya kena 15.', null],
  c_thief:    ['Lawan buang 2 kartu.', 'ATK lawan -5.'],
  c_dread:    ['LP lawan -25.', 'ATK lawan -5.'],
  c_decay:    [null, 'Active lawan kena 10/giliran. DEF lawan -5.'],
  c_shatter:  ['Monster lawan kena 15.', 'DEF lawan -10.'],
  c_tax:      ['Lawan buang 1 kartu.', 'ATK lawan -8.'],
  c_doom:     ['LP lawan -30, monsternya kena 10.', 'Active lawan kena 8/giliran.'],
};

const boon = (b, index) => {
  const [instantText, passiveText] = SHORT[b.id];
  return {
    mods: {},
    ...b,
    instantText,
    passiveText,
    img: `/boon/boon${index + 1}.png`,
    desc: [instantText, passiveText].filter(Boolean).join(' '),
  };
};

export const BOONS = Object.fromEntries([
  // ============================ BERKAT ============================
  boon({
    id: 'b_fury', kind: 'blessing', name: 'Oath', icon: '🔥',
    passiveText: 'Semua monstermu mendapat +10 ATK.',
    mods: { atk: 10 },
    flavor: 'Sumpah yang dibakar, bukan diucapkan.',
  }),
  boon({
    id: 'b_bulwark', kind: 'blessing', name: 'Stoneward', icon: '🛡️',
    instantText: 'Pulihkan semua monstermu sebesar 20.',
    passiveText: 'Semua monstermu mendapat +15 DEF.',
    mods: { def: 15 },
    instant: [heal('allAlly', 20)],
    flavor: 'Batu tak pernah mundur.',
  }),
  boon({
    id: 'b_spring', kind: 'blessing', name: 'Fountain', icon: '💧',
    instantText: 'Pulihkan 50 LP.',
    passiveText: 'Monster Active-mu pulih 15 di awal setiap gilirannya.',
    mods: { regen: 15 },
    instant: [heal('me', 50)],
    flavor: 'Mata air yang tak pernah kering.',
  }),
  boon({
    id: 'b_insight', kind: 'blessing', name: 'Insight', icon: '📖',
    instantText: 'Tarik 2 kartu.',
    instant: [draw(2)],
    flavor: 'Pengetahuan adalah senjata pertama.',
  }),
  boon({
    id: 'b_vigor', kind: 'blessing', name: 'Vigor', icon: '🏅',
    passiveText: 'Semua monstermu mendapat +5 ATK dan +5 DEF. Monster Active-mu pulih 5 tiap giliran.',
    mods: { atk: 5, def: 5, regen: 5 },
    flavor: 'Juara dibentuk oleh kekalahan.',
  }),

  // ======================== BERKAT (TAMBAHAN) =====================
  boon({
    id: 'b_aegis', kind: 'blessing', name: 'Aegis', icon: '🛡️',
    instantText: 'Pulihkan 15 LP.',
    passiveText: 'Semua monstermu mendapat +10 DEF. Monster Active-mu pulih 5 tiap giliran.',
    mods: { def: 10, regen: 5 },
    instant: [heal('me', 15)],
    flavor: 'Perisai pertama yang menyambut badai.',
  }),
  boon({
    id: 'b_surge', kind: 'blessing', name: 'Surge', icon: '⚡',
    instantText: 'Tarik 1 kartu.',
    passiveText: 'Semua monstermu mendapat +8 ATK.',
    mods: { atk: 8 },
    instant: [draw(1)],
    flavor: 'Kilat menyambar sebelum sempat menghindar.',
  }),
  boon({
    id: 'b_vitality', kind: 'blessing', name: 'Bloom', icon: '🌿',
    instantText: 'Pulihkan 35 LP.',
    passiveText: 'Monster Active-mu pulih 10 di awal setiap gilirannya.',
    mods: { regen: 10 },
    instant: [heal('me', 35)],
    flavor: 'Akar kehidupan tumbuh menembus luka.',
  }),
  boon({
    id: 'b_might', kind: 'blessing', name: 'Crest', icon: '⚔️',
    passiveText: 'Semua monstermu mendapat +15 ATK dan +5 DEF.',
    mods: { atk: 15, def: 5 },
    flavor: 'Lambang komando di medan perang.',
  }),
  boon({
    id: 'b_grace', kind: 'blessing', name: 'Sanctuary', icon: '✨',
    instantText: 'Pulihkan semua monstermu sebesar 15 dan 25 LP.',
    passiveText: 'Semua monstermu mendapat +5 DEF.',
    mods: { def: 5 },
    instant: [heal('allAlly', 15), heal('me', 25)],
    flavor: 'Arus tenang yang menenangkan jiwa.',
  }),

  // ============================ KUTUKAN ============================
  boon({
    id: 'c_weaken', kind: 'curse', name: 'Frailty', icon: '💀',
    passiveText: 'Semua monster lawan kehilangan 10 ATK.',
    mods: { atk: -10 },
    flavor: 'Tangan mereka tiba-tiba terasa berat.',
  }),
  boon({
    id: 'c_rust', kind: 'curse', name: 'Rust', icon: '🧪',
    passiveText: 'Semua monster lawan kehilangan 15 DEF.',
    mods: { def: -15 },
    flavor: 'Baja pun berkarat bila dikutuk.',
  }),
  boon({
    id: 'c_wither', kind: 'curse', name: 'Wither', icon: '🥀',
    passiveText: 'Monster Active lawan menerima 15 damage di awal setiap giliran lawan.',
    mods: { wither: 15 },
    flavor: 'Cap yang menggerogoti sedikit demi sedikit.',
  }),
  boon({
    id: 'c_ruin', kind: 'curse', name: 'Ruin', icon: '☠️',
    instantText: 'Lawan kehilangan 40 LP dan semua monster lawan menerima 15 damage.',
    instant: [dmg('foe', 40), dmg('allEnemy', 15)],
    flavor: 'Satu tanda, satu kehancuran.',
  }),
  boon({
    id: 'c_thief', kind: 'curse', name: 'Thief', icon: '🕯️',
    instantText: 'Lawan membuang 2 kartu acak.',
    passiveText: 'Semua monster lawan kehilangan 5 ATK.',
    mods: { atk: -5 },
    instant: [discard(2)],
    flavor: 'Mereka tak akan tahu apa yang hilang.',
  }),

  // ========================= KUTUKAN (TAMBAHAN) =======================
  boon({
    id: 'c_dread', kind: 'curse', name: 'Dread', icon: '🌑',
    instantText: 'Lawan kehilangan 25 LP.',
    passiveText: 'Semua monster lawan kehilangan 5 ATK.',
    mods: { atk: -5 },
    instant: [dmg('foe', 25)],
    flavor: 'Bayangan yang membisikkan ketakutan.',
  }),
  boon({
    id: 'c_decay', kind: 'curse', name: 'Decay', icon: '🦠',
    passiveText: 'Monster Active lawan menerima 10 damage di awal setiap giliran lawan dan semua monster lawan kehilangan 5 DEF.',
    mods: { wither: 10, def: -5 },
    flavor: 'Lapuk perlahan dari dalam.',
  }),
  boon({
    id: 'c_shatter', kind: 'curse', name: 'Shatter', icon: '🔨',
    instantText: 'Semua monster lawan menerima 15 damage.',
    passiveText: 'Semua monster lawan kehilangan 10 DEF.',
    mods: { def: -10 },
    instant: [dmg('allEnemy', 15)],
    flavor: 'Retak seribu sebelum tumbang.',
  }),
  boon({
    id: 'c_tax', kind: 'curse', name: 'Exhaustion', icon: '⏳',
    instantText: 'Lawan membuang 1 kartu acak.',
    passiveText: 'Semua monster lawan kehilangan 8 ATK.',
    mods: { atk: -8 },
    instant: [discard(1)],
    flavor: 'Waktu terasa merampas tenaga.',
  }),
  boon({
    id: 'c_doom', kind: 'curse', name: 'Doom', icon: '🔮',
    instantText: 'Lawan kehilangan 30 LP dan semua monster lawan menerima 10 damage.',
    passiveText: 'Monster Active lawan menerima 8 damage di awal setiap giliran lawan.',
    mods: { wither: 8 },
    instant: [dmg('foe', 30), dmg('allEnemy', 10)],
    flavor: 'Gema dari jurang yang tak berdasar.',
  }),
].map((b, index) => {
  const item = boon(b, index);
  return [item.id, item];
}));

export const BLESSINGS = Object.values(BOONS).filter((b) => b.kind === 'blessing');
export const CURSES = Object.values(BOONS).filter((b) => b.kind === 'curse');

export function boonMods(p) {
  const total = { atk: 0, def: 0, regen: 0, wither: 0 };
  const ids = [...(p?.boons || []), ...(p?.curses || [])];
  for (const id of ids) {
    const m = BOONS[id]?.mods;
    if (!m) continue;
    for (const k of Object.keys(total)) total[k] += m[k] || 0;
  }
  return total;
}

export function rollOffer(ownedBlessings = [], ownedCurses = [], rand = Math.random) {
  const pick = (pool, owned) => {
    const fresh = pool.filter((b) => !owned.includes(b.id));
    const src = fresh.length ? fresh : pool;
    return src[Math.floor(rand() * src.length)];
  };
  return [pick(BLESSINGS, ownedBlessings).id, pick(CURSES, ownedCurses).id];
}