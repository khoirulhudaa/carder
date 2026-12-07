// Kartu Boon: kartu spesial (BUKAN bagian dari CARDS / deck).
// Muncul setiap ada monster di spot Active yang mati, di kubu mana pun.
// Tiap tawaran = 2 kartu: 1 Blessing (buff diri) + 1 Curse (debuff lawan).
//
//  - Blessing : dipasang ke pemilihnya (p.boons)  -> menguntungkan monster & LP pemilih
//  - Curse    : dipasang ke LAWAN pemilih (p.curses) -> melemahkan monster & LP lawan
//
// Field tampilan:
//   img         : thumbnail kartu, taruh di public/boon/<id>.jpg (kalau belum ada tampil ikon emoji)
//   instantText : teks efek sekali jalan saat dipilih (badge "Instant")
//   passiveText : teks efek permanen sepanjang duel (badge "Duel-long")
//   desc        : gabungan keduanya (untuk tooltip & daftar boon aktif)
//
// mods (permanen, berlaku untuk SEMUA monster di sisi itu):
//   atk, def : tambahan stat (negatif untuk curse)
//   regen    : monster Active sisi itu pulih sebesar ini tiap awal giliran sisi itu
//   wither   : monster Active sisi itu menerima damage sebesar ini tiap awal giliran sisi itu
// instant (dijalankan sekali saat dipilih, relatif ke SIDE PEMILIH):
//   daftar efek dari effects.js ('me' = pemilih, 'foe' = lawan, 'allAlly', 'allEnemy')
import { fx } from './effects.js';

const { dmg, heal, draw, discard } = fx;

const boon = (b) => ({
  mods: {},
  instantText: null,
  passiveText: null,
  ...b,
  img: `/boon/${b.id}.jpg`,
  desc: [b.instantText, b.passiveText].filter(Boolean).join(' '),
});

export const BOONS = Object.fromEntries([
  // ============================ BLESSING ============================
  boon({
    id: 'b_fury', kind: 'blessing', name: 'Blazing Oath', icon: '🔥',
    passiveText: 'All your monsters gain +10 ATK.',
    mods: { atk: 10 },
    flavor: 'Sumpah yang dibakar, bukan diucapkan.',
  }),
  boon({
    id: 'b_bulwark', kind: 'blessing', name: 'Stoneward', icon: '🛡️',
    instantText: 'Heal all your monsters for 20.',
    passiveText: 'All your monsters gain +15 DEF.',
    mods: { def: 15 },
    instant: [heal('allAlly', 20)],
    flavor: 'Batu tak pernah mundur.',
  }),
  boon({
    id: 'b_spring', kind: 'blessing', name: 'Fountain Blessing', icon: '💧',
    instantText: 'Restore 50 LP.',
    passiveText: 'Your Active monster heals 15 at the start of each of your turns.',
    mods: { regen: 15 },
    instant: [heal('me', 50)],
    flavor: 'Mata air yang tak pernah kering.',
  }),
  boon({
    id: 'b_insight', kind: 'blessing', name: "Sage's Gift", icon: '📖',
    instantText: 'Draw 2 cards.',
    instant: [draw(2)],
    flavor: 'Pengetahuan adalah senjata pertama.',
  }),
  boon({
    id: 'b_vigor', kind: 'blessing', name: "Champion's Vigor", icon: '🏅',
    passiveText: 'All your monsters gain +5 ATK and +5 DEF. Your Active heals 5 each turn.',
    mods: { atk: 5, def: 5, regen: 5 },
    flavor: 'Juara dibentuk oleh kekalahan.',
  }),

  // ============================= CURSE ==============================
  boon({
    id: 'c_weaken', kind: 'curse', name: 'Hex of Frailty', icon: '💀',
    passiveText: 'All enemy monsters lose 10 ATK.',
    mods: { atk: -10 },
    flavor: 'Tangan mereka tiba-tiba terasa berat.',
  }),
  boon({
    id: 'c_rust', kind: 'curse', name: 'Rust Curse', icon: '🧪',
    passiveText: 'All enemy monsters lose 15 DEF.',
    mods: { def: -15 },
    flavor: 'Baja pun berkarat bila dikutuk.',
  }),
  boon({
    id: 'c_wither', kind: 'curse', name: 'Withering Brand', icon: '🥀',
    passiveText: 'The enemy Active monster takes 15 damage at the start of each enemy turn.',
    mods: { wither: 15 },
    flavor: 'Cap yang menggerogoti sedikit demi sedikit.',
  }),
  boon({
    id: 'c_ruin', kind: 'curse', name: 'Mark of Ruin', icon: '☠️',
    instantText: 'The enemy loses 40 LP and all enemy monsters take 15 damage.',
    instant: [dmg('foe', 40), dmg('allEnemy', 15)],
    flavor: 'Satu tanda, satu kehancuran.',
  }),
  boon({
    id: 'c_thief', kind: 'curse', name: "Thief's Hex", icon: '🕯️',
    instantText: 'The enemy discards 2 random cards.',
    passiveText: 'All enemy monsters lose 5 ATK.',
    mods: { atk: -5 },
    instant: [discard(2)],
    flavor: 'Mereka tak akan tahu apa yang hilang.',
  }),
].map((b) => [b.id, b]));

export const BLESSINGS = Object.values(BOONS).filter((b) => b.kind === 'blessing');
export const CURSES = Object.values(BOONS).filter((b) => b.kind === 'curse');

// Jumlahkan semua modifier yang menempel pada satu sisi (p = state pemain).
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

// Buat tawaran: 1 Blessing + 1 Curse. Utamakan yang belum dimiliki.
//   ownedBlessings : id blessing yang sudah dimiliki pemilih
//   ownedCurses    : id curse yang sudah menempel pada lawan
export function rollOffer(ownedBlessings = [], ownedCurses = [], rand = Math.random) {
  const pick = (pool, owned) => {
    const fresh = pool.filter((b) => !owned.includes(b.id));
    const src = fresh.length ? fresh : pool;
    return src[Math.floor(rand() * src.length)];
  };
  return [pick(BLESSINGS, ownedBlessings).id, pick(CURSES, ownedCurses).id];
}