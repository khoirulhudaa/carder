import { BookOpen, Gem, Shield, Sparkles, Swords } from 'lucide-react';
import Header from '../components/Header.jsx';
import EnergyIcon, { EnergyCost } from '../components/EnergyIcon.jsx';
import { ELEMENT_LIST, ELEMENTS, relations } from '../data/elements.js';
import { KEYWORDS } from '../data/effects.js';
import { START_LP, SLOTS, BENCH, HAND_LIMIT, DECK_MIN, DECK_MAX } from '../engine/constants.js';
import { KO_TO_WIN, MAX_BOONS, MAX_TURN } from '../engine/engine.js';
import { ABILITIES, FLIP_MULT } from '../engine/abilities.js';
import PageBg from '../components/HexField.jsx';

// jumlah kartu awal (sama dengan OPENING_HAND di engine.js)
const OPENING_HAND = 6;

const Section = ({ title, children }) => (
  <section className="panel space-y-2 p-4">
    <h2 className="font-display text-lg font-extrabold text-amber-200">{title}</h2>
    <div className="space-y-2 text-sm leading-relaxed text-slate-200">{children}</div>
  </section>
);

// kotak contoh: dipakai di banyak bagian supaya aturan langsung kebayang
const Example = ({ title = 'Contoh', children }) => (
  <div className="rounded-lg border border-sky-300/30 bg-sky-400/10 p-2.5 text-[13px] leading-relaxed text-slate-100">
    <p className="mb-1 text-xs font-extrabold text-sky-200">💡 {title}</p>
    <div className="space-y-1">{children}</div>
  </div>
);

const Sub = ({ children }) => <h3 className="pt-1 text-sm font-extrabold text-yellow-200">{children}</h3>;


// ---------------------------------------------------------------------
//  Diagram papan duel (miniatur layout asli: lawan di atas, kamu di bawah)
// ---------------------------------------------------------------------
const SLOT_TONES = {
  active: 'border-yellow-300/90 bg-yellow-300/15 text-yellow-100 shadow-[0_0_14px_rgba(253,224,71,.3)]',
  bench: 'border-white/40 bg-white/10 text-white/80',
  trophy: 'border-amber-200/70 bg-amber-200/10 text-amber-100',
  boon: 'border-fuchsia-300/60 bg-fuchsia-400/10 text-fuchsia-100',
  pile: 'border-slate-300/60 bg-slate-100/10 text-slate-100',
};

const MiniSlot = ({ tone = 'bench', className = '', children }) => (
  <div
    className={`grid aspect-[10/16] place-items-center rounded-md border border-dashed text-center font-bold leading-tight ${SLOT_TONES[tone]} ${className}`}
  >
    {children}
  </div>
);

const Orb = ({ size, className = '', children }) => (
  <span
    className={`grid shrink-0 place-items-center rounded-full border font-extrabold ${className}`}
    style={{ width: size, height: size }}
  >
    {children}
  </span>
);

function BoardSide({ foe }) {
  const accent = foe
    ? 'from-rose-500/25 via-rose-900/20 to-transparent'
    : 'from-transparent via-sky-900/20 to-sky-500/25';

  const infoBar = (
    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
      <div className="flex items-center gap-2">
        <span
          className={`rounded-md border px-2 py-0.5 text-[11px] font-extrabold ${
            foe ? 'border-rose-300/60 bg-rose-500/30 text-rose-50' : 'border-sky-300/60 bg-sky-500/30 text-sky-50'
          }`}
        >
          {foe ? 'Lawan' : 'Kamu'}
        </span>
        <span className="rounded-md bg-black/40 px-2 py-0.5 text-[11px] font-bold tabular-nums text-white">
          {START_LP} <span className="text-[9px] opacity-70">LP</span>
        </span>
        <div className="flex items-center gap-0.5" title="Trofi: kartu lawan yang sudah kamu kalahkan">
          {Array.from({ length: KO_TO_WIN }, (_, i) => (
            <span key={i} className="h-[18px] w-[11px] rounded-[2px] border border-dashed border-amber-200/70 bg-amber-200/10" />
          ))}
        </div>
      </div>
      <div className="flex items-center gap-1.5">
        <span className="rounded-full border border-white/30 bg-black/40 px-2 py-0.5 text-[10px] text-white/90">
          🪤 ×{SLOTS}
        </span>
        <span className="rounded-full border border-white/30 bg-black/40 px-2 py-0.5 text-[10px] text-white/90">
          🏞️ Field
        </span>
        <span className="relative ml-1 inline-flex items-center" title="Energy Zone">
          <Orb size={30} className="border-yellow-300/80 bg-slate-900/70 text-[13px]">🔮</Orb>
          <Orb size={14} className="absolute -bottom-1 -right-1.5 border-white/70 bg-slate-900 text-[7px]">+1</Orb>
        </span>
      </div>
    </div>
  );

  const bench = (
    <div className="flex justify-center gap-1.5 sm:gap-2">
      {BENCH.map((s) => (
        <MiniSlot key={s} tone="bench" className="w-10 text-[8px] sm:w-14 sm:text-[10px]">Bench</MiniSlot>
      ))}
    </div>
  );

  const boonSlots = (
    <div className="flex gap-1">
      {Array.from({ length: MAX_BOONS }, (_, i) => (
        <MiniSlot key={i} tone="boon" className="w-5 text-[7px] sm:w-7 sm:text-[9px]">🎴</MiniSlot>
      ))}
    </div>
  );

  const piles = (
    <div className="flex gap-1">
      <MiniSlot tone="pile" className="w-7 text-[7px] sm:w-9 sm:text-[9px]">Discard</MiniSlot>
      <MiniSlot tone="pile" className="w-7 text-[7px] sm:w-9 sm:text-[9px]">Deck</MiniSlot>
    </div>
  );

  // pemain: Boon di kiri Active, pile di kanan. Lawan dicerminkan.
  const active = (
    <div className="flex items-center justify-center gap-2 sm:gap-4">
      {foe ? piles : boonSlots}
      <MiniSlot tone="active" className="w-16 text-[10px] sm:w-24 sm:text-xs">⭐ Active</MiniSlot>
      {foe ? boonSlots : piles}
    </div>
  );

  return (
    <div className={`space-y-3 bg-gradient-to-b ${accent} p-3 sm:p-4`}>
      {foe ? (
        <>
          {infoBar}
          {bench}
          {active}
        </>
      ) : (
        <>
          {active}
          {bench}
          {infoBar}
        </>
      )}
    </div>
  );
}

