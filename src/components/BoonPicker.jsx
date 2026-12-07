import clsx from 'clsx';
import { AnimatePresence, motion } from 'framer-motion';
import { BOONS } from '../data/boons.js';
import './card-element.css';
import './card-foil.css';
import './card-silver.css';

// Gaya kartu Boon mengikuti Card.jsx: bingkai foil, header, jendela gambar, badge efek, pill bawah.
// Blessing = foil emas + muka biru terang, Curse = foil cosmic + muka ungu gelap.
const STYLE = {
  blessing: {
    foil: 'gold',
    label: 'Blessing',
    face: { a: '#6fb8e6', b: '#2a5fa0', shade: 'rgba(0,30,60,.5)' },
    art: ['#7dd3fc', '#1d4ed8'],
    side: 'Buffs you',
  },
  curse: {
    foil: 'cosmic',
    label: 'Curse',
    face: { a: '#6b2a7a', b: '#1c0826', shade: 'rgba(10,0,20,.65)' },
    art: ['#c026d3', '#3b0764'],
    side: 'Weakens the enemy',
  },
};

const TAG_GRADIENT = {
  gold: 'linear-gradient(90deg,#b07a00,#ffe27a,#fff8c9,#e0a200,#b07a00)',
  cosmic: 'linear-gradient(90deg,#8a5cff,#ff4fd8,#2cd8ff,#8a5cff)',
};

const FONT = { fontFamily: 'var(--font-ui, Inter, system-ui, -apple-system, "Segoe UI", sans-serif)', fontFeatureSettings: '"tnum"' };

// Kartu Boon tunggal. size dalam px font-size (seluruh ukuran memakai satuan em seperti Card.jsx)
export function BoonCardFace({ boon, fontSize = 16, onClick, selected, className }) {
  const st = STYLE[boon.kind];
  const tagStyle = { backgroundImage: TAG_GRADIENT[st.foil] };
  return (
    <div
      onClick={onClick}
      className={clsx('card3d relative shrink-0 select-none', onClick && 'cursor-pointer', className)}
      style={{ width: '10em', height: '16em', fontSize, ...FONT }}
    >
      <div
        className={clsx('card-inner frame-anim absolute inset-0 rounded-[0.6em] p-[0.28em]', `frame-${st.foil}`)}
        style={{ boxShadow: selected ? '0 0 0 0.12em #fff, 0 0 1.2em #fde04788' : 'none' }}
      >
        <div
          className="elem-face relative flex h-full w-full flex-col overflow-hidden rounded-[0.54em] text-[#e8eaf0]"
          style={{ '--e1': st.face.a, '--e2': st.face.b, '--et': '#fff', '--es': '#eaf6ff', '--el': '#fff', '--eshade': st.face.shade }}
        >
          {/* 1. header: [badge jenis] NAMA ........ ikon */}
          <div className="flex h-[1.5em] shrink-0 items-center gap-[0.35em] px-[0.25em]">
            <div className="flex min-w-0 flex-1 items-center gap-[0.25em]">
              <span className="hdr-badge tag-wrap shrink-0">
                <span className="tag-chip" style={tagStyle}>{st.label.toUpperCase()}</span>
              </span>
              <span className="truncate text-[0.5em] font-bold tracking-[-0.01em] text-white">{boon.name}</span>
            </div>
            <span
              className="flex h-[1.3em] w-[1.3em] shrink-0 items-center justify-center rounded-full bg-white/80 text-[0.7em] leading-none"
              aria-hidden
            >
              {boon.icon}
            </span>
          </div>

          {/* 2. jendela gambar (thumbnail); kalau file belum ada tampil gradien + ikon besar */}
          <div
            className="mx-[0.3em] mt-[0.1em] shrink-0 overflow-hidden rounded-[0.35em] shadow-[0_0.05em_0.2em_rgba(0,0,0,.35)]"
            style={{ background: 'linear-gradient(135deg,#fff6c9,#d9c27a 35%,#f4efd2 55%,#b9a45c 80%,#fff3b8)' }}
          >
            <div
              className="relative flex h-[6.2em] w-full items-center justify-center overflow-hidden rounded-[0.25em] shadow-[inset_0_0_0.2em_rgba(0,0,0,.5)]"
              style={{ background: `linear-gradient(135deg, ${st.art[0]}, ${st.art[1]})` }}
            >
              <span className="text-[3.2em] leading-none drop-shadow-[0_0.05em_0.1em_rgba(0,0,0,.5)]" aria-hidden>{boon.icon}</span>
              <img
                src={boon.img}
                alt={boon.name}
                loading="lazy"
                draggable={false}
                onError={(e) => { e.currentTarget.style.display = 'none'; }}
                className="absolute inset-0 block h-full w-full scale-[1.1] object-cover"
              />
            </div>
          </div>

          {/* 3. efek: badge + deskripsi */}
          <div className="mx-[0.25em] mt-[0.9em] flex min-h-0 flex-1 flex-col gap-[0.7em] overflow-hidden text-[0.4em] leading-[1.25]">
            {boon.instantText && (
              <div className="flex shrink-0 flex-col gap-y-1 pl-1 text-[#e1ecff]">
                <b className="ability-badge w-max" style={{ background: 'linear-gradient(180deg,#fbbf24,#b45309)', borderColor: '#fde68a' }}>Instant</b>
                <p className="ml-[0.2em] line-clamp-3">{boon.instantText}</p>
              </div>
            )}
            {boon.passiveText && (
              <div className="flex shrink-0 flex-col gap-y-1 pl-1 text-[#e1ecff]">
                <b className="ability-badge w-max" style={{ background: 'linear-gradient(180deg,#38bdf8,#0369a1)', borderColor: '#bae6fd' }}>Duel-long</b>
                <p className="ml-[0.2em] line-clamp-4">{boon.passiveText}</p>
              </div>
            )}
            {boon.flavor && !boon.instantText !== !boon.passiveText && (
              <p className="mt-auto line-clamp-2 pl-1 italic text-white/55">{boon.flavor}</p>
            )}
          </div>

          {/* 4. pill bawah */}
          <div className="mx-[0.6em] mb-[0.5em] mt-[0.2em] grid h-[1em] shrink-0 grid-cols-2 gap-[0.4em]">
            <div className="info-pill pill-badge"><span className="pill-val truncate">{st.side}</span></div>
            <div className="info-pill pill-badge"><span className="pill-val truncate">Boon</span></div>
          </div>

          <div className={`foil-sheen sheen-${st.foil}`} />
          <div className="foil-glitter" />
        </div>
      </div>
    </div>
  );
}

