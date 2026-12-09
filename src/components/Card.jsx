import clsx from 'clsx';
import { Plus, RotateCw } from 'lucide-react';
import { CARDS } from '../data/cards.js';
import { describeCard } from '../data/describe.js';
import { ELEMENTS, elementMultiplier } from '../data/elements.js';
import { labelEN } from '../data/labels.js';
import { skillDamage, skillDesc } from '../data/skillText.js';
import { ABILITIES, FLIP_MULT } from '../engine/abilities.js';
import { RARITY, TYPE_NAMES } from '../engine/constants.js';
import { retreatCost, skillCost } from '../engine/energy.js';
import './card-element.css';
import { KEYWORDS } from '../data/effects.js';
import './card-foil.css';
import './card-gold.css';
import './card-silver.css';
import './card-trainer.css';
import EnergyIcon, { EL_ICON, EnergyCost } from './EnergyIcon.jsx';

// Seluruh ukuran kartu memakai satuan "em" -> cukup ganti font-size untuk skala.
export const SIZE = {
  xs: 'text-[9px]',
  sm: 'text-[12px]',
  md: 'text-[16px]',
  lg: 'text-[21px]',
  xl: 'text-[27px]',
  hand: 'u-size',
  grid: 'text-[13px] sm:text-[15px] md:text-[16px]',
};

// gambar kecil dari public/thumbs (dibuat oleh make-thumbs.mjs)
const thumbOf = (img) => (img.startsWith('/') ? `/thumbs${img.replace(/\.\w+$/, '.webp')}` : img);
// kalau thumbnail belum ada, pakai gambar asli
const useOriginal = (img) => (e) => {
  if (e.currentTarget.getAttribute('src') !== img) e.currentTarget.src = img;
};

const STARS = { C: 1, R: 2, E: 3, L: 4 };
const FONT = { fontFamily: 'var(--font-ui, Inter, system-ui, -apple-system, "Segoe UI", sans-serif)', fontFeatureSettings: '"tnum"' };

const TAG_GRADIENT = {
  rainbow: 'linear-gradient(90deg,#ff5f6d,#ffc371,#f9f871,#6dffb3,#5fd3ff,#b57bff,#ff5f6d)',
  holo: 'linear-gradient(90deg,#c9d6ff,#f6d5ff,#ffe9c9,#c9fff1,#c9d6ff)',
  gold: 'linear-gradient(90deg,#b07a00,#ffe27a,#fff8c9,#e0a200,#b07a00)',
  aurora: 'linear-gradient(90deg,#00ffa3,#03e1ff,#8a5cff,#ff5cf0,#00ffa3)',
  cosmic: 'linear-gradient(90deg,#8a5cff,#ff4fd8,#2cd8ff,#8a5cff)',
  ember: 'linear-gradient(90deg,#ff3d00,#ffb300,#fff1a8,#ff3d00)',
  frost: 'linear-gradient(90deg,#6fe3ff,#ffffff,#6fe3ff)',
  emerald: 'linear-gradient(90deg,#25e07a,#e6ffb0,#25e07a)',
  trainer: 'linear-gradient(90deg,#ffffff,#fde68a,#ffffff)',
};

// ikon kategori kartu (ikon elemen ada di EnergyIcon.jsx)
const TYPE_ICON = { monster: '🐾', spell: '📜', relic: '💍', trap: '🪤', field: '🏞️', trainer: '🎓' };
// badge jenis kartu untuk kartu tanpa HP
const TYPE_BADGE = {
  spell: { label: 'Spell', bg: '#2563eb' },
  relic: { label: 'Relic', bg: '#b45309' },
  trap: { label: 'Trap', bg: '#be185d' },
  field: { label: 'Field', bg: '#15803d' },
};
// warna muka kartu per elemen: a/b = gradien latar, t = teks utama, s = teks sekunder, l = label tebal
const ELEMENT_BG = {
  api:    { a: '#d9501c', b: '#8f1a08', t: '#ffffff', s: '#ffe9dc', l: '#ffffff', shade: 'rgba(60,10,0,.6)' },
  air:    { a: '#1f6fcf', b: '#0b3a85', t: '#ffffff', s: '#e1f0ff', l: '#ffffff', shade: 'rgba(0,20,70,.55)' },
  alam:   { a: '#4f9e22', b: '#245c10', t: '#ffffff', s: '#e6f7d6', l: '#ffffff', shade: 'rgba(0,30,0,.5)' },
  tanah:  { a: '#a8691a', b: '#5e3508', t: '#ffffff', s: '#fbe9cf', l: '#ffffff', shade: 'rgba(40,20,0,.55)' },
  petir:  { a: '#d9a800', b: '#8a6400', t: '#ffffff', s: '#fff4c2', l: '#ffffff', shade: 'rgba(50,35,0,.55)' },
  gelap:  { a: '#245d63', b: '#0a2229', t: '#ffffff', s: '#dff3f4', l: '#ffffff', shade: 'rgba(0,10,15,.65)' },
  cahaya: { a: '#6fb8e6', b: '#3a7fb5', t: '#ffffff', s: '#eaf6ff', l: '#ffffff', shade: 'rgba(0,30,60,.5)' },
  angin:  { a: '#2fb5a0', b: '#0f6458', t: '#ffffff', s: '#dcf7f2', l: '#ffffff', shade: 'rgba(0,35,30,.55)' },
};

