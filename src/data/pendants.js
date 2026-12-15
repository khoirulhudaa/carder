// Data PENDANT: item pendamping yang dipasang di deck. Bukan kartu: tidak masuk deck, tangan, atau koleksi.
// SEMUA efek aktif OTOMATIS selama duel (tidak ada yang perlu diklik).
//
// rules (pasif): emptyBonus, adaptive, retreatDiscount, bonusChance, bonusMax, handBonus,
//                firstStrike, openingDraw, foeOpeningMinus, reviveOnce
// procs (pemicu otomatis): { on, every, op, n, to }
//   on    : 'turn' (awal giliranmu) | 'draw' (kamu mengambil kartu) | 'summon' | 'attack'
//           'allyKo' (monstermu mati) | 'foeKo' (monster lawan mati) | 'anyKo' (monster mana pun mati)
//   every : aktif tiap N kali pemicu (turn + every 2 = tiap 2 giliranmu)
//   op    : heal, healLp, dmg, dmgLp, atk, def, hp, shield, energy, pull, draw, stun, drain, autoSwap
//   to    : 'active' | 'all' | 'random' | 'weakest' | 'src' (monster yang memicu)
// Ubah angka cukup di file ini; deskripsi dibuat otomatis.

export const RANK_ORDER = ['S+', 'S', 'A', 'B'];
export const ABILITY_TEXT = {}; // tidak ada lagi kemampuan manual (export dipertahankan agar import lama aman)

// ---------- teks deskripsi otomatis ----------
const WHO = { active: 'your Active', all: 'all your monsters', random: 'a random ally', weakest: 'your weakest monster', src: 'that monster' };
const FOE = { active: 'the enemy Active', all: 'all enemy monsters', random: 'a random enemy' };
const EFFECT = {
  heal: (p) => `heal ${WHO[p.to]} ${p.n}`,
  healLp: (p) => `restore ${p.n} LP`,
  dmg: (p) => `deal ${p.n} damage to ${FOE[p.to]}`,
  dmgLp: (p) => `deal ${p.n} damage to enemy LP`,
  atk: (p) => `give ${WHO[p.to]} +${p.n} ATK`,
  def: (p) => `give ${WHO[p.to]} +${p.n} DEF`,
  hp: (p) => `give ${WHO[p.to]} +${p.n} max HP`,
  shield: (p) => `Shield ${WHO[p.to]}`,
  energy: (p) => `add ${p.n} energy to a monster that needs it`,
  pull: (p) => `move ${p.n} energy from Bench to Active`,
  draw: (p) => `draw ${p.n} card`,
  stun: () => 'Freeze the enemy Active',
  drain: (p) => `remove ${p.n} energy from the enemy Active`,
  autoSwap: () => 'swap a badly hurt Active with a healthier Bench monster',
};
const WHEN = {
  turn: ['At the start of your turn', (n) => `Every ${n} turns`],
  draw: ['When you draw', (n) => `Every ${n} draws`],
  summon: ['When you summon', (n) => `Every ${n} summons`],
  attack: ['When you attack', (n) => `Every ${n} attacks`],
  allyKo: ['When your monster is KO\'d', (n) => `Every ${n} of your KOs`],
  foeKo: ['When an enemy is KO\'d', (n) => `Every ${n} enemy KOs`],
  anyKo: ['When any monster is KO\'d', (n) => `Every ${n} KOs`],
};
const RULE_TEXT = {
  emptyBonus: () => 'Energy attached to a monster with no energy counts double.',
  adaptive: () => 'Attached energy becomes the element your monster still needs.',
  retreatDiscount: (n) => `Retreat cost -${n}.`,
  bonusChance: (n) => `Bonus energy cards +${Math.round(n * 100)}% more often.`,
  bonusMax: (n) => `+${n} bonus energy card per duel.`,
  handBonus: (n) => `Hand limit +${n}.`,
  stealHand: (n) => `Every ${n} of your turns, steal a random card from the opponent's hand.`,
  stealDeck: (n) => `Every ${n} of your turns, take a random card from the opponent's deck.`,
  tollGate: (n) => `Every ${n} of your turns, the opponent discards a random card.`,
  energyThief: (n) => `At the start of your turn, move ${n} energy from the enemy Active to yours.`,
  ironActive: () => "When your Active is KO'd, your monsters can't be attacked next turn.",
  ironBench: () => "When your last Bench monster is KO'd, your monsters can't be attacked next turn.",
  boonSlot: (n) => `+${n} Boon slot.`,
  lastBreath: () => 'Once per duel, when your LP would hit 0, stay alive with 25% LP.',
  openingShield: () => "Monsters you place on your first turn get a barrier that blocks all damage until the end of the opponent's next turn.",
  guardShield: () => "When your Active's HP drops below 100 (if its base HP is above 120) or below 50 (if its base HP is 120 or less), it gets a barrier that blocks all damage until the end of the opponent's next turn. Once per monster.",
  firstStrike: () => 'Your opening monster can attack on its first turn.',
  openingDraw: (n) => `+${n} card in your opening hand.`,
  foeOpeningMinus: (n) => `Opponent starts with ${n} fewer card.`,
  reviveOnce: () => 'Once per duel, your first KO\'d monster returns with half HP.',
};
export const procText = (p) => EFFECT[p.op](p);
const describe = (rules, procs) => [
  ...Object.entries(rules).map(([k, v]) => RULE_TEXT[k]?.(v)),
  ...procs.map((p) => `${(p.every || 1) > 1 ? WHEN[p.on][1](p.every) : WHEN[p.on][0]}: ${procText(p)}.`),
].filter(Boolean).join(' ');