const ZONES = [
  { name: 'Active', tone: 'text-yellow-200', text: 'Spot besar di tengah. Monster di sini jadi garis depan dan paling sering diserang' },
  { name: 'Bench', tone: 'text-yellow-200', text: `${BENCH.length} spot cadangan. Tempat monster menunggu giliran dan bisa naik jadi Active lewat Retreat` },
  { name: 'Trofi', tone: 'text-yellow-200', text: `${KO_TO_WIN} slot kecil di dekat LP. Tiap monster lawan yang kamu kalahkan, kartunya dipajang` },
  { name: 'Energy Zone', tone: 'text-yellow-200', text: 'Orb besar = energi yang bisa dipasang sekarang. Lingkaran kecil = energi giliran depan' },
  { name: 'Boon', tone: 'text-yellow-200', text: `${MAX_BOONS} slot di samping Active. Terisi saat kamu memilih Blessing atau Curse. Ketuk untuk detail` },
  { name: 'Trap', tone: 'text-yellow-200', text: `Maksimal ${SLOTS} jebakan tertutup. Lawan hanya melihat tanda “?”` },
  { name: 'Field', tone: 'text-yellow-200', text: 'Satu medan aktif. Seret kartu Field ke badge ini untuk memasangnya' },
  { name: 'Deck & Discard', tone: 'text-yellow-200', text: 'Tumpukan di tepi papan. Ketuk Discard untuk melihat isinya. Jumlah kartu tampil di pojok' },
  { name: 'Spell', tone: 'text-yellow-200', text: 'Dimainkan dari tangan. Ada yang butuh target. Trap tertentu bisa membatalkannya' },
  { name: 'Relic', tone: 'text-yellow-200', text: 'Pasang ke satu kartu dan memberi stat atau sifat permanen pada kartu target' },
  { name: 'Normal attack', tone: 'text-yellow-200', text: 'Konsumsi energi (minimal 1). Damage sebesar ATK dengan pengali elemen' },
  { name: 'Skill attack', tone: 'text-yellow-200', text: 'Terkadang ada biaya energi & memberi efek khas: damage area, heal, stun, tarik kartu, dll' },
  { name: 'Defend', tone: 'text-yellow-200', text: 'Menukar kartu ke posisi bench. DEF mengurangi damage serangan biasa (kecuali Pierce)' },
];

const ZoneLegend = () => (
  <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
    {ZONES.map((z) => (
      <li key={z.name} className="flex items-start gap-2.5 rounded-xl border border-white/10 bg-black/25 px-3 p-2.5">
        <div className="min-w-0">
          <p className={`text-[13px] font-extrabold ${z.tone}`}>{z.name}</p>
          <p className="text-xs leading-snug text-slate-300">{z.text}</p>
        </div>
      </li>
    ))}
  </ul>
);

