import { fx } from './effects.js';
import { CARD_ABILITY } from './cardAbility.js';

const { dmg, heal, buff, tbuff, mana, draw, destroy, stun, burn, shield, token, revive, negate, bounce, discard } = fx;

const LIST = [];

// ---------- helper pembuat kartu ----------
// x.foil : 'rainbow' | 'holo' | 'gold' | 'aurora' | 'cosmic' | 'ember' | 'frost' | 'emerald'  (kartu mengkilap)
// x.tag  : 'GX' | 'EX' | ... (pita spesial di kartu)
// x.img  : URL gambar ilustrasi (thumbnail kartu)
const mon = (id, name, element, rarity, cost, atk, def, hp, icon, race, x = {}, flavor = '') =>
  LIST.push({
    id, type: 'monster', name, element, rarity, cost, atk, def, hp, icon, race,
    kw: x.kw || [], skill: x.skill || null,
    onSummon: x.summon || null, onDeath: x.death || null,
    onStart: x.start || null, onAttack: x.attack || null,
    foil: x.foil || null, tag: x.tag || null, img: x.img || null,
    flavor,
  });

const spell = (id, name, element, rarity, cost, target, effects, icon, flavor = '', extra = {}) =>
  LIST.push({ id, type: 'spell', name, element, rarity, cost, target, fx: effects, icon, flavor, foil: null, tag: null, img: null, ...extra });

const relic = (id, name, element, rarity, cost, bonus, icon, flavor = '', extra = {}) =>
  LIST.push({
    id, type: 'relic', name, element, rarity, cost, target: 'allyMonster',
    atk: bonus.atk || 0, def: bonus.def || 0, hp: bonus.hp || 0, kw: bonus.kw || [], icon, flavor,
    foil: null, tag: null, img: null, ...extra,
  });

const trap = (id, name, element, rarity, cost, trigger, effects, icon, flavor = '', extra = {}) =>
  LIST.push({ id, type: 'trap', name, element, rarity, cost, trigger, fx: effects, icon, flavor, foil: null, tag: null, img: null, ...extra });

const field = (id, name, element, rarity, cost, aura, start, icon, flavor = '', extra = {}) =>
  LIST.push({ id, type: 'field', name, element, rarity, cost, aura, onStart: start, icon, flavor, foil: null, tag: null, img: null, ...extra });

const sk = (name, cost, t, effects) => ({ name, cost, t, fx: effects });

// =====================================================================
//  API 🔥
// =====================================================================
mon('api_kobar', 'Cindermander', 'api', 'C', 1, 600, 200, 500, '🦎', 'Naga', { kw: ['haste'], img: '/api/api1.jpg' }, 'Api kecil yang tak sabar membakar dunia.');
mon('api_pemanah', 'Flarcher', 'api', 'C', 2, 900, 300, 800, '🏹', 'Pemanah', { skill: sk('Ember Shot', 1, 'enemyMonster', [dmg('T', 500)]), img: '/api/api2.jpg' }, 'Anak panahnya tak pernah padam.');
mon('api_ksatria', 'Magmarok', 'api', 'R', 3, 1400, 600, 1300, '⚔️', 'Ksatria', { summon: [burn('randEnemy', 200)], img: '/api/api3.jpg' }, 'Ditempa di dasar kawah gunung berapi.');
mon('api_penyihir', 'Infernix', 'api', 'R', 4, 1500, 500, 1400, '🧙', 'Penyihir', { skill: sk('Inferno Orb', 2, 'enemyMonster', [dmg('T', 1000)]), img: '/api/api4.jpg' }, 'Jubahnya selalu berasap.');
mon('api_phoenix', 'Hoarora', 'api', 'E', 5, 2100, 800, 2000, '🦚', 'Burung Suci', { kw: ['haste'], death: [token('tkn_abu')], img: '/api/api5.jpg' }, 'Dari abu ia lahir kembali, setiap fajar.');
mon('api_naga', 'Charidrake', 'api', 'L', 7, 3200, 1200, 3400, '🐉', 'Naga', { kw: ['pierce'], summon: [dmg('allEnemy', 600)], skill: sk('Hellfire Breath', 3, null, [dmg('allEnemy', 1000)]), img: '/api/api6.jpg' }, 'Satu embusan napasnya membakar seluruh lembah.');

// =====================================================================
//  AIR 💧
// =====================================================================
mon('air_ubur', 'Jellycool', 'air', 'C', 1, 400, 400, 800, '🪼', 'Roh Air', { skill: sk('Mending Drop', 1, 'allyMonster', [heal('T', 500)]) }, 'Menari tenang di arus pasang.');
mon('air_duyung', 'Primarisa', 'air', 'C', 2, 800, 500, 1000, '🧜', 'Peri Air', { start: [heal('me', 300)] }, 'Nyanyiannya menyembuhkan luka batin.');
mon('air_kura', 'Shelltoise', 'air', 'R', 3, 1000, 1100, 1800, '🐢', 'Hewan', { kw: ['taunt'] }, 'Lambat, tapi tak ada yang mampu menembusnya.');
mon('air_es', 'Glacielle', 'air', 'R', 4, 1400, 600, 1500, '🧊', 'Penyihir', { skill: sk('Deep Freeze', 2, 'enemyMonster', [dmg('T', 300), stun('T')]) }, 'Napasnya membekukan waktu.');
mon('air_kraken', 'Kyokraken', 'air', 'E', 5, 2100, 900, 2500, '🐙', 'Monster Laut', { summon: [bounce('randEnemy')] }, 'Tentakelnya menyeret apa pun kembali ke asalnya.');
mon('air_leviathan', 'Wailordyn', 'air', 'L', 7, 2800, 1500, 3800, '🐋', 'Naga Laut', { summon: [heal('me', 1500)], skill: sk('Tidal Cataclysm', 3, null, [dmg('allEnemy', 700), stun('allEnemy')]) }, 'Samudra sendiri yang bangkit dan berbicara.');

// =====================================================================
//  TANAH 🪨
// =====================================================================
mon('tnh_kerikil', 'Geodudle', 'tanah', 'C', 1, 300, 700, 900, '🪨', 'Golem', {}, 'Ia hanya ingin diam. Jangan ganggu.');
mon('tnh_kurcaci', 'Digdugg', 'tanah', 'C', 2, 800, 600, 1100, '⛏️', 'Kurcaci', { summon: [draw(1)] }, 'Selalu menemukan sesuatu di bawah tanah.');
mon('tnh_golem', 'Golemor', 'tanah', 'R', 3, 1200, 1200, 2000, '🗿', 'Golem', { kw: ['taunt'] }, 'Dinding hidup yang berjalan.');
mon('tnh_ksatria', 'Rhyknight', 'tanah', 'R', 4, 1500, 1300, 2200, '🛡️', 'Ksatria', { skill: sk('Earthen Wall', 2, 'allyMonster', [shield('T')]) }, 'Sumpahnya lebih keras dari baja.');
mon('tnh_beruang', 'Ursarock', 'tanah', 'E', 5, 2300, 1200, 2800, '🐻', 'Hewan Buas', { death: [dmg('allEnemy', 600)] }, 'Saat tumbang, gunung ikut bergemuruh.');
mon('tnh_titan', 'Tyranitan', 'tanah', 'L', 7, 2800, 2000, 4500, '🏔️', 'Titan', { kw: ['taunt', 'shield'], skill: sk('Quake Smash', 3, null, [dmg('allEnemy', 800)]) }, 'Ia tertidur seribu tahun. Kini ia terjaga.');

// =====================================================================
//  ANGIN 🌪️
// =====================================================================
mon('agn_kolibri', 'Hummiflit', 'angin', 'C', 1, 500, 200, 500, '🐦', 'Burung', { kw: ['haste'] }, 'Sayapnya terlalu cepat untuk dilihat.');
mon('agn_elang', 'Pidgehawk', 'angin', 'C', 2, 900, 300, 800, '🪶', 'Pemburu', { kw: ['haste'] }, 'Matanya menangkap bayangan di ketinggian.');
mon('agn_ninja', 'Galeninja', 'angin', 'R', 3, 1300, 400, 1100, '🥷', 'Ninja', { kw: ['haste'], skill: sk('Flash Cut', 1, 'enemyMonster', [dmg('T', 500)]) }, 'Menghilang sebelum angin berembus.');
mon('agn_topan', 'Twisterus', 'angin', 'R', 4, 1400, 600, 1500, '🌪️', 'Penyihir', { summon: [draw(1)] }, 'Menggulung rahasia dari seluruh penjuru.');
mon('agn_griffin', 'Bravigriff', 'angin', 'E', 5, 2100, 800, 2100, '🦅', 'Makhluk Langit', { kw: ['haste', 'pierce'] }, 'Cakarnya menembus zirah paling tebal.');
mon('agn_rajawali', 'Raygale', 'angin', 'L', 7, 3000, 1000, 3000, '🌀', 'Roh Angin', { summon: [draw(2)], skill: sk('Ruinous Typhoon', 3, null, [dmg('allEnemy', 900)]) }, 'Badai pertama di dunia, masih marah.');
mon('agn_sylph', 'Zephyrine', 'angin', 'E', 5, 2200, 800, 2100, '🧝‍♀️', 'Peri Angin', {
  foil: 'aurora', kw: ['haste'],
  summon: [draw(1), buff('allAlly', { atk: 200 })],
}, 'Ia berbisik pada badai, dan badai menurut.');
// =====================================================================
//  PETIR ⚡
// =====================================================================
mon('ptr_tikus', 'Pikazzle', 'petir', 'C', 1, 500, 200, 500, '🐭', 'Hewan', { summon: [dmg('foe', 300)] , img: '/listrik/ls9.jpg'}, 'Gigitan kecil, setrum besar.');
mon('ptr_robot', 'Magnebolt', 'petir', 'C', 2, 1000, 400, 700, '🤖', 'Mekanik', { skill: sk('Zap Jolt', 1, 'enemyMonster', [dmg('T', 400)]) , img: '/listrik/ls10.jpg'}, 'Dirakit dari sisa menara petir.');
mon('ptr_dukun', 'Voltaman', 'petir', 'R', 3, 1300, 400, 1100, '🌩️', 'Dukun', { skill: sk('Thunder Call', 2, 'enemyMonster', [dmg('T', 900)]) , img: '/listrik/ls11.jpg'}, 'Memanggil langit lewat tarian.');
mon('ptr_serigala', 'Jolteron', 'petir', 'R', 4, 1900, 500, 1500, '🐺', 'Hewan Buas', { kw: ['haste'] , img: '/listrik/ls12.jpg'}, 'Larinya meninggalkan bekas hangus.');
mon('ptr_valkyrie', 'Voltkyrie', 'petir', 'E', 5, 2200, 700, 1900, '👸', 'Valkyrie', { kw: ['pierce'], summon: [dmg('randEnemy', 700)] , img: '/listrik/ls13.jpg'}, 'Tombaknya adalah petir yang memadat.');
mon('ptr_raja', 'Zekrovolt', 'petir', 'L', 7, 3300, 900, 3200, '👑', 'Dewa Petir', { skill: sk("Heaven's Wrath", 4, null, [dmg('allEnemy', 1200), dmg('foe', 800)]) , img: '/listrik/ls14.jpg'}, 'Ketika ia marah, malam menjadi siang.');

// =====================================================================
//  ALAM 🌿
// =====================================================================
mon('alm_tunas', 'Bulbsprig', 'alam', 'C', 1, 400, 300, 900, '🌱', 'Tumbuhan', { start: [heal('src', 300)] }, 'Tumbuh sedikit lebih kuat tiap pagi.');
mon('alm_peri', 'Sylvafae', 'alam', 'C', 2, 800, 400, 1000, '🧚', 'Peri', { summon: [heal('me', 500)] }, 'Serbuk sarinya menyembuhkan.');
mon('alm_rusa', 'Viridear', 'alam', 'R', 3, 1200, 700, 1600, '🦌', 'Hewan', { skill: sk("Nature's Gift", 1, 'allyMonster', [heal('T', 700)]) }, 'Tanduknya bertunas di setiap musim semi.');
mon('alm_druid', 'Torroot', 'alam', 'R', 4, 1400, 800, 1800, '🍃', 'Druid', { summon: [token('tkn_sulur')] }, 'Berbicara dengan akar-akar tua.');
mon('alm_ent', 'Trevenent', 'alam', 'E', 5, 2000, 1500, 3000, '🌳', 'Roh Hutan', { kw: ['taunt'], start: [heal('me', 400)] }, 'Berdiri sejak sebelum kerajaan pertama.');
mon('alm_dewi', 'Celebrine', 'alam', 'L', 7, 2600, 1400, 3800, '🌸', 'Dewi', { summon: [heal('allAlly', 1000)], death: [revive(4)] }, 'Selama ada hutan, ia tak akan benar-benar pergi.');

// =====================================================================
//  CAHAYA ✨
// =====================================================================
mon('chy_anak', 'Togelet', 'cahaya', 'C', 1, 500, 400, 700, '👼', 'Malaikat', { summon: [heal('me', 400)] }, 'Tawanya menghangatkan medan perang.');
mon('chy_pendeta', 'Litlume', 'cahaya', 'C', 2, 700, 600, 1000, '🕯️', 'Pendeta', { skill: sk('Blessing Light', 1, 'allyMonster', [buff('T', { atk: 300 })]) }, 'Doanya menyalakan keberanian.');
mon('chy_paladin', 'Galladin', 'cahaya', 'R', 3, 1300, 900, 1700, '🗡️', 'Paladin', { kw: ['shield'] }, 'Cahaya melindunginya dari serangan pertama.');
mon('chy_unicorn', 'Unicornyx', 'cahaya', 'R', 4, 1500, 800, 1800, '🦄', 'Hewan Suci', { skill: sk('Holy Remedy', 2, 'allyMonster', [heal('T', 1000), heal('me', 500)]) }, 'Tanduknya menghapus luka apa pun.');
mon('chy_agung', 'Archeon', 'cahaya', 'E', 5, 2200, 1000, 2300, '😇', 'Malaikat', { kw: ['shield'], summon: [buff('allAlly', { atk: 200 })] }, 'Sayapnya menaungi seluruh pasukan.');
mon('chy_serafim', 'Seraphiro', 'cahaya', 'L', 7, 2900, 1300, 3600, '🌟', 'Serafim', { kw: ['shield'], summon: [heal('me', 2000)], skill: sk('Final Judgment', 4, 'enemyMonster', [destroy('T')]) }, 'Putusannya mutlak, cahayanya tak berampun.');

// =====================================================================
//  GELAP 🌑
// =====================================================================
mon('glp_kelelawar', 'Zubbat', 'gelap', 'C', 1, 500, 200, 500, '🦇', 'Hewan', { kw: ['lifesteal'] }, 'Menghisap bayangan dan mangsa.');
mon('glp_hantu', 'Gastlurk', 'gelap', 'C', 2, 800, 300, 800, '👻', 'Hantu', { summon: [discard(1)] }, 'Mencuri kartu dari tangan lawan.');
mon('glp_vampir', 'Vamprobat', 'gelap', 'R', 3, 1300, 500, 1300, '🧛', 'Vampir', { kw: ['lifesteal'] }, 'Elegan, haus, dan abadi.');
mon('glp_maut', 'Dusknight', 'gelap', 'R', 4, 1800, 800, 1700, '💀', 'Undead', { death: [token('tkn_tengkorak')] }, 'Mati sekali tidak cukup baginya.');
mon('glp_iblis', 'Gengaroth', 'gelap', 'E', 5, 2300, 700, 2100, '👹', 'Iblis', { kw: ['lifesteal'], skill: sk('Umbral Rake', 2, 'enemyMonster', [dmg('T', 1000)]) }, 'Bayangan yang belajar menggigit.');
mon('glp_raja', 'Darkreign', 'gelap', 'L', 7, 3200, 1100, 3300, '😈', 'Raja Iblis', { kw: ['lifesteal', 'pierce'], summon: [destroy('randEnemy')] }, 'Kehadirannya saja sudah memadamkan harapan.');

// =====================================================================
//  ★ KARTU BARU — MONSTER ★
// =====================================================================

// ---------- API ----------
mon('api_gladiator', 'Blazaxe', 'api', 'R', 3, 1500, 500, 1200, '🪓', 'Prajurit', { kw: ['haste'], summon: [dmg('foe', 300)], img: '/api/api7.jpg' }, 'Arena adalah rumahnya, bara adalah teman setianya.');
mon('api_rubah', 'Vulpyrix', 'api', 'E', 5, 2300, 700, 1900, '🦊', 'Roh Rubah', { foil: 'holo', summon: [burn('randEnemy', 300)], img: '/api/api8.jpg' }, 'Tiap ekornya menyimpan satu api yang berbeda.');
mon('api_ifrit', 'Volcanifrit', 'api', 'L', 8, 3800, 1200, 3600, '🧞', 'Jin Api', {
  foil: 'ember', tag: 'GX', kw: ['pierce'],
  summon: [dmg('allEnemy', 800)],
  skill: sk('Solar Detonation', 4, null, [dmg('allEnemy', 1500), burn('randEnemy', 400)]),
  img: '/api/api9.jpg',
}, 'Gurun pun meleleh saat ia terbangun dari lampunya.');

// ---------- AIR ----------
mon('air_siren', 'Corsiren', 'air', 'R', 3, 1100, 700, 1600, '🐚', 'Peri Air', { summon: [heal('allAlly', 300)] }, 'Lagunya memanggil pasang naik.');
mon('air_hiu', 'Sharpendo', 'air', 'E', 5, 2400, 800, 2200, '🦈', 'Monster Laut', { foil: 'holo', kw: ['haste'], summon: [dmg('randEnemy', 600)] }, 'Mencium darah dari seberang samudra.');
mon('air_poseidon', 'Poseidreon', 'air', 'L', 8, 3200, 1800, 4400, '🔱', 'Dewa Laut', {
  foil: 'frost', tag: 'GX', kw: ['taunt'],
  summon: [heal('allAlly', 800), stun('randEnemy')],
  skill: sk('World Maelstrom', 4, null, [dmg('allEnemy', 1100), stun('allEnemy')]),
}, 'Trisulanya membelah lautan menjadi dua.');

// ---------- TANAH ----------
mon('tnh_armadilo', 'Sandshard', 'tanah', 'R', 3, 900, 1400, 1900, '🦔', 'Hewan', { kw: ['shield'] }, 'Kulitnya berkilau, tak satu pun taring mampu menembus.');
mon('tnh_cacing', 'Dunetrix', 'tanah', 'E', 5, 2500, 900, 2600, '🪱', 'Monster Pasir', { foil: 'holo', summon: [stun('randEnemy')], death: [dmg('allEnemy', 400)] }, 'Gurun bergetar sebelum ia muncul.');
mon('tnh_atlas', 'Atlasdon', 'tanah', 'L', 8, 3200, 2600, 5200, '🌍', 'Titan', {
  foil: 'gold', tag: 'GX', kw: ['taunt', 'shield'],
  skill: sk('World Tremor', 4, null, [dmg('allEnemy', 1200), stun('allEnemy')]),
}, 'Langit tidak jatuh selama pundaknya masih kuat.');

// ---------- ANGIN ----------
mon('agn_kupu', 'Butterbreeze', 'angin', 'R', 3, 1200, 400, 1100, '🦋', 'Serangga', { kw: ['haste'], skill: sk('Gale Powder', 1, 'allyMonster', [buff('T', { atk: 300 })]) }, 'Satu kepak sayap, satu badai di seberang dunia.');
mon('agn_pegasus', 'Skydash', 'angin', 'E', 5, 2200, 800, 2200, '🐴', 'Makhluk Langit', { foil: 'holo', kw: ['haste'], summon: [buff('allAlly', { atk: 200 })] }, 'Berlari di atas awan, membawa angin bersamanya.');
mon('agn_zephyros', 'Tornadzeph', 'angin', 'L', 8, 3500, 1000, 3400, '🌬️', 'Dewa Angin', {
  foil: 'aurora', tag: 'GX', kw: ['haste', 'pierce'],
  summon: [draw(2), dmg('allEnemy', 500)],
  skill: sk('Skyward Gust', 3, null, [dmg('allEnemy', 1000), bounce('randEnemy')]),
}, 'Napasnya adalah musim yang berganti.');

// ---------- PETIR ----------
mon('ptr_kumbang', 'Vikabolt', 'petir', 'R', 3, 1300, 600, 1200, '🪲', 'Serangga', { kw: ['haste'], summon: [dmg('foe', 400)] , img: '/listrik/ls15.jpg'}, 'Sayap logamnya berdengung dengan arus tinggi.');
mon('ptr_tesla', 'Magnezapp', 'petir', 'E', 5, 2400, 900, 2400, '⚙️', 'Mekanik', { foil: 'holo', kw: ['pierce'], skill: sk('Coil Flash', 2, 'enemyMonster', [dmg('T', 1200)]) , img: '/listrik/ls16.jpg'}, 'Hasil karya ilmuwan yang tak pernah tidur.');
mon('ptr_zeus', 'Zapzeus', 'petir', 'L', 8, 4000, 1000, 3600, '⚡', 'Dewa Petir', {
  foil: 'rainbow', tag: 'GX', kw: ['pierce', 'haste'],
  summon: [dmg('allEnemy', 700)],
  skill: sk('Olympian Bolt', 4, null, [dmg('allEnemy', 1500), dmg('foe', 1000)]),
  img: '/listrik/ls17.jpg',
}, 'Satu lemparan tombak, seluruh langit menyala.');

// ---------- ALAM ----------
mon('alm_jamur', 'Amoonspore', 'alam', 'R', 3, 1000, 600, 1700, '🍄', 'Tumbuhan', { start: [heal('allAlly', 200)] }, 'Sporanya menyebar kehangatan, bukan racun.');
mon('alm_harimau', 'Meowgrove', 'alam', 'E', 5, 2500, 900, 2300, '🐅', 'Hewan Buas', { foil: 'holo', kw: ['haste'], summon: [dmg('randEnemy', 700)] }, 'Loreng di tubuhnya adalah bayangan daun.');
mon('alm_yggdrasil', 'Yggdrasaur', 'alam', 'L', 8, 2800, 1800, 5000, '🌲', 'Pohon Dunia', {
  foil: 'emerald', tag: 'GX', kw: ['taunt'],
  summon: [heal('allAlly', 1200), token('tkn_sulur')],
  start: [heal('allAlly', 300)],
  death: [revive(5)],
}, 'Akarnya menyentuh setiap alam yang pernah ada.');