function BoonOption({ boon, onPick, index }) {
  return (
    <motion.button
      type="button"
      onClick={() => onPick(boon.id)}
      initial={{ opacity: 0, y: 50, rotate: index ? 5 : -5 }}
      animate={{ opacity: 1, y: 0, rotate: 0 }}
      transition={{ delay: 0.1 + index * 0.12, type: 'spring', damping: 18 }}
      whileHover={{ y: -10, scale: 1.05 }}
      whileTap={{ scale: 0.97 }}
      className="rounded-[0.8em] focus:outline-none focus-visible:ring-4 focus-visible:ring-yellow-300"
      aria-label={`${STYLE[boon.kind].label}: ${boon.name}`}
    >
      <BoonCardFace boon={boon} fontSize={Math.min(24, Math.max(13, Math.round(window.innerWidth / 40)))} />
    </motion.button>
  );
}

// Modal pilih 1 dari 2 boon. offer = g.boonOffer ({ options: [blessingId, curseId], reason })
export default function BoonPicker({ offer, onPick }) {
  return (
    <AnimatePresence>
      {offer && (
        <motion.div
          key={offer.seq}
          className="fixed inset-0 z-[60] flex flex-col items-center justify-center gap-6 bg-[#031634]/90 p-4 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <div className="text-center">
            <h2
              className="text-3xl font-black uppercase tracking-wider text-yellow-200 sm:text-4xl"
              style={{ textShadow: '0 3px 0 rgba(0,0,0,.5)' }}
            >
              Choose a Boon
            </h2>
            <p className="mt-1 text-sm text-white/85">
              {offer.reason} · Defend with a Blessing, or strike with a Curse. It lasts the whole duel.
            </p>
          </div>
          <div className="flex items-center justify-center gap-5 sm:gap-10">
            {offer.options.map((id, i) => (
              <BoonOption key={id} boon={BOONS[id]} index={i} onPick={onPick} />
            ))}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// Ikon kecil boon yang aktif pada satu sisi (blessing milik sisi itu + curse yang menimpanya)
export function BoonIcons({ player }) {
  const items = [
    ...(player.boons || []).map((id) => ({ id, kind: 'blessing' })),
    ...(player.curses || []).map((id) => ({ id, kind: 'curse' })),
  ];
  if (!items.length) return null;
  return (
    <div className="flex flex-wrap items-center gap-1">
      {items.map(({ id, kind }, i) => (
        <span
          key={`${id}-${i}`}
          title={`${BOONS[id].name}: ${BOONS[id].desc}`}
          className={clsx(
            'grid h-5 w-5 place-items-center rounded-full border text-[11px] leading-none shadow',
            kind === 'blessing' ? 'border-yellow-200 bg-sky-700' : 'border-fuchsia-300 bg-fuchsia-800',
          )}
        >
          {BOONS[id].icon}
        </span>
      ))}
    </div>
  );
}

// Daftar lengkap boon aktif untuk panel kiri (desktop)
export function BoonList({ g }) {
  const rows = [
    { label: 'You', p: g.players.player },
    { label: g.names.enemy, p: g.players.enemy },
  ];
  if (rows.every(({ p }) => !(p.boons?.length || p.curses?.length))) return null;
  return (
    <div className="space-y-1.5 rounded-md border border-white/25 bg-black/35 p-2.5 text-xs leading-snug">
      <b className="text-yellow-200">Active Boons</b>
      {rows.map(({ label, p }) => {
        const ids = [...(p.boons || []), ...(p.curses || [])];
        if (!ids.length) return null;
        return (
          <div key={label}>
            <p className="font-bold text-white">{label}</p>
            <ul className="space-y-0.5 text-[11px] text-white/80">
              {ids.map((id, i) => (
                <li key={`${id}-${i}`}>
                  <span aria-hidden>{BOONS[id].icon}</span>{' '}
                  <b className={BOONS[id].kind === 'blessing' ? 'text-sky-300' : 'text-fuchsia-300'}>{BOONS[id].name}</b>
                  {' '}— {BOONS[id].desc}
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </div>
  );
}