export default function Rules({ onBack }) {
  return (
    <div className="page-root flex h-[100dvh] flex-col">
      <PageBg />
      <Header title="Cara Main" onBack={onBack} />
      <div className="mx-auto w-full max-w-8xl flex-1 space-y-4 overflow-y-auto p-4 pb-10">
        {/* ------------------------------------------------------------ */}
        <Section title="⚡ Ringkasnya">
          <ul className="list-disc space-y-1 pl-5">
            <li>Tiap pemain punya <b>1 monster Active</b> dan beberapa monster di <b>Bench</b>.</li>
            <li>Tiap giliran kamu mendapat <b>1 Energy</b>. Pasang ke salah satu monstermu, lalu energi itu dipakai monster untuk menyerang dan memakai skill.</li>
            <li>Setiap monster lawan yang kamu kalahkan menambah <b>1 Trofi</b> untukmu (kartunya dipajang di slot Trofi). Kumpulkan <b>{KO_TO_WIN} Trofi</b> untuk menang.</li>
            <li>Tiap monstermu kalah, kamu memilih <b>Boon</b>: Blessing untukmu atau Curse untuk lawan.</li>
            <li>Kartu tidak punya biaya. Kamu bebas memainkan kartu sebanyak yang ada di tangan.</li>
          </ul>
        </Section>

        {/* ------------------------------------------------------------ */}
        <Section title="🎯 Cara Menang">
          <p>Kamu menang jika salah satu terjadi:</p>
          <ul className="list-disc space-y-1 pl-5">
            <li>Kamu sudah mengalahkan <b>{KO_TO_WIN} monster</b> lawan (slot Trofi-mu penuh, {KO_TO_WIN}/{KO_TO_WIN}).</li>
            <li>LP lawan turun dari <b>{START_LP}</b> sampai 0.</li>
            <li>Lawan <b>tidak punya monster sama sekali</b> (Active dan Bench kosong) setelah sebelumnya memasang monster pembuka.</li>
            <li>Lawan menyerah (Concede).</li>
          </ul>
          <p>Kamu kalah jika kondisi yang sama terjadi padamu.</p>
          <p className="text-xs text-slate-400">
            Deck habis <b>tidak</b> membuatmu kalah, kamu hanya berhenti menarik kartu. Token (monster panggilan dari efek kartu) tidak menambah Trofi.
          </p>
          <Sub>Batas giliran</Sub>
          <p>
            Duel berakhir otomatis di giliran ke-<b>{MAX_TURN}</b>. Pemenangnya adalah yang LP-nya paling tinggi. Kalau seri, yang total HP monsternya lebih besar. Kalau masih seri, pemain yang jalan kedua menang.
          </p>
          <Example>
            <p>Kamu mengalahkan 3 monster lawan, jadi kamu punya 3 dari {KO_TO_WIN} Trofi. Lawan hanya punya 2 monster di papan. Hancurkan salah satunya dan duel selesai, walaupun LP lawan masih penuh.</p>
          </Example>
        </Section>

        {/* ------------------------------------------------------------ */}
        <Section title="🧱 Papan Duel">
          <p>
            Papan dibagi dua: <b>lawan di atas</b>, <b>kamu di bawah</b>. Tiap sisi punya susunan yang sama, hanya dicerminkan.
          </p>
          <ZoneLegend />
          <Example title="Contoh: satu giliran dengan semua aksi">
            <p>Kamu pasang <b>Relic</b> ke Active (ATK naik), memainkan <b>Spell</b> untuk melukai Bench lawan, lalu <b>Attack biasa</b> ke monster lawan. Monster Bench-mu yang sedang terluka kamu ubah ke posisi <b>Defend</b> supaya lebih tahan serangan, sementara monster lain yang energinya penuh memakai <b>Attack skill</b>.</p>
          </Example>
          <p className="text-xs text-slate-400">
            Di desktop, tanganmu ada di kiri Bench, panel detail kartu di sisi kiri layar, dan riwayat duel bisa dibuka di sisi kanan. Di HP, tangan dibuka lewat tombol View cards.
          </p>
        </Section>

        {/* ------------------------------------------------------------ */}
        <Section title="🎬 Persiapan Duel">
          <ol className="list-decimal space-y-1 pl-5">
            <li>Undian menentukan siapa yang jalan duluan.</li>
            <li>Tiap pemain menarik <b>{OPENING_HAND} kartu</b>. Tanganmu dijamin punya minimal 1 monster dasar.</li>
            <li>Di giliran pertamamu, pasang <b>1 monster dasar ke Active</b> (gratis). Sebelum itu kamu belum bisa memainkan kartu lain. Kalau tidak bisa memasang, tekan End Turn.</li>
            <li>Giliran pertama tiap pemain <b>tidak menarik kartu</b>.</li>
            <li>Giliran pertama permainan (milik yang jalan duluan) <b>tidak boleh menyerang atau memakai skill</b>.</li>
          </ol>
        </Section>

        {/* ------------------------------------------------------------ */}
        <Section title="🔁 Alur Giliran">
          <ol className="list-decimal space-y-1 pl-5">
            <li>
              <b>Energy muncul</b> di Energy Zone-mu. Energi yang tidak kamu pasang di giliran itu <b>hilang</b>.
            </li>
            <li>
              <b>Tarik 1 kartu.</b> Tangan maksimal {HAND_LIMIT} kartu, kartu berlebih masuk Discard.
            </li>
            <li>
              <b>Efek awal giliran</b> berjalan: Burn dan Poison melukai monster, Boon Regen atau Wither bekerja, efek medan dan efek “awal giliran” monster aktif. Monster Beku melewati giliran ini.
            </li>
            <li>
              <b>Aksimu</b>, urutan bebas (lihat daftar di bawah).
            </li>
            <li>
              Tekan <b>End Turn</b>.
            </li>
          </ol>
          <Sub>Yang boleh kamu lakukan dalam satu giliran</Sub>
          <ul className="list-disc space-y-1 pl-5">
            <li>Pasang <b>1 Energy</b> ke salah satu monstermu.</li>
            <li>Panggil monster ke Active atau Bench yang kosong.</li>
            <li>Mainkan Spell, pasang Relic, set Trap, aktifkan Field. Tidak ada batas jumlah kartu.</li>
            <li><b>Evolve</b> monster jika punya kartu evolusinya.</li>
            <li><b>Retreat</b> (tukar Active dengan Bench).</li>
            <li>Tiap monster yang siap boleh melakukan <b>1 aksi</b>: serang, skill, ganti posisi, atau ability aktif.</li>
          </ul>
        </Section>

        {/* ------------------------------------------------------------ */}
        <Section title="🔋 Energy">
          <p>
            Energy adalah “bahan bakar” monster. Tiap monster menyimpan energi yang menempel padanya (terlihat di bagian bawah kartu di papan).
          </p>
          <ul className="list-disc space-y-1.5 pl-5">
            <li>
              <b>Memasang:</b> seret orb Energy ke monster, atau ketuk orb lalu pilih monster. Hanya <b>1 kali per giliran</b>.
            </li>
            <li>
              <b>Jenis energi</b> mengikuti elemen kartu di deckmu. Lingkaran kecil memperlihatkan energi yang akan datang giliran berikutnya, jadi kamu bisa merencanakannya.
            </li>
            <li>
              <b>Skill</b> punya biaya energi bertipe, misalnya <EnergyCost cost={['api', 'any']} size="sm" />. Ikon elemen menuntut energi elemen itu, sedangkan ★ (<EnergyIcon type="any" size="sm" />) boleh dibayar energi apa saja.
            </li>
            <li>
              <b>Serangan biasa</b> lebih murah: biaya skill dikurangi 1 (minimal 1 energi).
            </li>
            <li>
              Energi <b>tidak habis</b> saat menyerang atau memakai skill. Ia hanya dicek cukup atau tidak. Energi baru terbuang saat Retreat atau skill tertentu yang memang mengonsumsi energi.
            </li>
          </ul>
          <Example title="Contoh: skill butuh 🔥 + ★">
            <p className="flex flex-wrap items-center gap-1">
              Biaya skill: <EnergyCost cost={['api', 'any']} size="sm" />. Biaya serangan biasa: <EnergyCost cost={['api']} size="sm" />.
            </p>
            <p>Giliran 1 kamu pasang energi 🔥 ke monster. Giliran berikutnya monster itu sudah bisa menyerang biasa. Setelah kamu memasang satu energi lagi (jenis apa pun), skill-nya juga bisa dipakai. Energinya tetap menempel, jadi tiap giliran berikutnya monster itu bisa menyerang atau memakai skill lagi.</p>
          </Example>
          <p className="text-xs text-slate-400">
            Monster Netral punya biaya skill serba ★, jadi bisa dibayar energi apa pun.
          </p>
        </Section>

        {/* ------------------------------------------------------------ */}
        <Section title="🃏 Jenis Kartu">
          <ul className="space-y-1.5">
            <li>
              🐾 <b>Monster</b> — punya ATK, DEF, HP, sifat, dan <b>skill</b>. Dipasang ke Active atau Bench. Monster yang baru dipanggil <b>belum bisa beraksi</b> sampai giliranmu berikutnya (kecuali punya <i>Haste</i>).
            </li>
            <li>
              📖 <b>Spell</b> — efek instan lalu masuk Discard: damage, heal, tarik kartu, hancurkan, dll. Ada yang butuh target.
            </li>
            <li>
              💎 <b>Relic</b> — dipasang ke satu monstermu, memberi stat atau sifat permanen. Kalau monsternya hancur, Relic masuk Discard.
            </li>
            <li>
              🪤 <b>Trap</b> — dipasang tertutup (maks {SLOTS}). Aktif otomatis saat lawan menyerang, memanggil monster, atau memainkan Spell. Sesudah aktif, Trap masuk Discard.
            </li>
            <li>
              🏞️ <b>Field</b> — aura permanen untuk monster elemen tertentu. Hanya bertahan selama monster Active yang memasangnya masih di Active. Field baru menggantikan yang lama.
            </li>
            <li>
              🎓 <b>Trainer</b> — kartu Netral berlabel TRAINER (supporter, item, tool, stadium). Bisa dipakai di deck elemen apa pun.
            </li>
          </ul>
          <Example title="Contoh: Trap">
            <p>Kamu set <b>Flame Snare</b>. Giliran lawan, ia menyerang monstermu. Trap terbuka otomatis: serangan itu <b>dibatalkan</b> dan penyerangnya terkena Burn. Setelah itu Flame Snare masuk Discard.</p>
            <p>Dengan <b>Spell Lock</b>, kamu tidak bisa menjebak serangan, tapi Spell lawan berikutnya dibatalkan dan tidak berefek apa-apa.</p>
          </Example>
        </Section>

        {/* ------------------------------------------------------------ */}
        <Section title="⚔️ Pertarungan">
          <ul className="list-disc space-y-1.5 pl-5">
            <li>
              Monster posisi <b>Serang</b> boleh menyerang. Monster posisi <b>Bertahan</b> tidak bisa menyerang, tapi DEF-nya mengurangi damage serangan biasa yang masuk (kecuali penyerang punya <i>Pierce</i>). Mengganti posisi memakai aksi monster itu.
            </li>
            <li>
              Serangan mengenai target sebesar ATK penyerang (setelah pengali elemen). Jika target berposisi Serang, ia <b>membalas</b> dengan ATK-nya.
            </li>
            <li>
              Jika target hancur dan ada sisa damage, <b>50% sisa</b> mengenai LP pemiliknya (<i>Pierce</i>: 100%). Sisa damage hanya terjadi jika target berposisi Serang.
            </li>
            <li>
              Jika lawan <b>tidak punya monster</b>, kamu bisa <b>menyerang langsung</b> ke LP.
            </li>
            <li>
              Monster ber-<i>Taunt</i> harus diserang lebih dulu. Target yang valid akan menyala merah.
            </li>
            <li>
              Tiap monster hanya punya <b>1 aksi per giliran</b>: serang, skill, ganti posisi, atau ability aktif.
            </li>
            <li>
              Ada kartu dengan efek <b>Element Link</b>. Kalau syaratnya terpenuhi, damage skill diperbesar dan tercatat di log (misalnya “Element Link ×1.5”).
            </li>
          </ul>

          <Example title="Contoh 1: menyerang monster Bertahan">
            <p>Monster 🔥 ATK <b>90</b> menyerang monster 🌿 posisi Bertahan (DEF 30, HP 120).</p>
            <p>🔥 kuat melawan 🌿, jadi 90 × 1,5 = 135 dibulatkan menjadi <b>140</b>. Karena target Bertahan, damage dikurangi DEF: 140 − 30 = <b>110</b>. HP target sisa 10. Monster Bertahan tidak membalas.</p>
          </Example>
          <Example title="Contoh 2: menghancurkan monster dan tembus ke LP">
            <p>Monster Netral ATK <b>100</b> menyerang monster posisi Serang dengan HP <b>60</b>.</p>
            <p>Target hancur, sisa damage 40. 50% dari 40 = <b>20 damage</b> langsung ke LP lawan. Kalau penyerangnya punya Pierce, seluruh <b>40</b> masuk ke LP. Kartu monster itu masuk ke slot Trofi-mu.</p>
          </Example>
          <Example title="Contoh 3: Shield">
            <p>Monster ber-Shield menahan <b>1 serangan</b> sepenuhnya (damage jadi 0), lalu Shield-nya hilang.</p>
          </Example>
        </Section>

        {/* ------------------------------------------------------------ */}
        <Section title="🔄 Retreat & Pergantian Active">
          <ul className="list-disc space-y-1.5 pl-5">
            <li>
              <b>Retreat</b> (tombol ↓): tukar Active dengan monster Bench. Monster yang meninggalkan Active harus membayar <b>retreat cost</b>, yaitu energi yang menempel padanya dibuang. Kartu yang retreat cost-nya gratis tidak membuang apa pun.
            </li>
            <li>
              <b>Make Active</b> (tombol ↑ pada monster Bench): menaikkan monster Bench ke Active. Yang membayar adalah monster Active yang digantikan.
            </li>
            <li>
              Ada batas penukaran per giliran. Kalau tidak bisa, tombolnya nonaktif dan alasannya tampil di panel.
            </li>
            <li>
              Kalau monster <b>Active-mu hancur</b> dan Bench masih ada, kamu <b>wajib memilih pengganti</b> dari Bench (gratis, tanpa biaya energi).
            </li>
          </ul>
          <Example>
            <p>Active-mu tinggal HP 20 dan lawan siap menghabisinya. Monster itu punya retreat cost 1 ★. Bayar 1 energinya, tarik monster Bench yang segar ke Active, dan monster yang terluka kini aman di belakang.</p>
          </Example>
        </Section>

        {/* ------------------------------------------------------------ */}
        <Section title="🏆 Trofi & Boon">
          <Sub>Trofi</Sub>
          <p>
            Tiap monster lawan yang hancur (di slot mana pun, bukan Token) menambah <b>1 Trofi</b>. Kartu monster yang sudah kamu kalahkan itu terbang ke slot Trofi-mu dan dipajang di sana. Kumpulkan {KO_TO_WIN} kartu untuk menang.
          </p>
          <Sub>Boon: Blessing atau Curse</Sub>
          <p>
            Tiap kali <b>monstermu</b> hancur (bukan Token), kamu mendapat tawaran 2 kartu Boon dan memilih <b>satu</b>:
          </p>
          <ul className="list-disc space-y-1 pl-5">
            <li>
              <b>Blessing</b> (emas) menguntungkan dirimu. Contoh: tambahan ATK/DEF untuk semua monstermu, atau Regen yang memulihkan HP Active tiap awal gilirannya.
            </li>
            <li>
              <b>Curse</b> (ungu) menimpa <b>lawanmu</b>. Contoh: pengurangan stat, atau Wither yang melukai Active lawan tiap awal gilirannya.
            </li>
            <li>
              Tiap pemain maksimal memilih <b>{MAX_BOONS} Boon</b> per duel. Boon yang sudah dipilih tampil di samping Active, ketuk untuk melihat detailnya.
            </li>
            <li>
              Lawan komputer memilih Boon-nya sendiri: jika LP-nya lebih rendah ia cenderung mengambil Blessing, selain itu Curse.
            </li>
          </ul>
          <Example title="Contoh: kalah tapi tetap untung">
            <p>Monster Active-mu hancur. Kartunya masuk ke slot Trofi lawan, tapi kamu langsung diberi pilihan Boon. Kamu ambil <b>Curse</b> yang menurunkan ATK semua monster lawan, lalu memilih pengganti Active dari Bench. Kekalahan satu monster kini dibayar dengan pelemahan permanen bagi lawan.</p>
          </Example>
        </Section>

        {/* ------------------------------------------------------------ */}
        <Section title="🌈 Elemen & Kelemahan">
          <p>Damage elemen ×1.5 jika kuat, ×0.75 jika lemah. Lingkarannya:</p>
          <p className="rounded-lg bg-black/30 p-2 text-center text-lg">
            🔥 → 🌿 → 🪨 → ⚡ → 🌪️ → 💧 → 🔥
          </p>
          <p className="text-xs text-slate-400">(panah = “kuat melawan”) · ✨ Cahaya dan 🌑 Gelap saling kuat satu sama lain (×1.5 dua arah).</p>
          <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
            {ELEMENT_LIST.map((e) => {
              const r = relations(e.id);
              return (
                <div key={e.id} className="rounded-lg bg-black/25 p-2 text-xs">
                  <b style={{ color: e.color }}>{e.icon} {e.name}</b> — {e.desc}
                  <div className="text-slate-400">
                    Kuat: {r.strong.map((x) => ELEMENTS[x].icon).join(' ') || '—'} · Lemah: {r.weak.map((x) => ELEMENTS[x].icon).join(' ') || '—'}
                  </div>
                </div>
              );
            })}
          </div>
          <Example>
            <p>Lawanmu menurunkan monster 🌿. Kalau kamu punya monster 🔥 di Bench, pertimbangkan Retreat dan jadikan ia Active: tiap serangannya mendapat ×1,5. Sebaliknya, hindari menaruh 🌿 melawan 🔥 karena damage-nya hanya ×0,75.</p>
          </Example>
        </Section>

        {/* ------------------------------------------------------------ */}
        <Section title="✨ Sifat Khusus & Status">
          <ul className="space-y-1">
            {Object.values(KEYWORDS).map((k) => (
              <li key={k.name}><b>{k.icon} {k.name}</b> — {k.desc}</li>
            ))}
          </ul>
          <Sub>Status di papan</Sub>
          <p className="text-xs text-slate-400">Status muncul sebagai ikon bulat di sisi kiri kartu monster.</p>
          <ul className="list-disc space-y-1 pl-5">
            <li>🛡️ <b>Defending</b> — posisi Bertahan, tidak bisa menyerang, DEF mengurangi damage.</li>
            <li>🔰 <b>Shield</b> — menahan 1 serangan sepenuhnya.</li>
            <li>🔥 <b>Burning</b> — kena damage tiap awal giliran pemiliknya selama 3 giliran.</li>
            <li>❄️ <b>Frozen</b> — melewati 1 giliran (tidak bisa beraksi).</li>
            <li>🌙 <b>Asleep</b> — tidak bisa menyerang atau memakai skill sampai terbangun.</li>
            <li>⏳ <b>Just summoned</b> — baru dipanggil, belum bisa beraksi (kecuali Haste).</li>
            <li>☠️ <b>Poison</b> — melukai monster tiap awal giliran (stack maksimal 2, damage tertinggi 20).</li>
            <li>🤐 <b>Silenced</b> — sifat khususnya dimatikan selama beberapa giliran.</li>
          </ul>
        </Section>

        {/* ------------------------------------------------------------ */}
        <Section title="🎲 Flip, Koin & Ability">
          <Sub>Fate Flip</Sub>
          <p>
            Beberapa kartu (terutama Trainer penyerang) memakai <b>Fate Flip</b>: saat dimainkan, kartu dibalik dan warnanya mengalikan damage efeknya.
          </p>
          <div className="flex flex-wrap gap-1.5 text-xs">
            {Object.entries(FLIP_MULT).map(([color, mult]) => (
              <span key={color} className="rounded-full bg-black/35 px-2.5 py-1 font-bold">
                {color}: ×{mult}
              </span>
            ))}
          </div>
          <Example title="Contoh: Spell dengan Flip">
            <p>Spell dengan damage dasar 60. Kartu terbalik, warnanya ×1,5, jadi damage-nya menjadi <b>90</b>. Kalau warnanya ×0, serangannya meleset.</p>
          </Example>
          <Sub>Koin & flip saat menyerang</Sub>
          <p>
            Monster tertentu melempar <b>kartu atau koin</b> tiap kali menyerang. Hasilnya mengubah damage (bisa membesar, mengecil, atau gagal total) dan beberapa hasil juga mengenai Bench lawan. Hasilnya tampil di tengah layar dan tercatat di log.
          </p>
          <Sub>Ability monster</Sub>
          <p>Selain skill, monster bisa punya ability. Pasif berjalan otomatis, sedangkan yang aktif punya tombolnya sendiri.</p>
          <ul className="space-y-1">
            {Object.values(ABILITIES).map((a) => (
              <li key={a.name}><b>{a.name}</b> — {a.desc}</li>
            ))}
          </ul>
          <p className="text-xs text-slate-400">Contoh ability pasif lain di kartu:</p>
          <ul className="list-disc space-y-1 pl-5">
            <li><b>Bench Sniper</b>: selama di Bench, memberi damage kecil ke monster lawan acak tiap awal giliran.</li>
            <li><b>Forced Swap</b>: tiap awal giliran memaksa Active lawan mundur ke Bench.</li>
            <li><b>Damage Reduction</b>: serangan biasa yang diterima berkurang 20.</li>
            <li><b>Ward</b>: kebal serangan biasa dari kartu Legendary.</li>
            <li><b>Search</b>: saat dipanggil, mencari 1 kartu Trainer/Netral dari deck ke tanganmu.</li>
          </ul>
        </Section>

        {/* ------------------------------------------------------------ */}
        <Section title="🔋 Charge, Ultimate & Evolve">
          <Sub>Charge & Ultimate</Sub>
          <ul className="list-disc space-y-1 pl-5">
            <li>Tiap monster punya meter <b>Charge 0/3</b> (lihat di panel detail). Meter bertambah saat monster itu ikut bertarung, baik menyerang maupun diserang.</li>
            <li>Monster yang punya <b>Ultimate</b> bisa memakainya (tombol ⚡) saat syaratnya terpenuhi. Alasan kalau belum bisa tampil di panel aksi.</li>
          </ul>
          <Sub>Evolve</Sub>
          <ul className="list-disc space-y-1 pl-5">
            <li>Kartu evolusi diletakkan di atas monster dasarnya (seret ke monster, atau pilih kartu lalu tekan <b>Evolve</b>).</li>
            <li>Tombol Evolve hanya muncul jika monster dasarnya ada dan syarat terpenuhi. Kalau tidak, panel menjelaskan alasannya.</li>
          </ul>
        </Section>

        {/* ------------------------------------------------------------ */}
        <Section title="🛠️ Deck & Koleksi">
          <ul className="list-disc space-y-1 pl-5">
            <li>Deck berisi {DECK_MIN}–{DECK_MAX} kartu. Batas salinan: Biasa 3, Langka 3, Epik 2, Legenda 1.</li>
            <li>Elemen kartu di deckmu menentukan jenis Energy yang akan muncul tiap giliran.</li>
            <li>Menang duel memberi koin. Gunakan koin untuk membeli pack di Toko dan memperluas koleksi.</li>
            <li>Kartu <b>Netral</b> dan <b>Trainer</b> boleh dipakai di deck elemen apa pun.</li>
            <li>Pastikan deck punya cukup monster dasar. Tanganmu dijamin punya minimal 1, tapi deck tanpa monster tidak akan jalan.</li>
          </ul>
        </Section>

        {/* ------------------------------------------------------------ */}
        <Section title="🎮 Kontrol">
          <Sub>Desktop</Sub>
          <ul className="list-disc space-y-1 pl-5">
            <li>Arahkan kursor ke kartu untuk membaca detailnya di panel kiri.</li>
            <li>Klik kartu di tangan atau monster di papan untuk memunculkan tombol aksi di atasnya.</li>
            <li>Seret kartu monster ke spot kosong, seret Spell ke targetnya, seret Field ke badge Field, atau seret orb Energy ke monster.</li>
            <li>Tombol panel kanan membuka riwayat duel. Ikon bendera = Concede.</li>
          </ul>
          <Sub>HP / layar sentuh</Sub>
          <ul className="list-disc space-y-1 pl-5">
            <li>Tekan <b>View cards</b> untuk membuka tangan, ketuk kartu, lalu pilih aksinya.</li>
            <li>Ketuk monster di papan untuk melihat detail dan tombol aksinya.</li>
            <li>Saat memilih target, ketuk target yang menyala merah. Tekan Cancel untuk batal.</li>
          </ul>
          <Sub>Tombol aksi monster</Sub>
          <ul className="list-disc space-y-1 pl-5">
            <li>⚔️ Attack (atau serang langsung)</li>
            <li>✨ Skill</li>
            <li>⚡ Ultimate</li>
            <li>🗡️/🛡️ Ganti posisi Serang atau Bertahan</li>
            <li>⬇️ Retreat (dari Active) / ⬆️ Make Active (dari Bench)</li>
          </ul>
        </Section>

        {/* ------------------------------------------------------------ */}
        <Section title="📖 Contoh Giliran Lengkap">
          <Example title="Giliran 3 kamu">
            <ol className="list-decimal space-y-1 pl-5">
              <li>Orb Energy menunjukkan <EnergyIcon type="api" size="sm" />. Kamu menariknya ke monster 🔥 di Active yang sudah menyimpan 1 energi.</li>
              <li>Kamu menarik 1 kartu dan mendapat monster dasar. Kamu memanggilnya ke Bench.</li>
              <li>Kamu memasang Relic ke monster Active (ATK naik) dan men-set 1 Trap.</li>
              <li>Monster Active-mu sudah siap (bukan baru dipanggil) dan energinya cukup. Kamu menyerang monster Bench lawan yang kamu ketuk di target merah. Monster itu hancur, kartunya masuk ke slot Trofi-mu (<b>1/{KO_TO_WIN}</b>), dan sisa damage mengenai LP lawan.</li>
              <li>Kamu tekan <b>End Turn</b>.</li>
            </ol>
          </Example>
          <Example title="Giliran lawan">
            <ol className="list-decimal space-y-1 pl-5">
              <li>Lawan menyerang Active-mu, Trap-mu aktif dan membatalkan serangannya.</li>
              <li>Ia menyerang lagi dengan monster lain dan Active-mu hancur. Kartunya masuk ke slot Trofi lawan.</li>
              <li>Kamu memilih <b>Boon</b>, lalu memilih pengganti Active dari Bench. Duel lanjut ke gilirannmu.</li>
            </ol>
          </Example>
        </Section>

        {/* ------------------------------------------------------------ */}
        <Section title="💡 Tips">
          <ul className="list-disc space-y-1 pl-5">
            <li>Selalu pasang Energy tiap giliran. Energi yang tidak dipasang hilang.</li>
            <li>Lihat lingkaran kecil di Energy Zone: ia memberi tahu energi giliran depan, jadi kamu bisa menyiapkan skill dua giliran lebih awal.</li>
            <li>Simpan monster yang terluka di Bench dengan Retreat. Satu monster yang selamat berarti satu Trofi yang tidak jatuh ke lawan.</li>
            <li>Pasang Trap sebelum menyerang. Lawan sering menyerang tanpa curiga.</li>
            <li>Susun deck dua elemen yang saling melengkapi supaya energinya tidak terlalu acak.</li>
            <li>Waspadai batas {MAX_TURN} giliran: jaga LP dan HP monstermu tetap lebih tinggi dari lawan.</li>
            <li>Saat memilih Boon, pilih Curse jika kamu sedang unggul, dan Blessing jika kamu sedang tertinggal.</li>
          </ul>
        </Section>
      </div>
    </div>
  );
}