// ---------- CAHAYA ----------
mon('chy_fajar', 'Cobalight', 'cahaya', 'R', 3, 1400, 800, 1400, '🤺', 'Ksatria', { kw: ['shield'] }, 'Pedangnya menyala tepat saat matahari terbit.');
mon('chy_sphinx', 'Sphynxeon', 'cahaya', 'E', 5, 2000, 1100, 2400, '🦁', 'Makhluk Suci', { foil: 'holo', summon: [heal('allAlly', 600)], skill: sk('Deadly Riddle', 2, 'enemyMonster', [stun('T')]) }, 'Yang gagal menjawab akan membeku di tempat.');
mon('chy_aurelia', 'Solarelia', 'cahaya', 'L', 8, 3300, 1400, 4000, '🌞', 'Dewi Matahari', {
  foil: 'gold', tag: 'EX', kw: ['shield'],
  summon: [buff('allAlly', { atk: 400 }), heal('allAlly', 800)],
  skill: sk("Heaven's Ray", 4, 'enemyMonster', [destroy('T'), heal('allAlly', 500)]),
}, 'Di mana ia melangkah, malam tak berani menyusul.');

// ---------- GELAP ----------
mon('glp_penyihir', 'Hexmagius', 'gelap', 'R', 3, 1500, 400, 1200, '🧙‍♂️', 'Penyihir', { skill: sk('Hex Blight', 2, 'enemyMonster', [dmg('T', 700), stun('T')]) }, 'Setiap mantranya meninggalkan noda hitam.');
mon('glp_wraith', 'Wraitomb', 'gelap', 'E', 5, 2400, 700, 2000, '🧟', 'Undead', { foil: 'holo', kw: ['lifesteal'], summon: [discard(1)], death: [token('tkn_bayangan')] }, 'Ia tak pernah berhenti memburu jiwa terakhirnya.');
mon('glp_nyx', 'Nyxelia', 'gelap', 'L', 8, 3700, 1200, 3500, '🌑', 'Dewi Malam', {
  foil: 'cosmic', tag: 'GX', kw: ['lifesteal', 'pierce'],
  summon: [destroy('randEnemy'), discard(1)],
  skill: sk('Total Eclipse', 4, null, [dmg('allEnemy', 1100), heal('me', 1000)]),
}, 'Saat ia membuka mata, bintang-bintang padam.');

// ---------- NETRAL ----------
mon('ntr_boneka', 'Woodolly', 'netral', 'C', 1, 400, 500, 900, '🪆', 'Boneka', { kw: ['taunt'] }, 'Tak punya hati, tapi sangat setia.');
mon('ntr_penjaga', 'Bastigate', 'netral', 'R', 3, 1200, 1000, 1700, '💂', 'Penjaga', { kw: ['taunt'] }, 'Tak ada yang lewat tanpa izinnya.');
mon('ntr_alkemis', 'Alchemaze', 'netral', 'R', 4, 1300, 500, 1500, '⚗️', 'Alkemis', { summon: [draw(1)], skill: sk('Magic Elixir', 1, 'allyMonster', [heal('T', 600)]) }, 'Setengah genius, setengah bahaya.');
mon('ntr_prisma', 'Prismadrax', 'netral', 'L', 8, 3600, 1500, 4000, '🌈', 'Naga Prisma', {
  foil: 'rainbow', tag: 'GX', kw: ['pierce'],
  summon: [dmg('allEnemy', 500), heal('allAlly', 500)],
  skill: sk('Prism Annihilation', 4, null, [dmg('allEnemy', 1300), heal('allAlly', 800)]),
}, 'Tujuh warna, tujuh kehancuran.');

// =====================================================================
//  SIHIR
// =====================================================================
spell('sp_bolaapi', 'Blaze Burst', 'api', 'C', 2, 'enemyMonster', [dmg('T', 1000)], '☄️', 'Sederhana, panas, efektif.');
spell('sp_hujan', 'Soothing Rain', 'air', 'C', 2, null, [heal('allAlly', 700)], '🌧️', 'Setiap tetes membawa kehidupan.');
spell('sp_gempa', 'Quake Rumble', 'tanah', 'R', 4, null, [dmg('allEnemy', 800)], '🌋', 'Tanah pun murka.');
spell('sp_badai', 'Whirlwind Draw', 'angin', 'R', 3, 'enemyMonster', [bounce('T'), draw(1)], '🌬️', 'Mengusir musuh dan membawa pengetahuan.');
spell('sp_petir', 'Thunder Crush', 'petir', 'R', 3, 'enemyMonster', [dmg('T', 1400), dmg('foe', 400)], '🌩️', 'Satu sambaran, dua korban.', { img: '/listrik/ls40.jpg' });
spell('sp_pelukan', 'Verdant Hug', 'alam', 'C', 2, null, [heal('me', 1000), heal('allAlly', 500)], '🌼', 'Hutan memeluk anak-anaknya.');
spell('sp_cahaya', 'Smite Beam', 'cahaya', 'E', 4, 'enemyMonster', [destroy('T')], '☀️', 'Tak ada bayangan yang bisa bersembunyi.');
spell('sp_jiwa', 'Soul Siphon', 'gelap', 'R', 3, 'enemyMonster', [dmg('T', 900), heal('me', 900)], '🧿', 'Nyawa berpindah tangan.');
spell('sp_bangkit', 'Revive Rite', 'netral', 'E', 4, null, [revive(5)], '⚰️', 'Yang gugur dipanggil kembali.');
spell('sp_perisai', 'Mystic Guard', 'netral', 'C', 1, 'allyMonster', [shield('T')], '🔰', 'Cahaya tipis yang menolak satu pukulan.');

// ★ sihir baru
spell('sp_ledakan', 'Magma Burst', 'api', 'R', 4, null, [dmg('allEnemy', 1000), burn('randEnemy', 300)], '💥', 'Tanah retak, lahar menyembur.');
spell('sp_pasang', 'Tidal Slam', 'air', 'C', 3, 'enemyMonster', [dmg('T', 700), stun('T')], '🌊', 'Satu hantaman air, satu momen terhenti.');
spell('sp_longsor', 'Rockfall Crush', 'tanah', 'C', 3, 'enemyMonster', [dmg('T', 1200)], '🪨', 'Gunung melepaskan sebagian bebannya.');
spell('sp_semangat', 'Spirit Breeze', 'angin', 'C', 2, 'allyMonster', [buff('T', { atk: 400 }), draw(1)], '🍃', 'Angin dari belakang selalu menguntungkan.');
spell('sp_rantai', 'Chain Lightning Storm', 'petir', 'E', 5, null, [dmg('allEnemy', 1100), dmg('foe', 600)], '⛈️', 'Satu sambaran melompat ke semua.', { foil: 'holo', img: '/listrik/ls41.jpg' });
spell('sp_panen', 'Grand Harvest', 'alam', 'R', 3, null, [heal('allAlly', 900), draw(1)], '🌾', 'Hasil bumi untuk semua yang setia.');
spell('sp_berkah', 'Holy Boon', 'cahaya', 'R', 3, 'allyMonster', [heal('T', 1500), shield('T')], '🙏', 'Doa yang terjawab.');
spell('sp_kutukan', 'Doom Hex', 'gelap', 'E', 5, 'enemyMonster', [destroy('T'), dmg('foe', 700)], '💀', 'Sebut namanya, dan ia pun lenyap.', { foil: 'cosmic' });
spell('sp_supernova', 'Starfall Nova', 'netral', 'L', 6, null, [dmg('allEnemy', 1500), heal('allAlly', 700)], '🌠', 'Bintang mati demi menerangi pasukannya.', { foil: 'rainbow', tag: 'GX' });

// =====================================================================
//  RELIK
// =====================================================================
relic('rl_pedang', 'Blaze Blade', 'api', 'R', 2, { atk: 500 }, '🗡️');
relic('rl_mutiara', 'Tidepearl Charm', 'air', 'C', 2, { hp: 700, def: 200 }, '🦪');
relic('rl_perisai', 'Rock Helm', 'tanah', 'C', 2, { def: 400, hp: 400 }, '🪖');
relic('rl_sepatu', 'Gale Sneakers', 'angin', 'R', 2, { atk: 300, kw: ['haste'] }, '👟');
relic('rl_cincin', 'Volt Band', 'petir', 'E', 3, { atk: 700, kw: ['pierce'] }, '💍', '', { img: '/listrik/ls45.jpg' });
relic('rl_akar', 'Lifeblood Root', 'alam', 'C', 2, { hp: 600, atk: 200 }, '🪴');
relic('rl_jimat', 'Blessed Amulet', 'cahaya', 'R', 2, { atk: 300, def: 300, kw: ['shield'] }, '📿');
relic('rl_taring', 'Nightfang', 'gelap', 'E', 3, { atk: 500, kw: ['lifesteal'] }, '🦷');

// ★ relik baru
relic('rl_mahkota', 'Drake Crown', 'api', 'E', 3, { atk: 600, hp: 400 }, '👑', 'Dipakai raja yang tak pernah kalah.', { foil: 'ember' });
relic('rl_zirah', 'Abyssal Mail', 'air', 'R', 2, { def: 500, hp: 600 }, '🥋', 'Sisiknya dari ikan purba.');
relic('rl_jubah', 'Mosswoven Cloak', 'alam', 'R', 2, { hp: 800, atk: 200, kw: ['taunt'] }, '🧣', 'Dianyam dari lumut dan sinar bulan.');
relic('rl_kristal', 'Starshard Crystal', 'netral', 'L', 4, { atk: 600, def: 400, hp: 600, kw: ['shield'] }, '💠', 'Pecahan dari bintang yang jatuh.', { foil: 'gold', tag: 'EX' });

// =====================================================================
//  JEBAKAN
// =====================================================================
trap('tr_api', 'Flame Snare', 'api', 'C', 2, 'attack', [negate(), burn('trig', 400)], '🔥', 'Membakar siapa pun yang berani menyerang.');
trap('tr_air', 'Aqua Barrier', 'air', 'C', 2, 'attack', [negate(), stun('trig')], '🌊', 'Arus deras menghentikan serbuan.');
trap('tr_tanah', 'Sand Pitfall', 'tanah', 'C', 2, 'summon', [dmg('trig', 600), stun('trig')], '🕳️', 'Tanah runtuh di bawah kaki penyerbu.');
trap('tr_alam', 'Bramble Trap', 'alam', 'R', 3, 'summon', [dmg('trig', 1000), stun('trig')], '🪤', 'Sulur berduri menyambut tamu tak diundang.');
trap('tr_petir', 'Thunder Whirl', 'petir', 'R', 3, 'summon', [dmg('trig', 1500)], '🌀', 'Tersembunyi, lalu menyambar.', { img: '/listrik/ls48.jpg' });
trap('tr_cahaya', 'Sacred Seal', 'cahaya', 'R', 3, 'attack', [negate(), heal('me', 800)], '🔆', 'Serangan menjadi berkah bagi pemiliknya.');
trap('tr_cermin', 'Rebound Mirror', 'netral', 'E', 3, 'attack', [negate(), dmg('trig', 1500)], '🪞', 'Kekuatan penyerang berbalik padanya.');
trap('tr_segel', 'Spell Lock', 'netral', 'R', 2, 'spell', [negate()], '🔮', 'Mantra lawan lenyap tanpa bekas.');
trap('tr_lubang', 'Void Rift', 'gelap', 'E', 4, 'attack', [negate(), destroy('trig')], '🌌', 'Menelan penyerang tanpa sisa.');

// ★ jebakan baru
trap('tr_ranjau', 'Lava Mine', 'api', 'R', 3, 'summon', [dmg('trig', 1200), burn('trig', 300)], '💣', 'Meledak tepat di bawah kaki.');
trap('tr_gelombang', 'Rebound Wave', 'air', 'R', 3, 'attack', [negate(), dmg('trig', 700)], '🫧', 'Serangan terpental bersama ombak.');
trap('tr_pantulan', 'Halo Rebound', 'cahaya', 'E', 4, 'spell', [negate(), heal('me', 1000)], '💫', 'Sihir lawan menjadi penyembuh bagimu.', { foil: 'aurora' });
trap('tr_bayangan', 'Umbra Snare', 'gelap', 'E', 4, 'summon', [destroy('trig')], '🕸️', 'Yang masuk tak pernah keluar.', { foil: 'cosmic' });

// =====================================================================
//  MEDAN
// =====================================================================
field('fd_api', 'Smoldering Volcano', 'api', 'R', 2, { el: 'api', atk: 300, def: 0 }, null, '🌋', 'Monster Api +300 ATK.');
field('fd_air', 'Deep Sea Basin', 'air', 'R', 2, { el: 'air', atk: 0, def: 300 }, [heal('me', 200)], '🌊', 'Monster Air +300 DEF.');
field('fd_tanah', 'Boulder Valley', 'tanah', 'R', 2, { el: 'tanah', atk: 100, def: 400 }, null, '⛰️', 'Monster Tanah kokoh.');
field('fd_angin', 'Skyward Plains', 'angin', 'R', 2, { el: 'angin', atk: 300, def: 0 }, null, '☁️', 'Monster Angin +300 ATK.');
field('fd_petir', 'Tempest Fields', 'petir', 'R', 2, { el: 'petir', atk: 300, def: 0 }, null, '⛈️', 'Monster Petir +300 ATK.');
field('fd_alam', 'Ancient Woods', 'alam', 'R', 2, { el: 'alam', atk: 200, def: 200 }, null, '🌲', 'Monster Alam tumbuh kuat.');
field('fd_gelap', 'Haunted Graveyard', 'gelap', 'R', 2, { el: 'gelap', atk: 300, def: 0 }, null, '🪦', 'Monster Gelap +300 ATK.');

// ★ medan baru
field('fd_kawah', 'Everflame Crater', 'api', 'E', 3, { el: 'api', atk: 500, def: 0 }, null, '🌄', 'Monster Api +500 ATK.', { foil: 'ember' });
field('fd_bulan', 'Crimson Moon Altar', 'gelap', 'E', 3, { el: 'gelap', atk: 400, def: 200 }, null, '🌕', 'Monster Gelap +400 ATK, +200 DEF.', { foil: 'cosmic' });

// =====================================================================
//  ★★ GELOMBANG 2 — 20 KARTU BARU ★★
// =====================================================================

// ---------- MONSTER ----------
mon('api_bom', 'Boomber', 'api', 'C', 2, 1100, 100, 600, '🧨', 'Elemental', { death: [dmg('allEnemy', 400)], img: '/api/api10.jpg' }, 'Rapuh, tapi meledak saat dipecahkan.');
mon('api_panglima', 'Magmarshal', 'api', 'E', 5, 2300, 900, 2200, '⚒️', 'Panglima', { kw: ['haste'], skill: sk('War Cry', 2, null, [buff('allAlly', { atk: 300 })]), img: '/api/api11.jpg' }, 'Teriakannya menyalakan api di setiap prajurit.');
mon('air_embun', 'Dewlette', 'air', 'C', 1, 300, 300, 700, '💦', 'Peri Air', { start: [heal('allAlly', 150)] }, 'Setiap pagi ia menitipkan setetes embun untuk sahabatnya.');
mon('air_salju', 'Frostrella', 'air', 'R', 4, 1300, 800, 1800, '❄️', 'Penyihir', { summon: [stun('randEnemy')] }, 'Senyumnya indah, sentuhannya membekukan.');
mon('tnh_pemahat', 'Chiselite', 'tanah', 'C', 2, 600, 900, 1300, '🔨', 'Kurcaci', { kw: ['shield'] }, 'Ia memahat perisai sebelum memahat apa pun.');
mon('tnh_wyvern', 'Aerowyrm', 'tanah', 'E', 5, 2200, 1400, 2700, '🦖', 'Naga', { kw: ['taunt'], death: [dmg('foe', 800)] }, 'Saat jatuh, serpihan tubuhnya menghantam lawan.');
mon('agn_pemandu', 'Cloudwhisp', 'angin', 'R', 3, 1000, 500, 1500, '☁️', 'Roh Angin', { summon: [mana(1)] }, 'Menunjukkan jalan pintas lewat langit.');
mon('ptr_belut', 'Eelektrix', 'petir', 'C', 2, 900, 300, 800, '🐍', 'Hewan', { skill: sk('Shock Touch', 2, 'enemyMonster', [stun('T')]) , img: '/listrik/ls18.jpg'}, 'Satu sentuhan, seluruh tubuh lawan kaku.');
mon('alm_lebah', 'Apiqueen', 'alam', 'R', 4, 1300, 700, 1700, '🐝', 'Serangga', { summon: [token('tkn_lebah')] }, 'Dengung sayapnya memanggil pasukan kecil.');
mon('chy_pelindung', 'Guardawn', 'cahaya', 'C', 2, 600, 700, 1100, '⛑️', 'Pelindung', { skill: sk('Guardian Glow', 2, 'allyMonster', [shield('T')]) }, 'Berdiri di depan agar yang lain tak terluka.');
mon('glp_necro', 'Cubonecro', 'gelap', 'R', 4, 1400, 600, 1500, '🦴', 'Necromancer', { summon: [token('tkn_tengkorak')], skill: sk('Raise Dead', 3, null, [revive(3)]) }, 'Bagi dia, kuburan hanyalah gudang.');

// legendaris spesial (mengkilap)
mon('glp_fenrir', 'Fenrifang', 'gelap', 'L', 7, 3500, 800, 3000, '🐕', 'Serigala Raksasa', {
  foil: 'cosmic', tag: 'EX', kw: ['lifesteal', 'haste'],
  summon: [dmg('foe', 800)],
}, 'Ia melolong sekali, dan bulan pun retak.');
mon('api_phoenix_abadi', 'Moltrion', 'api', 'L', 7, 3000, 1000, 3200, '🕊️', 'Burung Suci', {
  foil: 'ember', tag: 'EX', kw: ['haste'],
  summon: [burn('randEnemy', 300)],
  death: [token('tkn_abu'), heal('me', 1500)],
  img: '/api/api12.jpg',
}, 'Setiap kematian hanyalah awal dari api berikutnya.');
mon('ntr_archon', 'Dianarch', 'netral', 'L', 7, 2800, 2200, 4200, '🔷', 'Archon', {
  foil: 'frost', tag: 'EX', kw: ['shield', 'taunt'],
  skill: sk('Prism Guard', 3, null, [shield('allAlly')]),
}, 'Tubuhnya memantulkan cahaya, hatinya memantulkan serangan.');

// ---------- SIHIR ----------
spell('sp_aliran', 'Power Surge', 'netral', 'R', 1, null, [mana(2)], '🔋', 'Satu tarikan napas, dua kali tenaga.');
spell('sp_meteor', 'Comet Rain', 'api', 'E', 5, null, [dmg('allEnemy', 1300)], '🪐', 'Langit runtuh sepotong demi sepotong.', { foil: 'ember' });
spell('sp_tarian', 'Battle Rhythm', 'api', 'C', 2, 'allyMonster', [tbuff('T', 800)], '🥁', 'Genderang berbunyi, darah mendidih, hanya untuk satu giliran.');

// ---------- RELIK ----------
relic('rl_sayap', 'Seraph Wings', 'cahaya', 'E', 3, { atk: 300, hp: 500, kw: ['haste'] }, '🪽', 'Ringan, hangat, dan sangat cepat.', { foil: 'aurora' });

// ---------- JEBAKAN ----------
trap('tr_beku', 'Glacial Snare', 'air', 'R', 3, 'summon', [dmg('trig', 500), stun('trig')], '🥶', 'Lantai berubah menjadi es sebelum kakinya menyentuh.');

// ---------- MEDAN ----------
field('fd_bunga', 'Evergarden Meadow', 'alam', 'E', 3, { el: 'alam', atk: 200, def: 200 }, [heal('me', 300)], '💐', 'Monster Alam +200 ATK/DEF dan memulihkan LP-mu tiap giliran.', { foil: 'emerald' });

// =====================================================================
//  ★★★ GELOMBANG 3 — 49 KARTU BARU (menggenapkan jadi 200) ★★★
// =====================================================================

// ---------- ANGIN ----------
mon('agn_layang', 'Kitewisp', 'angin', 'C', 1, 400, 200, 500, '🪁', 'Roh Angin', { summon: [draw(1)] }, 'Terbang tinggi, membawa kabar baru.');
mon('agn_penari', 'Oricario', 'angin', 'R', 3, 1100, 500, 1300, '💃', 'Penari', { kw: ['haste'], skill: sk('Whirl Dance', 1, 'allyMonster', [tbuff('T', 500)]) }, 'Setiap langkahnya mengajak angin menari.');
mon('agn_penjelajah', 'Staraptain', 'angin', 'R', 4, 1400, 600, 1500, '🧭', 'Penjelajah', { summon: [draw(1)], skill: sk('Sharp Gust', 2, 'enemyMonster', [bounce('T')]) }, 'Peta di tangannya selalu menunjuk ke atas.');
mon('agn_hantu', 'Noctorm', 'angin', 'E', 5, 2200, 800, 2000, '🦉', 'Makhluk Langit', { foil: 'holo', kw: ['haste'], summon: [dmg('randEnemy', 600), draw(1)] }, 'Matanya melihat badai sebelum awan terbentuk.');
mon('agn_garuda', 'Garudyne', 'angin', 'L', 7, 3300, 1000, 3200, '🦅', 'Burung Dewa', {
  foil: 'aurora', tag: 'EX', kw: ['haste', 'pierce'],
  summon: [draw(1)],
  skill: sk('Sky Talon', 3, 'enemyMonster', [dmg('T', 1500)]),
}, 'Sayapnya menutupi matahari, cakarnya membelah gunung.');
spell('sp_pembalik', 'Backdraft Gust', 'angin', 'C', 2, 'enemyMonster', [bounce('T')], '🌀', 'Yang datang, dipaksa pulang.');
trap('tr_pusaran', 'Twister Ward', 'angin', 'C', 2, 'attack', [negate(), dmg('trig', 500)], '🌪️', 'Angin memutar serangan kembali pada penyerangnya.');