// kartu spell netral yang sudah menjadi pendant (kartunya disembunyikan dari deck builder)
export const PENDANT_FROM_CARD = {};
export const RETIRED_CARDS = new Set();

// Gambar pendant: file di public/pendant/<nomor>.jpeg. Tambah baris di sini kalau ada file baru.
// Pendant tanpa gambar menampilkan emoji.
const PENDANT_IMG = {
  pd_vial: 26,            // Overcharge Vial (terbagus)
  pd_seal: 24,            // Champion's Seal (terbagus)
  pd_supernova: 1,        // Starfall Nova
  pd_elite: 2,            // Elite Ignatius
  pd_emeritus: 18,        // Professor Oakheart (terbagus)
  pd_juara: 21,           // Champion Cynara (terbagus)
  pd_komandan: 18,        // Commander Zenith (terbagus)
  pd_prism: 3,            // Prism Lens
  pd_siphon: 4,           // Siphon Ring
  pd_bangkit: 5,          // Revive Rite
  pd_kapten: 6,           // Captain Aurelia
  pd_kolektor: 7,         // Collector Vesper
  pd_peledak: 8,          // Blaster Rex
  pd_pemburu: 9,          // Hunter Draven
  pd_pendeta: 10,         // Priestess Lumen
  pd_penjaga_makam: 11,   // Gravekeeper Mort
  pd_perawat: 12,         // Nurse Jolie
  pd_rival: 13,           // Rival Gareth
  pd_spark: 14,           // Spark Core
  pd_dynamo: 15,          // Bonus Dynamo
  pd_key: 16,             // Rift Key
  pd_badge: 17,           // Vanguard Badge
  pd_aliran: 19,          // Power Surge
  pd_bijak: 20,           // Sage Elowen
  pd_detektif: 22,        // Detective Noir
  pd_insinyur: 23,        // Engineer Voltz
  pd_pelatih: 25,         // Coach Granite
  pd_pengintai: 27,       // Scout Kestrel
    // pendant lama yang belum punya gambar
  pd_penjaga: 28, pd_penjelajah: 29, pd_petani: 30, pd_profesor: 31,
  pd_boots: 32, pd_pouch: 33, pd_scout: 34, pd_perisai: 35,
  pd_kadet: 36, pd_medis: 37, pd_nelayan: 38, pd_peneliti: 39,
  // pendant baru
  pd_eclipse: 40, pd_phoenix: 41, pd_worldtree: 42, pd_hourglass: 43,
  pd_thorncrest: 44, pd_bloodfang: 45, pd_voidcrown: 46, pd_aegis: 47,
  pd_tidecharm: 48, pd_luckycoin: 49,
  pd_lantern: 50, pd_anvil: 51, pd_compass: 52, pd_warbell: 53,
  pd_mosslocket: 54, pd_embercoal: 55,
  pd_ribbon: 56, pd_buckler: 57, pd_whistle: 58, pd_candle: 59,
  pd_komandan: 60,        
  pd_stormhorn: 61, pd_mirrorshard: 62, pd_bastion: 63, pd_sigil: 64
};

