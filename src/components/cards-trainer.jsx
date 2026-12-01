// =====================================================================
//  🎓 KARTU TRAINER — 5 KARTU BARU
//  Tempel di cards.js (di atas bagian "TOKEN"), setelah Gelombang 4.
//  Dibuat dengan helper spell() yang sudah ada, jadi langsung jalan
//  tanpa perubahan engine. Pita "TRAINER" lewat field tag.
//
//  Desain khusus: tiap kartu punya  skin: 'trainer'  dan  grad: [warna1, warna2, warna3].
//  Di komponen kartu: tambahkan class "card--trainer" bila card.skin === 'trainer',
//  lalu set style="--t1:..;--t2:..;--t3:.." dari card.grad  (lihat trainer-card.css).
//  Trainer tidak memakai foil, supaya tampilannya matte dan kasar.
// =====================================================================
spell('trn_profesor', 'Profesor Elemen', 'netral', 'R', 2, null, [draw(3)], '👨‍🔬', 'Satu kuliah singkat, tiga ilmu baru.', { tag: 'TRAINER', skin: 'trainer', grad: ['#2dd4bf', '#1d4ed8', '#1e1b4b'] });
spell('trn_pelatih', 'Pelatih Tangguh', 'netral', 'R', 2, 'allyMonster', [buff('T', { atk: 500, hp: 500 })], '🧢', 'Latihan keras hari ini, juara esok hari.', { tag: 'TRAINER', skin: 'trainer', grad: ['#bef264', '#65a30d', '#365314'] });
spell('trn_perawat', 'Perawat Klinik Elemen', 'netral', 'E', 3, null, [heal('allAlly', 1200), heal('me', 800)], '👩‍⚕️', 'Semua monster pulih sebelum pertandingan berikutnya.', { tag: 'TRAINER', skin: 'trainer', grad: ['#fda4af', '#e11d48', '#4c0519'] });
spell('trn_rival', 'Rival Berbahaya', 'netral', 'E', 3, 'enemyMonster', [bounce('T'), dmg('foe', 500)], '😤', 'Ia datang menantang, lalu mengusir lawan dari arena.', { tag: 'TRAINER', skin: 'trainer', grad: ['#c4b5fd', '#7c3aed', '#2e1065'] });
spell('trn_juara', 'Juara Liga', 'netral', 'L', 5, null, [buff('allAlly', { atk: 400, def: 300 }), draw(2), mana(1)], '🏅', 'Sabuk juara membangkitkan seluruh pasukan.', { tag: 'TRAINER', skin: 'trainer', grad: ['#fde047', '#d97706', '#451a03'] });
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