// ---------- PETIR ----------
mon('ptr_tupai', 'Pachivolt', 'petir', 'C', 1, 600, 100, 500, '🐿️', 'Hewan', { summon: [dmg('foe', 200)] , img: '/listrik/ls19.jpg'}, 'Ekornya menyimpan lebih banyak setrum daripada yang terlihat.');
mon('ptr_penangkal', 'Rotorod', 'petir', 'C', 2, 400, 800, 1000, '🗼', 'Mekanik', { kw: ['taunt'], death: [dmg('allEnemy', 300)] , img: '/listrik/ls20.jpg'}, 'Menarik semua sambaran, lalu membalasnya.');
mon('ptr_elektro', 'Electromaga', 'petir', 'R', 4, 1400, 500, 1400, '🧙‍♀️', 'Penyihir', { skill: sk('Chain Bolt', 3, null, [dmg('allEnemy', 700)]) , img: '/listrik/ls21.jpg'}, 'Rambutnya berdiri setiap kali ia merapal.');
mon('ptr_naga', 'Raidrake', 'petir', 'E', 5, 2300, 800, 2200, '🐲', 'Naga', { foil: 'holo', kw: ['pierce'], summon: [dmg('allEnemy', 400)] , img: '/listrik/ls22.jpg'}, 'Raungannya diikuti kilat.');
spell('sp_beruntun', 'Double Zap', 'petir', 'R', 3, 'enemyMonster', [dmg('T', 900), stun('T')], '🌩️', 'Sambaran pertama melukai, yang kedua melumpuhkan.', { img: '/listrik/ls42.jpg' });
relic('rl_tombak', 'Bolt Spear', 'petir', 'R', 2, { atk: 500, hp: 300 }, '🔱', 'Dilempar, lalu kembali ke tangan.', { img: '/listrik/ls46.jpg' });

// ---------- TANAH ----------
mon('tnh_tikus', 'Moledigg', 'tanah', 'C', 1, 500, 400, 800, '🐀', 'Hewan', { summon: [heal('me', 300)] }, 'Menggali, dan selalu menemukan makanan.');
mon('tnh_prajurit', 'Rhygrunt', 'tanah', 'R', 3, 1300, 1000, 1700, '🧱', 'Prajurit', {}, 'Baju zirahnya dari batu tebing.');
mon('tnh_pasir', 'Dunemystic', 'tanah', 'R', 4, 1400, 900, 1700, '🏜️', 'Penyihir', { summon: [stun('randEnemy')] }, 'Badai pasirnya membuat musuh buta arah.');
mon('tnh_mamut', 'Mamoquake', 'tanah', 'E', 5, 2500, 1300, 3000, '🦣', 'Hewan Buas', { kw: ['taunt'], death: [dmg('allEnemy', 500)] }, 'Langkahnya menggetarkan tanah, tumbangnya lebih lagi.');
field('fd_gurun', 'Endless Dunes', 'tanah', 'E', 3, { el: 'tanah', atk: 200, def: 300 }, null, '🏜️', 'Monster Tanah +200 ATK, +300 DEF.', { foil: 'gold' });
trap('tr_arca', 'Idol Snare', 'tanah', 'R', 3, 'attack', [negate(), stun('trig')], '🏺', 'Arca tua itu bergerak saat disentuh.');

// ---------- AIR ----------
mon('air_penyelam', 'Pearlnaut', 'air', 'R', 3, 1000, 600, 1400, '🤿', 'Penyelam', { summon: [draw(1)] }, 'Selalu kembali dari dasar laut dengan sesuatu.');
mon('air_kutub', 'Beartundra', 'air', 'R', 4, 1500, 900, 1900, '🐻‍❄️', 'Hewan Buas', { kw: ['taunt'] }, 'Tak ada badai salju yang bisa menggesernya.');
mon('air_buaya', 'Marshodile', 'air', 'E', 5, 2400, 1000, 2500, '🐊', 'Hewan Buas', { summon: [dmg('randEnemy', 500)] }, 'Diam di air keruh, menunggu giliran.');
spell('sp_esbadai', 'Frost Tempest', 'air', 'E', 4, null, [dmg('allEnemy', 600), stun('allEnemy')], '🌨️', 'Semua yang bergerak, membeku.', { foil: 'frost' });
relic('rl_cangkang', 'Coral Shell', 'air', 'C', 2, { def: 500, hp: 200 }, '🐚', 'Sekeras karang, seringan buih.');

// ---------- ALAM ----------
mon('alm_madu', 'Honeyursa', 'alam', 'C', 2, 900, 500, 1200, '🍯', 'Hewan Buas', { summon: [heal('me', 500)] }, 'Ia berbagi madunya, kalau kamu sopan.');
mon('alm_dryad', 'Florgella', 'alam', 'R', 3, 1100, 700, 1500, '🌺', 'Dryad', { summon: [heal('allAlly', 400)] }, 'Setiap langkahnya meninggalkan bunga.');
mon('alm_treant', 'Sudowarden', 'alam', 'R', 4, 1300, 1200, 2200, '🌴', 'Roh Hutan', { kw: ['taunt'] }, 'Akarnya menahan apa pun yang melewatinya.');
mon('alm_keramat', 'Virizior', 'alam', 'L', 7, 3200, 1100, 3400, '🐅', 'Roh Hutan', {
  foil: 'emerald', tag: 'EX', kw: ['haste', 'pierce'],
  summon: [dmg('randEnemy', 900)],
  death: [token('tkn_sulur')],
}, 'Penjaga rimba yang namanya dibisikkan dengan hormat.');
spell('sp_tumbuh', 'Rapid Bloom', 'alam', 'C', 2, 'allyMonster', [heal('T', 700), buff('T', { atk: 200 })], '🌿', 'Satu musim dipadatkan jadi satu detik.');

// ---------- CAHAYA ----------
mon('chy_biarawati', 'Blissera', 'cahaya', 'R', 3, 1000, 800, 1600, '🧕', 'Pendeta', { skill: sk('Healing Prayer', 2, 'allyMonster', [heal('T', 900)]) }, 'Doanya lebih ampuh dari obat apa pun.');
mon('chy_pegasus', 'Pegalume', 'cahaya', 'R', 4, 1500, 800, 1800, '🐎', 'Hewan Suci', { kw: ['haste'] }, 'Berlari di atas pelangi.');
mon('chy_bintang', 'Staryarch', 'cahaya', 'E', 5, 2300, 800, 2000, '🏹', 'Pemanah', { foil: 'holo', kw: ['pierce'], summon: [dmg('randEnemy', 700)] }, 'Panahnya adalah cahaya bintang yang jatuh.');
spell('sp_mukjizat', 'Wondrous Dawn', 'cahaya', 'R', 4, null, [heal('allAlly', 1200), heal('me', 800)], '🌅', 'Tak ada yang menyangka, tapi semua pulih.');
trap('tr_penjara', 'Radiant Cage', 'cahaya', 'R', 3, 'summon', [stun('trig'), heal('me', 500)], '🔒', 'Kurungan sinar yang tak terlihat.');

// ---------- GELAP ----------
mon('glp_ghoul', 'Ghoulpin', 'gelap', 'R', 3, 1400, 500, 1200, '🧟‍♂️', 'Undead', { kw: ['lifesteal'] }, 'Selalu lapar, tak pernah kenyang.');
mon('glp_succubus', 'Salazzubus', 'gelap', 'E', 5, 2300, 700, 2000, '🦹', 'Iblis', { foil: 'holo', kw: ['lifesteal'], summon: [dmg('randEnemy', 600), heal('me', 600)] }, 'Senyumannya mencuri lebih dari sekadar nyawa.');
spell('sp_korban', 'Shadow Offering', 'gelap', 'R', 2, 'allyMonster', [destroy('T'), draw(2)], '🩸', 'Satu kehilangan, dua pengetahuan.');
relic('rl_jubahbayang', 'Umbral Cloak', 'gelap', 'R', 2, { hp: 500, def: 300, kw: ['lifesteal'] }, '🧥', 'Menelan cahaya, dan juga luka.');

// ---------- API ----------
mon('api_penyembur', 'Spoutflare', 'api', 'C', 2, 1000, 300, 800, '🧯', 'Prajurit', { skill: sk('Fire Spout', 1, 'enemyMonster', [dmg('T', 400)]), img: '/api/api13.jpg' }, 'Napasnya berbau belerang.');
mon('api_pendekar', 'Embershade', 'api', 'R', 3, 1600, 500, 1100, '🦸', 'Pendekar', { kw: ['haste'], img: '/api/api14.jpg' }, 'Pedangnya selalu membara sebelum ditarik.');
trap('tr_dinding', 'Pyre Wall', 'api', 'C', 2, 'summon', [dmg('trig', 500), burn('trig', 300)], '🔥', 'Api tiba-tiba menyala di jalan masuk.');

// ---------- NETRAL ----------
mon('ntr_kucing', 'Meowander', 'netral', 'C', 1, 500, 300, 700, '🐈', 'Hewan', { kw: ['haste'] }, 'Ia pergi ke mana pun ia mau.');
// mon('ntr_tukang', 'Tinkapair', 'netral', 'C', 2, 600, 600, 1000, '🧰', 'Pengrajin', { skill: sk('Quick Repair', 1, 'allyMonster', [heal('T', 500)]) }, 'Semua bisa diperbaiki, katanya.');
mon('ntr_ksatria', 'Wanderslash', 'netral', 'R', 3, 1300, 800, 1500, '🛡️', 'Ksatria', {}, 'Tak punya rumah, tak punya raja, tak pernah kalah.');
mon('ntr_golembesi', 'Metagolem', 'netral', 'R', 4, 1400, 1500, 2200, '🦾', 'Golem', { kw: ['taunt'] }, 'Ditempa tanpa nama, dirakit tanpa hati.');
mon('ntr_penyihir_agung', 'Alakamagus', 'netral', 'E', 5, 2000, 900, 2100, '🪄', 'Penyihir', { summon: [draw(1), mana(1)] }, 'Ia tahu mantra dari semua aliran.');
mon('ntr_naga_perak', 'Silvaxis', 'netral', 'L', 7, 3300, 1500, 3700, '🐲', 'Naga', {
  foil: 'holo', tag: 'EX', kw: ['pierce'],
  summon: [dmg('allEnemy', 600)],
  skill: sk('Silver Breath', 3, null, [dmg('allEnemy', 900), heal('me', 700)]),
}, 'Ia lebih tua dari nama elemen mana pun.');
relic('rl_kalung', 'Guardian Locket', 'netral', 'C', 2, { def: 300, hp: 500 }, '🔗', 'Rantai tipis yang menolak maut.');

// =====================================================================
//  ★★★★ GELOMBANG 4 — 103 KARTU BARU (mayoritas kartu GRADIENT / foil) ★★★★
// =====================================================================

// ---------- API 🔥 ----------
mon('api_kalajengking', 'Skorpyre', 'api', 'C', 1, 600, 200, 500, '🦂', 'Serangga', { summon: [burn('randEnemy', 200)], img: '/api/api15.jpg' }, 'Sengatnya meninggalkan bara yang tak mau padam.');
mon('api_samurai', 'Samurblaze', 'api', 'R', 3, 1500, 600, 1300, '🎎', 'Samurai', { foil: 'ember', kw: ['haste'], img: '/api/api16.jpg' }, 'Bilahnya terhunus lebih cepat dari kedipan mata.');
mon('api_dukun', 'Chandelume', 'api', 'R', 4, 1400, 700, 1600, '🪔', 'Dukun', { skill: sk('Sacred Flame', 2, 'allyMonster', [heal('T', 800), buff('T', { atk: 200 })]), img: '/api/api17.jpg' }, 'Apinya menghangatkan kawan, bukan membakar.');
mon('api_singa', 'Pyroleo', 'api', 'E', 5, 2400, 800, 2200, '🦁', 'Hewan Buas', { foil: 'holo', kw: ['haste'], summon: [dmg('randEnemy', 700)], img: '/api/api18.jpg' }, 'Surainya menyala seperti matahari tengah hari.');
mon('api_salamander', 'Salamagma', 'api', 'E', 5, 2200, 1000, 2400, '🦎', 'Naga', { foil: 'ember', summon: [burn('randEnemy', 300)], img: '/api/api19.jpg' }, 'Berenang di lahar seperti ikan di sungai.');
mon('api_agni', 'Agnitei', 'api', 'L', 7, 3300, 1000, 3200, '🔥', 'Dewa Api', { foil: 'rainbow', tag: 'EX', kw: ['haste'], summon: [burn('randEnemy', 400)], death: [token('tkn_abu')], img: '/api/api20.jpg' }, 'Persembahan pertama manusia adalah api miliknya.');
mon('api_surtr', 'Heatrasur', 'api', 'L', 8, 4000, 1200, 3800, '🌋', 'Raksasa Api', {  img: '/api/api21.jpg',
  foil: 'ember', tag: 'GX', kw: ['pierce'],
  summon: [dmg('allEnemy', 900)],
  skill: sk('Ragnarok Blade', 4, null, [dmg('allEnemy', 1400), burn('randEnemy', 400)]),
}, 'Pedangnya yang menyala menutup zaman terakhir.');

// ---------- AIR 💧 ----------
mon('air_kepiting', 'Krabbyn', 'air', 'C', 1, 400, 600, 900, '🦀', 'Hewan', { kw: ['taunt'] }, 'Capitnya kecil, nyalinya besar.');
mon('air_pelaut', 'Sealorn', 'air', 'R', 3, 1200, 600, 1500, '⚓', 'Pelaut', { summon: [draw(1)] }, 'Setiap badai membawakannya cerita baru.');
mon('air_dayang', 'Luminelle', 'air', 'R', 4, 1400, 800, 1700, '🧜‍♂️', 'Peri Air', { foil: 'frost', skill: sk('Healing Current', 2, null, [heal('allAlly', 500)]) }, 'Arus yang ia panggil menyembuhkan seluruh pasukan.');
mon('air_paus', 'Wailmaru', 'air', 'E', 5, 2300, 1000, 3000, '🐳', 'Monster Laut', { foil: 'holo', summon: [heal('allAlly', 500)] }, 'Nyanyiannya terdengar sampai ke dasar palung.');
mon('air_glasial', 'Regiglacia', 'air', 'E', 5, 2000, 1400, 2600, '🧊', 'Golem', { foil: 'frost', kw: ['taunt'], summon: [stun('randEnemy')] }, 'Es abadi yang berjalan dan tak pernah mencair.');
mon('air_njord', 'Suicunjord', 'air', 'L', 7, 3000, 1300, 3800, '🌊', 'Dewa Laut', { foil: 'frost', tag: 'EX', kw: ['taunt'], summon: [stun('randEnemy')], death: [heal('allAlly', 800)] }, 'Pasang dan surut mengikuti hembusan napasnya.');
mon('air_tiamat', 'Tiamaria', 'air', 'L', 8, 3400, 1500, 4300, '🐉', 'Naga Laut', {
  foil: 'aurora', tag: 'GX', kw: ['pierce'],
  summon: [heal('allAlly', 700), dmg('allEnemy', 500)],
  skill: sk('Primordial Wave', 4, null, [dmg('allEnemy', 1200), stun('allEnemy')]),
}, 'Dari tubuhnya lahir lautan pertama.');

// ---------- TANAH 🪨 ----------
mon('tnh_semut', 'Antigger', 'tanah', 'C', 1, 500, 400, 700, '🐜', 'Serangga', { summon: [draw(1)] }, 'Kecil, rajin, dan selalu membawa sesuatu pulang.');
mon('tnh_pengawal', 'Rampacave', 'tanah', 'R', 3, 1100, 1200, 1800, '🛡️', 'Prajurit', { kw: ['shield'] }, 'Tak seorang pun menembus gerbang guanya.');
mon('tnh_kristal', 'Carbinmage', 'tanah', 'R', 4, 1400, 900, 1800, '🔮', 'Penyihir', { foil: 'gold', skill: sk('Crystal Shard', 2, 'enemyMonster', [dmg('T', 900)]) }, 'Mantranya memantul di seribu permukaan permata.');
mon('tnh_banteng', 'Taurock', 'tanah', 'E', 5, 2500, 1100, 2700, '🐂', 'Hewan Buas', { foil: 'holo', kw: ['haste'], summon: [dmg('randEnemy', 600)] }, 'Tanduknya meretakkan tebing.');
mon('tnh_raksasa', 'Gigagold', 'tanah', 'E', 5, 2300, 1300, 2800, '💎', 'Raksasa', { foil: 'gold', kw: ['taunt'], death: [dmg('allEnemy', 500)] }, 'Setiap langkahnya menjatuhkan serpihan emas.');
mon('tnh_ptah', 'Regiptah', 'tanah', 'L', 7, 3100, 1900, 4200, '🏛️', 'Dewa Pengrajin', { foil: 'gold', tag: 'EX', kw: ['taunt'], skill: sk('Fatal Chisel', 3, 'enemyMonster', [dmg('T', 1500), stun('T')]) }, 'Ia memahat gunung seperti orang memahat kayu.');
mon('tnh_gaia', 'Gaiarus', 'tanah', 'L', 8, 3000, 2400, 5000, '🌏', 'Dewi Bumi', {
  foil: 'emerald', tag: 'GX', kw: ['taunt', 'shield'],
  summon: [heal('allAlly', 900)],
  skill: sk("Gaia's Embrace", 4, null, [heal('allAlly', 1000), shield('allAlly')]),
}, 'Semua yang hidup berpijak di punggungnya.');

// ---------- ANGIN 🌪️ ----------
mon('agn_capung', 'Yanflit', 'angin', 'C', 1, 500, 200, 600, '🦟', 'Serangga', { kw: ['haste'] }, 'Menari di atas permukaan air tanpa membasahi sayap.');
mon('agn_pendekar', 'Cloudetch', 'angin', 'R', 3, 1400, 400, 1200, '🎐', 'Pendekar', { kw: ['haste'], summon: [dmg('foe', 300)] }, 'Jurusnya ringan seperti awan, tajam seperti badai.');
mon('agn_penyair', 'Melodyra', 'angin', 'R', 4, 1300, 600, 1600, '🎻', 'Penyair', { foil: 'aurora', summon: [draw(1)], skill: sk('Valor Verse', 2, null, [buff('allAlly', { atk: 200 })]) }, 'Bait-baitnya dibawa angin ke seluruh medan.');
mon('agn_naga_awan', 'Altaryn', 'angin', 'E', 5, 2300, 800, 2200, '🐲', 'Naga', { foil: 'holo', kw: ['haste', 'pierce'] }, 'Meliuk di antara awan tanpa meninggalkan jejak.');
mon('agn_roc', 'Skarmoroc', 'angin', 'E', 5, 2400, 700, 2300, '🦤', 'Burung Dewa', { foil: 'aurora', kw: ['haste'], summon: [dmg('allEnemy', 400)] }, 'Bayangannya menutupi seluruh kota.');
mon('agn_quetzal', 'Coatlquaza', 'angin', 'L', 7, 3200, 1000, 3300, '🦜', 'Naga Langit', { foil: 'rainbow', tag: 'EX', kw: ['haste'], summon: [draw(1), mana(1)] }, 'Bulunya menyimpan tujuh warna fajar.');
mon('agn_aeolus', 'Aeolurus', 'angin', 'L', 8, 3400, 1100, 3500, '💨', 'Dewa Angin', {
  foil: 'aurora', tag: 'GX', kw: ['haste', 'pierce'],
  summon: [draw(2), bounce('randEnemy')],
  skill: sk('World-Ender Storm', 4, null, [dmg('allEnemy', 1200), bounce('randEnemy')]),
}, 'Sekali ia melepas tali kantungnya, dunia pun berputar.');

// ---------- PETIR ⚡ ----------
mon('ptr_kodok', 'Toadzel', 'petir', 'C', 1, 500, 300, 600, '🐸', 'Hewan', { summon: [dmg('foe', 300)] , img: '/listrik/ls23.jpg'}, 'Bernyanyi saat hujan, menyetrum saat diganggu.');
mon('ptr_ksatria', 'Zebstrider', 'petir', 'R', 3, 1400, 600, 1300, '🏇', 'Ksatria', { kw: ['haste'] , img: '/listrik/ls24.jpg'}, 'Tungganginya lebih cepat dari gema guntur.');
mon('ptr_dinamo', 'Dynamoto', 'petir', 'R', 4, 1300, 800, 1600, '🔌', 'Mekanik', { foil: 'gold', skill: sk('Power Discharge', 2, null, [mana(1), dmg('foe', 500)]) , img: '/listrik/ls25.jpg'}, 'Menyimpan badai di dalam dadanya.');
mon('ptr_rubah', 'Zorovolt', 'petir', 'E', 5, 2300, 700, 2000, '🦊', 'Roh Rubah', { foil: 'holo', kw: ['haste'], summon: [dmg('randEnemy', 700)] , img: '/listrik/ls26.jpg'}, 'Ekornya menyalakan langit malam.');
mon('ptr_titan', 'Klinkoil', 'petir', 'E', 5, 2500, 1200, 2500, '🏗️', 'Mekanik', { foil: 'rainbow', kw: ['pierce'], skill: sk('Coil Burst', 3, null, [dmg('allEnemy', 800)]) , img: '/listrik/ls27.jpg'}, 'Raksasa baja yang menelan petir untuk sarapan.');
mon('ptr_thor', 'Thorndurus', 'petir', 'L', 7, 3400, 1200, 3400, '🔨', 'Dewa Petir', { foil: 'holo', tag: 'EX', kw: ['pierce'], summon: [dmg('foe', 900)] , img: '/listrik/ls28.jpg'}, 'Setiap ayunan palunya adalah guntur.');
mon('ptr_indra', 'Indrakou', 'petir', 'L', 8, 3900, 1100, 3700, '👁️', 'Dewa Petir', {
  foil: 'rainbow', tag: 'GX', kw: ['pierce', 'haste'],
  summon: [dmg('allEnemy', 800)],
  skill: sk('Vajra Annihilator', 4, null, [dmg('allEnemy', 1400), stun('randEnemy')]),
  img: '/listrik/ls29.jpg',
}, 'Vajra di tangannya membelah langit tujuh lapis.');