export function CardBack({ size = 'md', className }) {
  return (
    <div className={clsx('relative shrink-0 select-none', SIZE[size], className)} style={{ width: '10em', height: '14em' }}>
      <div className="absolute inset-0 rounded-[0.6em] bg-gradient-to-br from-white/25 to-white/5 p-[0.08em]">
        <div className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-[0.54em] bg-[#0d1017]">
          <div className="absolute inset-0" style={{ background: 'radial-gradient(80% 60% at 50% 40%, rgba(129,140,248,.28), transparent 70%)' }} />
          <svg viewBox="0 0 100 140" className="absolute inset-0 h-full w-full" fill="none" stroke="#a5b4fc" aria-hidden>
            <circle cx="50" cy="70" r="12" strokeWidth=".6" opacity=".9" />
            <circle cx="50" cy="70" r="22" strokeWidth=".35" opacity=".5" strokeDasharray="1.5 2.5" />
            <circle cx="50" cy="70" r="34" strokeWidth=".3" opacity=".3" />
            <rect x="8" y="8" width="84" height="124" rx="4" strokeWidth=".3" opacity=".25" />
          </svg>
        </div>
      </div>
    </div>
  );
}

// dipakai layout gold
const Stat = ({ label, value }) => (
  <div className="leading-none">
    <div className="text-[0.34em] text-[#7c8498]">{label}</div>
    <div className="mt-[0.15em] text-[0.74em] font-semibold text-white">{value}</div>
  </div>
);

// pill info untuk kartu non-monster (gaya sama dengan Weak / Retreat)
const InfoPill = ({ label, value }) => (
  <div className="info-pill pill-badge">
    <span className="pill-val truncate">{value}</span>
  </div>
);

const RetreatBar = ({ cost }) => (
  <div className="info-pill pill-badge">
    <span className="pill-label">Retreat</span>
    {cost.length
      ? <EnergyCost cost={cost} size="pill" className="!ml-0" />
      : <span className="pill-val">Free</span>}
  </div>
);

const WeakBar = ({ el, mult }) => (
  <div className="info-pill pill-badge" title={`Lemah terhadap ${el}`}>
    <span className="pill-label">Weak</span>
    <EnergyIcon type={el} size="pill" />
    <span className="pill-val">×{mult}</span>
  </div>
);

const TRIGGER_NAMES = { summon: 'Summon', attack: 'Attack', spell: 'Spell' };

// info utama sesuai jenis kartu
function mainInfo(c) {
  if (c.type === 'relic') return { label: 'Equip', value: 'Ally' };
  if (c.type === 'trap') return { label: 'Trigger', value: TRIGGER_NAMES[c.trigger] || c.trigger };
  if (c.type === 'field') return { label: 'Aura', value: ELEMENTS[c.aura?.el]?.name || 'All' };
  const target = c.target || (c.effect && (c.effect.op === 'cleanse' ? 'allyMonster' : 'enemyMonster'));
  return { label: 'Target', value: target === 'allyMonster' ? 'Ally' : target === 'enemyMonster' ? 'Enemy' : 'Auto' };
}

const HEAL_TARGET = { me: 'LP kamu', src: 'monster ini', allAlly: 'semua monstermu', T: 'target' };

const sumHeal = (list) => (list || []).filter((e) => e.op === 'heal');

function HealBadge({ card }) {
  // saat dipanggil / saat sihir dimainkan
  const instant = sumHeal(card.type === 'monster' ? card.onSummon : card.type === 'spell' ? card.fx : null);
  // tiap awal giliran
  const perTurn = sumHeal(card.onStart);

  const items = [
    instant.length && { list: instant, repeat: false },
    perTurn.length && { list: perTurn, repeat: true },
  ].filter(Boolean);

  if (!items.length) return null;

  return (
    <div className="pointer-events-none absolute bottom-[0.15em] right-[0.15em] z-10 flex flex-col items-end gap-[0.1em]">
      {items.map(({ list, repeat }) => (
        <div
          key={repeat ? 'turn' : 'instant'}
          className="flex items-center rounded-full p-[2px] border border-emerald-200/70 bg-emerald-950/80 ngshadow-[0_0.05em_0.2em_rgba(0,0,0,.6)]"
        >
          <span className="grid h-[0.65em] w-[0.65em] place-items-center rounded-full bg-gradient-to-b from-emerald-300 to-emerald-600 text-white">
            <Plus className="h-[75%] w-[75%]" strokeWidth={4} />
          </span>
          <span className="heal-num px-[0.3em] text-[0.38em] leading-none">
            {list.map((e) => e.n).join('/')}
          </span>
          {repeat && <RotateCw className="mr-[0.1em] h-[0.32em] w-[0.32em] text-emerald-300" strokeWidth={3.5} />}
        </div>
      ))}
    </div>
  );
}

// info di pojok kiri bawah thumbnail: ATK, DEF, dan pasif (keyword)
function StatBadge({ atk, def, kw }) {
  const kws = (kw || []).filter((k) => KEYWORDS[k]);
  if (atk == null && def == null && !kws.length) return null;
  const chip = 'flex items-center gap-[0.2em] rounded-full border border-white/70 bg-slate-950/80 px-[0.3em] py-[2px] leading-none text-white';
  return (
    <div className="pointer-events-none absolute bottom-[0.15em] left-[0.15em] z-10 flex flex-col items-start gap-[0.1em]">
      {kws.length > 0 && (
        <div className="flex flex-wrap items-center gap-[0.1em]">
          {kws.map((k) => (
            <span key={k} className={chip}>
              <span className="text-[0.3em] font-bold uppercase">{KEYWORDS[k].name ?? k}</span>
            </span>
          ))}
        </div>
      )}
      <div className="flex items-center gap-[0.1em]">
        {atk != null && (
          <span className={chip}>
            <span className="text-[0.3em] font-bold opacity-80">ATK</span>
            <span className="text-[0.42em] font-bold tabular-nums">{atk}</span>
          </span>
        )}
        {def != null && (
          <span className={chip}>
            <span className="text-[0.3em] font-bold opacity-80">DEF</span>
            <span className="text-[0.42em] font-bold tabular-nums">{def}</span>
          </span>
        )}
      </div>
    </div>
  );
}

const FLIP_CHIPS = [
  { key: 'green', bg: 'bg-emerald-500' },
  { key: 'yellow', bg: 'bg-amber-400 !text-slate-900' },
  { key: 'red', bg: 'bg-red-500' },
];

export function AbilityBadge({ ability }) {
  const def = ABILITIES[ability];
  if (!def) return null;
  return (
    <div className="flex shrink-0 items-center gap-[0.35em] pl-[1.5px]">
      <b
        className="ability-badge w-max"
        style={{ background: 'linear-gradient(180deg,#a78bfa,#6d28d9)', borderColor: '#ddd6fe' }}
      >
        {def.name}
      </b>
      {ability === 'flip' && FLIP_CHIPS.map(({ key, bg }) => (
        <span
          key={key}
          className={clsx('rounded-[0.35em] border border-white/70 px-[0.4em] py-[0.15em] leading-none !text-white', bg)}
        >
          <span className="relative top-[0.1px] mr-[1px] !text-white">
            ×
          </span>
          {FLIP_MULT[key]}
        </span>
      ))}
    </div>
  );
}

const noDot = (s) => (typeof s === 'string' ? s.replace(/[.。]+\s*$/, '') : s);
const CLAMP = { 3: 'line-clamp-3', 4: 'line-clamp-4', 5: 'line-clamp-5' };
export const BADGE_STYLE = {
  death: { background: 'linear-gradient(180deg,#9ca3af,#4b5563)', borderColor: '#d1d5db' },
  turn: { background: 'linear-gradient(180deg,#38bdf8,#0369a1)', borderColor: '#bae6fd' },
  instant: { background: 'linear-gradient(180deg,#fbbf24,#b45309)', borderColor: '#fde68a' },
};

// Satu blok efek (badge + deskripsi): dipakai monster, non-monster, dan Boon
export function EffectBlock({ label, style, text, clamp = 4 }) {
  return (
    <div className="flex shrink-0 flex-col gap-y-1 pl-[1px] text-[#aab1c2]">
      <b className="ability-badge w-max" style={style}>{label}</b>
      <p className={clsx('card-desc ml-[0.1em]', CLAMP[clamp])}>{noDot(text)}</p>
    </div>
  );
}

export default function Card({ id, size = 'md', selected, dim, glow, onClick, count, className, onMouseMove, hideStats, ...rest }) {
  const c = CARDS[id];
  if (!c) return null;
  const el = ELEMENTS[c.element] || ELEMENTS.netral || { from: '#334155', to: '#64748b', color: '#94a3b8', icon: '✦' };
  const r = RARITY[c.rarity];
  const lines = (c.energyFill ? [{ k: 'Effect', text: c.desc }] : describeCard(c)).filter((l) => !/^saat mati/i.test(l.k || ''))
  const mon = c.type === 'monster';
  const foil = c.foil || null;
  const trainer = c.skin === 'trainer';
  const trainerTag = trainer || c.tag === 'TRAINER'; // kartu Trainer: badge level diganti badge Trainer
  const gold = c.skin === 'gold';
  const plain = !foil && !trainer && !gold; // kartu biasa -> border silver holo
  const fullArt = !!c.fullArt && !gold && !trainer;
  const elemBg = !trainer && !gold ? ELEMENT_BG[c.element] : null;
  const grad = c.grad || ['#0f3d4a', '#1e1b4b'];
  const typeName = trainer ? 'Trainer' : TYPE_NAMES[c.type];
  const typeIcon = TYPE_ICON[trainer ? 'trainer' : c.type] || '';
  const elIcon = EL_ICON[c.element] || el.icon || '✦';
  const stars = STARS[c.rarity] || 1;
  const elName = el.name || c.element;
  const accent = el.color;
  const rCost = mon ? retreatCost(c) : [];
  // weakness: elemen pertama yang memberi damage lebih ke elemen kartu ini (hanya monster)
  const weak = mon
    ? Object.keys(ELEMENTS).find((k) => k !== c.element && elementMultiplier(k, c.element) > 1)
    : null;
  const weakMult = weak ? elementMultiplier(weak, c.element) : 0;

  // skill monster ditampilkan sebagai blok tersendiri: [ikon energi] Nama Skill ........ damage + deskripsi
  const hasSkill = !!c.skill;
  const skDmg = hasSkill ? skillDamage(c.skill) : null;
  const skIdx = hasSkill ? lines.findIndex((l) => l.skill) : -1; // baris skill bawaan describeCard disembunyikan (diganti blok ini)
  const shownLines = skIdx >= 0 ? lines.filter((_, i) => i !== skIdx) : lines;
  const isSummon = (l) => /dipanggil/i.test(l.k || '');
  const isPassive = (l) => /pasif/i.test(l.k || '');
  const isDeath = (l) => /mati/i.test(l.k || '');
  const isTurnStart = (l) => /awal\s*giliran/i.test(l.k || '');
  const summonLines = shownLines.filter(isSummon);
  const otherLines = shownLines.filter((l) => !isSummon(l) && !isPassive(l));

  // kartu non-monster & non-trainer (spell, trap, relic, field, netral): efek tampil sebagai badge
  const badgeLines = !mon && !trainer;
  const DEFAULT_LABEL = { spell: 'Effect', trap: 'Trap Effect', relic: 'Equip Effect', field: 'Field Effect' };
  const fallbackLabel = DEFAULT_LABEL[c.type] || 'Effect';

  // efek dipanggil -> badge; selain itu (pasif dll) -> teks biasa
  const renderLine = (l, i) => {
    if (badgeLines) return <EffectBlock key={i} label={labelEN(l.k, fallbackLabel)} text={l.text} />;
    if (isDeath(l)) return <EffectBlock key={i} label="Deathrattle" style={BADGE_STYLE.death} text={l.text} clamp={3} />;
    if (isTurnStart(l)) return <EffectBlock key={i} label="Turn Start" style={BADGE_STYLE.turn} text={l.text} clamp={3} />;
    if (isSummon(l)) return <EffectBlock key={i} label="Ability" text={l.text} />;
    return (
      <p key={i} className="card-desc line-clamp-5 text-[#aab1c2]">
        <b className="font-bold">{l.k}</b> {noDot(l.text)}
      </p>
    );
  };
    
  const abilityDef = c.ability ? ABILITIES[c.ability] : null;
  // semua ability (Lullaby, Fate Flip, Wide Sweep, dll) digabung ke skill, bukan badge terpisah
  const abilityIsSkill = !!abilityDef && ['moveEnergy', 'sleep'].includes(c.ability);

  const abilityBlock = summonLines.length > 0 && (
    <EffectBlock label="Ability" text={summonLines.map((l) => noDot(l.text)).join('. ')} />
  );

  // ability pasif (Fate Flip, Wide Sweep, dll)
  const passiveBlock = abilityDef && !abilityIsSkill && <AbilityBadge ability={c.ability} />;

  // satu deskripsi: efek skill + Energy Shift digabung
  const skillText = hasSkill
    ? [skillDesc(c), abilityIsSkill && abilityDef.desc].filter(Boolean).map(noDot).join(', ')
    : null;

  // semua skill kartu dikumpulkan di sini, maksimal 2
  const skillBlocks = [
    hasSkill && { name: c.skill.name, cost: skillCost(c), dmg: skDmg, text: skillText },
    !hasSkill && abilityIsSkill && { name: abilityDef.name, text: abilityDef.desc },
    ...(!hasSkill
      ? otherLines.filter((l) => l.skill).map((l) => ({ name: l.k, cost: skillCost(c), text: l.text }))
      : []),
  ].filter(Boolean).slice(0, 2);

  const thumbStats = mon && !gold; // monster non-gold: info skill pindah ke thumbnail
  const energy = !!c.energyFill; // kartu energi: hanya header + gambar penuh
  const primary = skillBlocks[0];

  // baris non-skill (pasif, deathrattle, turn start, dll)
  const plainLines = otherLines.filter((l) => !l.skill);
  // kartu TOKEN: tampilkan keyword (Taunt, Haste, dll) + flavor sebagai deskripsi
  const tokenBlocks = c.token
    ? [
        ...(c.kw || [])
          .filter((k) => KEYWORDS[k]?.desc)
          .map((k) => <EffectBlock key={k} label={KEYWORDS[k].name ?? k} text={KEYWORDS[k].desc} clamp={3} />),
        c.flavor && (
          <p key="flavor" className="card-desc line-clamp-3 italic text-[#aab1c2]">{c.flavor}</p>
        ),
      ].filter(Boolean)
    : null;

const renderSkill = (sb, i) => {
  const showCost = !!sb.cost;
  const hasDmg = sb.dmg != null;
  const w = hasDmg ? 'w-[33%]' : 'w-max';
  return (
    <div key={i} className="shrink-0">
      <div className="flex items-center w-full border-y border-white/30 py-1 gap-[0.6em]">
        {showCost && (
          <span className={clsx('flex shrink-0 items-center gap-[0.1em] ml-[-2.5px] text-[1.6em] [&_*]:shrink-0', w)}>
            <EnergyCost cost={sb.cost} />
          </span>
        )}
        <b className={clsx('skill-name min-w-0 truncate text-[1.1em] relative top-[0.3px] italic font-black leading-[1.1]', hasDmg ? 'w-[33%] text-center' : 'w-max')}>
          {sb.name}
        </b>
        {hasDmg && (
          <div className="flex w-[33%] items-center gap-[0.1em]">
            <span className="dmg-badge ml-auto shrink-0" style={{ zoom: 0.85, marginRight: '0.4em' }}>{sb.dmg}</span>
          </div>
        )}
      </div>
      <p className="card-desc mt-[0.4em] ml-[0.15em] line-clamp-4 text-[#aab1c2]">{noDot(sb.text)}</p>
    </div>
  );
};

  const big = size === 'lg' || size === 'xl';
  const artSrc = c.img && (big ? c.img : thumbOf(c.img));

  const handleMove = (e) => {
    if (foil || c.rarity === 'L' || plain || trainer) {
      const b = e.currentTarget.getBoundingClientRect();
      const x = (e.clientX - b.left) / b.width;
      const y = (e.clientY - b.top) / b.height;
      const s = e.currentTarget.style;
      s.setProperty('--mx', `${x * 100}%`);
      s.setProperty('--my', `${y * 100}%`);
      s.setProperty('--rx', `${(0.5 - y) * 8}deg`);
      s.setProperty('--ry', `${(x - 0.5) * 10}deg`);
    }
    onMouseMove?.(e);
  };

  // bingkai hairline: netral untuk Common, bernuansa warna rarity untuk R/E/L
  const frameStyle = foil || trainer || plain
    ? {}
    : {
        background:
          c.rarity === 'C'
            ? 'linear-gradient(160deg, rgba(255,255,255,.2), rgba(255,255,255,.06))'
            : `linear-gradient(160deg, ${r.color}, rgba(255,255,255,.1) 65%)`,
      };

  const tagStyle = { backgroundImage: TAG_GRADIENT[foil || (trainer ? 'trainer' : '')] || TAG_GRADIENT.rainbow };

  return (
    <div
      {...rest}
      onClick={onClick}
      onPointerMove={handleMove}
      onPointerLeave={(e) => {
        const s = e.currentTarget.style;
        s.setProperty('--mx', '50%');
        s.setProperty('--my', '50%');
        s.setProperty('--rx', '0deg');
        s.setProperty('--ry', '0deg');
        rest.onMouseLeave?.(e);
      }}
      className={clsx(
        'card3d relative w-full shrink-0 select-none transition-transform duration-150',
        SIZE[size],
        onClick && 'cursor-pointer',
        dim && 'brightness-[.25] saturate-20',
        gold && 'gold-card',
        plain && 'silver-card',
        className,
      )}
      style={{ width: '10em', height: '16em', ...FONT }}

    >
      <div
        className={clsx('card-inner absolute inset-0 rounded-[0.6em] p-[0.28em]', foil && `frame-anim frame-${foil}`, trainer && 'trainer-frame', plain && 'silver-frame')}
        style={{
          ...frameStyle,
          boxShadow: selected
            ? `0 0 0 0.12em #fff, 0 0 1.2em ${accent}88`
            : glow
              ? `0 0 0.9em ${accent}88`
              : 'none',
        }}
      >
        <div
          className={clsx('relative flex h-full w-full flex-col overflow-hidden rounded-[0.54em] text-[#e8eaf0]', trainer ? 'trainer-face' : elemBg ? 'elem-face' : 'neutral-face', fullArt && 'full-art', !foil && !trainer && c.rarity === 'L' && 'holo-soft', gold && 'gold-face')}
          style={trainer
            ? { '--t1': grad[0], '--t2': grad[1] }
            : elemBg
              ? { '--e1': elemBg.a, '--e2': elemBg.b, '--et': elemBg.t, '--es': elemBg.s, '--el': elemBg.l, '--eshade': elemBg.shade }
              : {}}
        >
          {gold ? (
            <>
              {/* ================= LAYOUT GOLD (tidak diubah) ================= */}
              <div className="flex items-start gap-[0.4em] px-[0.5em] pt-[0.45em]">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-[0.25em]">
                    <span className="rarity-badge shrink-0">{r.name}</span>
                    <span className="truncate text-[0.6em] font-bold tracking-[-0.01em] text-white">{c.name}</span>
                    {c.tag && (
                      <span className="shrink-0 rounded-[0.25em] border border-white/25 px-[0.3em] py-[0.08em] text-[0.34em] font-bold leading-none">
                        <span className="tag-chip" style={tagStyle}>{c.tag}</span>
                      </span>
                    )}
                  </div>
                  <div className="mt-[0.4em] ml-[-2px] text-[0.42em] leading-none text-[#7c8498]">
                    {c.token ? 'Token' : `${typeIcon} ${typeName}`}
                    {c.race ? ` · ${c.race}` : ''}
                  </div>
                </div>
              </div>

              <div className={clsx('relative mx-[0.45em] mt-[0.35em] shrink-0 overflow-hidden rounded-[0.35em] ring-1 ring-inset ring-white/10 gold-art', hasSkill ? 'h-[6em]' : 'h-[6em]')}>
                {c.img ? (
                  <img src={artSrc} onError={useOriginal(c.img)} decoding="async" alt={c.name} loading="lazy" draggable={false} className="h-full w-full object-cover" />
                ) : (
                  <div className="h-full w-full" style={{ background: `linear-gradient(135deg, ${el.from}, ${el.to})` }} />
                )}
                <HealBadge card={c} />
              </div>

              <div className="mx-[0.55em] mt-[0.35em] flex items-center justify-between px-1 pt-3 text-[0.4em] leading-none text-[#98a0b3] gold-elrow">
                <span className="flex w-max items-center gap-[0em]">
                  <span className="text-[1.3em] leading-none" aria-hidden>{elIcon}</span>
                  <span className="relative top-[0.8px] text-[1em] font-semibold leading-none" title={elName}>{elName}</span>
                </span>
                <span className="flex items-center gap-[0.35em]" title={r.name}>
                  {Array.from({ length: 4 }, (_, i) => (
                    <i key={i} className="inline-block h-[0.7em] w-[0.7em] rotate-45" style={{ background: i < stars ? r.color : 'rgba(255,255,255,.12)' }} />
                  ))}
                </span>
              </div>

              <div className={clsx('mx-[0.55em] flex min-h-0 flex-1 flex-col overflow-hidden px-1.5', hasSkill ? 'mt-[0.5em] gap-[0.2em] text-[0.44em] leading-[1.2]' : 'mt-[0.8em] gap-[0.25em] text-[0.47em] leading-[1.25]')}>
                {abilityBlock}
                {passiveBlock}

                <div className='mb-1.5' />

                {skillBlocks.map(renderSkill)}

                {plainLines.map(renderLine)}
                {c.flavor && !hasSkill && lines.length <= 1 && !c.token && <p className="mt-auto line-clamp-2 text-[0.92em] italic text-[#6b7387]">{c.flavor}</p>}
              </div>

              {hideStats ? <div className="h-[0.4em] shrink-0" /> : (
                <div className="mx-[0.55em] mb-[0.4em] mt-[0.2em] flex items-end justify-between border-t border-white/10 pt-[0.3em]">
                  {mon ? (
                    <>
                      {/* <Stat label="ATK" value={c.atk} /> */}
                      <div className="leading-none">
                        <div className="text-[0.34em] text-[#7c8498]">RETREAT</div>
                        <div className="mt-[0.15em] flex"><EnergyCost cost={rCost} size="pill" className="!ml-0" /></div>
                      </div>
                      <Stat label="HP" value={c.hp} />
                    </>
                  ) : (
                    <span className="text-[0.42em] leading-none text-[#7c8498]">{typeIcon} {typeName} · {r.name}</span>
                  )}
                </div>
              )}

              <div className="gold-holo" />
              <div className="gold-glare" />
            </>
          ) : (
            <>
              {/* ================= LAYOUT ALA KARTU POKÉMON (non-gold) ================= */}

              {/* gambar full-art: anak langsung muka kartu, menutup seluruh kartu */}
              {fullArt && (
                <div className="full-art-img">
                  {c.img ? (
                    <img src={artSrc} onError={useOriginal(c.img)} decoding="async" alt={c.name} loading="lazy" draggable={false} className="h-full w-full object-cover" />
                  ) : (
                    <div className="h-full w-full" style={{ background: `linear-gradient(135deg, ${el.from}, ${el.to})` }} />
                  )}
                </div>
              )}
              {/* 1. header: [biaya] jenis/race + NAMA ........ HP [elemen] */}
              <div className="flex h-[1.5em] shrink-0 items-center gap-[0.35em] px-[0.25em] pt-[0em]">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-[0.25em]">
                    {trainerTag ? (
                      <span className="hdr-badge tag-wrap shrink-0">
                        <span className="tag-chip" style={tagStyle}>TRAINER</span>
                      </span>
                    ) : (
                      <span className="hdr-badge rarity-badge shrink-0">{r.name}</span>
                    )}
                    <span className="truncate text-[0.5em] font-bold tracking-[-0.01em] text-white">{c.name}</span>
                    {c.tag && !trainerTag && (
                      <span className="hdr-badge tag-wrap shrink-0">
                        <span className="tag-chip" style={tagStyle}>{c.tag}</span>
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-[0.25em]">
                  {mon && (
                    <span className="flex items-baseline gap-[0.15em] leading-none text-white">
                      <span className="text-[0.34em] font-bold">HP</span>
                      <span className="text-[0.6em] font-bold tabular-nums">{c.hp}</span>
                    </span>
                  )}
                  {!mon && TYPE_BADGE[c.type] && (
                      <span
                        className="hdr-badge type-badge skew-x-[-10deg] rounded-[0.35em] border border-white/60 px-[0.5em] py-[0.2em] text-[0.4em] font-extrabold uppercase leading-none text-white"
                        style={{ background: TYPE_BADGE[c.type].bg }}
                      >
                        {TYPE_BADGE[c.type].label}
                      </span>
                    )}
                  <span
                    className="flex h-[1.3em] w-[1.3em] items-center justify-center rounded-full bg-white/80 text-[0.7em] leading-none"
                    title={elName}
                    aria-hidden
                  >
                    {elIcon}
                  </span>
                </div>
              </div>

              {/* 2. jendela gambar dengan bingkai metalik */}
              <div
                className={clsx(
                  'mx-[0.3em] mt-[0.1em] overflow-hidden shrink-0 rounded-[0.35em]',
                  !fullArt && ' shadow-[0_0.05em_0.2em_rgba(0,0,0,.35)]',
                )}
                style={fullArt ? { background: 'transparent', pointerEvents: 'none' } : { background: 'linear-gradient(135deg,#fff6c9,#d9c27a 35%,#f4efd2 55%,#b9a45c 80%,#fff3b8)' }}
              >
                {/* 2. jendela gambar: full lebar, tanpa bingkai/padding */}
                <div
                  className={clsx(
                    'art-window relative shrink-0 overflow-hidden',
                    fullArt && 'pointer-events-none bg-transparent',
                  )}
                >
                  {fullArt ? (
                    <div aria-hidden className="h-[6.2em] shrink-0 bg-transparent" />
                  ) : (
                    <div className="relative h-[6.2em] w-full overflow-hidden rounded-[0.25em] bg-[#0d1017] shadow-[inset_0_0_0.2em_rgba(0,0,0,.5)]">
                      {c.img ? (
                        <img src={artSrc} onError={useOriginal(c.img)} decoding="async" alt={c.name} loading="lazy" draggable={false} className="block h-full w-full scale-[1.1] object-cover" />
                      ) : (
                        <div className="h-full w-full" style={{ background: `linear-gradient(135deg, ${el.from}, ${el.to})` }} />
                      )}
                    </div>
                  )}
                  <HealBadge card={c} />
                  {thumbStats && <StatBadge atk={c.atk} def={c.def} kw={c.kw} />}
                </div>
              </div>
          
          {!energy && (
            <div className="mx-[0.15em] mt-[1em] flex min-h-0 flex-1 flex-col gap-[0.8em] overflow-hidden px-1.5 text-[0.4em] leading-[1.25]">
              {/* efek "dipanggil" selalu paling atas */}
              {abilityBlock}
              {passiveBlock}

              <div className='mb-1.5' />

              {skillBlocks.map(renderSkill)}

              <div className="flex flex-col gap-y-1">
                {plainLines.map(renderLine)}
              </div>

              {tokenBlocks}

            </div>
          )}

          {/* 4. ATK / DEF: bar kecil di paling bawah */}
          {!hideStats && !energy ? (
            <div className={clsx('mx-[0.3em] mb-[0.5em] mt-[0.2em] grid h-[1em] shrink-0 gap-[0.4em]', mon && weak ? 'grid-cols-2' : 'grid-cols-2')}>
              {mon ? (
                <>
                  {/* <Bar label="ATK" value={c.atk} /> */}
                  <RetreatBar cost={rCost} />
                  {weak && <WeakBar el={weak} mult={weakMult} />}
                </>
              ) : (
                <>
                  <InfoPill {...mainInfo(c)} />
                  <InfoPill label="Rarity" value={r.name} />
                </>
              )}
            </div>
            ) : (
              <div className="h-[0.5em] shrink-0" />
            )}
            </>
          )}

          {foil && (
            <>
              <div className={`foil-sheen sheen-${foil}`} />
              <div className="foil-glitter" />
            </>
          )}
        </div>
      </div>

      {count != null && (
        <span className="absolute -right-[0.4em] -top-[0.4em] z-10 flex h-[1.8em] min-w-[1.8em] items-center justify-center rounded-full border border-white/20 bg-[#0d1017] px-[0.3em] text-[0.7em] font-semibold text-white">
          ×{count}
        </span>
      )}
    </div>
  );
}
// flip-feature