const P = (id, name, rank, icon, flavor, rules, procs) => ({
  id, name, rank, icon, flavor, rules, procs,
  desc: describe(rules, procs),
  img: PENDANT_IMG[id] ? `/pendant/${PENDANT_IMG[id]}.jpeg` : null,
  ability: null,
});
const C = (cardId, id, ...rest) => {
  PENDANT_FROM_CARD[cardId] = id;
  // RETIRED_CARDS.add(cardId);
  return P(id, ...rest);
};

// pemicu singkat: t(on, op, n, to, every)
const t = (on, op, n = 1, to = 'active', every = 1) => ({ on, op, n, to, every });

export const PENDANTS = [
  // ============================ S+ ============================
  P('pd_vial', 'Overcharge Vial', 'S+', '⚗️', 'Setetes terakhir yang mengubah segalanya.', {},
    [t('turn', 'energy', 1, 'active', 2), t('foeKo', 'energy', 1)]),
  P('pd_seal', "Champion's Seal", 'S+', '👑', 'Satu tempat lagi untuk berkah juara.', { handBonus: 1, firstStrike: true, boonSlot: 1 },
    [t('turn', 'shield', 1, 'active', 2), t('foeKo', 'draw', 1)]),
  C('sp_supernova', 'pd_supernova', 'Starfall Nova', 'S+', '🌠', 'Bintang mati demi menerangi pasukannya.', {},
    [t('turn', 'dmg', 20, 'all', 2), t('turn', 'heal', 20, 'all', 2), t('allyKo', 'dmg', 20, 'all')]),
  C('trn_elite', 'pd_elite', 'Elite Ignatius', 'S+', '🔥', 'Tantangan terakhir sebelum puncak liga.', {},
    [t('turn', 'dmg', 20, 'random'), t('anyKo', 'dmg', 10, 'all')]),
  C('trn_emeritus', 'pd_emeritus', 'Professor Oakheart', 'S+', '📚', 'Ilmunya setua hutan, semua ia bagikan.', { openingDraw: 1, handBonus: 1 },
    [t('turn', 'draw', 1, 'active', 2), t('draw', 'heal', 10, 'all')]),
  C('trn_juara', 'pd_juara', 'Champion Cynara', 'S+', '🏅', 'Sabuk juara membangkitkan seluruh pasukan.', {},
    [t('turn', 'atk', 10, 'active'), t('foeKo', 'atk', 10, 'all')]),
  C('trn_komandan', 'pd_komandan', 'Commander Zenith', 'S+', '🎖️', 'Satu aba-aba, seluruh barisan bergerak.', {},
    [t('turn', 'atk', 10, 'all', 2), t('summon', 'atk', 20, 'src')]),

  // ============================ S ============================
  P('pd_prism', 'Prism Lens', 'S', '🔮', 'Cahaya selalu menemukan warna yang hilang.', { adaptive: true },
    [t('draw', 'heal', 15, 'active')]),
  P('pd_siphon', 'Siphon Ring', 'S', '💍', 'Tenaga lawan mengalir ke jarimu.', { energyThief: 1 },
    [t('foeKo', 'energy', 1)]),
  C('sp_bangkit', 'pd_bangkit', 'Revive Rite', 'S', '⚰️', 'Yang gugur dipanggil kembali.', { reviveOnce: true },
    [t('allyKo', 'heal', 30, 'all')]),
  C('trn_kapten', 'pd_kapten', 'Captain Aurelia', 'S', '⚓', 'Komandonya jelas, pasukannya tak ragu.', {},
    [t('turn', 'atk', 10, 'all', 2), t('attack', 'shield', 1, 'active', 2)]),
  C('trn_kolektor', 'pd_kolektor', 'Collector Vesper', 'S', '🗃️', 'Koleksinya tak ada habisnya, termasuk milik orang lain.', { stealDeck: 2 },
    [t('draw', 'healLp', 20)]),
  C('trn_peledak', 'pd_peledak', 'Blaster Rex', 'S', '💣', 'Subtil bukan keahliannya.', {},
    [t('turn', 'dmg', 15, 'all', 2), t('anyKo', 'dmgLp', 30)]),
  C('trn_pemburu', 'pd_pemburu', 'Hunter Draven', 'S', '🏹', 'Satu buruan, satu anak panah.', {},
    [t('attack', 'dmg', 15, 'random'), t('foeKo', 'atk', 20, 'active')]),
  C('trn_pendeta', 'pd_pendeta', 'Priestess Lumen', 'S', '🕊️', 'Doa yang menaungi seluruh pasukan.', {},
    [t('turn', 'heal', 25, 'weakest'), t('turn', 'shield', 1, 'active', 3)]),
  C('trn_penjaga_makam', 'pd_penjaga_makam', 'Gravekeeper Mort', 'S', '⚰️', 'Ia tahu di mana semua jiwa disimpan.', {},
    [t('allyKo', 'draw', 1), t('anyKo', 'healLp', 30)]),
  C('trn_perawat', 'pd_perawat', 'Nurse Jolie', 'S', '👩‍⚕️', 'Semua monster pulih sebelum pertandingan berikutnya.', {},
    [t('turn', 'heal', 15, 'all'), t('draw', 'healLp', 20)]),
  C('trn_rival', 'pd_rival', 'Rival Gareth', 'S', '😤', 'Ia datang menantang, lalu mengusir lawan dari arena.', { retreatDiscount: 1 },
    [t('turn', 'dmgLp', 20), t('turn', 'drain', 1, 'active', 3)]),

  // ============================ A ============================
  P('pd_spark', 'Spark Core', 'A', '⚡', 'Percikan pertama selalu paling terang.', { emptyBonus: true },
    [t('summon', 'energy', 1, 'src')]),
  P('pd_dynamo', 'Bonus Dynamo', 'A', '🔋', 'Berdengung setiap kali ada kekurangan tenaga.', { bonusChance: 0.2, bonusMax: 1 },
    [t('draw', 'energy', 1, 'active', 2)]),
  P('pd_key', 'Rift Key', 'A', '🗝️', 'Satu putaran kunci, satu pintu terbuka.', {},
    [t('turn', 'autoSwap'), t('allyKo', 'shield', 1, 'active')]),
  P('pd_badge', 'Vanguard Badge', 'A', '🎖️', 'Garis depan tak menunggu aba-aba.', { firstStrike: true },
    [t('attack', 'atk', 10, 'src', 2)]),
  C('sp_aliran', 'pd_aliran', 'Power Surge', 'A', '🔋', 'Satu tarikan napas, dua kali tenaga.', {},
    [t('turn', 'energy', 1, 'active', 3), t('foeKo', 'energy', 1)]),
  C('trn_bijak', 'pd_bijak', 'Sage Elowen', 'A', '🔮', 'Satu mantra tua, seluruh arena bergetar.', {},
    [t('turn', 'dmg', 10, 'all', 2)]),
  C('trn_detektif', 'pd_detektif', 'Detective Noir', 'A', '🕵️', 'Setiap rahasia lawan terbongkar, lalu dibuang.', { tollGate: 2, foeOpeningMinus: 1 },
    [t('draw', 'dmg', 10, 'random', 2)]),
  C('trn_insinyur', 'pd_insinyur', 'Engineer Voltz', 'A', '🛠️', 'Setiap monster bisa di-upgrade.', {},
    [t('summon', 'shield', 1, 'src'), t('turn', 'def', 10, 'all', 3)]),
  C('trn_pelatih', 'pd_pelatih', 'Coach Granite', 'A', '🧢', 'Latihan keras hari ini, juara esok hari.', {},
    [t('summon', 'hp', 20, 'src'), t('turn', 'atk', 10, 'all', 3)]),
  C('trn_pengintai', 'pd_pengintai', 'Scout Kestrel', 'A', '🔭', 'Melihat celah sebelum lawan sadar.', {},
    [t('attack', 'stun', 1, 'active', 3)]),
  C('trn_penjaga', 'pd_penjaga', 'Warden Basalt', 'A', '🛡️', 'Saat benteng terakhir runtuh, gerbang tertutup.', { ironBench: true },
    [t('turn', 'shield', 1, 'active', 2)]),
  C('trn_penjelajah', 'pd_penjelajah', 'Ranger Sage', 'A', '🧭', 'Jalan pintas yang hanya ia kenal.', { openingDraw: 1 },
    [t('turn', 'energy', 1, 'active', 3), t('turn', 'draw', 1, 'active', 3)]),
  C('trn_petani', 'pd_petani', 'Farmer Willa', 'A', '👩‍🌾', 'Panen besar untuk semua yang lapar.', {},
    [t('turn', 'heal', 25, 'all', 2)]),
  C('trn_profesor', 'pd_profesor', 'Professor Hazelbark', 'A', '👨‍🔬', 'Satu kuliah singkat, tiga ilmu baru.', { openingDraw: 1 },
    [t('turn', 'draw', 1, 'active', 3)]),

  // ============================ B ============================
  P('pd_boots', 'Featherweight Boots', 'B', '👟', 'Mundur tanpa beban.', { retreatDiscount: 1 },
    [t('turn', 'heal', 15, 'active', 2)]),
  P('pd_pouch', 'Deep Pouch', 'B', '👝', 'Selalu ada ruang untuk satu kartu lagi.', { handBonus: 1 },
    [t('draw', 'healLp', 10)]),
  P('pd_scout', 'Scout Lens', 'B', '🔍', 'Melihat lebih jauh sebelum duel dimulai.', { openingDraw: 1 },
    [t('turn', 'draw', 1, 'active', 3)]),
  C('sp_perisai', 'pd_perisai', 'Mystic Guard', 'B', '🔰', 'Cahaya tipis yang menolak satu pukulan.', {},
    [t('turn', 'shield', 1, 'random', 2)]),
  C('trn_kadet', 'pd_kadet', 'Cadet Pip', 'B', '🎒', 'Semangat pemula tak kenal takut.', {},
    [t('attack', 'atk', 10, 'src')]),
  C('trn_medis', 'pd_medis', 'Medic Rowan', 'B', '🩺', 'Perban cepat, senyum lebih cepat.', {},
    [t('turn', 'heal', 15, 'active')]),
  C('trn_peneliti', 'pd_peneliti', 'Researcher Maple', 'B', '🧑‍🔬', 'Catatan kecil, manfaat besar.', { openingDraw: 1 },
    [t('draw', 'healLp', 20)]),

      // ============================ S+ (baru) ============================
  P('pd_eclipse', 'Eclipse Pendant', 'S+', '🌑', 'Saat bulan menutup matahari, lawan berhenti bernapas.', {},
    [t('turn', 'stun', 1, 'active', 3), t('foeKo', 'heal', 30, 'all'), t('foeKo', 'shield', 1, 'active')]),
  P('pd_phoenix', 'Phoenix Feather', 'S+', '🪶', 'Dari abu, selalu ada api yang kembali.', { reviveOnce: true, ironActive: true, handBonus: 1 },
    [t('allyKo', 'draw', 1)]),
  P('pd_worldtree', 'World Tree Seed', 'S+', '🌳', 'Satu benih, satu hutan yang menjaga pasukanmu.', {},
    [t('turn', 'heal', 20, 'all'), t('turn', 'hp', 10, 'active', 2), t('summon', 'heal', 30, 'src')]),
  P('pd_hourglass', 'Chrono Hourglass', 'S+', '⏳', 'Pasir waktu jatuh lebih lambat untuk pemiliknya.', { firstStrike: true, openingDraw: 1 },
    [t('turn', 'draw', 1, 'active', 3), t('turn', 'energy', 1, 'active', 2)]),

  // ============================ S (baru) ============================
  P('pd_thorncrest', 'Thorn Crest', 'S', '🌵', 'Yang menyentuhnya, ikut berdarah.', {},
    [t('allyKo', 'dmg', 20, 'all'), t('summon', 'def', 10, 'src'), t('turn', 'shield', 1, 'active', 3)]),
  P('pd_bloodfang', 'Bloodmoon Fang', 'S', '🦷', 'Setiap gigitan mengembalikan tenaga.', {},
    [t('attack', 'healLp', 20), t('attack', 'heal', 15, 'src'), t('foeKo', 'atk', 10, 'active')]),
  P('pd_stormhorn', 'Stormcaller Horn', 'S', '📯', 'Satu tiupan, badai menjawab.', {},
    [t('attack', 'dmg', 10, 'random'), t('turn', 'dmg', 10, 'all', 3), t('foeKo', 'dmgLp', 20)]),
  P('pd_mirrorshard', 'Mirror Shard', 'S', '🪞', 'Pecahan cermin yang menyalin kartu lawan.', { stealHand: 2 },
    [t('summon', 'shield', 1, 'src')]),
  P('pd_tidecharm', 'Tidal Charm', 'S', '🌊', 'Pasang membawa tenaga, surut membawa pergi beban.', { retreatDiscount: 1 },
    [t('turn', 'pull', 1, 'active', 2), t('summon', 'energy', 1, 'src', 2)]),
  P('pd_luckycoin', 'Lucky Coin', 'S', '🪙', 'Selalu jatuh di sisi yang menguntungkan.', { bonusChance: 0.25, bonusMax: 1 },
    [t('draw', 'energy', 1, 'active', 3), t('foeKo', 'draw', 1)]),

  // ============================ A (baru) ============================
  P('pd_lantern', 'Ghost Lantern', 'A', '🏮', 'Cahayanya menarik tenaga dari yang tak terlihat.', { foeOpeningMinus: 1 },
    [t('turn', 'drain', 1, 'active', 3)]),
  P('pd_anvil', 'Iron Anvil', 'A', '🔨', 'Setiap monster ditempa sebelum maju.', {},
    [t('summon', 'atk', 20, 'src'), t('turn', 'def', 10, 'active', 2)]),
  P('pd_compass', 'Wayfinder Compass', 'A', '🧭', 'Selalu tahu kapan harus mundur.', { openingDraw: 1, retreatDiscount: 1 },
    [t('turn', 'autoSwap'), t('summon', 'draw', 1, 'active', 2)]),
  P('pd_warbell', 'Warbell', 'A', '🔔', 'Dentangnya membangkitkan semangat, juga amarah.', {},
    [t('attack', 'atk', 10, 'all', 2), t('allyKo', 'dmgLp', 20)]),
  P('pd_mosslocket', 'Mossy Locket', 'A', '🌿', 'Yang paling lemah dirawat lebih dulu.', {},
    [t('turn', 'heal', 20, 'weakest'), t('draw', 'heal', 10, 'all')]),
  // ============================ B (baru) ============================
  P('pd_ribbon', 'Lucky Ribbon', 'B', '🎀', 'Pita kecil, ruang lebih besar.', { handBonus: 1 },
    [t('draw', 'heal', 10, 'active')]),
  P('pd_buckler', 'Pocket Buckler', 'B', '🛡️', 'Perisai kecil untuk yang baru datang.', {},
    [t('summon', 'shield', 1, 'src', 2), t('allyKo', 'heal', 15, 'all')]),
  P('pd_whistle', 'Silver Whistle', 'B', '🎵', 'Peluit yang memanggil keberanian.', { openingDraw: 1 },
    [t('summon', 'atk', 10, 'src')]),
  P('pd_candle', 'Hope Candle', 'A', '🕯️', 'Nyalanya kecil, tapi tak pernah padam.', { lastBreath: true },
    [t('allyKo', 'healLp', 30), t('turn', 'healLp', 10, 'active', 2)]),

  // ============================ S+ (baru, gambar 46-47) ============================
  P('pd_voidcrown', 'Void Crown', 'S+', '👁️', 'Mahkota yang melihat isi tangan semua orang, lalu mengambilnya.', { stealHand: 3, tollGate: 3 },
    [t('foeKo', 'draw', 1), t('attack', 'drain', 1, 'active', 3)]),
  P('pd_aegis', 'Aegis of Dawn', 'S+', '🌅', 'Fajar menutup gerbang, tak peduli siapa yang gugur.', { ironActive: true, ironBench: true },
    [t('allyKo', 'heal', 20, 'all'), t('turn', 'shield', 1, 'all', 3)]),
     // ============================ barrier (baru) ============================
  P('pd_bastion', 'Bastion Orb', 'S', '🫧', 'Gelembung pertama selalu yang paling kokoh.', { openingShield: true }, []),
  P('pd_sigil', 'Guardian Sigil', 'A', '🧿', 'Saat nyaris tumbang, segel itu menyala.', { guardShield: true }, []), 
];

export const PENDANT_MAP = Object.fromEntries(PENDANTS.map((p) => [p.id, p]));
export const getPendant = (id) => (id ? PENDANT_MAP[id] || null : null);

// Muat semua gambar pendant di latar belakang supaya sudah ada di cache browser saat
// Deck Builder / pemilih pendant / layar duel dibuka (gambar langsung tampil, tanpa jeda).
// Otomatis jalan sekali saat file ini dimuat; aman dipanggil di server (tanpa Image).
const warm = [];
export function preloadPendantImages() {
  if (typeof Image === 'undefined' || warm.length) return;
  PENDANTS.forEach((p) => {
    if (!p.img) return;
    const im = new Image();
    im.decoding = 'async';
    im.src = p.img;
    warm.push(im); // simpan referensi supaya tidak dibuang sebelum selesai dimuat
  });
}
preloadPendantImages();