// ---------- ALAM 🌿 ----------
mon('alm_kelinci', 'Cloverlop', 'alam', 'C', 1, 400, 300, 800, '🐇', 'Hewan', { start: [heal('src', 200)] }, 'Keberuntungan tumbuh di mana pun ia melompat.');
mon('alm_pemburu', 'Dartrixen', 'alam', 'R', 3, 1300, 600, 1400, '🏹', 'Pemburu', { kw: ['haste'], summon: [dmg('randEnemy', 400)] }, 'Ia hapal setiap jejak di dalam hutan.');
mon('alm_tabib', 'Comfroot', 'alam', 'R', 4, 1100, 800, 1800, '🌿', 'Tabib', { foil: 'emerald', skill: sk('Root Tonic', 1, 'allyMonster', [heal('T', 800)]) }, 'Obatnya diracik dari akar yang sudah berusia ratusan tahun.');
mon('alm_gajah', 'Phanforest', 'alam', 'E', 5, 2300, 1300, 3000, '🐘', 'Hewan Buas', { foil: 'holo', kw: ['taunt'], summon: [heal('me', 600)] }, 'Ingatannya sepanjang usia hutan.');
mon('alm_ular', 'Serpermoss', 'alam', 'E', 5, 2400, 900, 2300, '🐍', 'Hewan Buas', { foil: 'emerald', summon: [stun('randEnemy'), token('tkn_sulur')] }, 'Kulitnya ditumbuhi lumut dan rahasia.');
mon('alm_demeter', 'Demeterra', 'alam', 'L', 7, 2800, 1400, 3800, '🌾', 'Dewi', { foil: 'rainbow', tag: 'EX', summon: [heal('allAlly', 1000), draw(1)] }, 'Di mana ia lewat, ladang berbuah.');
mon('alm_cernunnos', 'Xernunnos', 'alam', 'L', 8, 3100, 1700, 4500, '🦌', 'Dewa Rimba', {
  foil: 'emerald', tag: 'GX', kw: ['taunt'],
  summon: [heal('allAlly', 900), token('tkn_sulur')],
  start: [heal('allAlly', 250)],
  death: [revive(4)],
}, 'Tanduknya adalah cabang dari pohon pertama.');

// ---------- CAHAYA ✨ ----------
mon('chy_lilin', 'Wickling', 'cahaya', 'C', 1, 400, 500, 800, '🕯️', 'Roh Cahaya', { summon: [heal('me', 300)] }, 'Nyalanya kecil, tapi cukup untuk menuntun pulang.');
mon('chy_kesatria', 'Escavalume', 'cahaya', 'R', 3, 1300, 1000, 1600, '⚜️', 'Ksatria', { kw: ['shield'] }, 'Lencananya memantulkan serangan pertama.');
mon('chy_oracle', 'Esporacle', 'cahaya', 'R', 4, 1300, 700, 1600, '🔭', 'Peramal', { foil: 'gold', summon: [draw(1)], skill: sk('Foresight', 2, 'allyMonster', [buff('T', { atk: 300 }), shield('T')]) }, 'Ia melihat serangan lawan sebelum dilancarkan.');
mon('chy_griffin', 'Goldgryff', 'cahaya', 'E', 5, 2300, 900, 2300, '🦅', 'Makhluk Suci', { foil: 'gold', kw: ['haste', 'shield'] }, 'Bulunya berkilau seperti koin di bawah sinar matahari.');
mon('chy_valkyrie', 'Dawnkyrie', 'cahaya', 'E', 5, 2400, 900, 2200, '🛡️', 'Valkyrie', { foil: 'aurora', kw: ['pierce'], summon: [buff('allAlly', { atk: 200 })] }, 'Terbang menyambut yang gugur dengan cahaya pagi.');
mon('chy_michael', 'Mikaelion', 'cahaya', 'L', 7, 3200, 1500, 3700, '🪬', 'Malaikat', { foil: 'rainbow', tag: 'EX', kw: ['shield'], summon: [buff('allAlly', { atk: 300 }), heal('allAlly', 500)] }, 'Terompetnya memanggil seluruh langit.');
mon('chy_helios', 'Heliosaur', 'cahaya', 'L', 8, 3500, 1300, 3900, '☀️', 'Dewa Matahari', {
  foil: 'gold', tag: 'GX', kw: ['haste', 'shield'],
  summon: [dmg('allEnemy', 700), heal('allAlly', 700)],
  skill: sk('Judgment Radiance', 4, 'enemyMonster', [destroy('T'), buff('allAlly', { atk: 300 })]),
}, 'Tiap pagi ia menarik matahari melintasi cakrawala.');

// ---------- GELAP 🌑 ----------
mon('glp_tikus', 'Rattashade', 'gelap', 'C', 1, 500, 200, 500, '🐁', 'Hewan', { kw: ['lifesteal'] }, 'Menggerogoti apa saja yang lengah.');
mon('glp_assassin', 'Weavilash', 'gelap', 'R', 3, 1500, 400, 1100, '🗡️', 'Pembunuh', { kw: ['haste', 'lifesteal'] }, 'Tak ada yang mendengar langkahnya.');
mon('glp_darah', 'Sanguilock', 'gelap', 'R', 4, 1400, 600, 1500, '🩸', 'Penyihir', { foil: 'cosmic', skill: sk('Blood Drain', 2, 'enemyMonster', [dmg('T', 900), heal('me', 600)]) }, 'Mantranya berbayar dengan darah, milik siapa saja.');
mon('glp_naga', 'Dracobone', 'gelap', 'E', 5, 2400, 900, 2300, '🦕', 'Undead', { foil: 'holo', kw: ['lifesteal'], summon: [dmg('allEnemy', 400)], death: [token('tkn_tengkorak')] }, 'Bangkit dari kuburan naga yang terlupakan.');
mon('glp_reaper', 'Sablereap', 'gelap', 'E', 5, 2500, 700, 2000, '🪦', 'Undead', { foil: 'cosmic', kw: ['pierce'], summon: [discard(1)], skill: sk("Reaper's Scythe", 3, 'enemyMonster', [dmg('T', 1400)]) }, 'Sabitnya tak pernah meleset dari jadwal.');
mon('glp_lilith', 'Lilithene', 'gelap', 'L', 7, 3300, 900, 3200, '🦇', 'Dewi Malam', { foil: 'holo', tag: 'EX', kw: ['lifesteal'], summon: [discard(1), dmg('randEnemy', 800)], death: [token('tkn_bayangan')] }, 'Anak-anak malam memanggilnya dengan hormat.');
mon('glp_hades', 'Hadeatrix', 'gelap', 'L', 8, 3600, 1300, 3800, '🔱', 'Dewa Kematian', {
  foil: 'cosmic', tag: 'GX', kw: ['lifesteal', 'pierce'],
  summon: [destroy('randEnemy'), token('tkn_tengkorak')],
  skill: sk('Hades Gate', 4, null, [dmg('allEnemy', 1000), revive(3)]),
}, 'Semua jiwa pada akhirnya menjadi rakyatnya.');

// ---------- NETRAL ⚪ ----------
mon('ntr_hamster', 'Hamsterly', 'netral', 'C', 2, 500, 500, 900, '🐹', 'Hewan', { summon: [mana(1)] }, 'Berlari sepanjang hari, menghasilkan tenaga untuk semua.');
mon('ntr_pemburu', 'Bountipup', 'netral', 'C', 2, 900, 400, 900, '🎯', 'Pemburu', { summon: [draw(1)] }, 'Selalu pulang dengan kantong penuh.');
mon('ntr_bard', 'Jigglylyre', 'netral', 'R', 3, 1100, 600, 1500, '🎸', 'Bard', { summon: [buff('allAlly', { atk: 200 })] }, 'Lagunya membangkitkan semangat siapa saja yang mendengar.');
mon('ntr_golemperunggu', 'Bronzonger', 'netral', 'R', 4, 1400, 1400, 2100, '🗿', 'Golem', { foil: 'gold', kw: ['taunt'] }, 'Berkilau keemasan, sekeras tekadnya.');
mon('ntr_monk', 'Hitmonkai', 'netral', 'R', 3, 1300, 800, 1500, '🧘', 'Biksu', { foil: 'holo', skill: sk('Thousand Fists', 1, 'enemyMonster', [dmg('T', 400)]) }, 'Satu tubuh, seribu pukulan.');
mon('ntr_kimera', 'Chimeroar', 'netral', 'E', 5, 2400, 900, 2400, '🐐', 'Monster Campuran', { foil: 'holo', kw: ['pierce'], summon: [dmg('randEnemy', 700)] }, 'Tiga kepala, tiga amarah, satu lapar.');
mon('ntr_jam', 'Dialchron', 'netral', 'E', 5, 2000, 1000, 2300, '⏳', 'Mekanik', { foil: 'frost', summon: [draw(1), mana(1)], skill: sk('Rewind Time', 3, null, [heal('allAlly', 700)]) }, 'Detiknya bisa ia putar sesuka hati.');
mon('ntr_pelangi', 'Rainbeak', 'netral', 'L', 7, 3200, 1100, 3200, '🦩', 'Burung Dewa', { foil: 'rainbow', tag: 'EX', kw: ['haste'], summon: [draw(1), heal('allAlly', 500)] }, 'Satu kepak, tujuh warna menyebar di langit.');
mon('ntr_kosmos', 'Cosmaegis', 'netral', 'L', 8, 3500, 1600, 4200, '🌌', 'Penjaga Kosmos', {
  foil: 'cosmic', tag: 'GX', kw: ['pierce', 'shield'],
  summon: [dmg('allEnemy', 600), heal('allAlly', 600)],
  skill: sk('Galaxy Burst', 4, null, [dmg('allEnemy', 1300), heal('allAlly', 700)]),
}, 'Setiap bintang di langit adalah mata miliknya.');
mon('ntr_penguasa', 'Arcelord', 'netral', 'L', 8, 3800, 1500, 4000, '🏆', 'Raja Elemen', {
  foil: 'rainbow', tag: 'GX', kw: ['pierce', 'taunt'],
  summon: [dmg('allEnemy', 700), draw(1)],
  skill: sk('Elemental Wrath', 4, null, [dmg('allEnemy', 1400), heal('allAlly', 600)]),
}, 'Delapan elemen tunduk di bawah satu mahkota.');

// =====================================================================
//  SIHIR (gelombang 4)
// =====================================================================
spell('sp_lahar', 'Magma Lance', 'api', 'R', 3, 'enemyMonster', [dmg('T', 1500)], '🌋', 'Sekali lempar, satu musuh meleleh.', { foil: 'ember' });
spell('sp_inferno', 'Ultimate Pyre', 'api', 'L', 6, null, [dmg('allEnemy', 1600), burn('randEnemy', 400)], '☄️', 'Semua yang tersisa, dibakar habis.', { foil: 'ember', tag: 'GX' });
spell('sp_embun', 'Lifedew Drop', 'air', 'R', 2, 'allyMonster', [heal('T', 900), shield('T')], '💧', 'Setetes embun, sejuta harapan.');
spell('sp_tsunami', 'Colossal Wave', 'air', 'E', 5, null, [dmg('allEnemy', 1000), stun('allEnemy')], '🌊', 'Dinding air setinggi menara menyapu semuanya.', { foil: 'frost' });
spell('sp_pilar', 'Rock Spire', 'tanah', 'C', 2, 'allyMonster', [buff('T', { def: 500, hp: 300 })], '🗿', 'Tanah menjulang menjadi benteng.');
spell('sp_bencana', 'Terra Cataclysm', 'tanah', 'E', 5, null, [dmg('allEnemy', 1200), stun('randEnemy')], '🌍', 'Bumi bergoyang, dunia berhenti sejenak.', { foil: 'gold' });
spell('sp_tornado', 'Cyclone Sweep', 'angin', 'R', 4, null, [bounce('randEnemy'), dmg('allEnemy', 700)], '🌪️', 'Menyapu bersih lapangan dalam sekejap.', { foil: 'aurora' });
spell('sp_anginsurga', 'Celestial Gale', 'angin', 'E', 4, null, [draw(2), buff('allAlly', { atk: 200 })], '🍃', 'Berembus dari tempat yang tak bisa dijangkau.', { foil: 'holo' });
spell('sp_sambar', 'Godstrike Bolt', 'petir', 'E', 5, 'enemyMonster', [dmg('T', 2000), dmg('foe', 700)], '⚡', 'Langit murka, hanya satu yang tersambar.', { foil: 'rainbow', img: '/listrik/ls43.jpg' });
spell('sp_isi', 'Voltage Boost', 'petir', 'C', 1, 'allyMonster', [tbuff('T', 600)], '🔋', 'Satu giliran penuh kekuatan.', { img: '/listrik/ls44.jpg' });
spell('sp_semi', 'Everspring', 'alam', 'E', 5, null, [heal('allAlly', 1100), buff('allAlly', { atk: 200 })], '🌸', 'Seluruh medan mekar dalam satu helaan napas.', { foil: 'emerald' });
spell('sp_duri', 'Thornfall', 'alam', 'R', 3, 'enemyMonster', [dmg('T', 1100), stun('T')], '🌵', 'Ribuan duri jatuh dari langit.');
spell('sp_fajar', 'Daybreak Atonement', 'cahaya', 'L', 6, null, [heal('allAlly', 1500), buff('allAlly', { atk: 300 })], '🌄', 'Pagi yang menghapus semua malam.', { foil: 'gold', tag: 'EX' });
spell('sp_lindung', 'Radiant Veil', 'cahaya', 'C', 2, 'allyMonster', [shield('T'), heal('T', 500)], '🔆', 'Selimut cahaya bagi yang terluka.');
spell('sp_gerhana', 'Umbral Eclipse', 'gelap', 'L', 6, 'enemyMonster', [destroy('T'), dmg('allEnemy', 800)], '🌑', 'Saat matahari tertutup, tak ada yang selamat.', { foil: 'cosmic', tag: 'GX' });
spell('sp_bisikan', 'Deathly Murmur', 'gelap', 'R', 3, 'enemyMonster', [dmg('T', 1000), discard(1)], '🗣️', 'Kata terakhir yang akan kau dengar.', { foil: 'holo' });

// =====================================================================
//  RELIK (gelombang 4)
// =====================================================================
relic('rl_cambuk', 'Magma Whip', 'api', 'R', 2, { atk: 500, kw: ['haste'] }, '🪢', 'Setiap lecutan meninggalkan jejak bara.', { foil: 'ember' });
relic('rl_trisula', 'Abyss Trident', 'air', 'E', 3, { atk: 500, hp: 500 }, '🔱', 'Ditempa dari karang di dasar palung.', { foil: 'frost' });
relic('rl_gada', 'Mountain Mace', 'tanah', 'E', 3, { atk: 500, def: 500, kw: ['taunt'] }, '🏏', 'Beratnya setara dengan satu bukit.', { foil: 'gold' });
relic('rl_jubahawan', 'Cloudweave Cape', 'angin', 'E', 3, { atk: 400, hp: 400, kw: ['haste'] }, '☁️', 'Ringan seperti napas, cepat seperti badai.', { foil: 'aurora' });
relic('rl_palu', 'Thunder Maul', 'petir', 'E', 3, { atk: 800, kw: ['pierce'] }, '🔨', 'Gagangnya masih berdengung.', { foil: 'rainbow', img: '/listrik/ls47.jpg' });
relic('rl_benih', 'Genesis Seed', 'alam', 'E', 3, { hp: 900, atk: 300, kw: ['taunt'] }, '🌰', 'Dari benih ini seluruh hutan bermula.', { foil: 'emerald' });
relic('rl_halo', 'Sacred Halo', 'cahaya', 'E', 3, { atk: 400, def: 400, hp: 400, kw: ['shield'] }, '⭕', 'Lingkaran cahaya yang menolak bahaya.', { foil: 'gold' });
relic('rl_sabit', 'Gloomreaper Scythe', 'gelap', 'E', 3, { atk: 700, kw: ['lifesteal'] }, '🌙', 'Mengambil nyawa, memberi nyawa.', { foil: 'cosmic' });
relic('rl_kompas', 'Destiny Compass', 'netral', 'L', 4, { atk: 500, def: 500, hp: 500, kw: ['pierce'] }, '🧭', 'Jarumnya selalu menunjuk ke arah kemenangan.', { foil: 'rainbow', tag: 'EX' });

// =====================================================================
//  JEBAKAN (gelombang 4)
// =====================================================================
trap('tr_letusan', 'Hidden Eruption', 'api', 'E', 4, 'summon', [dmg('trig', 1500), burn('trig', 400)], '🌋', 'Tanah di bawah kakinya tiba-tiba memuntahkan api.', { foil: 'ember' });
trap('tr_arus', 'Undertow Trap', 'air', 'R', 3, 'attack', [negate(), bounce('trig')], '🌀', 'Penyerang terseret kembali ke tangan pemiliknya.', { foil: 'frost' });
trap('tr_retakan', 'Terra Fissure', 'tanah', 'E', 4, 'summon', [destroy('trig')], '⛏️', 'Bumi terbuka, lalu menutup kembali.', { foil: 'gold' });
trap('tr_angin_balas', 'Vengeful Gale', 'angin', 'R', 3, 'spell', [negate(), draw(1)], '🌬️', 'Mantra lawan dilahap angin, lalu menjadi pengetahuan.', { foil: 'aurora' });
trap('tr_jerat', 'Static Noose', 'petir', 'R', 3, 'summon', [dmg('trig', 900), stun('trig')], '🪢', 'Kabel tak terlihat menyetrum siapa pun yang melangkah.', { foil: 'rainbow', img: '/listrik/ls49.jpg' });
trap('tr_akar', 'Rootbind Snare', 'alam', 'R', 3, 'summon', [stun('trig'), heal('me', 600)], '🌱', 'Akar tua menarik penyusup ke dalam tanah.', { foil: 'emerald' });
trap('tr_pembalas', 'Holy Reckoning', 'cahaya', 'E', 4, 'attack', [negate(), dmg('trig', 1800)], '⚖️', 'Timbangan langit menjatuhkan hukuman seketika.', { foil: 'gold' });
trap('tr_kutuk', 'Hex Rebound', 'gelap', 'R', 3, 'spell', [negate(), dmg('foe', 800)], '🕯️', 'Kutukan yang kau lempar kembali menghantuimu.', { foil: 'cosmic' });

// =====================================================================
//  MEDAN (gelombang 4)
// =====================================================================
field('fd_kutub', 'Frozen Tundra', 'air', 'E', 3, { el: 'air', atk: 200, def: 400 }, null, '🏔️', 'Monster Air +200 ATK, +400 DEF.', { foil: 'frost' });
field('fd_langit', 'Cloud Throne', 'angin', 'E', 3, { el: 'angin', atk: 400, def: 100 }, null, '🌤️', 'Monster Angin +400 ATK, +100 DEF.', { foil: 'aurora' });
field('fd_menara', 'Voltspire Tower', 'petir', 'E', 3, { el: 'petir', atk: 500, def: 0 }, null, '🗼', 'Monster Petir +500 ATK.', { foil: 'rainbow' });
field('fd_surga', 'Celestial Garden', 'cahaya', 'L', 4, { el: 'cahaya', atk: 300, def: 300 }, [heal('me', 400)], '🏛️', 'Monster Cahaya +300 ATK/DEF dan memulihkan LP-mu tiap giliran.', { foil: 'gold' });

// =====================================================================
//  🎓 KARTU TRAINER — 5 KARTU BARU
//  Tiap kartu punya  skin: 'trainer'  dan  grad: [warna gelap 1, warna gelap 2].
//  Dibaca oleh Card.jsx -> style di card-trainer.css. Tanpa foil agar tampilan matte & kasar.
// =====================================================================
spell('trn_profesor', 'Professor Hazelbark', 'netral', 'R', 2, null, [draw(3)], '👨‍🔬', 'Satu kuliah singkat, tiga ilmu baru.', { tag: 'TRAINER', skin: 'trainer', grad: ['#0f3d4a', '#1e1b4b'] });
spell('trn_pelatih', 'Coach Granite', 'netral', 'R', 2, 'allyMonster', [buff('T', { atk: 500, hp: 500 })], '🧢', 'Latihan keras hari ini, juara esok hari.', { tag: 'TRAINER', skin: 'trainer', grad: ['#2f4a14', '#14210a'] });
spell('trn_perawat', 'Nurse Jolie', 'netral', 'E', 3, null, [heal('allAlly', 1200), heal('me', 800)], '👩‍⚕️', 'Semua monster pulih sebelum pertandingan berikutnya.', { tag: 'TRAINER', skin: 'trainer', grad: ['#7f1d3a', '#3b0a1c'] });
spell('trn_rival', 'Rival Gareth', 'netral', 'E', 3, 'enemyMonster', [bounce('T'), dmg('foe', 500)], '😤', 'Ia datang menantang, lalu mengusir lawan dari arena.', { tag: 'TRAINER', skin: 'trainer', grad: ['#4c1d95', '#1e0a3c'] });
spell('trn_juara', 'Champion Cynara', 'netral', 'L', 5, null, [buff('allAlly', { atk: 400, def: 300 }), draw(2), mana(1)], '🏅', 'Sabuk juara membangkitkan seluruh pasukan.', { tag: 'TRAINER', skin: 'trainer', grad: ['#7c4a0a', '#2b1705'] });
// =====================================================================
//  🎓 KARTU TRAINER — 20 KARTU TAMBAHAN
//  Format sama dengan trainer di atas: skin 'trainer' + grad [gelap1, gelap2].
//  Belum punya img, jadi tampil dengan placeholder gradien.
// =====================================================================

// ---------- Common ----------
spell('trn_peneliti', 'Researcher Maple', 'netral', 'C', 1, null, [draw(1), heal('me', 300)], '🧑‍🔬', 'Catatan kecil, manfaat besar.', { tag: 'TRAINER', skin: 'trainer', grad: ['#134e4a', '#0f172a'] });
spell('trn_kadet', 'Cadet Pip', 'netral', 'C', 1, 'allyMonster', [buff('T', { atk: 300 })], '🎒', 'Semangat pemula tak kenal takut.', { tag: 'TRAINER', skin: 'trainer', grad: ['#3f6212', '#1a2e05'] });
spell('trn_medis', 'Medic Rowan', 'netral', 'C', 2, 'allyMonster', [heal('T', 1000)], '🩺', 'Perban cepat, senyum lebih cepat.', { tag: 'TRAINER', skin: 'trainer', grad: ['#9f1239', '#4c0519'] });
spell('trn_nelayan', 'Fisher Marlo', 'netral', 'C', 2, null, [draw(1), heal('allAlly', 300)], '🎣', 'Sabar menunggu, hasilnya selalu ada.', { tag: 'TRAINER', skin: 'trainer', grad: ['#075985', '#172554'] });

// ---------- Rare ----------
spell('trn_penjelajah', 'Ranger Sage', 'netral', 'R', 2, null, [mana(1), draw(1)], '🧭', 'Jalan pintas yang hanya ia kenal.', { tag: 'TRAINER', skin: 'trainer', grad: ['#166534', '#052e16'] });
spell('trn_petani', 'Farmer Willa', 'netral', 'R', 2, null, [heal('allAlly', 600)], '👩‍🌾', 'Panen besar untuk semua yang lapar.', { tag: 'TRAINER', skin: 'trainer', grad: ['#a16207', '#422006'] });
spell('trn_pengintai', 'Scout Kestrel', 'netral', 'R', 3, 'enemyMonster', [dmg('T', 600), stun('T')], '🔭', 'Melihat celah sebelum lawan sadar.', { tag: 'TRAINER', skin: 'trainer', grad: ['#374151', '#111827'] });
spell('trn_insinyur', 'Engineer Voltz', 'netral', 'R', 3, 'allyMonster', [buff('T', { atk: 300, def: 300 }), shield('T')], '🛠️', 'Setiap monster bisa di-upgrade.', { tag: 'TRAINER', skin: 'trainer', grad: ['#92400e', '#1c1917'] });
spell('trn_bijak', 'Sage Elowen', 'netral', 'R', 3, null, [dmg('allEnemy', 600)], '🔮', 'Satu mantra tua, seluruh arena bergetar.', { tag: 'TRAINER', skin: 'trainer', grad: ['#5b21b6', '#1e1b4b'] });
spell('trn_detektif', 'Detective Noir', 'netral', 'R', 3, 'enemyMonster', [dmg('T', 500), discard(1)], '🕵️', 'Setiap rahasia lawan terbongkar.', { tag: 'TRAINER', skin: 'trainer', grad: ['#27272a', '#09090b'] });
spell('trn_penjaga', 'Warden Basalt', 'netral', 'R', 3, 'allyMonster', [shield('T'), buff('T', { def: 500 })], '🛡️', 'Tak satu pun lewat tanpa izinnya.', { tag: 'TRAINER', skin: 'trainer', grad: ['#475569', '#0f172a'] });

// ---------- Epic ----------
spell('trn_pemburu', 'Hunter Draven', 'netral', 'E', 3, 'enemyMonster', [dmg('T', 1800)], '🏹', 'Satu buruan, satu anak panah.', { tag: 'TRAINER', skin: 'trainer', grad: ['#7c2d12', '#1c0a05'] });
spell('trn_kolektor', 'Collector Vesper', 'netral', 'E', 4, null, [draw(2), mana(1)], '🗃️', 'Koleksinya tak ada habisnya.', { tag: 'TRAINER', skin: 'trainer', grad: ['#6d28d9', '#1e1b4b'] });
spell('trn_peledak', 'Blaster Rex', 'netral', 'E', 4, null, [dmg('allEnemy', 900), dmg('foe', 400)], '💣', 'Subtil bukan keahliannya.', { tag: 'TRAINER', skin: 'trainer', grad: ['#b91c1c', '#2a0a0a'] });
spell('trn_pendeta', 'Priestess Lumen', 'netral', 'E', 4, null, [heal('allAlly', 1000), shield('allAlly')], '🕊️', 'Doa yang menaungi seluruh pasukan.', { tag: 'TRAINER', skin: 'trainer', grad: ['#a16207', '#451a03'] });
spell('trn_penjaga_makam', 'Gravekeeper Mort', 'netral', 'E', 4, null, [revive(4), heal('me', 500)], '⚰️', 'Ia tahu di mana semua jiwa disimpan.', { tag: 'TRAINER', skin: 'trainer', grad: ['#3730a3', '#0f0a2e'] });
spell('trn_kapten', 'Captain Aurelia', 'netral', 'E', 4, null, [buff('allAlly', { atk: 300, def: 200 }), draw(1)], '⚓', 'Komandonya jelas, pasukannya tak ragu.', { tag: 'TRAINER', skin: 'trainer', grad: ['#0e7490', '#082f49'] });

// ---------- Legendary ----------
spell('trn_elite', 'Elite Ignatius', 'netral', 'L', 6, null, [dmg('allEnemy', 1400), burn('randEnemy', 400)], '🔥', 'Tantangan terakhir sebelum puncak liga.', { tag: 'TRAINER', skin: 'trainer', grad: ['#9a3412', '#2a0f05'] });
spell('trn_komandan', 'Commander Zenith', 'netral', 'L', 6, null, [buff('allAlly', { atk: 500, def: 300 }), draw(2)], '🎖️', 'Satu aba-aba, seluruh barisan bergerak.', { tag: 'TRAINER', skin: 'trainer', grad: ['#1e3a8a', '#0b1226'] });
spell('trn_emeritus', 'Professor Oakheart', 'netral', 'L', 5, null, [draw(3), mana(2)], '📚', 'Ilmunya setua hutan, semua ia bagikan.', { tag: 'TRAINER', skin: 'trainer', grad: ['#14532d', '#052e16'] });

// =====================================================================
//  🎓 KARTU TRAINER — GELOMBANG BARU (23 kartu)
//  TEMPEL di cards.js tepat SETELAH kartu 'trn_emeritus'
//  dan SEBELUM bagian "GAMBAR KARTU AIR" (harus sebelum blok SKALA ANGKA,
//  supaya angkanya ikut diperkecil otomatis).
//  Angka memakai skala LAMA (dibagi 16 oleh blok SKALA ANGKA).
//  Nama kartu sudah diubah (bukan nama aslinya).
// =====================================================================
const trn = (id, name, r, cost, target, effects, icon, flavor, g1, g2) =>
  spell(id, name, 'netral', r, cost, target, effects, icon, flavor, { tag: 'TRAINER', skin: 'trainer', grad: [g1, g2] });

const trnTool = (id, name, r, cost, bonus, icon, flavor, g1, g2) =>
  relic(id, name, 'netral', r, cost, bonus, icon, flavor, { tag: 'TRAINER', skin: 'trainer', grad: [g1, g2] });

// ---------- SUPPORTER ----------
// Professor's Research -> tarik kartu
trn('trn_dosen', 'Lecturer Quill', 'C', 2, null, [draw(2)], '🖋️', 'Dua halaman catatan, dua ide segar.', '#0f766e', '#042f2e');
// Boss's Orders -> paksa lawan tukar
trn('trn_bos', 'Overseer Valk', 'R', 2, 'enemyMonster', [bounce('T')], '🕴️', 'Satu perintah, dan lawan harus mundur dari arena.', '#1f2937', '#030712');
// Giovanni -> tambah damage
trn('trn_jenderal', 'Warlord Vance', 'R', 2, null, [tbuff('allAlly', 400)], '🥷', 'Hari ini semua pukulan terasa lebih berat.', '#78350f', '#1c0a02');
// Erika -> sembuhkan monster Alam
trn('trn_tukangkebun', 'Gardener Fenna', 'C', 1, 'allyMonster', [heal('T', 800)], '🌷', 'Teh bunga, tawa lembut, luka pun pulih.', '#4d7c0f', '#1a2e05');
// Misty -> energi
trn('trn_penyelam', 'Tidecaller Marisol', 'R', 2, 'allyMonster', [heal('T', 400), mana(1)], '🏊‍♀️', 'Ia melempar koin ke kolam, ombak menjawab.', '#0369a1', '#082f49');
// Blaine -> bonus untuk monster tertentu
trn('trn_pengolahapi', 'Pyromaster Cinder', 'R', 2, 'allyMonster', [buff('T', { atk: 500 })], '🧑‍🍳', 'Setiap soal api, jawabannya selalu: tambah panas.', '#b45309', '#2a0f05');
// Brock -> pasang energi / perkuat monster keras
trn('trn_penambang', 'Miner Granit', 'C', 1, 'allyMonster', [buff('T', { def: 400, hp: 200 })], '⛏️', 'Batu yang keras lahir dari sabar yang lebih keras.', '#57534e', '#1c1917');
// Koga -> racun, melumpuhkan
trn('trn_shinobi', 'Shinobi Venomi', 'R', 2, 'enemyMonster', [burn('T', 300), stun('T')], '🥋', 'Racunnya halus, efeknya terasa sampai ke tulang.', '#6b21a8', '#2e1065');
// Lt. Surge -> pindahkan energi ke petarung utama
trn('trn_kapten_listrik', 'Captain Dynamo', 'R', 2, 'allyMonster', [buff('T', { atk: 300 }), mana(1)], '🪖', 'Semua tenaga disalurkan ke garis depan.', '#a16207', '#422006');
// Iono -> kocok ulang tangan
trn('trn_streamer', 'Streamer Nova', 'E', 3, null, [discard(1), draw(3)], '🎧', 'Kocok semua, ambil lagi, penonton heboh.', '#db2777', '#4a044e');
// =====================================================================
//  🎓 KARTU TRAINER — GELOMBANG 3 (18 kartu baru, untuk tr49–tr66)
//  TEMPEL di cards.js tepat SETELAH kartu 'fd_stadion'
//  dan SEBELUM bagian "GAMBAR KARTU AIR" (pakai helper trn() & trnTool()
//  yang sudah ada di blok gelombang sebelumnya).
//  Angka memakai skala LAMA (dibagi 16 oleh blok SKALA ANGKA).
// =====================================================================

// ---------- SUPPORTER / KARAKTER ----------
trn('trn_pawang', 'Tamer Zuri', 'C', 1, 'allyMonster', [heal('T', 500), buff('T', { atk: 200 })], '🧑‍🌾', 'Monster yang dirawat dengan sabar selalu setia.', '#65a30d', '#1a2e05');
trn('trn_pesulap', 'Magician Flux', 'R', 2, null, [draw(1), dmg('allEnemy', 300)], '🎩', 'Lihat baik-baik, kartunya hilang… dan lawan pun tersengat.', '#7e22ce', '#2e1065');
trn('trn_pilot', 'Pilot Skye', 'R', 2, 'allyMonster', [tbuff('T', 600), draw(1)], '🧑‍✈️', 'Terbang rendah, menyerang cepat, pulang membawa kabar.', '#0284c7', '#0c4a6e');
trn('trn_koki', 'Chef Brulée', 'C', 2, null, [heal('allAlly', 500), heal('me', 300)], '👨‍🍳', 'Semua pulih kalau perut sudah kenyang.', '#c2410c', '#431407');
trn('trn_hakim', 'Judge Verdict', 'E', 4, 'enemyMonster', [destroy('T')], '⚖️', 'Palunya jatuh sekali, putusannya tak bisa banding.', '#334155', '#020617');
trn('trn_penyair_jalan', 'Bard Lyric', 'R', 2, null, [buff('allAlly', { atk: 200 }), draw(1)], '🪕', 'Satu bait lagu, seluruh pasukan bersemangat.', '#be123c', '#4c0519');
trn('trn_bandit', 'Rogue Umbra', 'R', 3, 'enemyMonster', [dmg('T', 700), discard(1)], '🦹‍♂️', 'Ia mengambil nyawa dan kartu, tanpa suara.', '#3f3f46', '#09090b');
trn('trn_ilmuwan', 'Dr. Voltaire', 'E', 4, null, [dmg('allEnemy', 700), stun('randEnemy')], '🧪', 'Percobaan terakhirnya meledak. Tepat sasaran.', '#0f766e', '#042f2e');
trn('trn_ratu', 'Queen Seraphine', 'L', 6, null, [heal('allAlly', 1200), buff('allAlly', { atk: 400 }), draw(1)], '👸', 'Mahkotanya membuat seluruh pasukan berdiri tegak.', '#db2777', '#500724');
trn('trn_arkamagus', 'Archmage Solenne', 'L', 6, null, [draw(2), mana(2), shield('allAlly')], '🧙‍♀️', 'Ilmunya melintasi semua elemen, tanpa batas.', '#4f46e5', '#1e1b4b');

// ---------- ITEM ----------
trn('trn_ramuanagung', 'Hyper Elixir', 'R', 2, 'allyMonster', [heal('T', 1200)], '🍶', 'Setetes saja, luka terdalam pun menutup.', '#e11d48', '#4c0519');
trn('trn_pemantik', 'Spark Lighter', 'C', 1, 'enemyMonster', [burn('T', 300)], '🔦', 'Kecil, murah, dan sangat menyebalkan.', '#ea580c', '#431407');
trn('trn_jaring', 'Net Launcher', 'C', 2, 'enemyMonster', [stun('T')], '🕸️', 'Tak ada yang bisa kabur dari jaring ini.', '#475569', '#0f172a');
trn('trn_bomasap', 'Smoke Bomb', 'R', 2, 'allyMonster', [shield('T'), draw(1)], '💨', 'Asap tebal, satu serangan pun meleset.', '#6b7280', '#111827');

// ---------- TOOL ----------
trnTool('trn_sarungtangan', 'Power Gauntlet', 'R', 2, { atk: 500 }, '🥊', 'Setiap pukulan terasa dua kali lipat.', '#b91c1c', '#450a0a');
trnTool('trn_kacamata', 'Scout Goggles', 'C', 1, { atk: 200, hp: 300, kw: ['haste'] }, '🥽', 'Melihat musuh lebih dulu, bergerak lebih dulu.', '#0891b2', '#083344');
trnTool('trn_sepatulari', 'Sprint Boots', 'R', 2, { atk: 300, kw: ['haste'] }, '🥾', 'Langkah pertama selalu miliknya.', '#a16207', '#422006');

// ---------- STADIUM ----------
field('fd_markas', 'Training Grounds', 'netral', 'R', 2, { el: 'netral', atk: 200, def: 100 }, [heal('me', 200)], '🏋️', 'Semua monster Netral +200 ATK, +100 DEF dan memulihkan LP-mu tiap giliran.', { tag: 'TRAINER', skin: 'trainer', grad: ['#15803d', '#052e16'] });

// ---------- ITEM ----------
// Poké Ball
trn('trn_bola', 'Capture Orb', 'C', 1, null, [draw(1)], '🔴', 'Lempar, tangkap, dapatkan.', '#b91c1c', '#450a0a');
// Potion
trn('trn_ramuanmini', 'Mini Elixir', 'C', 1, 'allyMonster', [heal('T', 350)], '🧴', 'Sedikit, tapi cukup untuk lanjut bertarung.', '#be185d', '#500724');
// X Speed
trn('trn_kecepatan', 'Swift Serum', 'C', 1, 'allyMonster', [tbuff('T', 400)], '💨', 'Satu suntikan, satu giliran penuh kecepatan.', '#0891b2', '#083344');
// Switch
trn('trn_tukar', 'Swap Beacon', 'C', 1, 'allyMonster', [bounce('T')], '🔁', 'Tarik mundur, ganti pemain, tanpa biaya.', '#4338ca', '#1e1b4b');
// Red Card
trn('trn_kartumerah', 'Scarlet Gambit', 'R', 2, 'enemyMonster', [discard(2), draw(1)], '🟥', 'Kocok tangan lawan, kacaukan rencananya.', '#dc2626', '#450a0a');
// Hand Scope
trn('trn_lensa', 'Peek Lens', 'C', 1, null, [draw(1), discard(1)], '🔍', 'Intip tangan lawan, curi satu rahasia.', '#475569', '#0f172a');
// Ultra Ball / Nest Ball
trn('trn_bolaagung', 'Master Capture Orb', 'E', 3, null, [draw(2), mana(1)], '🟡', 'Cari apa pun dari dalam deck, lalu sisakan tenaga.', '#ca8a04', '#422006');
// Rare Candy
trn('trn_permen', 'Growth Candy', 'E', 3, 'allyMonster', [buff('T', { atk: 700, hp: 700 })], '🍬', 'Satu gigitan, loncat satu tahap evolusi.', '#c026d3', '#4a044e');

// ---------- TOOL (relik trainer) ----------
// Giant Cape
trnTool('trn_jubahraksasa', 'Titan Mantle', 'R', 2, { hp: 900 }, '🧥', 'Berat, tapi melindungi dari segalanya.', '#15803d', '#052e16');
// Bravery Charm
trnTool('trn_jimatberani', 'Valor Charm', 'C', 1, { hp: 500 }, '🧿', 'Keberanian kecil yang tergantung di leher.', '#b45309', '#2a1203');
// Rocky Helmet
trnTool('trn_helmduri', 'Thornback Helm', 'R', 2, { def: 500, hp: 300, kw: ['taunt'] }, '⛑️', 'Siapa pun yang memukulnya, ikut merasakan sakitnya.', '#78716c', '#1c1917');
// Exp. Share
trnTool('trn_berbagi', 'Spirit Share', 'R', 2, { atk: 200, hp: 400, kw: ['shield'] }, '📡', 'Pengalaman satu monster mengalir ke yang lain.', '#0d9488', '#042f2e');

// ---------- STADIUM (medan trainer) ----------
field('fd_stadion', 'Champion Arena', 'netral', 'E', 3, { el: 'netral', atk: 200, def: 200 }, [heal('me', 300)], '🏟️', 'Semua monster Netral +200 ATK/DEF dan memulihkan LP-mu tiap giliran.', { tag: 'TRAINER', skin: 'trainer', grad: ['#1d4ed8', '#0b1226'] });
// =====================================================================
//  GAMBAR KARTU AIR — file ada di /public (air1.jpg ... air19.jpg)
//  Ubah angka di sini kalau ingin menukar gambar antar kartu.
//  Kartu yang tidak ada di tabel ini tampil dengan placeholder gradien.
// =====================================================================
// =====================================================================
//  GAMBAR KARTU AIR — file ada di /public/air (air1.jpg ... air32.jpg)
//  Ubah angka di sini kalau ingin menukar gambar antar kartu.
//  Kartu yang tidak ada di tabel ini tampil dengan placeholder gradien.
// =====================================================================
const AIR_IMG = {
  // ---------- monster ----------
  air_ubur: 1,        // Jellycool
  air_duyung: 2,      // Primarisa
  air_kura: 3,        // Shelltoise
  air_es: 4,          // Glacielle
  air_kraken: 5,      // Kyokraken
  air_leviathan: 6,   // Wailordyn
  air_siren: 7,       // Corsiren
  air_hiu: 8,         // Sharpendo
  air_poseidon: 9,    // Poseidreon
  air_salju: 10,      // Frostrella
  air_penyelam: 11,   // Pearlnaut
  air_kutub: 12,      // Beartundra
  air_buaya: 13,      // Marshodile
  air_pelaut: 14,     // Sealorn
  air_dayang: 15,     // Luminelle
  air_paus: 16,       // Wailmaru
  air_glasial: 17,    // Regiglacia
  air_njord: 18,      // Suicunjord
  air_tiamat: 19,     // Tiamaria
  air_embun: 20,      // Dewlette
  air_kepiting: 21,   // Krabbyn

  // ---------- sihir ----------
  sp_hujan: 22,       // Soothing Rain
  sp_pasang: 23,      // Tidal Slam
  sp_esbadai: 24,     // Frost Tempest
  sp_embun: 25,       // Lifedew Drop
  sp_tsunami: 26,     // Colossal Wave

  // ---------- relik ----------
  rl_mutiara: 27,     // Tidepearl Charm
  rl_zirah: 28,       // Abyssal Mail
  rl_cangkang: 29,    // Coral Shell
  rl_trisula: 30,     // Abyss Trident

  // ---------- jebakan ----------
  tr_air: 31,         // Aqua Barrier
  tr_gelombang: 32,   // Rebound Wave
  tr_beku: 33,        // Glacial Snare
  tr_arus: 34,        // Undertow Trap

  // ---------- medan ----------
  fd_air: 35,         // Deep Sea Basin
  fd_kutub: 36,       // Frozen Tundra
};

const AIR_EXT = { 19: 'jpg' }; // nomor gambar yang ekstensinya bukan jpg

LIST.forEach((c) => {
  const n = AIR_IMG[c.id];
  if (n) c.img = `/air/air${n}.${AIR_EXT[n] || 'jpg'}`;
});

const GELAP_IMG = {
  // ---------- monster legendaris ----------
  glp_raja: 1,        // Darkreign
  sp_kutukan: 2,         // Nyxelia
  glp_fenrir: 3,      // Fenrifang
  glp_lilith: 4,      // Lilithene
  glp_hades: 5,       // Hadeatrix

  // ---------- monster epik ----------
  glp_iblis: 6,       // Gengaroth
  glp_wraith: 7,      // Wraitomb
  glp_succubus: 8,    // Salazzubus
  glp_naga: 9,        // Dracobone
  glp_reaper: 10,     // Sablereap

  // ---------- monster langka ----------
  glp_vampir: 11,     // Vamprobat
  glp_maut: 12,       // Dusknight
  glp_penyihir: 13,   // Hexmagius
  glp_necro: 14,      // Cubonecro
  glp_ghoul: 15,      // Ghoulpin
  glp_assassin: 16,   // Weavilash
  glp_darah: 17,      // Sanguilock

  // ---------- monster common ----------
  glp_kelelawar: 18,  // Zubbat
  glp_hantu: 19,      // Gastlurk
  glp_tikus: 20,      // Rattashade

  // ---------- sihir ----------
  sp_jiwa: 21,        // Soul Siphon
  tr_kutuk: 22,     // Doom Hex
  sp_korban: 23,      // Shadow Offering
  sp_gerhana: 24,     // Umbral Eclipse
  sp_bisikan: 25,     // Deathly Murmur

  // ---------- relik ----------
  rl_taring: 26,      // Nightfang
  rl_jubahbayang: 27, // Umbral Cloak
  rl_sabit: 28,       // Gloomreaper Scythe

  // ---------- jebakan ----------
  tr_lubang: 29,      // Void Rift
  tr_bayangan: 30,    // Umbra Snare
  glp_nyx: 31,       // Hex Rebound

  // ---------- medan ----------
  fd_gelap: 32,       // Haunted Graveyard
  fd_bulan: 33,       // Crimson Moon Altar
};

LIST.forEach((c) => {
  const n = GELAP_IMG[c.id];
  if (n) c.img = `/gelap/gl${n}.jpg`;
});

const CAHAYA_IMG = {
  // ---------- monster legendaris ----------
  chy_serafim: 1,     // Seraphiro
  chy_aurelia: 2,     // Solarelia
  chy_michael: 3,     // Mikaelion
  chy_helios: 4,      // Heliosaur

  // ---------- monster epik ----------
  chy_agung: 5,       // Archeon
  chy_sphinx: 6,      // Sphynxeon
  chy_bintang: 7,     // Staryarch
  chy_griffin: 8,     // Goldgryff
  chy_valkyrie: 9,    // Dawnkyrie

  // ---------- monster langka ----------
  chy_paladin: 10,    // Galladin
  chy_unicorn: 11,    // Unicornyx
  chy_fajar: 12,      // Cobalight
  chy_biarawati: 13,  // Blissera
  chy_pegasus: 14,    // Pegalume
  chy_kesatria: 15,   // Escavalume
  chy_oracle: 16,     // Esporacle

  // ---------- monster common ----------
  chy_anak: 17,       // Togelet
  chy_pendeta: 18,    // Litlume
  chy_pelindung: 19,  // Guardawn
  chy_lilin: 20,      // Wickling

  // ---------- sihir ----------
  sp_cahaya: 21,      // Smite Beam
  sp_berkah: 22,      // Holy Boon
  sp_mukjizat: 23,    // Wondrous Dawn
  sp_fajar: 24,       // Daybreak Atonement
  sp_lindung: 25,     // Radiant Veil

  // ---------- relik ----------
  rl_jimat: 26,       // Blessed Amulet
  rl_sayap: 27,       // Seraph Wings
  rl_halo: 28, 
    // ---------- jebakan ----------
  tr_cahaya: 29,      // Sacred Seal
  tr_pantulan: 30,    // Halo Rebound
  tr_penjara: 31,     // Radiant Cage
  tr_pembalas: 32,    // Holy Reckoning

  // ---------- medan ----------
  fd_surga: 34,       // Celestial Garden
};

LIST.forEach((c) => {
  const n = CAHAYA_IMG[c.id];
  if (n) c.img = `/cahaya/ch${n}.jpg`;
});

// ---------- PETIR ⚡ (WAVE 5) ----------
mon('ptr_siput', 'Snailzap', 'petir', 'C', 1, 400, 400, 700, '🐌', 'Hewan', { summon: [dmg('foe', 200)], img: '/listrik/ls30.jpg' }, 'Lambat, tapi sengatannya tak terduga.');
mon('ptr_lebah', 'Buzzolt', 'petir', 'C', 2, 800, 300, 700, '🐝', 'Serangga', { kw: ['haste'], summon: [dmg('foe', 250)], img: '/listrik/ls31.jpg' }, 'Suara dengungannya adalah tanda badai datang.');
mon('ptr_mage', 'Stormscribe', 'petir', 'R', 3, 1200, 500, 1200, '📖', 'Penyihir', { skill: sk('Arc Surge', 2, 'enemyMonster', [dmg('T', 800), stun('T')]), img: '/listrik/ls32.jpg' }, 'Setiap halaman catatannya menyimpan formula petir.');
mon('ptr_elang', 'Thunderhawk', 'petir', 'R', 3, 1400, 400, 1100, '🦅', 'Burung', { kw: ['haste', 'pierce'], img: '/listrik/ls33.jpg' }, 'Menyambar dari langit sebelum mata bisa mengikuti.');
mon('ptr_besi', 'Ironjolt', 'petir', 'R', 4, 1500, 1000, 1700, '⚙️', 'Mekanik', { kw: ['shield'], skill: sk('Discharge Armor', 2, null, [dmg('allEnemy', 500)]), img: '/listrik/ls34.jpg' }, 'Zirahnya mengalirkan petir ke seluruh medan saat dihantam.');
mon('ptr_penyihir_badai', 'Stormara', 'petir', 'E', 5, 2100, 700, 2000, '🧙‍♀️', 'Penyihir', { foil: 'holo', summon: [dmg('randEnemy', 600)], skill: sk('Tempest Arc', 2, 'enemyMonster', [dmg('T', 1100)]), img: '/listrik/ls35.jpg' }, 'Rambutnya selalu berdiri—bukan karena takut, karena penuh muatan.');
mon('ptr_harimau', 'Raiztigar', 'petir', 'E', 5, 2400, 800, 2300, '🐯', 'Hewan Buas', { foil: 'holo', kw: ['haste'], summon: [dmg('allEnemy', 400)], img: '/listrik/ls36.jpg' }, 'Loreng di tubuhnya adalah bekas sambaran petir yang ia serap.');
mon('ptr_oracle', 'Oraclestrike', 'petir', 'E', 6, 2200, 900, 2500, '🔮', 'Peramal', { foil: 'rainbow', kw: ['pierce'], summon: [stun('randEnemy'), dmg('foe', 500)], img: '/listrik/ls37.jpg' }, 'Meramal siapa yang akan disambar berikutnya—dan selalu benar.');
mon('ptr_odin', 'Odinvolt', 'petir', 'L', 7, 3500, 1200, 3600, '🗡️', 'Dewa Perang', {
  foil: 'rainbow', tag: 'EX', kw: ['pierce'],
  summon: [dmg('foe', 800), stun('randEnemy')],
  skill: sk("Gungnir's Bolt", 3, 'enemyMonster', [destroy('T'), dmg('foe', 500)]),
  img: '/listrik/ls38.jpg',
}, 'Tombaknya tak pernah meleset. Tidak sekali pun.');
mon('ptr_susanoo', 'Susanault', 'petir', 'L', 8, 4100, 1300, 4000, '⛩️', 'Dewa Badai', {
  foil: 'rainbow', tag: 'GX', kw: ['pierce', 'haste'],
  summon: [dmg('allEnemy', 900), stun('randEnemy')],
  skill: sk('Totsuka Annihilation', 4, null, [dmg('allEnemy', 1500), dmg('foe', 1000)]),
  img: '/listrik/ls39.jpg',
}, 'Dewa yang mengusir badai—dan mendatangkan yang jauh lebih besar.');


// =====================================================================
//  GAMBAR KARTU TRAINER — file ada di /public/trainer (tr1.jpg ... tr39.jpg)
//  GANTI blok TRAINER_IMG lama di cards.js dengan blok ini.
//  Ubah angka di sini kalau ingin menukar gambar antar kartu.
//  Kartu trainer yang tidak ada di tabel ini tampil dengan placeholder gradien.
// =====================================================================
const TRAINER_IMG = {
  // ---------- 5 trainer utama ----------
  trn_profesor: 1,    // Professor Hazelbark
  trn_pelatih: 2,     // Coach Granite
  trn_perawat: 3,     // Nurse Jolie
  trn_rival: 4,       // Rival Gareth
  trn_juara: 5,       // Champion Cynara

  // ---------- legendaris ----------
  trn_elite: 6,       // Elite Ignatius
  trn_komandan: 7,    // Commander Zenith
  trn_emeritus: 8,    // Professor Oakheart

  // ---------- supporter gelombang baru ----------
  trn_bos: 9,         // Overseer Valk
  trn_jenderal: 10,   // Warlord Vance
  trn_streamer: 11,   // Streamer Nova
  trn_shinobi: 12,    // Shinobi Venomi
  trn_kapten_listrik: 13, // Captain Dynamo
  trn_pengolahapi: 14,    // Pyromaster Cinder
  trn_tukangkebun: 15,    // Gardener Fenna
  trn_penyelam: 16,       // Tidecaller Marisol

  // ---------- common ----------
  trn_peneliti: 17,   // Researcher Maple
  trn_kadet: 18,      // Cadet Pip
  trn_medis: 19,      // Medic Rowan
  trn_nelayan: 20,    // Fisher Marlo

  // ---------- rare ----------
  trn_penjelajah: 21, // Ranger Sage
  trn_petani: 22,     // Farmer Willa
  trn_pengintai: 23,  // Scout Kestrel
  trn_insinyur: 24,   // Engineer Voltz
  trn_bijak: 25,      // Sage Elowen
  trn_detektif: 26,   // Detective Noir
  trn_penjaga: 27,    // Warden Basalt

  // ---------- epic ----------
  trn_pemburu: 28,    // Hunter Draven
  trn_kolektor: 29,   // Collector Vesper
  trn_peledak: 30,    // Blaster Rex
  trn_pendeta: 31,    // Priestess Lumen
  trn_penjaga_makam: 32, // Gravekeeper Mort
  trn_kapten: 33,     // Captain Aurelia

  // ---------- gelombang baru (sisa supporter) ----------
  trn_dosen: 34,      // Lecturer Quill
  trn_penambang: 35,  // Miner Granit

  // ---------- item & stadium ----------
  trn_bola: 36,       // Capture Orb
  trn_ramuanmini: 37, // Mini Elixir
  trn_bolaagung: 38,  // Master Capture Orb
  fd_stadion: 39,     // Champion Arena

  // ---------- sisa kartu lama (tr40–tr48) ----------
  trn_kecepatan: 40,  // Swift Serum
  trn_tukar: 41,      // Swap Beacon
  trn_kartumerah: 42, // Scarlet Gambit
  trn_lensa: 43,      // Peek Lens
  trn_permen: 44,     // Growth Candy
  trn_jubahraksasa: 45, // Titan Mantle
  trn_jimatberani: 46,  // Valor Charm
  trn_helmduri: 47,   // Thornback Helm
  trn_berbagi: 48,    // Spirit Share

  // ---------- kartu BARU (tr49–tr66) — lihat trainer-baru-2.js ----------
  trn_pawang: 49,         // Tamer Zuri
  trn_pesulap: 50,        // Magician Flux
  trn_pilot: 51,          // Pilot Skye
  trn_koki: 52,           // Chef Brulée
  trn_hakim: 53,          // Judge Verdict
  trn_penyair_jalan: 54,  // Bard Lyric
  trn_bandit: 55,         // Rogue Umbra
  trn_ilmuwan: 56,        // Dr. Voltaire
  trn_ratu: 57,           // Queen Seraphine
  trn_arkamagus: 58,      // Archmage Solenne
  trn_ramuanagung: 59,    // Hyper Elixir
  trn_pemantik: 60,       // Spark Lighter
  trn_jaring: 61,         // Net Launcher
  trn_bomasap: 62,        // Smoke Bomb
  trn_sarungtangan: 63,   // Power Gauntlet
  trn_kacamata: 64,       // Scout Goggles
  trn_sepatulari: 65,     // Sprint Boots
  fd_markas: 66,          // Training Grounds
   // ---------- monster netral (tr67–tr87) ----------
  ntr_boneka: 67,          // Woodolly
  ntr_penjaga: 68,         // Bastigate
  ntr_alkemis: 69,         // Alchemaze
  ntr_prisma: 70,          // Prismadrax
  ntr_archon: 71,          // Dianarch
  ntr_kucing: 72,          // Meowander
  // ntr_tukang: 73,          // Tinkapair
  ntr_ksatria: 74,         // Wanderslash
  ntr_golembesi: 75,       // Metagolem
  ntr_penyihir_agung: 76,  // Alakamagus
  ntr_naga_perak: 77,      // Silvaxis
  ntr_hamster: 78,         // Hamsterly
  ntr_pemburu: 79,         // Bountipup
  ntr_bard: 80,            // Jigglylyre
  ntr_golemperunggu: 81,   // Bronzonger
  ntr_monk: 82,            // Hitmonkai
  ntr_kimera: 83,          // Chimeroar
  ntr_jam: 84,             // Dialchron
  ntr_pelangi: 85,         // Rainbeak
  ntr_kosmos: 86,          // Cosmaegis
  ntr_penguasa: 87,        // Arcelord

  // ---------- sihir netral (tr88–tr91) ----------
  sp_bangkit: 88,          // Revive Rite
  sp_perisai: 89,          // Mystic Guard
  sp_supernova: 90,        // Starfall Nova
  sp_aliran: 91,           // Power Surge

  // ---------- relik netral (tr92–tr94) ----------
  rl_kristal: 92,          // Starshard Crystal
  rl_kalung: 93,           // Guardian Locket
  rl_kompas: 94,           // Destiny Compass

  // ---------- jebakan netral (tr95–tr96) ----------
  tr_cermin: 95,           // Rebound Mirror
  tr_segel: 96,            // Spell Lock
};

LIST.forEach((c) => {
  const n = TRAINER_IMG[c.id];
  if (n) c.img = `/trainer/tr${n}.jpg`;
});

// =====================================================================
//  GAMBAR KARTU ALAM — file ada di /public/alam (alam1.jpg ... alam5.jpg)
//  Ubah angka di sini kalau ingin menukar gambar antar kartu.
// =====================================================================
const ALAM_IMG = {
  // ---------- monster legendaris ----------
  alm_cernunnos: 1,   // Xernunnos
  alm_yggdrasil: 2,   // Yggdrasaur
  alm_demeter:   3,   // Demeterra

  // ---------- monster epik ----------
  alm_ular:      4,   // Serpermoss
  alm_gajah:     5,   // Phanforest

  // ---------- monster lainnya (alam6–alam12) ----------
  alm_tunas:     6,  // Bulbsprig
  alm_peri:      7,  // Sylvafae
  alm_rusa:      8,  // Viridear
  alm_druid:     9,  // Torroot
  alm_ent:       10,  // Trevenent
  alm_dewi:      11,  // Celebrine
  alm_jamur:     12,  // Amoonspore

  // ---------- alam13–16 (.jpg) ----------
  alm_harimau:   13,   // Meowgrove
  alm_lebah:     14,   // Apiqueen
  alm_madu:      15,   // Honeyursa
  alm_dryad:     16,   // Florgella
  alm_treant:   17,   // Sudowarden
  alm_kelinci:  18,   // Cloverlop
  alm_pemburu:  19,   // Dartrixen
  alm_tabib:    20,   // Comfroot
  rl_benih:     21,   // Genesis Seed
  sp_semi:      22,   // Everspring
  fd_bunga:     23,   // Evergarden Meadow
  tr_akar:      24,   // Rootbind Snare
  sp_panen:     25,   // Grand Harvest
  rl_jubah:     26,   // Mosswoven Cloak
  tr_alam:      27,   // Bramble Trap
  fd_alam:      28,   // Ancient Woods
  sp_pelukan:   29,   // Verdant Hug
};

LIST.forEach((c) => {
  const n = ALAM_IMG[c.id];
  if (n) c.img = `/alam/alam${n}.jpg`;
});

// =====================================================================
//  GAMBAR KARTU API NON-MONSTER — file ada di /public/api (api31.jpg ... api42.jpg)
// =====================================================================
const API_IMG = {
  // sihir
  sp_bolaapi: 31,     // Blaze Burst
  sp_ledakan: 32,     // Magma Burst
  sp_meteor: 33,      // Comet Rain
  sp_tarian: 34,      // Battle Rhythm
  sp_lahar: 35,       // Magma Lance
  sp_inferno: 36,     // Ultimate Pyre

  // relik
  rl_pedang: 37,      // Blaze Blade
  rl_mahkota: 38,     // Drake Crown
  rl_cambuk: 39,      // Magma Whip

  // jebakan
  tr_api: 40,         // Flame Snare
  tr_ranjau: 41,      // Lava Mine
  tr_dinding: 42,     // Pyre Wall

  // belum ada gambar: tr_letusan, fd_api, fd_kawah
};

LIST.forEach((c) => {
  const n = API_IMG[c.id];
  if (n) c.img = `/api/api${n}.jpg`;
});

// =====================================================================
//  GAMBAR KARTU ANGIN — file ada di /public/angin (angin1.jpg ... angin12.jpg)
//  Ubah angka di sini kalau ingin menukar gambar antar kartu.
// =====================================================================
const ANGIN_IMG = {
  // ---------- monster legendaris ----------
  agn_rajawali: 1,    // Raygale
  agn_zephyros: 2,    // Tornadzeph
  agn_garuda: 3,      // Garudyne
  agn_quetzal: 4,     // Coatlquaza
  agn_aeolus: 5,      // Aeolurus

  // ---------- monster epik ----------
  agn_griffin: 6,     // Bravigriff
  agn_pegasus: 7,     // Skydash
  agn_hantu: 8,       // Noctorm
  agn_naga_awan: 9,   // Altaryn
  agn_roc: 10,        // Skarmoroc

  // ---------- monster langka ----------
  agn_ninja: 11,      // Galeninja
  agn_kupu: 12,       // Butterbreeze

  // ---------- sihir ----------
  sp_badai: 16,       // Whirlwind Draw
  sp_semangat: 17,    // Spirit Breeze
  sp_pembalik: 18,    // Backdraft Gust
  sp_tornado: 19,     // Cyclone Sweep
  sp_anginsurga: 20,  // Celestial Gale

  // ---------- relik ----------
  rl_sepatu: 21,      // Gale Sneakers
  rl_jubahawan: 22,   // Cloudweave Cape

  // ---------- jebakan ----------
  tr_pusaran: 23,     // Twister Ward
  tr_angin_balas: 24, // Vengeful Gale

  // ---------- medan ----------
  fd_angin: 25,       // Skyward Plains
  fd_langit: 26,      // Cloud Throne

  // ---------- monster (sisa gambar) ----------
  agn_kolibri: 27,    // Hummiflit
  agn_elang: 28,      // Pidgehawk
  agn_topan: 29,      // Twisterus
  agn_layang: 30,     // Kitewisp
  agn_penari: 31,     // Oricario
  agn_penjelajah: 32, // Staraptain
  agn_capung: 33,     // Yanflit
  agn_pendekar: 34,   // Cloudetch
  agn_penyair: 35,    // Melodyra
  agn_pemandu: 36,    // Cloudwhisp

  // ---------- kartu baru ----------
  agn_sylph: 37,      // Zephyrine

  // belum ada gambar (7 monster): agn_layang, agn_penari, agn_penjelajah,
  //                               agn_capung, agn_pendekar, agn_penyair, agn_pemandu
};

LIST.forEach((c) => {
  const n = ANGIN_IMG[c.id];
  if (n) c.img = `/angin/angin${n}.jpg`;
});

// =====================================================================
//  GAMBAR KARTU TANAH — file ada di /public/tanah (tanah1.jpg ... tanah27.jpg)
//  Ubah angka di sini kalau ingin menukar gambar antar kartu.
// =====================================================================
const TANAH_IMG = {
  // ---------- monster legendaris ----------
  tnh_titan: 1,       // Tyranitan
  tnh_atlas: 2,       // Atlasdon
  tnh_ptah: 3,        // Regiptah
  tnh_gaia: 4,        // Gaiarus

  // ---------- monster epik ----------
  tnh_beruang: 5,     // Ursarock
  tnh_cacing: 6,      // Dunetrix
  tnh_wyvern: 7,      // Aerowyrm
  tnh_mamut: 8,       // Mamoquake
  tnh_banteng: 9,     // Taurock
  tnh_raksasa: 10,    // Gigagold

  // ---------- monster langka ----------
  tnh_golem: 11,      // Golemor
  tnh_ksatria: 12,    // Rhyknight
  tnh_armadilo: 13,   // Sandshard
  tnh_prajurit: 14,   // Rhygrunt
  tnh_pasir: 15,      // Dunemystic
  tnh_pengawal: 16,   // Rampacave
  tnh_kristal: 17,    // Carbinmage

  // ---------- monster common ----------
  tnh_kerikil: 18,    // Geodudle
  tnh_kurcaci: 19,    // Digdugg
  tnh_pemahat: 20,    // Chiselite
  tnh_tikus: 21,      // Moledigg
  tnh_semut: 22,      // Antigger

  // ---------- sihir ----------
  sp_gempa: 23,       // Quake Rumble
  sp_longsor: 24,     // Rockfall Crush
  sp_pilar: 25,       // Rock Spire
  sp_bencana: 26,     // Terra Cataclysm

  // ---------- relik ----------
  rl_gada: 27,        // Mountain Mace

  rl_perisai: 28,     // Rock Helm
  tr_tanah: 29,       // Sand Pitfall
  tr_arca: 30,        // Idol Snare
  tr_retakan: 31,     // Terra Fissure
  fd_tanah: 32,       // Boulder Valley
  fd_gurun: 33,
};

LIST.forEach((c) => {
  const n = TANAH_IMG[c.id];
  if (n) c.img = `/tanah/tanah${n}.jpg`;
});

// =====================================================================
//  TUKAR GAMBAR: kartu terkuat KE-3 tiap elemen <-> kartu cahaya (ch14–ch21)
//  Tiap pasangan saling menukar gambar. Mau ganti pasangan? Ubah daftar ini.
// =====================================================================
const SWAP_IMG = [
  ['api_agni',     'chy_pelindung'], // ch19
  ['air_njord',    'chy_kesatria'],  // ch15
  ['tnh_ptah',     'sp_cahaya'],     // ch21
  ['agn_garuda',   'chy_anak'],      // ch17
  ['ptr_susanoo',  'chy_pegasus'],   // ch14
  ['alm_keramat',  'chy_lilin'],     // ch20
  ['chy_michael',  'chy_oracle'],    // ch16
  ['glp_lilith',   'chy_pendeta'],   // ch18
];

const BY_ID = Object.fromEntries(LIST.map((c) => [c.id, c]));
SWAP_IMG.forEach(([a, b]) => {
  const ca = BY_ID[a];
  const cb = BY_ID[b];
  if (!ca || !cb) return;
  [ca.img, cb.img] = [cb.img, ca.img];
  ca.fullArt = true; // kartu terkuat ke-3 -> gambar full seperti gold
});

// =====================================================================
//  TOKEN (tidak masuk deck)
// =====================================================================
// =====================================================================
//  TOKEN (tidak masuk deck)
// =====================================================================
const tok = (id, name, element, atk, def, hp, icon, race, kw = [], flavor = 'Token') => ({
  id, type: 'monster', token: true, name, element, rarity: 'C', cost: 0, atk, def, hp, icon, race,
  kw, skill: null, onSummon: null, onDeath: null, onStart: null, onAttack: null, flavor,
  foil: null, tag: null, img: null,
});

export const TOKENS = {
  tkn_abu: tok('tkn_abu', 'Psinos', 'api', 1000, 400, 1000, '🔥', 'Abu', [], 'Sisa api yang menolak padam.'),
  tkn_sulur: tok('tkn_sulur', 'Living Vine', 'alam', 600, 600, 900, '🌿', 'Tumbuhan', ['taunt'], 'Sulur hidup yang melindungi pemanggilnya.'),
  tkn_tengkorak: tok('tkn_tengkorak', 'Skeleton', 'gelap', 600, 300, 600, '☠️', 'Undead', [], 'Tulang belulang yang bangkit atas perintah.'),
  tkn_bayangan: tok('tkn_bayangan', 'Thirsty Shade', 'gelap', 700, 200, 600, '👥', 'Bayangan', ['lifesteal'], 'Bayangan yang haus akan jiwa.'),
  tkn_lebah: tok('tkn_lebah', 'Worker Bee', 'alam', 500, 200, 400, '🐝', 'Serangga', ['haste'], 'Kecil, cepat, dan sangat banyak.'),
};

// =====================================================================
//  GAMBAR TOKEN — file ada di /public/token (token1.jpg ... token5.jpg)
//  Ubah angka di sini sesuai nomor file gambarnya.
// =====================================================================
const TOKEN_IMG = {
  tkn_abu: 1,        // Acrhien
  tkn_sulur: 2,      // Moldano
  tkn_tengkorak: 3,  // Zepnen
  tkn_bayangan: 4,   // Starlimius
  tkn_lebah: 5,      // Mazonak
};

Object.values(TOKENS).forEach((c) => {
  const n = TOKEN_IMG[c.id];
  if (n) c.img = `/token/tk${n}.jpg`;
});
// =====================================================================
//  MINIMUM TIAP KARTU — hanya mengisi yang masih kosong (kartu yang sudah
//  punya pasif/efek buatan tangan TIDAK diubah).
//   - Monster : >= 1 PASIF (kata kunci / efek awal giliran / efek saat mati)
//               dan >= 1 EFEK (efek saat dipanggil atau skill).
//   - Relik   : >= 1 PASIF (kata kunci) selain bonus statnya.
//   - Medan   : aura (pasif) + efek awal giliran.
//  Nilainya naik mengikuti kelangkaan: C < R < E < L.
// =====================================================================
const TIER = { C: 0, R: 1, E: 2, L: 3 };
const byTier = (r, arr) => arr[TIER[r] ?? 0];

const AUTO_PASSIVE = {
  api: () => ({ kw: ['haste'] }),
  angin: () => ({ kw: ['haste'] }),
  petir: () => ({ kw: ['pierce'] }),
  gelap: () => ({ kw: ['lifesteal'] }),
  tanah: () => ({ kw: ['shield'] }),
  netral: () => ({ kw: ['taunt'] }),
  air: (r) => ({ onStart: [heal('me', byTier(r, [150, 250, 350, 500]))] }),
  alam: (r) => ({ onStart: [heal('src', byTier(r, [200, 300, 400, 600]))] }),
  cahaya: (r) => ({ onStart: [heal('allAlly', byTier(r, [100, 150, 200, 300]))] }),
};

const AUTO_EFFECT = {
  api: (r) => [burn('randEnemy', byTier(r, [200, 300, 400, 500]))],
  air: (r) => [heal('me', byTier(r, [300, 500, 800, 1200]))],
  tanah: (r) => [buff('allAlly', { def: byTier(r, [100, 150, 200, 300]) })],
  angin: () => [draw(1)],
  petir: (r) => [dmg('allEnemy', byTier(r, [100, 200, 300, 500]))],
  alam: (r) => [heal('allAlly', byTier(r, [200, 300, 400, 600]))],
  cahaya: (r) => [buff('allAlly', { atk: byTier(r, [100, 150, 200, 300]) })],
  gelap: () => [discard(1)],
  netral: (r) => byTier(r, [[draw(1)], [mana(1)], [draw(1)], [draw(1), mana(1)]]),
};

const RELIC_KW = {
  api: 'haste', air: 'shield', tanah: 'taunt', angin: 'haste', petir: 'pierce',
  alam: 'taunt', cahaya: 'shield', gelap: 'lifesteal', netral: 'shield',
};

LIST.forEach((c) => {
  if (c.type === 'monster') {
    const hasPassive = (c.kw && c.kw.length) || c.onStart || c.onDeath || c.onAttack;
    if (!hasPassive) Object.assign(c, (AUTO_PASSIVE[c.element] || AUTO_PASSIVE.netral)(c.rarity));
    if (!c.skill && !c.onSummon) c.onSummon = (AUTO_EFFECT[c.element] || AUTO_EFFECT.netral)(c.rarity);
  } else if (c.type === 'relic') {
    if (!c.kw || !c.kw.length) c.kw = [RELIC_KW[c.element] || 'shield'];
  } else if (c.type === 'field') {
    if (!c.onStart) c.onStart = [heal('me', byTier(c.rarity, [100, 150, 250, 400]))];
  }
});

// =====================================================================
//  SKILL MONSTER: nama unik, biaya energi bertipe, dan skill otomatis
//  untuk monster yang belum punya skill.
//  Angka di sini memakai skala LAMA (dibagi 16 otomatis oleh blok SKALA ANGKA).
// =====================================================================
const seedOf = (id) => [...id].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7);
const COST_N = { C: 1, R: 2, E: 3, L: 4 }; // jumlah energi skill menurut kelangkaan

const SKILL_VERBS = {
  api: ['Scorch', 'Ember Strike', 'Cinder Claw', 'Blaze Slash', 'Lava Smash', 'Spark', 'Fury Flame', 'Fire Lash'],
  air: ['Splash', 'Whirlpool', 'Ice Lance', 'Wave Crash', 'Bubble Jet', 'Torrent', 'Frost Spike', 'Rapid Current'],
  tanah: ['Slam', 'Rock Toss', 'Crush', 'Tremor', 'Boulder Fist', 'Fissure', 'Rubble Pile', 'Earth Punch'],
  angin: ['Wind Slash', 'Gust', 'Storm Claw', 'Sweep', 'Dive Strike', 'Sharp Whirl', 'Tempest Wing', 'Dash Cut'],
  petir: ['Zap', 'Thunder Strike', 'Jolt', 'Flash', 'Bolt Lance', 'Discharge', 'Spark Burst', 'Thunderclap'],
  alam: ['Vine Whip', 'Thorn', 'Vine Grip', 'Root Smash', 'Toxic Spores', 'Thorn Stab', 'Jungle Charge', 'Bind'],
  cahaya: ['Ray', 'Holy Slash', 'Glimmer', 'Light Arrow', 'Sacred Judgment', 'Radiance', 'Sharp Light', 'Beam'],
  gelap: ['Night Claw', 'Whisper', 'Shade', 'Dark Bite', 'Gloom Slash', 'Curse', 'Drain', 'Stab'],
  netral: ['Punch', 'Power Kick', 'Charge', 'Heavy Smash', 'Flash Attack', 'Slash', 'Impact', 'Steel Fist'],
};

// efek tambahan untuk skill otomatis (mulai kelangkaan R; air mulai E)
const EXTRA = {
  api: (r) => (TIER[r] >= 1 ? [burn('T', byTier(r, [0, 200, 300, 400]))] : []),
  air: (r) => (TIER[r] >= 2 ? [stun('T')] : []),
  tanah: (r) => (TIER[r] >= 1 ? [shield('src')] : []),
  angin: (r) => (TIER[r] >= 1 ? [draw(1)] : []),
  petir: (r) => (TIER[r] >= 1 ? [dmg('foe', byTier(r, [0, 150, 250, 400]))] : []),
  alam: (r) => (TIER[r] >= 1 ? [heal('src', byTier(r, [0, 300, 500, 700]))] : []),
  cahaya: (r) => (TIER[r] >= 1 ? [heal('me', byTier(r, [0, 200, 300, 500]))] : []),
  gelap: (r) => (TIER[r] >= 1 ? [heal('me', byTier(r, [0, 200, 350, 500]))] : []),
  netral: (r) => (TIER[r] >= 2 ? [draw(1)] : []),
};

// biaya bertipe: [elemen × colored, 'any' × sisanya]; 'any' = bintang ★ (energi apa saja)
function makeEnergy(el, n, seed, forceTwo) {
  if (el === 'netral') return Array(n).fill('any');
  const colored = forceTwo ? 2 : n >= 2 && seed % 2 === 1 ? 2 : 1;
  return [...Array(colored).fill(el), ...Array(n - colored).fill('any')];
}

const usedSkillNames = new Set();
const claim = (name) => (usedSkillNames.has(name) ? false : (usedSkillNames.add(name), true));
const monsters = LIST.filter((c) => c.type === 'monster' && !c.token);

// Aturan: nama skill maksimal 2 kata
const wc = (n) => n.trim().split(/\s+/).length;
const ok2 = (n) => wc(n) <= 2;

// ▼▼▼ TEMPEL DI SINI ▼▼▼
const gainEn = (to, n) => ({ op: 'gainEnergy', to, n });
const drainEn = (to, n) => ({ op: 'drainEnergy', to, n });

const SKILL_OVERRIDE = {
  ptr_zeus:   { name: 'Olympian Bolt', cost: 4, t: null, fx: [dmg('allEnemy', 1500), drainEn('randEnemy', 2)] },
  glp_hades:  { name: 'Hades Gate',    cost: 4, t: null, fx: [dmg('allEnemy', 1000), revive(3)] },
  agn_garuda: { name: 'Sky Talon',     cost: 3, t: null, fx: [dmg('randBench', 1500), draw(1)] },
};
monsters.forEach((c) => { if (SKILL_OVERRIDE[c.id]) c.skill = { ...SKILL_OVERRIDE[c.id] }; });
// ▲▲▲ SAMPAI SINI ▲▲▲

// 1) skill buatan tangan: nama dipertahankan, kalau bentrok dipendekkan jadi 2 kata dengan nama monsternya
monsters.filter((c) => c.skill).forEach((c) => {
  const mw = c.name.split(' ');
  const bw = c.skill.name.split(' ');
  const base = c.skill.name;
  c.skill.name = [base, `${bw[0]} ${mw[mw.length - 1]}`, `${bw[bw.length - 1]} ${mw[0]}`, c.name].filter(ok2).find(claim) ?? c.id;
});

const R4 = (r, a) => byTier(r, a);

// v = daftar nama skill, t = target, min = kelangkaan minimum (0=C, 1=R, 2=E, 3=L)
const ARCH = {
  api: [
    { v: ['Scorch', 'Ember Strike', 'Cinder Claw'], t: 'enemyMonster', fx: (r, b) => [dmg('T', b), burn('T', R4(r, [200, 300, 400, 500]))] },
    { v: ['Overheat', 'Fury Flame', 'Lava Smash'], t: 'enemyMonster', min: 1, fx: (r, b) => [dmg('T', Math.round((b * 1.6) / 50) * 50), dmg('src', R4(r, [0, 200, 300, 450]))] }, // hantam keras + luka balik
    { v: ['Wildfire', 'Inferno Wave'], t: null, min: 1, fx: (r) => [burn('allEnemy', R4(r, [0, 150, 200, 300]))] },
    { v: ['Kindle', 'War Fuel'], t: 'allyMonster', fx: (r) => [buff('T', { atk: R4(r, [200, 300, 400, 500]) }), burn('randEnemy', R4(r, [100, 150, 200, 300]))] },
  ],
  air: [
    { v: ['Frost Bite', 'Ice Lance', 'Deep Freeze'], t: 'enemyMonster', min: 1, fx: (r, b) => [dmg('T', b), stun('T')] },
    { v: ['Siphon Tide', 'Undertow', 'Ebb Drain'], t: 'enemyMonster', fx: (r, b) => [dmg('T', Math.round((b * 0.6) / 50) * 50), drainEn('T', 1)] },
    { v: ['Mist Veil', 'Tidal Ward'], t: 'allyMonster', fx: () => [shield('T')] },
    { v: ['Riptide', 'Whirlpool'], t: 'enemyMonster', min: 2, fx: () => [bounce('T')] },
  ],
  tanah: [
    { v: ['Bulwark', 'Stone Skin', 'Iron Root'], t: null, fx: (r) => [shield('src'), buff('src', { def: R4(r, [100, 200, 300, 400]) })] },
    { v: ['Crush', 'Boulder Fist'], t: 'enemyMonster', min: 1, fx: (r, b) => [dmg('T', b), stun('T')] },
    { v: ['Tremor', 'Fissure'], t: null, fx: (r) => [dmg('allEnemy', R4(r, [150, 250, 400, 600]))] },
    { v: ['Rampart', 'Stone Aegis'], t: 'allyMonster', fx: (r) => [shield('T'), buff('T', { def: R4(r, [100, 150, 250, 350]) })] },
  ],
  angin: [
    { v: ['Tailwind', 'Rush Wind'], t: 'allyMonster', fx: (r) => [tbuff('T', R4(r, [500, 700, 900, 1200]))] },
    { v: ['Scout Gust', 'Sky Scan'], t: null, fx: (r) => [draw(1), tbuff('src', R4(r, [300, 400, 500, 700]))] },
    { v: ['Gale Cut', 'Dive Strike'], t: 'enemyMonster', fx: (r, b) => [dmg('T', b), draw(1)] },
    { v: ['Snipe Gust', 'Pinpoint'], t: null, min: 1, fx: (r, b) => [dmg('randBench', Math.round((b * 1.1) / 50) * 50)] }, // incar Bench
  ],
  petir: [
    { v: ['Chain Zap', 'Thunder Strike'], t: 'enemyMonster', fx: (r, b) => [dmg('T', b), dmg('foe', R4(r, [100, 200, 300, 450]))] },
    { v: ['Short Circuit', 'Drain Volt'], t: 'enemyMonster', fx: (r, b) => [dmg('T', Math.round((b * 0.6) / 50) * 50), drainEn('T', 1)] },
    { v: ['Overload', 'Surge'], t: null, min: 1, fx: (r) => [dmg('allEnemy', R4(r, [100, 250, 400, 600]))] },
    { v: ['Charge Up', 'Capacitor'], t: null, min: 1, fx: (r) => [gainEn('src', 1), tbuff('src', R4(r, [0, 400, 600, 900]))] },
  ],
  alam: [
    { v: ['Bloom', 'Root Tonic'], t: 'allyMonster', fx: (r) => [heal('T', R4(r, [500, 800, 1100, 1500]))] },
    { v: ['Thorn Wall', 'Vine Snare'], t: 'enemyMonster', min: 1, fx: (r, b) => [dmg('T', b), token('tkn_sulur')] },
    { v: ['Overgrow', 'Photosynth'], t: null, fx: (r) => [buff('src', { atk: R4(r, [200, 300, 400, 600]), hp: R4(r, [200, 300, 500, 700]) })] },
    { v: ['Toxic Spores', 'Sleep Pollen'], t: 'enemyMonster', min: 2, fx: (r) => [burn('T', R4(r, [0, 0, 300, 400])), stun('T')] },
  ],
  cahaya: [
    { v: ['Radiance', 'Rally Light'], t: null, fx: (r) => [buff('allAlly', { atk: R4(r, [100, 200, 300, 400]) })] },
    { v: ['Aegis', 'Halo Guard'], t: 'allyMonster', fx: (r) => [shield('T'), buff('T', { def: R4(r, [100, 200, 300, 400]) })] },
    { v: ['Holy Light', 'Mending Beam'], t: null, fx: (r) => [heal('allAlly', R4(r, [300, 500, 700, 1000]))] },
    { v: ['Smite', 'Radiant Lance'], t: 'enemyMonster', fx: (r, b) => [dmg('T', b), drainEn('T', 1)] },
  ],
  gelap: [
    { v: ['Soul Leech', 'Siphon'], t: 'enemyMonster', fx: (r, b) => [dmg('T', Math.round((b * 0.7) / 50) * 50), drainEn('T', 1)] },
    { v: ['Plague', 'Rot Touch'], t: 'enemyMonster', fx: (r) => [burn('T', R4(r, [200, 300, 400, 500])), discard(1)] },
    { v: ['Ravage', 'Night Claw'], t: 'enemyMonster', min: 1, fx: (r, b) => [dmg('T', Math.round((b * 1.3) / 50) * 50), discard(1)] },
    { v: ['Dread Whisper', 'Mind Rend'], t: null, min: 1, fx: (r) => [discard(2)] },
  ],
  netral: [
    { v: ['Rally', 'Battle Cry'], t: null, fx: (r) => [buff('allAlly', { atk: R4(r, [100, 200, 300, 400]) })] },
    { v: ['Fortify', 'Brace'], t: null, fx: () => [shield('src'), draw(1)] },
    { v: ['Quick Plan', 'Improvise'], t: null, fx: () => [draw(1), gainEn('src', 1)] },
    { v: ['Heavy Blow', 'Power Kick'], t: 'enemyMonster', fx: (r, b) => [dmg('T', Math.round((b * 1.3) / 50) * 50)] },
  ],
};

const archUse = {};
monsters.filter((c) => !c.skill).forEach((c) => {
  const seed = seedOf(c.id);
  const n = COST_N[c.rarity] ?? 1;
  const base = Math.min(byTier(c.rarity, [800, 1500, 2600, 3400]), Math.max(300, Math.round((c.atk * (1 + 0.15 * n)) / 50) * 50));
  const pool = (ARCH[c.element] || ARCH.netral)
    .map((a, i) => ({ a, i }))
    .filter(({ a }) => (a.min || 0) <= (TIER[c.rarity] ?? 0));
  const used = (i) => archUse[`${c.element}:${i}`] || 0;
  pool.sort((x, y) => used(x.i) - used(y.i) || ((seed + x.i) % 7) - ((seed + y.i) % 7));
  const { a, i } = pool[0];
  archUse[`${c.element}:${i}`] = used(i) + 1;

  const mw = c.name.split(' ');
  let name = null;
  for (let k = 0; k < a.v.length && !name; k++) {
    const v = a.v[(seed + k) % a.v.length];
    const cands = v.split(' ').length === 1 ? [v, `${v} ${mw[mw.length - 1]}`, `${v} ${mw[0]}`] : [v];
    name = cands.filter(ok2).find(claim) ?? null;
  }
  if (!name) name = [c.name, c.id].filter(ok2).find(claim) ?? c.id;
  c.skill = { name, cost: n, t: a.t, fx: a.fx(c.rarity, base) };
});
//  SKALA ANGKA — HP dasar maksimal 250, ditentukan oleh kelangkaan (level)
//  dan kekuatan asli kartu. Angka serang/efek ikut diperkecil (1/16).
//  Kartu di atas tetap ditulis dengan skala lama; konversinya di sini.
// =====================================================================
const DMG_DIV = 16;
const HP_RANGE = { C: [60, 90], R: [90, 120], E: [120, 170], L: [170, 250] };
const step10 = (n) => Math.round(n / 10) * 10;
const small = (n) => (n ? Math.sign(n) * Math.max(10, step10(Math.abs(n) / DMG_DIV)) : n);
const SCALED_OPS = ['dmg', 'heal', 'buff', 'tbuff', 'burn'];

// rentang HP asli tiap kelangkaan, dipakai untuk memetakan ke rentang baru
const oldHp = {};
LIST.filter((c) => c.type === 'monster').forEach((c) => {
  const [lo, hi] = oldHp[c.rarity] || [c.hp, c.hp];
  oldHp[c.rarity] = [Math.min(lo, c.hp), Math.max(hi, c.hp)];
});

const done = new WeakSet(); // efek yang dipakai bersama tidak diperkecil dua kali
function scaleFx(list) {
  (list || []).forEach((e) => {
    if (done.has(e) || !SCALED_OPS.includes(e.op)) return;
    done.add(e);
    ['n', 'atk', 'def', 'hp'].forEach((k) => { if (typeof e[k] === 'number') e[k] = small(e[k]); });
  });
}

[...LIST, ...Object.values(TOKENS)].forEach((c) => {
  if (c.type === 'monster') {
    if (c.token) c.hp = small(c.hp);
    else {
      const [lo, hi] = oldHp[c.rarity];
      const [min, max] = HP_RANGE[c.rarity] || HP_RANGE.C;
      c.hp = step10(min + ((c.hp - lo) / (hi - lo || 1)) * (max - min));
    }
    c.atk = small(c.atk);
    c.def = small(c.def);
    [c.onSummon, c.onDeath, c.onStart, c.onAttack, c.skill?.fx].forEach(scaleFx);
  } else if (c.type === 'relic') {
    c.atk = small(c.atk);
    c.def = small(c.def);
    c.hp = small(c.hp);
  } else if (c.type === 'field') {
    if (c.aura) c.aura = { ...c.aura, atk: small(c.aura.atk), def: small(c.aura.def) };
    scaleFx(c.onStart);
  } else {
    scaleFx(c.fx);
  }
});

const TRAINER_GRAD = {
  C: ['#475569', '#0f172a'],
  R: ['#1e3a8a', '#0b1226'],
  E: ['#6d28d9', '#1e1b4b'],
  L: ['#b45309', '#2b1705'],
};

LIST.forEach((c) => {
  if (c.element !== 'netral') return;
  c.tag = 'TRAINER';
  c.foil = null;
  delete c.skin;   // pakai frame biasa
  delete c.grad;
});

// =====================================================================
//  ★★★★★ GELOMBANG 5 — KARTU PETIR BARU (ls30–ls39) ⚡
// =====================================================================

// =====================================================================
//  ★ KARTU GOLD (full-art) — 5 kartu terbaik tiap elemen
//  Dipilih dari kartu paling langka (Legendary, lalu Epic) dengan skill terkuat.
//  Desain diatur skin 'gold' -> Card.jsx + card-gold.css
// =====================================================================
const GOLD_IDS = {
  api:    ['api_ifrit', 'api_surtr'],
  air:    ['air_poseidon', 'air_tiamat'],
  tanah:  ['tnh_atlas', 'tnh_gaia'],
  angin:  ['agn_zephyros', 'agn_aeolus'],
  petir:  ['ptr_zeus', 'ptr_indra'],
  alam:   ['alm_yggdrasil', 'alm_cernunnos'],
  cahaya: ['chy_helios', 'chy_aurelia'],
  gelap:  ['glp_hades', 'glp_nyx'],
};
const GOLD_SET = new Set(Object.values(GOLD_IDS).flat());

LIST.forEach((c) => {
  if (GOLD_SET.has(c.id)) {
    c.skin = 'gold';
    c.foil = 'gold';
  }
});

LIST.forEach((c) => {
  if (c.skin === 'trainer') { delete c.skin; delete c.grad; }
});

export const ALL_CARDS = LIST;
export const CARDS = Object.fromEntries([...LIST, ...Object.values(TOKENS)].map((c) => [c.id, c]));

// ID kartu yang sudah dihapus diarahkan ke kembarannya
const ALIAS = { sp_ilmu: 'trn_dosen', sp_ramuan: 'trn_tukangkebun' };
Object.entries(ALIAS).forEach(([lama, baru]) => { CARDS[lama] = CARDS[baru]; });

export const getCard = (id) => CARDS[id];

// ability tambahan (daftarnya di data/cardAbility.js)
Object.entries(CARD_ABILITY).forEach(([id, key]) => { if (CARDS[id]) CARDS[id].ability = key; });;

const MAX_SKILL_PARTS = 2;
ALL_CARDS.forEach((c) => {
  if (c.type !== 'monster' || !c.skill) return;
  const abilityParts = c.ability ? 1 : 0;
  const maxFx = Math.max(1, MAX_SKILL_PARTS - abilityParts);
  if (c.skill.fx.length > maxFx) {
    c.skill = { ...c.skill, fx: c.skill.fx.slice(0, maxFx) };
  }
});
// flip-feature

// =====================================================================
//  DAMAGE SKILL KARTU COMMON: dipetakan ke 30-65 (kelipatan 5)
//  Diletakkan paling bawah supaya berlaku setelah semua penskalaan.
//  CATATAN: batas akhir damage/biaya energi diatur blok "BALANCE FINAL" di PALING BAWAH file.
// =====================================================================
const COMMON_DMG = [30, 65];
const commons = ALL_CARDS.filter((c) => c.type === 'monster' && c.rarity === 'C' && c.skill);
const commonValues = commons.flatMap((c) => c.skill.fx.filter((e) => e.op === 'dmg').map((e) => e.n));
const lowest = Math.min(...commonValues);
const highest = Math.max(...commonValues);
commons.forEach((c) => {
  const [min, max] = COMMON_DMG;
  const map = (n) => Math.round((min + ((n - lowest) / (highest - lowest || 1)) * (max - min)) / 5) * 5;
  // salin objek efek agar efek yang dipakai bersama tidak ikut berubah
  c.skill = { ...c.skill, fx: c.skill.fx.map((e) => (e.op === 'dmg' ? { ...e, n: map(e.n) } : e)) };
});

// =====================================================================
//  BATASI HEAL: heal otomatis/pasif hanya untuk kartu support
//  (sihir & trainer). Monster dan medan non-trainer tidak dapat.
// =====================================================================
const noHeal = (list) => {
  const rest = (list || []).filter((e) => e.op !== 'heal');
  return rest.length ? rest : null;
};

ALL_CARDS.forEach((c) => {
  if (c.type === 'monster') {
    c.onSummon = noHeal(c.onSummon);
    c.onStart = noHeal(c.onStart);
    c.onDeath = noHeal(c.onDeath);

    // heal "bonus" di skill dibuang; skill yang murni heal tetap ada
    const rest = noHeal(c.skill?.fx);
    if (rest) c.skill = { ...c.skill, fx: rest };
  } else if (c.type === 'field' && c.element !== 'netral') {
    c.onStart = noHeal(c.onStart);
  }
});

// Kartu Trainer/Netral dengan damage yang dikalikan lewat flip (hijau/kuning/merah)
const FLIP_SPELLS = [
  'trn_pengintai', 'trn_bijak', 'trn_detektif', 'trn_pemburu', 'trn_peledak',
  'trn_elite', 'trn_pesulap', 'trn_ilmuwan', 'trn_bandit', 'sp_supernova',
];
FLIP_SPELLS.forEach((id) => { if (CARDS[id]) CARDS[id].ability = 'flip'; });

console.log('Fate Flip:', ALL_CARDS.filter((c) => c.ability === 'flip').map((c) => c.name));

// =====================================================================
//  ABILITY & SKILL BARU (angka sudah skala final)
// =====================================================================
const volley = (n, times) => ({ op: 'volley', to: 'randEnemy', n, times });
const forceSwap = () => ({ op: 'forceSwap' });
const search = (el) => ({ op: 'search', el });
const pullEnergy = (n) => ({ op: 'pullEnergy', n });
const benchOnly = (e) => ({ ...e, benchOnly: true });

const give = (ids, patch) => ids.forEach((id) => { if (CARDS[id]) patch(CARDS[id]); });
const addStart = (e) => (c) => { c.onStart = [...(c.onStart || []), e]; };
const addSummon = (e) => (c) => { c.onSummon = [...(c.onSummon || []), e]; };
const setSkill = (name, t, fx) => (c) => {
  c.skill = { ...c.skill, name: name ?? c.skill?.name, t, fx, cost: c.skill?.cost ?? COST_N[c.rarity] ?? 1 };
};

// --- ABILITY 1: dari Bench, damage tiap awal giliran ke monster lawan acak
give(['agn_ninja', 'ptr_elektro', 'alm_pemburu', 'api_pemanah'], addStart(benchOnly(dmg('randEnemy', 10))));

// --- ABILITY 2: paksa Active lawan mundur ke Bench tiap awal giliran
give(['agn_griffin', 'agn_roc'], addStart(forceSwap()));

// --- ABILITY 3: serangan biasa yang diterima berkurang 20
give(['tnh_golem', 'ntr_golembesi', 'air_kura', 'ntr_golemperunggu'], (c) => { c.reduce = 20; });

// --- ABILITY 4: kebal serangan biasa dari kartu Legendary
give(['chy_paladin', 'ntr_penjaga', 'tnh_armadilo'], (c) => { c.ward = true; });

// --- ABILITY 5: saat dipanggil, cari 1 kartu Trainer/Netral dari deck
give(['ntr_pemburu', 'ntr_penyihir_agung', 'ntr_bard'], addSummon(search('netral')));

// --- SKILL A: damage ke target + damage kecil ke semua Bench
give(['api_penyihir'],  setSkill(null, 'enemyMonster', [dmg('T', 80), dmg('allBench', 10)]));
give(['ptr_dukun'],     setSkill(null, 'enemyMonster', [dmg('T', 80), dmg('allBench', 10)]));
give(['glp_iblis'],     setSkill(null, 'enemyMonster', [dmg('T', 100), dmg('allBench', 15)]));

// --- SKILL B: tembakan acak berkali-kali
give(['ptr_penyihir_badai'], setSkill('Tempest Volley', null, [volley(30, 4)]));
give(['ptr_oracle'],         setSkill('Fate Volley', null, [volley(35, 3)]));
give(['alm_harimau'],        setSkill('Thorn Barrage', null, [volley(25, 4)]));

// --- SKILL C: tarik energi dari Bench lalu damage besar
give(['ptr_tesla'],       setSkill('Coil Surge', 'enemyMonster', [pullEnergy(2), dmg('T', 110)]));
give(['api_salamander'],  setSkill('Lava Surge', 'enemyMonster', [pullEnergy(2), dmg('T', 110)]));

// =====================================================================
//  ⚖️ BALANCE FINAL — damage, biaya energi & kemampuan tiap kartu
//  Diletakkan PALING BAWAH supaya berlaku setelah semua penskalaan & ability.
//
//  ATURAN
//  1. Damage default (sebelum pengali flip) maksimal 130, dan hanya untuk
//     kartu level tertinggi (Legendary biaya 8 / GX). Batas tiap tingkatan:
//
//        tingkat   1 target   semua musuh (AoE)
//        C            60          30
//        R            80          40
//        E           100          55
//        L (EX)      110          70
//        GX          130         100
//
//  2. Biaya energi skill DITURUNKAN dari "nilai kekuatan" skill
//     (damage + efek lain dihitung dalam poin). Makin kuat = makin mahal:
//        nilai ≤ 50 → 1 energi | ≤ 90 → 2 | ≤ 130 → 3 | lebih → 4
//     Tiap tingkatan punya rentang biaya sendiri (C 1-2, R 1-2, E 2-3,
//     L 3-4, GX 4). Skill yang kelewat kuat untuk rentangnya dikecilkan.
//     Biaya 3+ meminta 2 energi elemen kartu (bukan semua ★).
//
//  3. Kartu yang damage-nya kecil (atau tidak punya damage) dibantu efek
//     lain: stun, burn, draw, buff, shield, bounce, token, tarik/curi energi.
// =====================================================================
const BAL = (() => {
  const SKILL_CAP = {
    C: { one: 60, area: 30 }, R: { one: 80, area: 40 }, E: { one: 100, area: 55 },
    L: { one: 110, area: 70 }, GX: { one: 130, area: 100 },
  };
  const SPELL_CAP = {
    C: { one: 60, area: 35 }, R: { one: 80, area: 55 }, E: { one: 100, area: 70 },
    L: { one: 115, area: 85 }, GX: { one: 130, area: 100 },
  };
  const TRAP_CAP = { C: 40, R: 70, E: 90, L: 100, GX: 100 };
  const FLIP_RATIO = 0.8; // kartu flip: damage dasar lebih rendah karena dikali lewat flip
  const COST_RANGE = { C: [1, 2], R: [1, 2], E: [2, 3], L: [3, 4], GX: [4, 4] };
  const COST_BUDGET = [0, 50, 90, 130, Infinity];
  const DMG_FLOOR = { C: 30, R: 30, E: 50, L: 70, GX: 80 };
  const AREA = new Set(['allEnemy', 'allBench']);
  const HOSTILE = new Set(['dmg', 'burn', 'stun', 'bounce', 'destroy', 'drainEnergy']);

  const r5 = (n) => Math.round(n / 5) * 5;
  const tgt = (e) => e.to ?? e.target ?? e.t;

  // monster: biaya 8 = GX; spell/trainer Legendary biaya 6 = GX
  const gradeOf = (c) => {
    if (c.rarity !== 'L') return c.rarity;
    return (c.type === 'monster' ? c.cost >= 8 : c.cost >= 6) ? 'GX' : 'L';
  };

  // ---------- nilai kekuatan sebuah efek (poin) ----------
  const W = { T: 1, randEnemy: 1, randBench: 0.9, foe: 0.9, allEnemy: 1.6, allBench: 1.4, allAlly: 1.6 };
  const w = (to) => W[to] ?? 1;
  function one(e) {
    switch (e.op) {
      case 'dmg': return (tgt(e) === 'src' ? -0.5 : w(tgt(e))) * e.n;
      case 'volley': return 0.9 * e.n * (e.times || 1);
      case 'burn': return 1.5 * w(tgt(e)) * e.n;
      case 'heal': return 0.8 * w(tgt(e)) * e.n;
      case 'buff': return w(tgt(e)) * ((e.atk || 0) + 0.7 * (e.def || 0) + 0.7 * (e.hp || 0));
      case 'tbuff': return 0.5 * w(tgt(e)) * e.n;
      case 'stun': return tgt(e) === 'allEnemy' ? 60 : 30;
      case 'shield': return tgt(e) === 'allAlly' ? 50 : 25;
      case 'bounce': return 35;
      case 'destroy': return 140;
      case 'draw': case 'mana': case 'gainEnergy': case 'discard': case 'drainEnergy': return 20 * (e.n || 1);
      case 'pullEnergy': return 15;
      case 'token': return 25;
      case 'revive': return 60;
      case 'forceSwap': return 30;
      case 'search': return 20;
      default: return 0;
    }
  }
  const value = (list) => (list || []).reduce((s, e) => s + one(e), 0);
  const isDmg = (e) => (e.op === 'dmg' && tgt(e) !== 'src') || e.op === 'volley';

  // ---------- batas damage ----------
  function capList(list, cap, foeRatio = 0.5) {
    list.forEach((e) => {
      if (e.op === 'dmg') {
        if (tgt(e) === 'src') { e.n = Math.min(e.n, 20); return; }
        const lim = AREA.has(tgt(e)) ? cap.area : tgt(e) === 'foe' ? r5(cap.one * foeRatio) : cap.one;
        e.n = Math.min(e.n, lim);
      } else if (e.op === 'volley') {
        // per tembakan <= 40% batas, dan TOTAL seluruh tembakan <= batas 1 target
        e.n = Math.min(e.n, r5(cap.one * 0.4), Math.floor(cap.one / (e.times || 1) / 5) * 5);
      }
    });
  }
  function liftFloor(list, grade) {
    list.forEach((e) => { if (e.op === 'dmg' && tgt(e) === 'T') e.n = Math.max(e.n, DMG_FLOOR[grade]); });
  }
  // skill terlalu kuat untuk rentang biaya tingkatannya -> damage dikecilkan (maks. setengahnya)
  function fitBudget(list, budget) {
    const v = value(list);
    if (!(v > budget)) return;
    const dm = list.filter(isDmg);
    const dv = dm.reduce((s, e) => s + one(e), 0);
    if (dv <= 0) return;
    const target = Math.max(dv * 0.5, budget - (v - dv));
    const f = target / dv;
    dm.forEach((e) => { e.n = Math.max(10, r5(e.n * f)); });
  }
  const pickCost = (v, grade) => {
    const [lo, hi] = COST_RANGE[grade];
    for (let k = lo; k <= hi; k++) if (v <= COST_BUDGET[k]) return k;
    return hi;
  };
  const typedEnergy = (c, k) => {
    if (c.element === 'netral') return Array(k).fill('any');
    const colored = k >= 3 ? 2 : 1;
    return [...Array(colored).fill(c.element), ...Array(k - colored).fill('any')];
  };
  function autoT(list) {
    const ts = list.filter((e) => tgt(e) === 'T');
    if (!ts.length) return null;
    return ts.some((e) => HOSTILE.has(e.op)) ? 'enemyMonster' : 'allyMonster';
  }

  return { SKILL_CAP, SPELL_CAP, TRAP_CAP, FLIP_RATIO, COST_RANGE, COST_BUDGET, gradeOf, value, capList, liftFloor, fitBudget, pickCost, typedEnergy, autoT, r5 };
})();

// ---------- skill buatan tangan (menggantikan skill lama yang tidak seimbang) ----------
// S(nama | null = pakai nama lama, ...efek). Efek pertama = efek utama.
const S = (name, ...fx) => ({ name, fx });
const SKILL_PATCH = {
  // ===== GX (biaya 4, damage s.d. 130) =====
  alm_cernunnos: S('Ancient Bloom', buff('allAlly', { atk: 30, hp: 30 }), token('tkn_sulur')),
  alm_yggdrasil: S('World Roots', dmg('T', 110), stun('T')),
  agn_zephyros:  S(null, dmg('allEnemy', 70), bounce('randEnemy')),
  api_surtr:     S(null, dmg('T', 130), burn('T', 30)),            // 130 = batas tertinggi game
  ptr_zeus:      S(null, dmg('T', 130), drainEn('T', 1)),          // 130 = batas tertinggi game
  chy_aurelia:   S(null, destroy('T'), buff('allAlly', { atk: 20 })),   // pembasmi 1 target
  chy_helios:    S(null, dmg('allEnemy', 70), buff('allAlly', { atk: 20 })), // sinar ke semua musuh
  glp_hades:     S(null, dmg('allEnemy', 80), revive(3)),
  glp_nyx:       S(null, dmg('allEnemy', 80), discard(1)),
  ptr_susanoo:   S(null, dmg('allEnemy', 100), dmg('foe', 40)),
  tnh_gaia:      S(null, shield('allAlly'), buff('allAlly', { def: 30, hp: 30 })),
  ntr_kosmos:    S(null, dmg('allEnemy', 80), shield('allAlly')),
  ntr_penguasa:  S(null, dmg('allEnemy', 90), draw(1)),
  ntr_prisma:    S(null, dmg('allEnemy', 80), buff('allAlly', { atk: 20 })),

  // ===== Legendary biasa / EX (biaya 3-4, damage s.d. 110) =====
  air_njord:     S('Tidal Verdict', dmg('T', 70), stun('T')),
  alm_demeter:   S(null, heal('allAlly', 80)),
  alm_dewi:      S(null, heal('T', 110)),
  alm_keramat:   S('Feral Pounce', dmg('T', 80), stun('T')),
  agn_quetzal:   S('Dawn Plume', dmg('T', 100), draw(1)),
  api_agni:      S(null, dmg('allEnemy', 50), burn('allEnemy', 20)),
  api_phoenix_abadi: S('Rebirth Flame', dmg('T', 100), burn('T', 20)),
  chy_michael:   S('Heaven Call', buff('allAlly', { atk: 30 }), shield('allAlly')),
  glp_fenrir:    S('Moonfang', dmg('T', 90), discard(1)),
  glp_lilith:    S('Night Kiss', dmg('T', 100), drainEn('T', 1)),
  glp_raja:      S('Dark Decree', dmg('T', 100), discard(1)),
  ntr_archon:    S(null, shield('allAlly'), buff('allAlly', { def: 30 })),
  ntr_pelangi:   S('Prism Plume', dmg('T', 80), draw(1)),
  ptr_odin:      S(null, dmg('T', 100), dmg('foe', 30)),
  ptr_raja:      S(null, dmg('allEnemy', 60), dmg('foe', 30)),
  ptr_thor:      S('Mjolnir Slam', dmg('allEnemy', 50), dmg('foe', 30)),
  tnh_titan:     S(null, dmg('allEnemy', 50), shield('src')),

  // ===== Epic (biaya 2-3, damage s.d. 100) =====
  air_buaya:     S('Death Roll', dmg('T', 60), stun('T')),
  air_hiu:       S(null, dmg('T', 50), bounce('T')),
  air_kraken:    S('Tentacle Drag', dmg('allEnemy', 30), bounce('randEnemy')),
  air_paus:      S('Whale Song', shield('allAlly'), buff('allAlly', { hp: 20 })),
  alm_ent:       S(null, dmg('T', 50), stun('T')),
  alm_gajah:     S('Trunk Slam', dmg('T', 60), token('tkn_sulur')),
  alm_ular:      S('Venom Coil', dmg('T', 80), token('tkn_sulur')),
  agn_hantu:     S('Night Gust', dmg('T', 80), draw(1)),
  agn_naga_awan: S('Cloud Fang', dmg('T', 60), draw(1)),
  agn_roc:       S('Shadow Wing', dmg('allEnemy', 40), draw(1)),
  agn_sylph:     S(null, tbuff('allAlly', 40), draw(1)),
  api_panglima:  S(null, buff('allAlly', { atk: 30 }), burn('randEnemy', 20)),
  api_phoenix:   S(null, dmg('T', 90), burn('T', 20)),
  api_rubah:     S(null, dmg('T', 80), burn('T', 20)),
  api_singa:     S('Mane Flare', dmg('T', 70), burn('T', 10)),
  chy_agung:     S(null, heal('allAlly', 60)),
  chy_bintang:   S('Star Arrow', dmg('T', 70), dmg('allBench', 10)),
  chy_sphinx:    S(null, dmg('T', 40), stun('T')),
  chy_valkyrie:  S('Dawn Charge', buff('allAlly', { atk: 30 }), draw(1)),
  glp_naga:      S('Bone Breath', dmg('allEnemy', 40), discard(1)),
  glp_wraith:    S(null, dmg('T', 80), discard(1)),
  ntr_jam:       S(null, shield('allAlly'), draw(1)),
  ntr_kimera:    S('Triple Bite', dmg('T', 70), gainEn('src', 1)),
  ntr_penyihir_agung: S(null, buff('allAlly', { atk: 20 }), draw(1)),
  ptr_harimau:   S('Claw Volt', dmg('T', 70), dmg('foe', 20)),
  ptr_naga:      S(null, dmg('allEnemy', 50), stun('randEnemy')),
  ptr_rubah:     S('Fox Fire', dmg('T', 100), drainEn('T', 1)),
  ptr_titan:     S(null, dmg('allEnemy', 50), drainEn('randEnemy', 1)),
  ptr_valkyrie:  S('Spear Charge', dmg('T', 80), gainEn('src', 1)),
  tnh_banteng:   S('Horn Charge', dmg('T', 90)),
  tnh_beruang:   S('Maul Guard', dmg('T', 60), shield('src')),
  tnh_cacing:    S('Sand Maw', dmg('T', 80), stun('T')),
  tnh_mamut:     S('Stampede', dmg('allEnemy', 50), stun('randEnemy')),
  tnh_raksasa:   S('Gold Fist', dmg('T', 70), buff('src', { def: 20 })),
  tnh_wyvern:    S('Shard Dive', dmg('T', 60), shield('src')),

  // ===== Rare (biaya 1-2, damage s.d. 80) =====
  air_es:        S(null, dmg('T', 40), stun('T')),
  agn_penyair:   S(null, buff('allAlly', { atk: 20 }), draw(1)),
  agn_penjelajah: S(null, dmg('T', 30), bounce('T')),
  api_dukun:     S(null, buff('T', { atk: 20 }), burn('randEnemy', 20)),
  api_gladiator: S('Arena Slash', dmg('T', 50), burn('T', 15)),
  api_pendekar:  S(null, dmg('allEnemy', 25), burn('allEnemy', 10)),
  glp_darah:     S(null, dmg('T', 60), drainEn('T', 1)),
  glp_vampir:    S('Crimson Bite', dmg('T', 40), discard(1)),
  ntr_bard:      S(null, buff('allAlly', { atk: 20 })),
  ntr_penjaga:   S(null, buff('allAlly', { atk: 20 })),
  ntr_monk:      S(null, dmg('T', 40)),

  // ===== Common (biaya 1-2, damage s.d. 60) =====
  alm_kelinci:   S(null, buff('src', { atk: 20, hp: 20 })),
  alm_madu:      S(null, buff('src', { atk: 30, hp: 20 })),
  alm_peri:      S(null, buff('T', { atk: 20, hp: 20 })),
  api_kobar:     S(null, buff('T', { atk: 20 }), burn('randEnemy', 10)),
  api_bom:       S(null, buff('T', { atk: 20 }), burn('randEnemy', 10)),
  ptr_belut:     S(null, dmg('T', 30), stun('T')),
};

monsters.forEach((c) => {
  const sk = c.skill;
  if (!sk) return;
  const grade = BAL.gradeOf(c);
  const patch = SKILL_PATCH[c.id];
  let list = (patch ? patch.fx : sk.fx).map((e) => ({ ...e }));
  const maxFx = Math.max(1, MAX_SKILL_PARTS - (c.ability ? 1 : 0));
  if (list.length > maxFx) list = list.slice(0, maxFx);

  BAL.liftFloor(list, grade);
  BAL.capList(list, BAL.SKILL_CAP[grade]);
  BAL.fitBudget(list, BAL.COST_BUDGET[BAL.COST_RANGE[grade][1]]);

  const k = BAL.pickCost(BAL.value(list), grade);
  c.skill = {
    ...sk,
    name: patch?.name ?? sk.name,
    t: BAL.autoT(list),
    cost: k,
    energy: BAL.typedEnergy(c, k),
    fx: list,
  };

  // efek pasif (saat dipanggil / awal giliran / saat mati) mengikuti batas tingkatan yang sama
  [c.onSummon, c.onStart, c.onDeath].forEach((l) => { if (l) BAL.capList(l, BAL.SKILL_CAP[grade]); });
});

// ---------- sihir, trainer & jebakan: batasi damage, rapikan beberapa kartu ----------
const SPELL_PATCH = {
  sp_bolaapi: { fx: [dmg('T', 50), burn('T', 10)], cost: 2 },
  sp_longsor: { fx: [dmg('T', 60)], cost: 2 },
  sp_pasang:  { cost: 2 },
  sp_sambar:  { fx: [dmg('T', 100), dmg('foe', 30)] },
  trn_bandit: { fx: [dmg('T', 50), discard(1)] },
  trn_detektif: { fx: [dmg('T', 30), discard(2)] },
};

ALL_CARDS.forEach((c) => {
  if (c.type !== 'spell' && c.type !== 'trap') return;
  const grade = BAL.gradeOf(c);
  const patch = SPELL_PATCH[c.id];
  if (patch?.cost) c.cost = patch.cost;
  const list = (patch?.fx ?? c.fx).map((e) => ({ ...e }));
  if (c.type === 'trap') {
    BAL.capList(list, { one: BAL.TRAP_CAP[grade], area: BAL.TRAP_CAP[grade] }, 0.7);
  } else {
    const base = BAL.SPELL_CAP[grade];
    const cap = c.ability === 'flip'
      ? { one: BAL.r5(base.one * BAL.FLIP_RATIO), area: BAL.r5(base.area * BAL.FLIP_RATIO) }
      : base;
    BAL.capList(list, cap);
  }
  c.fx = list;
});