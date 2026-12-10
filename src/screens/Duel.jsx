// import clsx from 'clsx';
// import { AnimatePresence, motion } from 'framer-motion';
// import {
//   ArrowDown, ArrowUp, Flag, Flame, Hand, Hourglass, Layers, Moon, PanelRightClose,
//   PanelRightOpen, ScrollText, Shield, ShieldPlus, Snowflake, Sparkles, Sword, Swords, X, Zap,
// } from 'lucide-react';
// import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
// import BoonPicker, { BoonCardFace, BoonIcons } from '../components/BoonPicker.jsx';
// import Card, { AbilityBadge } from '../components/Card.jsx';
// import { fillPlan } from '../engine/engine.js';
// import CardBackFace from '../components/cardBackFace.jsx';
// import CardDetailModal from '../components/cardDetailModal.jsx';
// import CutIns from '../components/CutIn.jsx';
// import DuelLog from '../components/duelLog.jsx';
// import EnergyIcon, { EnergyCost } from '../components/EnergyIcon.jsx';
// import FlipCard, { FLIP_MS } from '../components/FlipCard.jsx';
// import HandFan from '../components/handFan.jsx';
// import ResultModal from '../components/ResultModal.jsx';
// import { HexField } from '../components/HexField.jsx';
// import MobileBoon from '../components/mobileBoon.jsx';
// import { Floats, TILE_SIZE } from '../components/MonsterTile.jsx';
// import { BOONS } from '../data/boons.js';
// import { CARDS } from '../data/cards.js';
// import { describeCard } from '../data/describe.js';
// import { KEYWORDS } from '../data/effects.js';
// import { ELEMENTS } from '../data/elements.js';
// import { ABILITIES, FLIP_MULT, abilityOf, canUseAbility } from '../engine/abilities.js';
// import { chooseAction } from '../engine/ai.js';
// import {
//   ACTIVE, ALL_SLOTS, BENCH,
//   START_LP, TYPE_NAMES
// } from '../engine/constants.js';
// import { canPay, retreatCost, skillCost } from '../engine/energy.js';
// import {
//   KO_TO_WIN, MAX_BOONS, attackTargets,
//   canAttachEnergy,
//   canAttack,
//   canPlayCard,
//   canSkill,
//   canUltimateNow,
//   createGame, needsOpening, reduce,
//   statsOf, whyCannotAct
// } from '../engine/engine.js';
// import { canEvolve } from '../engine/evolution.js';
// import { canSwap } from '../engine/lanes.js';
// import { explainAction, startEntries } from '../lib/explain.js';
// import { sfx } from '../lib/sfx.js';
// import { sfxx } from '../lib/sfxfx.js';
// import { makeFxRunner } from '../lib/vfx.js';
// import { useStore } from '../store/useStore.js';

// const BADGE_BLUE = 'inline-flex items-center gap-1 rounded-md border border-sky-200/80 bg-gradient-to-b from-[#3aa7ea] via-[#1b73c4] to-[#125aa3] px-2 py-0.5 font-extrabold text-white shadow-[inset_0_1px_0_rgba(255,255,255,.5),0_2px_0_#0a3d73,0_3px_6px_rgba(0,0,0,.3)] [text-shadow:0_1px_0_rgba(0,0,0,.4)]';

// // 4 slot trofi: terisi saat kartu yang terbang sudah mendarat
// function PrizeBar({ g, side, flyers }) {
//   const list = g.players[side].prizes || [];
//   const pending = new Set(flyers.filter((f) => f.scorer === side).map((f) => f.index));
//   return (
//     <div className="flex items-center justify-center gap-1">
//       {Array.from({ length: KO_TO_WIN }, (_, i) => {
//         const id = list[i];
//         const filled = id && !pending.has(i);
//         return (
//           <div
//             key={i}
//             data-prize={`${side}:${i}`}
//             className={clsx(
//               'relative shrink-0 overflow-hidden rounded-[3px] border border-dashed',
//               !filled && 'empty-slot',
//             )}
//             style={{
//               width: 'min(calc(var(--u, 12px) * 2.4), 28px)',
//               height: 'min(calc(var(--u, 12px) * 3.84), 44.8px)', // rasio 10:16
//             }}
//           >
//             {filled && <CardFit id={id} hideStats />}
//           </div>
//         );
//       })}
//     </div>
//   );
// }

// // kartu terbang dari slot tempat ia mati ke slot trofi
// function Flyer({ f }) {
//   const to = document.querySelector(`[data-prize="${f.scorer}:${f.index}"]`)?.getBoundingClientRect();
//   if (!to) return null;
//   const h = f.from.height;
//   const w = (h * 10) / 16;
//   const x0 = f.from.left + (f.from.width - w) / 2;
//   const y0 = f.from.top;
//   const x1 = to.left + (to.width - w) / 2;
//   const y1 = to.top + (to.height - h) / 2;
//   const s1 = to.height / h;
//   return (
//     <motion.div
//       className="pointer-events-none fixed left-0 top-0 z-[58]"
//       style={{ width: w, height: h }}
//       initial={{ x: x0, y: y0, scale: 1 }}
//       animate={{ x: [x0, x0, x1], y: [y0, y0, y1], scale: [1, 1.08, s1] }}
//       transition={{ duration: 1.2, times: [0, 0.3, 1], ease: 'easeInOut' }}
//     >
//       <CardFit id={f.cardId} hideStats />
//     </motion.div>
//   );
// }

// // TCG Live-style player label: hexagon bar (blue = you, red = opponent) + LP + resources
// function PlayerBar({ g, side, floats, flash, active, flyers }) {
//   const p = g.players[side];
//   const pct = Math.max(0, Math.min(100, (p.lp / START_LP) * 100));
//   const me = side === 'player';
//   return (
//     <div data-fx={`${side}:lp`} className={clsx('relative flex items-center gap-2 rounded-md lg:absolute lg:z-10 lg:w-56 lg:flex-col lg:items-stretch lg:gap-1', me ? 'lg:left-3 lg:top-3' : 'lg:bottom-[4.75rem] lg:right-3', flash && `fx-${flash}`)}>
//       <div className={clsx('tcg-hex-tag min-w-0 flex-1 flex-col !items-stretch !gap-0.5 !py-1', me ? 'is-me' : 'is-foe', active && 'brightness-125')}>
//         <div className="flex items-center gap-2 mb-1.5">
//           <span className={clsx(BADGE_BLUE, 'min-w-0 truncate text-xs sm:text-sm')}>{g.names[side]}</span>
//           <span className={clsx(BADGE_BLUE, 'ml-auto text-sm tabular-nums sm:text-sm')}>
//             {p.lp} <span className="text-[11px] relative top-[0.3px] font-bold opacity-80">LP</span>
//           </span>
//         </div>
//         <div className="h-1.5 overflow-hidden rounded-full bg-black/40">
//           <motion.div className="h-full bg-gradient-to-r from-yellow-200 to-yellow-400" animate={{ width: `${pct}%` }} transition={{ duration: 0.5 }} />
//         </div>
//         <div className="mt-1.5">
//           <PrizeBar g={g} side={side} flyers={flyers} />
//         </div>
//       </div>
//       <div className="flex shrink-0 items-center gap-2 rounded-full border border-white/30 bg-black/50 px-2.5 py-1 text-[10px] text-white sm:text-xs lg:justify-between">
//         <span className="flex items-center gap-1" title="Deck"><Layers size={11} /> {p.deck.length}</span>
//         <span className="flex items-center gap-1" title="Hand"><Hand size={11} /> {p.hand.length}</span>
//       </div>
//       <Floats items={floats} />
//     </div>
//   );
// }

// // Energy zone: big orb = energy you can attach now, small circle = next turn's energy.
// // Drag it onto a monster, or tap it and then pick a monster.
// const ENERGY_SIZE = 'max(40px, calc(var(--u, 12px) * 4.5))'; // big orb (min 40px di HP)
// const NEXT_SIZE = 'max(18px, calc(var(--u, 12px) * 2))'; // small circle

// function EnergyZone({ g, side, active, armed, onPick, onDragStart, onDragEnd }) {
//   const p = g.players[side];
//   const me = side === 'player';
//   const ready = me && active && !!p.energyNext && !p.attached;
//   const next = p.energyUpcoming;
//   const title = p.attached ? 'Energy already attached' : ready ? 'Drag or tap to attach energy' : 'Energy zone';
//   return (
//     <div
//       data-fx={`${side}:energy`}
//       className={clsx(
//         'relative shrink-0 lg:absolute lg:z-10',
//         me ? 'lg:bottom-4 lg:right-4' : 'hidden lg:block lg:left-4 lg:top-4',
//       )}
//       style={{ width: ENERGY_SIZE, height: ENERGY_SIZE }}
//     >
//       <button
//         disabled={!ready}
//         draggable={ready}
//         onClick={onPick}
//         onDragStart={(e) => {
//           e.dataTransfer.setData('text/plain', 'energy');
//           e.dataTransfer.effectAllowed = 'move';
//           onDragStart?.();
//         }}
//         onDragEnd={onDragEnd}
//         aria-label="Energy zone"
//         title={title}
//         className={clsx(
//           'grid h-full w-full overflow-hidden place-items-center rounded-full border bg-slate-900/70',
//           ready ? 'cursor-grab border-yellow-300/80' : 'border-white/40',
//           armed && 'ring-1 ring-yellow-300',
//         )}
//       >
//         {p.energyNext && !p.attached ? <EnergyIcon type={p.energyNext} size="lg" /> : null}
//       </button>

//       {next && (
//         <span
//           className="pointer-events-none absolute grid place-items-center rounded-full border border-white/70 bg-slate-900"
//           style={{ width: NEXT_SIZE, height: NEXT_SIZE, left: '85.36%', top: '85.36%', transform: 'translate(-50%, -50%)' }}
//           title="Next turn's energy"
//         >
//           <EnergyIcon type={next} size="sm" />
//         </span>
//       )}
//     </div>
//   );
// }

// function Strip({ g, side, onInspect, onTrapDetail, dropState, onDragOver, onDragLeave, onDrop }) {
//   const p = g.players[side];
//   const fieldCard = p.field ? CARDS[p.field.id] : null;
//   return (
//     <div className={clsx(
//       'flex flex-wrap items-center justify-between gap-x-2 gap-y-1 px-1 text-[10px] text-white lg:absolute lg:z-10 lg:w-56 lg:px-0 lg:text-xs',
//       side === 'player' ? 'lg:left-3 lg:top-[9.5rem]' : 'lg:bottom-10 lg:right-3',
//     )}>
//       <button
//         data-field-drop={side}
//         onDragOver={onDragOver}
//         onDragLeave={onDragLeave}
//         onDrop={onDrop}
//         className={clsx(
//           'chip !px-3 !py-0.5 transition',
//           !fieldCard && !dropState && 'opacity-40',
//           dropState === 'ok' && 'animate-pulse !opacity-100 ring-2 ring-yellow-300',
//           dropState === 'over' && 'scale-110 !opacity-100 ring-2 ring-green-300',
//         )}
//         onClick={() => fieldCard && onInspect({ cardId: fieldCard.id })}
//         onMouseEnter={() => fieldCard && onInspect({ cardId: fieldCard.id }, true)}
//       >
//         {fieldCard ? fieldCard.name : dropState ? 'Drop Field here' : 'Field —'}
//       </button>
//       {p.traps.map((t, i) => t && (side === 'player'
//         ? <button key={i} className="chip !px-2 !py-0.5" onClick={() => onTrapDetail(t.id)}>🪤 {CARDS[t.id].name}</button>
//         : <span key={i} className="chip !px-2 !py-0.5" title="Face-down trap">🪤 ?</span>
//       ))}
//       <BoonIcons player={p} />
//     </div>
//   );
// }

// // Boon yang sudah dipilih, di samping spot Active: pemain di kiri, lawan di kanan.
// function BoonColumn({ g, side, onDetail }) {
//   const picks = g.players[side].picks || [];
//   const u = 'var(--u, 12px)';
//   const box = { width: `calc(${u} * 3)`, height: `calc(${u} * 4.8)` };
//   return (
//     <div
//       className="absolute top-1/2 z-[4] flex -translate-y-1/2 flex-row"
//       style={{
//         gap: `calc(${u} * 0.8)`,
//         ...(side === 'player'
//           ? { right: `calc(50% + ${u} * 6.2)` }
//           : { left: `calc(50% + ${u} * 6.2)` }),
//       }}
//     >
//       {Array.from({ length: MAX_BOONS }, (_, i) => {
//         const boon = BOONS[picks[i]];
//         if (!boon) {
//           return <div key={i} style={box} className="empty-slot shrink-0 rounded-[3px] border border-dashed border-white/70 bg-white/30" title="Empty boon slot" />;
//         }
//         return (
//           <button
//             key={i}
//             style={box}
//             onClick={() => onDetail(boon.id)}
//             className={clsx(
//               'relative shrink-0 overflow-hidden rounded-[3px] shadow-[0_2px_4px_rgba(0,0,0,.5)] outline outline-1 transition hover:-translate-y-0.5 hover:brightness-110',
//               boon.kind === 'blessing' ? 'outline-yellow-300' : 'outline-fuchsia-400',
//             )}
//             title={`${boon.name}: ${boon.desc}`}
//           >
//             <CardFit boon={boon} />
//           </button>
//         );
//       })}
//     </div>
//   );
// }

// function Slot({ g, side, slot, sel, mode, floats, flash, attacking, onClick, onHover, dropState, onDragOver, onDragLeave, onDrop }) {
//   const m = g.players[side].monsters[slot];
//   const key = `${side}:${slot}`;
//   const targetable = !!mode?.valid.some((v) => v.side === side && v.slot === slot);
//   return (
//     <div
//       data-fx={key}
//       onDragOver={onDragOver}
//       onDragLeave={onDragLeave}
//       onDrop={onDrop}
//       className={clsx(
//         'relative transition-transform [&>:nth-child(2)]:!h-full [&>:nth-child(2)]:!w-full',
//         TILE_SIZE,
//         dropState === 'over' && 'scale-105',
//       )}
//       style={{ width: '9em', height: slot === ACTIVE ? '12.6em' : '11.5em', fontSize: slot === ACTIVE ? 'calc(var(--u, 12px) * 1.2)' : 'var(--u, 12px)' }}
//     >
//       {/* occupied = HP number + short bar in the top-right corner; empty = slot name */}
//       {m ? (
//         <span
//           className="pointer-events-none absolute -right-2 -top-2 z-10 flex w-[max(30px,calc(var(--u,12px)*3.2))] flex-col items-center gap-0.5"
//           title={`HP ${m.hp}/${m.maxHp}`}
//         >
//           <b
//             className="font-black leading-none tabular-nums text-slate-900 [text-shadow:0_0_2px_#fff,0_0_2px_#fff,0_0_4px_#fff,0_0_6px_#fff]"
//             style={{ fontSize: 'max(13px, calc(var(--u, 12px) * 1.45))' }}
//           >
//             {m.hp}
//           </b>
//           <span className="block h-1.5 w-full overflow-hidden rounded-full border border-emerald-950 bg-slate-800 shadow-[0_1px_4px_rgba(0,0,0,.6)]">
//             <span
//               className={clsx('block h-full transition-all', m.hp > m.maxHp * 0.35 ? 'bg-emerald-400' : 'bg-red-400')}
//               style={{ width: `${Math.max(0, Math.min(100, (m.hp / m.maxHp) * 100))}%` }}
//             />
//           </span>
//         </span>
//       ) : (
//         <span
//           className={clsx(
//             'pointer-events-none absolute -top-2 left-1/2 z-10 -translate-x-1/2 rounded px-1.5 text-[9px] font-extrabold uppercase',
//             slot === ACTIVE ? 'bg-yellow-300 text-slate-900' : 'bg-slate-800 text-white',
//           )}
//         >
//           {slot === ACTIVE ? 'Active' : 'Bench'}
//         </span>
//       )}
//       {m ? (
//         <BoardCard
//           inst={m}
//           side={side}
//           selected={sel?.kind === 'mon' && sel.side === side && sel.slot === slot}
//           targetable={targetable}
//           flash={flash[key]}
//           attack={attacking?.key === key ? attacking : null}
//           onClick={() => onClick(side, slot)}
//           onHover={(v) => onHover(v ? { ...v, slot } : null)}
//         />
//       ) : (
//         <div
//           className={clsx(
//             'absolute inset-y-0 left-1/2 aspect-[10/16] -translate-x-1/2 rounded-[0.5em] border-2 transition-colors',
//             !dropState && 'border-dashed border-white bg-white/45 shadow-[inset_0_0_12px_rgba(255,255,255,.6),0_2px_6px_rgba(0,0,0,.25)]',
//             dropState === 'ok' && 'border-yellow-300 bg-white/45',
//             dropState === 'over' && 'border-green-300 bg-green-300/35',
//           )}
//         />
//       )}

//       {m && dropState && (
//         <div
//           className={clsx(
//             'pointer-events-none absolute inset-0 z-20 rounded-[0.5em] border-2',
//             dropState === 'ok' && 'border-yellow-300',
//             dropState === 'over' && 'border-green-300 bg-green-300/25',
//           )}
//         />
//       )}
//       <Floats items={floats.filter((f) => f.key === key)} />
//     </div>
//   );
// }

// function InstanceInfo({ g, side, slot }) {
//   const m = g.players[side]?.monsters[slot];
//   if (!m) return null;
//   const st = statsOf(g, side, slot);
//   const d = CARDS[m.id];
//   const flags = [];
//   flags.push(slot === ACTIVE ? 'Active' : 'Bench');
//   flags.push(m.pos === 'atk'
//   ? 'Posisi Serang: membalas serangan'
//   : 'Posisi Bertahan: damage dikurangi DEF');
//   if (m.pos === 'def') flags.push('Defending');
//   if (m.shield) flags.push('Shield');
//   if (m.asleep) flags.push('Asleep');
//   if (m.frozen) flags.push('Frozen');
//   else if (m.stun > 0) flags.push('Will freeze');
//   if (m.burn > 0) flags.push(`Burning ${m.burnDmg}×${m.burn}`);
//   if (m.sick) flags.push('Just summoned');
//   if (m.acted) flags.push('Already acted');
//   flags.push(`Charge ${m.charge || 0}/3`);
//   if (m.venom > 0) flags.push(`Poison ${m.venom}`);
//   if (m.silence > 0) flags.push('Silenced');
//   (m.marks || []).filter((k) => k.turn === g.turn).forEach((k) => flags.push(`Mark ${k.el}`));
//   m.equips.forEach((r) => flags.push(`Relic: ${CARDS[r].name}`));
//   return (
//     <div className="space-y-1 rounded-md border border-white/25 bg-black/35 p-2 text-xs">
//       <div className="flex justify-between font-bold">
//         <span className={st.atk > d.atk ? 'text-green-300' : st.atk < d.atk ? 'text-red-300' : 'text-white'}>ATK {st.atk}</span>
//         <span className={st.def > d.def ? 'text-green-300' : st.def < d.def ? 'text-red-300' : 'text-white'}>DEF {st.def}</span>
//         <span className="text-white">HP {m.hp}/{m.maxHp}</span>
//       </div>
//       {m.energy?.length > 0 && (
//         <div className="flex flex-wrap items-center gap-1">
//           <span className="text-white/70">Energy:</span>
//           {m.energy.map((t, i) => <EnergyIcon key={i} type={t} size="sm" />)}
//         </div>
//       )}
//       {/* {flags.length > 0 && <p className="text-white/80">{flags.join(' · ')}</p>} */}
//     </div>
//   );
// }

// function Btn({ children, onClick, primary, danger, disabled, className, title }) {
//   return (
//     <button
//       disabled={disabled}
//       onClick={onClick}
//       title={title}
//       aria-label={title}
//       className={clsx('btn w-full !px-2 text-center text-[13px] leading-tight', primary && 'btn-primary', danger && 'btn-danger', className)}
//     >
//       {children}
//     </button>
//   );
// }

// // Scale the content so its width exactly matches the container
// function FitWidth({ children }) {
//   const boxRef = useRef(null);
//   const innerRef = useRef(null);
//   const [fit, setFit] = useState({ scale: 1, height: undefined });
//   useLayoutEffect(() => {
//     const box = boxRef.current;
//     const inner = innerRef.current;
//     const calc = () => {
//       if (!box.clientWidth || !inner.offsetWidth) return;
//       const scale = box.clientWidth / inner.offsetWidth;
//       setFit({ scale, height: inner.offsetHeight * scale });
//     };
//     calc();
//     const ro = new ResizeObserver(calc);
//     ro.observe(box);
//     ro.observe(inner);
//     return () => ro.disconnect();
//   }, []);
//   return (
//     <div ref={boxRef} className="w-full shrink-0 overflow-hidden" style={{ height: fit.height }}>
//       <div ref={innerRef} className="w-max origin-top-left" style={{ transform: `scale(${fit.scale})` }}>
//         {children}
//       </div>
//     </div>
//   );
// }

// // Opponent's hand (desktop): card backs only. It deliberately takes just a count; card contents are never rendered.
// function EnemyHand({ count, width }) {
//   const h = 'calc(var(--u, 12px) * 9.6)';
//   const w = 'calc(var(--u, 12px) * 6)'; // 10:16 sama dengan CardBackFace
//   const mid = (count - 1) / 2;
//   return (
//     <div
//       className="pointer-events-none absolute right-3 top-3 z-[5] hidden justify-end pl-1 pr-1 lg:flex"
//       style={{ width }}
//       role="img"
//       aria-label={`Opponent's hand: ${count} cards`}
//     >
//       {Array.from({ length: count }, (_, i) => (
//         <div
//           key={i}
//           className="relative min-w-0"
//           style={{ height: h, flex: i === count - 1 ? `0 0 ${w}` : `0 1 calc(${w} * 0.7)` }}
//         >
//           <div
//             className="absolute left-0 top-0 shadow-[-2px_2px_6px_rgba(0,0,0,.55)]"
//             style={{
//               width: w,
//               height: h,
//               fontSize: 'calc(var(--u, 12px) * 0.6)',
//               transform: `translateY(${-Math.min(Math.abs(i - mid), 4) * 1.2}%) rotate(${Math.max(-6, Math.min(6, (mid - i) * 1.5))}deg)`,
//             }}
//           >
//             <CardBackFace />
//           </div>
//         </div>
//       ))}
//     </div>
//   );
// }

// // Full card (same design as in hand) scaled to fit its container.
// // children = info layer that follows the card's size.
// function CardFit({ id, back, boon, hideStats, className, children }) {
//   const boxRef = useRef(null);
//   const innerRef = useRef(null);
//   const [fit, setFit] = useState({ scale: 0, w: 0, h: 0 });
//   useLayoutEffect(() => {
//     const box = boxRef.current;
//     const inner = innerRef.current;
//     const calc = () => {
//       const { offsetWidth: w, offsetHeight: h } = inner;
//       if (!w || !h) return;
//       const scale = Math.min(box.clientWidth / w, box.clientHeight / h);
//       setFit({ scale, w: w * scale, h: h * scale });
//     };
//     calc();
//     const ro = new ResizeObserver(calc);
//     ro.observe(box);
//     ro.observe(inner);
//     return () => ro.disconnect();
//   }, [id, back, boon]);
//   return (
//     <div ref={boxRef} className="pointer-events-none absolute inset-0 flex items-center justify-center">
//       <div className={clsx('relative shrink-0 rounded-[0.5em]', className)} style={{ width: fit.w, height: fit.h }}>
//         <div ref={innerRef} className="absolute left-0 top-0 w-max origin-top-left [&>*]:![transform:none] [&>*]:![translate:none]" style={{ transform: `scale(${fit.scale})` }}>
//           {boon
//             ? <BoonCardFace boon={boon} />
//             : back ? <CardBackFace id={id} /> : <Card id={id} dim={false} size="hand" hideStats={hideStats} />}
//         </div>
//         {children}
//       </div>
//     </div>
//   );
// }

// const STATUS_ICONS = {
//   def:    { Icon: Shield,     label: 'Defending',  bg: 'bg-blue-600' },
//   shield: { Icon: ShieldPlus, label: 'Shield',     bg: 'bg-cyan-500' },
//   burn:   { Icon: Flame,      label: 'Burning',    bg: 'bg-orange-500' },
//   frozen: { Icon: Snowflake,  label: 'Frozen',     bg: 'bg-sky-400' },
//   new:    { Icon: Hourglass,  label: 'Just summoned', bg: 'bg-slate-600' },
//   asleep: { Icon: Moon,       label: 'Asleep',     bg: 'bg-violet-500' },
// };

// // Monster on the board: same card face as in hand, plus numbers, status and attached energy
// function BoardCard({ inst, side, selected, targetable, flash, attack, onClick, onHover }) {
//   const badges = [
//     inst.pos === 'def' && 'def',
//     inst.shield && 'shield',
//     inst.burn > 0 && 'burn',
//     (inst.frozen || inst.stun > 0) && 'frozen',
//     inst.sick && 'new',
//     inst.asleep && 'asleep',
//   ].filter(Boolean);
//   return (
//     <motion.div
//       role="button"
//       tabIndex={0}
//       data-board-card
//       aria-label={CARDS[inst.id].name}
//       className="relative h-full w-full cursor-pointer"
//       animate={{ y: attack ? [0, side === 'player' ? -28 : 28, 0] : 0 }}
//       transition={{ duration: 0.4 }}
//       onClick={onClick}
//       onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onClick(); } }}
//       onMouseEnter={() => onHover({})}
//       onMouseLeave={() => onHover(null)}
//     >
//       <CardFit
//         id={inst.id}
//         hideStats
//         className={clsx(
//           'shadow-[0_4px_10px_rgba(0,0,0,.5)]',
//           selected && 'outline outline-[3px] outline-yellow-300',
//           targetable && 'animate-pulse outline outline-[3px] outline-red-500',
//           flash && `fx-${flash}`,
//         )}
//       >
//         {/* energy attached to the monster */}
//         {inst.energy?.length > 0 && (
//           <div className="absolute inset-x-0 bottom-[2%] flex flex-wrap justify-center gap-[0.15em] px-0.5">
//             {inst.energy.map((t, i) => <EnergyIcon key={i} type={t} />)}
//           </div>
//         )}
//       </CardFit>

//       {/* status icons: column on the card's left edge */}
//       {badges.length > 0 && (
//         <div className="absolute -left-[0.55em] top-[8%] z-10 flex flex-col gap-[0.25em]">
//           {badges.map((k) => {
//             const { Icon, label, bg } = STATUS_ICONS[k];
//             return (
//               <span
//                 key={k}
//                 title={label}
//                 aria-label={label}
//                 className={clsx('grid h-[1.7em] w-[1.7em] place-items-center rounded-full border border-white/80 text-white shadow-[0_1px_4px_rgba(0,0,0,.6)]', bg)}
//               >
//                 <Icon className="h-[62%] w-[62%]" strokeWidth={2.5} />
//               </span>
//             );
//           })}
//         </div>
//       )}
//     </motion.div>
//   );
// }

// // Piles at the board edge: Discard (tap to view) and Deck
// function Pile({ kind, side, count, topId, flash, onClick, disabled }) {
//   const label = { deck: 'Deck', discard: 'Discard' }[kind];
//   const back = kind !== 'discard';
//   const hasCard = !back && !!topId;
//   const empty = count === 0;
//   return (
//     <div
//       role="button"
//       tabIndex={disabled ? -1 : 0}
//       aria-disabled={disabled}
//       data-fx={`${side}:${kind}`}
//       onClick={disabled ? undefined : onClick}
//       onKeyDown={(e) => { if (!disabled && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); onClick(); } }}
//       aria-label={label}
//       title={label}
//       className={clsx(
//         TILE_SIZE,
//         'relative block shrink-0 overflow-hidden rounded-[0.5em] shadow-[0_3px_8px_rgba(0,0,0,.5)]',
//         'h-[calc(var(--u,12px)*10)] lg:h-[calc(var(--u,12px)*11.5)]',
//         !disabled && 'cursor-pointer',
//         flash && `fx-${flash}`,
//         hasCard && 'hover:brightness-110',
//         back && empty && 'border-2 border-slate-300 bg-white',
//         !back && !topId && 'empty-slot border-2 border-dashed border-white bg-white/45 shadow-[inset_0_0_12px_rgba(255,255,255,.6),0_2px_6px_rgba(0,0,0,.25)]',
//       )}
//       style={{ aspectRatio: '10 / 16' }}
//     >
//       {back && !empty && <CardFit back />}
//       {hasCard && <CardFit id={topId} />}
//       <span className="absolute bottom-0.5 right-0.5 z-10 rounded-full bg-black/75 px-1.5 text-[9px] font-extrabold tabular-nums text-white">{count}</span>
//     </div>
//   );
// }

// /* ------------------------------------------------------------------ */
// /*  Duel screen                                                       */
// /* ------------------------------------------------------------------ */
// // Board: Active (largest) + bench per side; piles sit at the left/right edge.
// // The hand sits beside the bench, so the full screen height goes to duel cards; leave side room for the hand.
// const boardUnit = (side) => `clamp(6px, min(calc((100dvh - 48px) / 53.5), calc((100vw - ${side ? 600 : 310}px) / ${BENCH.length * 9 + 40})), 26px)`;
// // HP: tinggi disisakan untuk 2 bar pemain, 2 strip, footer tombol kartu, dan safe-area.
// // Lebar: semua slot Bench (9em per slot) + celah harus muat di layar.
// const BOARD_UNIT_MOBILE = `clamp(6px, min(calc((100dvh - 300px - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px)) / 55), calc((100vw - 12px) / ${BENCH.length * 9 + 11})), 16px)`;
// const KO_FLY_MS = 1300;    // lama kartu terbang ke slot trofi
// const BOON_AFTER_MS = 500; // jeda setelah animasi selesai

// function useIsMobile() {
//   const query = '(max-width: 1023px)';
//   const [m, setM] = useState(() => typeof matchMedia !== 'undefined' && matchMedia(query).matches);
//   useEffect(() => {
//     const mq = matchMedia(query);
//     const on = () => setM(mq.matches);
//     on();
//     mq.addEventListener('change', on);
//     return () => mq.removeEventListener('change', on);
//   }, []);
//   return m;
// }

// export default function Duel({ config, onExit, onRematch }) {
//   const [g, setG] = useState(() =>
//     createGame({
//       playerDeck: config.deck,
//       enemyDeck: config.enemyDeck,
//       playerName: config.playerName,
//       enemyName: "Computer",
//       enemyAvatar: config.enemy.avatar,
//     }),
//   );
//   // Boon muncul setelah kartu yang mati selesai terbang ke slot trofi, lalu jeda 500 ms
//   const [boonShown, setBoonShown] = useState(null);
//   const fxBusyUntil = useRef(0);
//   useEffect(() => {
//     if (!g.boonOffer) { setBoonShown(null); return undefined; }
//     const waitFly = Math.max(0, fxBusyUntil.current - Date.now());
//     const t = setTimeout(() => setBoonShown(g.boonOffer), waitFly + BOON_AFTER_MS);
//     return () => clearTimeout(t);
//   }, [g.boonOffer?.seq]); // eslint-disable-line react-hooks/exhaustive-deps
//   const [intro, setIntro] = useState(null); // TEMPORARY
//   const [flyers, setFlyers] = useState([]);
//   const [trapDetail, setTrapDetail] = useState(null);
//   const [boonDetail, setBoonDetail] = useState(null);
//   const gRef = useRef(g);
//   const [detail, setDetail] = useState(() => startEntries(g));
//   const detailId = useRef(0);
//   const [sel, setSel] = useState(null);
//   const [mode, setMode] = useState(null);
//   const [hover, setHover] = useState(null);
//   const [floats, setFloats] = useState([]);
//   const [flash, setFlash] = useState({});
//   const [attacking, setAttacking] = useState(null);
//   const [banner, setBanner] = useState(null);
//   const [showLog, setShowLog] = useState(false);
//   const [confirmQuit, setConfirmQuit] = useState(false);
//   const [reward, setReward] = useState(null);
//   const doneRef = useRef(false);
//   const logRef = useRef(null);
//   const idRef = useRef(0);
//   const [cutIns, setCutIns] = useState([]);
//   const cutRef = useRef(0);
//   const isMobile = useIsMobile();
//   const rightRef = useRef(null);
//   const mainRef = useRef(null);
//   const [dock, setDock] = useState(null);
//   const dockRef = useRef(null);
//   const [dockW, setDockW] = useState(0);
//   const mobileRef = useRef(isMobile);
//   mobileRef.current = isMobile;
//   const [showHand, setShowHand] = useState(false);
//   const [graveOf, setGraveOf] = useState(null);
//   const [drag, setDrag] = useState(null); // hand card / energy currently being dragged
//   const [over, setOver] = useState(null); // slot highlighted while dragging
//   const [flip, setFlip] = useState(null); // animasi flip kartu / koin
//   // right sidebar (desktop): the choice is saved so it stays the same in the next duel
//   const [showSide, setShowSide] = useState(() => {
//     try { return localStorage.getItem('duel:sidePanel') === '1'; } catch { return false; }
//   });
//   useEffect(() => {
//     try { localStorage.setItem('duel:sidePanel', showSide ? '1' : '0'); } catch { /* ignore */ }
//   }, [showSide]);

//   // sheet kartu tangan ikut tertutup kalau layar membesar ke ukuran desktop
//   useEffect(() => { if (!isMobile) setShowHand(false); }, [isMobile]);

//   /* ---------- visual effects ---------- */
//   const pushCut = useCallback((item) => {
//     if (!item.cardId || mobileRef.current) return;
//     if (typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
//     const id = ++cutRef.current;
//     setCutIns((l) => [...l.slice(-1), { ...item, id }]);
//     setTimeout(() => setCutIns((l) => l.filter((x) => x.id !== id)), item.kind === 'big' ? 1300 : 850);
//   }, []);
//   const addFloat = useCallback((key, text, color) => {
//     const id = ++idRef.current;
//     setFloats((f) => [...f, { id, key, text, color }]);
//     setTimeout(() => setFloats((f) => f.filter((x) => x.id !== id)), 1250);
//   }, []);
//   const setFlashFor = useCallback((key, kind) => {
//     setFlash((f) => ({ ...f, [key]: kind }));
//     setTimeout(() => setFlash((f) => { const n = { ...f }; if (n[key] === kind) delete n[key]; return n; }), 500);
//   }, []);

//   const processFx = useCallback(
//   (list, prevState) => {
//     const runFx = makeFxRunner(() => gRef.current, prevState);
//     const monId = (side, slot) => gRef.current.players[side].monsters[slot]?.id ?? prevState?.players[side].monsters[slot]?.id;
//     let wait = 0;
//     let koEnd = 0; // ms dari sekarang sampai kartu terbang terakhir mendarat
//     list.forEach((e, i) => {
//       const delay = i * 150 + wait;
//       if (e.type === 'flip' || e.type === 'coins') wait += FLIP_MS;
//       if (e.type === 'ko') koEnd = Math.max(koEnd, delay + KO_FLY_MS);
//       setTimeout(() => {
//           try { runFx(e, i, list); } catch (err) { /* animations must never break the duel */ }
//           const key = e.slot != null ? `${e.side}:${e.slot}` : `${e.side}:lp`;
//           switch (e.type) {
//             case 'flip':
//             case 'coins': {
//               const id = ++idRef.current;
//               // damage sebelum flip: ATK penyerang, atau damage kartu sihirnya
//               let base = 0;
//               if (e.slot != null) {
//                 if (prevState?.players[e.side].monsters[e.slot]) base = statsOf(prevState, e.side, e.slot).atk;
//               } else {
//                 const cast = list.slice(0, i).reverse().find((x) => x.type === 'cast');
//                 base = Math.max(0, ...(CARDS[cast?.id]?.fx || []).filter((f) => f.op === 'dmg').map((f) => f.n));
//               }
//               setFlip({ ...e, id, base });
//               setTimeout(() => setFlip((f) => (f?.id === id ? null : f)), FLIP_MS - 50);
//               break;
//             }
//             case 'sleep': addFloat(key, 'Asleep', '#c4b5fd'); break;
//             case 'ko': {
//               const r = document.querySelector(`[data-fx="${e.side}:${e.slot}"]`)?.getBoundingClientRect();
//               addFloat(`${e.scorer}:lp`, '+1 Trofi', '#fde047');
//               if (!r) break;
//               const id = ++idRef.current;
//               setFlyers((l) => [...l, { id, cardId: e.id, scorer: e.scorer, index: e.index, from: r }]);
//               setTimeout(() => setFlyers((l) => l.filter((x) => x.id !== id)), 1300);
//               break;
//             }
//             case 'dmg':
//               addFloat(key, e.value > 0 ? `-${e.value}${e.mult > 1 ? ' ▲' : e.mult < 1 ? ' ▼' : ''}` : 'Block', e.mult > 1 ? '#fb923c' : '#f87171');
//               setFlashFor(key, 'dmg'); if (e.value > 0) sfx.hit(); else sfxx.defend(); break;
//             case 'heal': addFloat(key, `+${e.value}`, '#4ade80'); setFlashFor(key, 'heal'); sfx.heal(); break;
//             case 'lpdmg': addFloat(`${e.side}:lp`, `-${e.value}`, '#f87171'); setFlashFor(`${e.side}:lp`, 'dmg'); sfx.hit(); break;
//             case 'lpheal': addFloat(`${e.side}:lp`, `+${e.value}`, '#4ade80'); setFlashFor(`${e.side}:lp`, 'heal'); sfx.heal(); break;
//             case 'buff': addFloat(key, e.value ? `+${e.value}` : '▲', '#fde047'); setFlashFor(key, 'buff'); sfx.buff(); break;
//             case 'attach': addFloat(key, '+Energy', '#fde047'); setFlashFor(key, 'buff'); sfx.buff(); break;
//             case 'shield': addFloat(key, 'Absorbed', '#93c5fd'); sfxx.defend(); break;
//             case 'shieldup': addFloat(key, 'Shield', '#93c5fd'); sfxx.defend(); break;
//             case 'stun': addFloat(key, 'Frozen', '#7dd3fc'); break;
//             case 'burn': addFloat(key, 'Burning', '#fb923c'); break;
//             case 'summon': setFlashFor(key, 'summon'); sfxx.summon(CARDS[monId(e.side, e.slot)]?.element, CARDS[monId(e.side, e.slot)]?.rarity); pushCut({ kind: 'big', side: e.side, cardId: monId(e.side, e.slot), label: 'Summon!' }); break;
//             case 'destroy': addFloat(key, 'Destroyed', '#f87171'); sfx.destroy(); break;
//             case 'bounce': addFloat(key, 'Returned to hand', '#a5f3fc'); break;
//             case 'attack': setAttacking({ key: `${e.side}:${e.slot}`, id: Math.random() }); sfxx.attack(CARDS[monId(e.side, e.slot)]?.element); setTimeout(() => setAttacking(null), 500); pushCut({ kind: 'peek', side: e.side, cardId: monId(e.side, e.slot) }); break;
//             case 'skill': addFloat(key, e.name, '#c4b5fd'); sfxx.skill(CARDS[monId(e.side, e.slot)]?.element); pushCut({ kind: 'big', side: e.side, cardId: monId(e.side, e.slot), label: e.name }); break;
//             case 'cast': if (!e.hidden) { setBanner({ id: Math.random(), cardId: e.id, side: e.side }); sfxx.cast(CARDS[e.id]?.element, CARDS[e.id]?.rarity); pushCut({ kind: 'peek', side: e.side, cardId: e.id }); } break;
//             case 'trap': setBanner({ id: Math.random(), cardId: e.id, side: e.side, trap: true }); break;
//             case 'reaction': addFloat(key, e.name, '#f0abfc'); setFlashFor(key, 'buff'); sfx.buff(); break;
//             case 'evolve': addFloat(key, 'Evolve!', '#fde047'); setFlashFor(key, 'summon'); sfx.buff(); pushCut({ kind: 'big', side: e.side, cardId: e.to, label: 'Evolve!' }); break;
//             case 'swap': addFloat(`${e.side}:${e.a}`, '⇄', '#a5f3fc'); addFloat(`${e.side}:${e.b}`, '⇄', '#a5f3fc'); break;
//             case 'draw': setFlashFor(`${e.side}:deck`, 'buff'); if (e.side === 'player') sfx.draw(); break;
//             case 'turn': setBanner({ id: Math.random(), text: e.side === 'player' ? 'Your Turn' : "Opponent's Turn" }); sfx.turn(); break;
//             // Boon: nama boon melayang di bar LP sisi yang terkena (Blessing = emas, Curse = ungu)
//             case 'boon': addFloat(`${e.side}:lp`, e.name, e.kind === 'curse' ? '#f0abfc' : '#fde047'); setFlashFor(`${e.side}:lp`, 'buff'); sfx.buff(); break;
//             default: break;
//           }
//         }, delay);
//       });
//       if (koEnd) fxBusyUntil.current = Math.max(fxBusyUntil.current, Date.now() + koEnd);
//     },
//     [addFloat, setFlashFor, pushCut],
//   );

//   useEffect(() => {
//     if (!banner) return undefined;
//     const t = setTimeout(() => setBanner(null), banner.cardId ? 1400 : 1000);
//     return () => clearTimeout(t);
//   }, [banner]);

//   useEffect(() => {
//     const first = gRef.current.active;
//     setBanner({ id: 1, text: first === 'player' ? 'You go first!' : `${gRef.current.names.enemy} goes first` });
//   }, []);

//   /* ---------- actions ---------- */
//   const act = useCallback(
//     (a) => {
//       const prev = gRef.current;
//       const next = reduce(prev, a);
//       if (a.type === 'TOGGLE') sfxx.toggle(next.players[a.side]?.monsters[a.slot]?.pos);

//       gRef.current = next;
//       setG(next);
//       try {
//         const items = explainAction(prev, next, a).map((it) => ({ ...it, id: ++detailId.current }));
//         if (items.length) setDetail((d) => [...d, ...items].slice(-300));
//       } catch (err) {
//         /* explanations must never break the duel */
//       }
//       if (a.side === 'player') { setSel(null); setMode(null); }
//       processFx(next.fx, prev);
//     },
//     [processFx],
//   );

//   // Opponent AI (pauses while an Active replacement or a Boon choice is pending)
//   useEffect(() => {
//     if (g.winner || g.active !== 'enemy' || g.promote || g.boonOffer || intro || flip) return undefined;
//     const t = setTimeout(() => {
//       const a = chooseAction(gRef.current, 'enemy', config.difficulty);
//       act(a);
//     }, 900);
//     return () => clearTimeout(t);
//   }, [g, flip, act, config.difficulty]);

//   // AI picks its Active replacement, even when it is not its turn
//   useEffect(() => {
//     if (g.winner || g.promote !== 'enemy' || g.boonOffer || flip) return undefined;
//     const t = setTimeout(() => {
//       act(chooseAction(gRef.current, 'enemy', config.difficulty));
//     }, 700);
//     return () => clearTimeout(t);
//   }, [g.promote, g.winner, g.boonOffer, flip, act, config.difficulty]);

//   // final result
//   useEffect(() => {
//     if (g.winner && !doneRef.current) {
//       doneRef.current = true;
//       const won = g.winner === 'player';
//       setReward(useStore.getState().finishDuel(won, config.difficulty));
//       setTimeout(() => (won ? sfx.win() : sfx.lose()), 400);
//     }
//   }, [g.winner, config.difficulty]);

//   useEffect(() => {
//     if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
//   }, [g.log.length, showLog]);

//   /* ---------- derived state ---------- */
//   const me = g.players.player;
//   const myTurn = g.active === 'player' && !g.winner && !g.boonOffer;
//   const promoting = g.promote === 'player' && !g.winner && !g.boonOffer;

//   // Active pemain mati: masuk mode pilih pengganti dari Bench
//   useEffect(() => {
//     if (!promoting) return;
//     const valid = BENCH
//       .filter((s) => gRef.current.players.player.monsters[s])
//       .map((slot) => ({ side: 'player', slot }));
//     setSel(null);
//     setShowHand(false);
//     setMode({ kind: 'promote', valid });
//   }, [promoting]);

//   // tutup popup aksi saat klik di luar / tekan Escape
//   useEffect(() => {
//     if (!sel || promoting) return undefined;   // promote wajib pilih, jangan bisa ditutup
//     const onDown = (e) => {
//       if (e.target.closest('[data-action-popup]')) return;
//       if (e.target.closest('[data-card-uid]')) return;
//       if (e.target.closest('[data-board-card]')) return; // biar onTile yang urus
//       if (e.target.closest('[data-hand-open]')) return;  // tombol View cards (HP)
//       setSel(null);
//       setMode(null);
//     };
//     const onKey = (e) => { if (e.key === 'Escape') { setSel(null); setMode(null); } };
//     document.addEventListener('pointerdown', onDown, true);
//     document.addEventListener('keydown', onKey);
//     return () => {
//       document.removeEventListener('pointerdown', onDown, true);
//       document.removeEventListener('keydown', onKey);
//     };
//   }, [sel, promoting]);

//   const selInfo = useMemo(() => {
//     if (!sel) return null;
//     if (sel.kind === 'hand') {
//       const c = me.hand.find((x) => x.uid === sel.uid);
//       return c ? { kind: 'hand', card: c, cardId: c.id } : null;
//     }
//     if (sel.kind === 'mon') {
//       const m = g.players[sel.side].monsters[sel.slot];
//       return m ? { kind: 'mon', side: sel.side, slot: sel.slot, inst: m, cardId: m.id } : null;
//     }
//     return { kind: 'card', cardId: sel.cardId };
//   }, [sel, g, me.hand]);

//   useLayoutEffect(() => {
//     if (dockRef.current) setDockW(dockRef.current.offsetWidth);
//   }, [dock, selInfo, mode, me.hand.length]);

//   const stickLog = useCallback(() => {
//     const r = rightRef.current;
//     if (!r) return;
//     r.querySelectorAll('*').forEach((el) => {
//       if (el.scrollHeight > el.clientHeight + 1) el.scrollTop = el.scrollHeight;
//     });
//   }, []);
//   useEffect(() => {
//     stickLog();
//     const t = setTimeout(stickLog, 60);
//     return () => clearTimeout(t);
//   }, [detail.length, g.log.length, showSide, stickLog]);

//   useLayoutEffect(() => {
//     if (isMobile || !selInfo || !myTurn) { setDock(null); return undefined; }

//     const find = () => {
//       if (selInfo.kind === 'hand') return document.querySelector(`[data-hand-uid="${selInfo.card.uid}"]`);
//       if (selInfo.kind === 'mon' && selInfo.side === 'player') return document.querySelector(`[data-fx="player:${selInfo.slot}"]`);
//       return null;
//     };

//     const calc = () => {
//       const el = find();
//       if (!el) { setDock(null); return; }
//       const r = el.getBoundingClientRect();
//       setDock({ x: r.left + r.width / 2, y: r.top });
//     };

//     calc();
//     const raf = requestAnimationFrame(calc);
//     window.addEventListener('resize', calc);
//     return () => {
//       cancelAnimationFrame(raf);
//       window.removeEventListener('resize', calc);
//     };
//   }, [selInfo, myTurn, mode, isMobile, showSide, me.hand.length]); // eslint-disable-line react-hooks/exhaustive-deps
//   const shown = hover || selInfo;
//   const shownId = shown?.cardId ?? null;

//   const startTarget = (kind, need, extra) => {
//     sfx.click();
//     const valid = [];
//     if (kind === 'evolve') {
//       ALL_SLOTS.forEach((slot) => canEvolve(g, 'player', slot, extra.uid).ok && valid.push({ side: 'player', slot }));
//     } else if (kind === 'attack') {
//       attackTargets(g, 'player', extra.slot).forEach((t) => t !== 'direct' && valid.push({ side: 'enemy', slot: t }));
//     } else if (kind === 'retreat') {
//       BENCH.forEach((s) => canSwap(g, 'player', extra.slot, s).ok && valid.push({ side: 'player', slot: s }));
//     } else {
//       // 'attach' (attach energy) uses need 'allyMonster' -> all of our monsters are targets
//       const side = need === 'allyMonster' ? 'player' : 'enemy';
//       const fillEl = kind === 'play' ? CARDS[me.hand.find((c) => c.uid === extra.uid)?.id]?.energyFill : null;
//       g.players[side].monsters.forEach((m, slot) => m && (!fillEl || fillPlan(m, fillEl).length) && valid.push({ side, slot }));
//     }
//     setMode({ kind, need, valid, ...extra });
//   };

//   const onTile = (side, slot) => {
//     if (g.boonOffer) return; // pilih Boon dulu
//     if (mode && mode.valid.some((v) => v.side === side && v.slot === slot)) {
//       if (mode.kind === 'moveFrom') {
//         const valid = ALL_SLOTS.filter((s) => s !== slot && g.players.player.monsters[s]).map((s) => ({ side: 'player', slot: s }));
//         setMode({ kind: 'moveTo', slot: mode.slot, from: slot, valid });
//         return;
//       }
//       if (mode.kind === 'moveTo') {
//         act({ type: 'ABILITY', side: 'player', slot: mode.slot, from: mode.from, to: slot });
//         return;
//       }
//       if (mode.kind === 'evolve') act({ type: 'EVOLVE', side: 'player', uid: mode.uid, slot });
//       else if (mode.kind === 'play') act({ type: 'PLAY', side: 'player', uid: mode.uid, target: slot });
//       else if (mode.kind === 'skill') act({ type: 'SKILL', side: 'player', slot: mode.slot, target: slot });
//       else if (mode.kind === 'promote') act({ type: 'PROMOTE', side: 'player', slot });
//       else if (mode.kind === 'retreat') act({ type: 'SWAP', side: 'player', a: mode.slot, b: slot });
//       else if (mode.kind === 'attack') act({ type: 'ATTACK', side: 'player', slot: mode.slot, target: slot });
//       else if (mode.kind === 'attach') act({ type: 'ATTACH', side: 'player', slot });
//       return;
//     }
//     if (promoting) return; // must pick the Active replacement first
//     sfx.click();
//     setMode(null);
//     setSel({ kind: 'mon', side, slot });
//   };

//   const inspect = (v, isHover) => {
//     if (isHover || promoting) return;
//     setSel({ kind: 'card', cardId: v.cardId });
//     setMode(null);
//   };

//   const cancel = () => { if (!promoting) setMode(null); };
//   const clearSel = () => { setSel(null); if (!promoting) setMode(null); };

//   function attackReason(slot) {
//     if (slot !== ACTIVE) return 'Only the Active monster can attack';
//     if (g.turn <= 1) return 'No attacking on the first turn';
//     const m = me.monsters[slot];
//     if (m.pos === 'def') return 'Defending monsters cannot attack';
//     if (m.asleep) return 'This monster is asleep';
//     const why = whyCannotAct(g, 'player', slot);
//     if (why) return why;
//     if (!canPay(m.energy, skillCost(CARDS[m.id]))) return 'Not enough energy';
//     return '';
//   }

//   /* ---------- action buttons ---------- */
//   function renderActions() {
//     const actMon = me.monsters[ACTIVE];
//     const rc = actMon ? retreatCost(CARDS[actMon.id]) : [];
//     const canPayRetreat = !!actMon && canPay(actMon.energy, rc);
//     if (!selInfo && !mode) return null;
//     if (!myTurn && !promoting) return <p className="text-xs text-white/80">Waiting for your turn…</p>;
//     if (mode) {
//       return (
//         <div className="space-y-2">
//           <p className="rounded-md bg-red-600/40 p-2 text-center text-xs font-bold text-white">
//             {mode.kind === 'promote'
//               ? 'Pick a bench monster to become Active'
//               : mode.kind === 'attach'
//                 ? 'Pick a monster to attach energy to'
//                 : mode.valid.length ? 'Tap a red-highlighted target' : 'No targets'}
//           </p>
//           {!promoting && <Btn onClick={cancel}><X size={14} /> Cancel</Btn>}
//         </div>
//       );
//     }
//     if (selInfo.kind === 'hand') {
//       const d = CARDS[selInfo.cardId];
//       if (d.evolvesFrom) {
//         const checks = ALL_SLOTS.map((s) => canEvolve(g, 'player', s, selInfo.card.uid));
//         if (checks.some((c) => c.ok)) return <Btn primary onClick={() => startTarget('evolve', null, { uid: selInfo.card.uid })}>Evolve</Btn>;
//         const why = checks.find((c, i) => me.monsters[i]?.id === d.evolvesFrom)?.reason;
//         return <p className="text-xs font-bold text-yellow-300">{why || `Requires ${CARDS[d.evolvesFrom]?.name} on the field`}</p>;
//       }
//       const chk = canPlayCard(g, 'player', selInfo.card.uid);
//       if (!chk.ok) return <p className="text-xs font-bold text-yellow-300">{chk.reason}</p>;
//       if (d.type === 'monster') {
//         const activeFree = !me.monsters[ACTIVE];
//         const benchSlot = BENCH.find((s) => !me.monsters[s]);
//         const place = (slot) => act({ type: 'PLAY', side: 'player', uid: selInfo.card.uid, slot });
//         return (
//           <div className="grid grid-cols-2 gap-2">
//             <Btn primary disabled={!activeFree} onClick={() => place(ACTIVE)}>
//               Active
//             </Btn>
//             <Btn
//               primary={!activeFree}
//               disabled={chk.opening || benchSlot === undefined}
//               onClick={() => place(benchSlot)}
//             >
//               Bench
//             </Btn>
//           </div>
//         );
//       }
//       if (chk.need) return <Btn primary onClick={() => startTarget('play', chk.need, { uid: selInfo.card.uid })}>Choose target</Btn>;
//       const label = d.type === 'trap' ? 'Set trap' : d.type === 'field' ? 'Activate field' : 'Play';
//       return <Btn primary onClick={() => act({ type: 'PLAY', side: 'player', uid: selInfo.card.uid })}>{label}</Btn>;
//     }
//     if (selInfo.kind === 'mon' && selInfo.side === 'player') {
//       const { slot, inst } = selInfo;
//       const d = CARDS[inst.id];
//       const atkOk = canAttack(g, 'player', slot);
//       const sc = d.skill ? canSkill(g, 'player', slot) : null;
//       const targets = atkOk ? attackTargets(g, 'player', slot) : [];
//       const ult = d.ult ? canUltimateNow(g, 'player', slot) : null;
//       const icon = '!flex !min-w-0 flex-1 flex-col items-center justify-center gap-0.5 !px-0 !py-2';
//       // label kecil di bawah ikon, hanya tampil di HP (di desktop cukup ikon + tooltip)
//       const lbl = (t) => <span className="text-[9px] font-bold leading-none lg:hidden">{t}</span>;
//       const direct = targets[0] === 'direct';
//       const toAtk = inst.pos !== 'atk';
//       return (
//         <div className="space-y-1.5">
//           <div className="flex items-stretch gap-1">
//             <Btn
//               primary={atkOk}
//               disabled={!atkOk}
//               className={icon}
//               title={direct ? 'Direct attack' : 'Attack'}
//               onClick={() => {
//                 if (direct) act({ type: 'ATTACK', side: 'player', slot, target: 'direct' });
//                 else if (targets.length === 1) act({ type: 'ATTACK', side: 'player', slot, target: targets[0] });
//                 else startTarget('attack', 'enemyMonster', { slot });
//               }}
//             >
//               <Swords size={18} />{lbl(direct ? 'Direct' : 'Attack')}
//             </Btn>
//             {d.skill && (
//               <Btn
//                 disabled={!sc.ok}
//                 className={icon}
//                 title={`Skill: ${d.skill.name}`}
//                 onClick={() => (sc.need ? startTarget('skill', sc.need, { slot }) : act({ type: 'SKILL', side: 'player', slot }))}
//               >
//                 <Sparkles size={18} />{lbl('Skill')}
//               </Btn>
//             )}
//             {d.ult && (
//               <Btn
//                 primary={ult.ok}
//                 disabled={!ult.ok}
//                 className={icon}
//                 title={`Ultimate: ${d.ult.name}`}
//                 onClick={() => act({ type: 'ULTIMATE', side: 'player', slot })}
//               >
//                 <Zap size={18} />{lbl('Ultimate')}
//               </Btn>
//             )}
//             <Btn
//               disabled={inst.acted}
//               className={icon}
//               title={toAtk ? 'Switch to attack' : 'Switch to defense'}
//               onClick={() => act({ type: 'TOGGLE', side: 'player', slot })}
//             >
//               {toAtk ? <Sword size={18} /> : <Shield size={18} />}{lbl(toAtk ? 'Attack pos' : 'Defend')}
//             </Btn>
//             {slot === ACTIVE ? (
//               <Btn
//                 disabled={!canPayRetreat || !BENCH.some((s) => canSwap(g, 'player', ACTIVE, s).ok)}
//                 className={icon}
//                 title={`Retreat: swap with bench (${rc.length || 'free'} ★)`}
//                 onClick={() => startTarget('retreat', null, { slot })}
//               ><ArrowDown size={18} />{lbl('Retreat')}</Btn>
//             ) : (
//               <Btn
//                 disabled={!canPayRetreat || !canSwap(g, 'player', slot, ACTIVE).ok}
//                 className={icon}
//                 title={`Make Active (Active pays ${rc.length || 0} ★)`}
//                 onClick={() => act({ type: 'SWAP', side: 'player', a: slot, b: ACTIVE })}
//               ><ArrowUp size={18} />{lbl('Active')}</Btn>
//             )}
//           </div>
//           {abilityOf(inst) && (() => {
//             const key = abilityOf(inst);
//             const manual = key === 'moveEnergy' || key === 'sleep';
//             const chk = manual ? canUseAbility(g, 'player', slot) : null;
//             return (
//               <div className="space-y-1 text-[11px] text-white/80">
//                 {manual ? (
//                   <Btn
//                     primary={chk.ok}
//                     disabled={!chk.ok}
//                     title={ABILITIES[key].desc}
//                     onClick={() => {
//                       if (key === 'sleep') { act({ type: 'ABILITY', side: 'player', slot }); return; }
//                       sfx.click();
//                       const valid = ALL_SLOTS.filter((s) => me.monsters[s]?.energy?.length).map((s) => ({ side: 'player', slot: s }));
//                       setMode({ kind: 'moveFrom', slot, valid });
//                     }}
//                   >
//                     {ABILITIES[key].name}
//                   </Btn>
//                 ) : <p><b className="text-white">{ABILITIES[key].name}</b> (pasif)</p>}
//                 {chk && !chk.ok && <p>{chk.reason}</p>}
//               </div>
//             );
//           })()}
//           {d.skill && (
//             <div className="flex items-center gap-1 text-[11px] text-white/80">
//               Skill cost: <EnergyCost cost={skillCost(d)} size="sm" />
//             </div>
//           )}
//           <div className="flex items-center gap-1 text-[11px] text-white/80">
//             Retreat cost: {rc.length ? <EnergyCost cost={rc} size="sm" /> : 'Free'}
//           </div>
//           {!canPayRetreat && actMon && <p className="text-[11px] text-white/80">Retreat: not enough energy</p>}
//           {!atkOk && <p className="text-[11px] text-white/80">Attack: {attackReason(slot)}</p>}
//           {d.skill && !sc.ok && <p className="text-[11px] text-white/80">Skill: {sc.reason}</p>}
//           {d.ult && !ult.ok && <p className="text-[11px] text-white/80">Ultimate: {ult.reason}</p>}
//         </div>
//       );
//     }
//     return null;
//   }

//   // the dock only appears when there is an action that can be pressed
//   const hasActions = (() => {
//     if (!selInfo || !myTurn) return false;
//     if (mode) return true; // target-picking mode still shows (it has a Cancel button)
//     if (selInfo.kind === 'hand') {
//       const d = CARDS[selInfo.cardId];
//       return d.evolvesFrom
//         ? ALL_SLOTS.some((s) => canEvolve(g, 'player', s, selInfo.card.uid).ok)
//         : canPlayCard(g, 'player', selInfo.card.uid).ok;
//     }
//     return selInfo.kind === 'mon' && selInfo.side === 'player';
//   })();

//   const usable = (c) => (CARDS[c.id].evolvesFrom
//     ? ALL_SLOTS.some((i) => canEvolve(g, 'player', i, c.uid).ok)
//     : canPlayCard(g, 'player', c.uid).ok);
//   const playable = myTurn ? me.hand.filter(usable).length : 0;
//   const lines = shownId ? (CARDS[shownId].energyFill ? [{ k: 'Effect', text: CARDS[shownId].desc }] : describeCard(CARDS[shownId])) : [];

//   const statusText = g.boonOffer
//     ? 'Choose a Boon: Blessing or Curse'
//     : promoting
//       ? 'Pick a bench monster to become Active'
//       : mode?.kind === 'attach'
//         ? 'Pick a monster to attach energy to'
//         : mode
//           ? 'Pick a target…'
//           : myTurn && needsOpening(g, 'player')
//             ? (playable ? 'Place 1 monster in the Active spot (free)' : 'No monster can be placed. Press End Turn')
//             : (() => { const l = [...detail].reverse().find((x) => x.kind !== 'giliran'); return l ? l.text : ''; })();

//   // Drag & drop onto slots (desktop). Monster -> empty slot (Active/Bench),
//   // evolution card -> its base monster, targeted card -> target monster, energy -> our monster.
//   const dropOk = (side, slot) => {
//     if (!drag || !myTurn || promoting) return false;
//     const m = g.players[side].monsters[slot];
//     if (drag.energy) return side === 'player' && !!m && canAttachEnergy(g, 'player', slot).ok;
//     const d = CARDS[drag.cardId];
//     if (d.evolvesFrom) return side === 'player' && !!m && canEvolve(g, 'player', slot, drag.uid).ok;
//     const chk = canPlayCard(g, 'player', drag.uid);
//     if (!chk.ok) return false;
//     if (d.type === 'field') return false;
//     if (d.type === 'monster') return side === 'player' && !m && (!chk.opening || slot === ACTIVE);
//     // Trap / Spell tanpa target: boleh dijatuhkan ke slot mana pun di sisimu
//     return !!m && side === (chk.need === 'allyMonster' ? 'player' : 'enemy')
//     && (!d.energyFill || fillPlan(m, d.energyFill).length > 0);
//   };

//   const endDrag = () => { setDrag(null); setOver(null); };
//   const dropCard = (side, slot) => {
//     if (!dropOk(side, slot)) { endDrag(); return; }
//     if (drag.energy) { endDrag(); act({ type: 'ATTACH', side: 'player', slot }); return; }
//     const d = CARDS[drag.cardId];
//     const uid = drag.uid;
//     endDrag();
//     if (d.evolvesFrom) act({ type: 'EVOLVE', side: 'player', uid, slot });
//     else if (d.type === 'monster') act({ type: 'PLAY', side: 'player', uid, pos: 'atk', slot });
//     else act({ type: 'PLAY', side: 'player', uid, target: slot });
//   };

//   // kartu Field yang sedang di-drag boleh dijatuhkan ke badge Field pemain
//   const fieldDropOk = !!drag && !drag.energy && myTurn && !promoting
//     && CARDS[drag.cardId]?.type === 'field'
//     && canPlayCard(g, 'player', drag.uid).ok;

//   const dropField = () => {
//     if (!fieldDropOk) { endDrag(); return; }
//     const uid = drag.uid;
//     endDrag();
//     act({ type: 'PLAY', side: 'player', uid });
//   };

//   // TCG Live-style layout. Opponent (top): bench, then active. You (bottom): active, then bench.
//   // Discard and Deck sit at the board edge (left for the opponent, right for you).
//   const renderSide = (side) => {
//     const p = g.players[side];
//     const mine = side === 'player';
//     const slotEl = (s) => (
//       <Slot
//         key={s} g={g} side={side} slot={s} sel={sel} mode={mode} floats={floats} flash={flash} attacking={attacking} onClick={onTile}
//         dropState={drag && dropOk(side, s) ? (over === `${side}:${s}` ? 'over' : 'ok') : null}
//         onDragOver={(e) => {
//           if (!dropOk(side, s)) return;
//           e.preventDefault();
//           e.dataTransfer.dropEffect = 'move';
//           if (over !== `${side}:${s}`) setOver(`${side}:${s}`);
//         }}
//         onDragLeave={() => setOver((o) => (o === `${side}:${s}` ? null : o))}
//         onDrop={(e) => { e.preventDefault(); dropCard(side, s); }}
//         onHover={(v) => setHover(v ? { ...v, cardId: g.players[side].monsters[s]?.id, side, slot: s } : null)}
//       />
//     );

//     const piles = (
//       <div
//         className={clsx(
//           'absolute z-[3] flex gap-1 lg:gap-2',
//           mine
//             ? 'right-0 top-[calc(var(--u,12px)*7.56)] -translate-y-1/2 flex-row lg:top-1/2'
//             : 'left-0 bottom-[calc(var(--u,12px)*7.56)] translate-y-1/2 flex-row-reverse lg:bottom-auto lg:top-1/2 lg:-translate-y-1/2',
//         )}
//       >
//         <Pile kind="discard" side={side} count={p.grave.length} topId={p.grave[p.grave.length - 1]?.id} onClick={() => setGraveOf(side)} />
//         <Pile kind="deck" side={side} count={p.deck.length} flash={flash[`${side}:deck`]} disabled />
//       </div>
//     );

//     const active = (
//       <div className="relative flex justify-center">
//         {slotEl(ACTIVE)}
//         <BoonColumn g={g} side={side} onDetail={setBoonDetail} />
//       </div>
//     );
//     // bench slightly fanned (opponent mirrored); spacing stays fixed
//     const bench = (
//       <div className="flex justify-center gap-1.5 sm:gap-2">
//         {BENCH.map((s, i) => {
//           const tilt = Math.max(-3, Math.min(3, (i - (BENCH.length - 1) / 2) * 3));
//           return <div key={s} style={{ transform: `rotate(${mine ? tilt : -tilt}deg)` }}>{slotEl(s)}</div>;
//         })}
//       </div>
//     );
//     return (
//       <div className="relative flex w-full flex-1 flex-col justify-between gap-1.5">
//         {piles}
//         {mine ? <>{active}{bench}</> : <>{bench}{active}</>}
//       </div>
//     );
//   };

//   // width of the empty space beside the bench (used by your hand and the opponent's hand)
//   const sideWidth = `calc(50% - var(--u, 12px) * ${BENCH.length * 4.5} - 64px)`;

//   /* ---------- view ---------- */
//   return (
//     <div className="no-select duel-root relative flex h-[100dvh] w-full overflow-hidden overscroll-none">
//       {/* left panel (desktop): card details & actions */}
//       <aside className="relative z-[2] hidden w-64 shrink-0 flex-col border-r-2 border-cyan-400/50 bg-[#0a1c4a]/90 lg:flex xl:w-72">
//         <div className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-x-hidden overflow-y-scroll p-3 [scrollbar-gutter:stable]">
//           <div className="shrink-0 space-y-1.5">
//             <span className={clsx('tcg-hex-tag text-xs', g.active === 'player' ? 'is-me' : 'is-foe')}>
//               Turn {g.turn} · {g.active === 'player' ? 'You' : 'Opponent'}
//             </span>
//             <div className={clsx('rounded bg-black/55 px-2 py-1.5 text-xs leading-snug', mode ? 'font-bold text-yellow-200' : 'text-white')}>
//               {statusText || '—'}
//             </div>
//           </div>

//           {shownId ? (
//             <>
//               <FitWidth>
//                 <div className="pointer-events-none">
//                   <Card id={shownId} size="lg" className="!text-[21px] xl:!text-[24px]" />
//                 </div>
//               </FitWidth>

//               {shown?.side != null && shown.slot != null && <InstanceInfo g={g} side={shown.side} slot={shown.slot} />}

//               {lines.filter((l) => !l.skill).length > 0 && (
//                 <div className="space-y-1.5 rounded-md border border-white/25 bg-black/35 p-2.5 text-xs leading-snug">
//                   {lines.filter((l) => !l.skill).map((l, i) => (
//                     <p key={i}><b className="text-yellow-200">{l.k}:</b> <span className="text-white/90">{l.text}</span></p>
//                   ))}
//                 </div>
//               )}
//               {CARDS[shownId].ability === 'flip' && <AbilityBadge ability="flip" />}
//             </>
//           ) : (
//             <p className="rounded-md border border-dashed border-white/30 p-4 text-center text-xs text-white/70">
//               Hover or tap a card to see its details and actions.
//             </p>
//           )}
//         </div>
//       </aside>

//       {/* board */}
//       <main
//         ref={mainRef}
//         className="duel-main relative flex min-h-0 min-w-0 flex-1 flex-col gap-0 overflow-hidden pb-[max(0.25rem,env(safe-area-inset-bottom))]"
//         style={{ '--u': isMobile ? BOARD_UNIT_MOBILE : boardUnit(showSide) }}
//       >
//         {/* latar miring: hanya dekorasi, tidak membungkus isi */}
//         <div className="duel-stage" aria-hidden><HexField /></div>
//         {/* ===== opponent zone (red) ===== */}
//         <div className="duel-zone is-foe flex-1 min-h-0 !items-stretch !justify-end gap-1 px-2 pb-2 pt-[max(0.5rem,env(safe-area-inset-top))] sm:px-4">
//           <PlayerBar g={g} side="enemy" flyers={flyers} floats={floats.filter((f) => f.key === 'enemy:lp')} flash={flash['enemy:lp']} active={g.active === 'enemy' && !g.winner} />
//           <Strip g={g} side="enemy" onInspect={inspect} />
//           {renderSide('enemy')}
//           <EnemyHand count={g.players.enemy.hand.length} width={sideWidth} />
//           <EnergyZone g={g} side="enemy" active={g.active === 'enemy'} />
//         </div>

//         {/* ===== controls floating on the line between the two zones (takes no space) ===== */}
//         <div className="relative z-20 h-0">
//           <div className="pointer-events-none absolute inset-x-2 top-0 flex -translate-y-1/2 items-center justify-between gap-2 sm:inset-x-4 lg:justify-end">
//             <span className={clsx('tcg-hex-tag shrink-0 text-[11px] lg:hidden', g.active === 'player' ? 'is-me' : 'is-foe')}>
//               Turn {g.turn} · {g.active === 'player' ? 'You' : 'Opponent'}
//             </span>
//             <div className="pointer-events-auto flex items-center gap-0.5 rounded-full border border-white/25 bg-[#0a1c4a]/75 p-1 shadow-[0_8px_24px_rgba(0,0,0,.45)] backdrop-blur-md lg:gap-1 lg:p-1.5">
//               <button
//                 className="grid h-8 w-8 place-items-center rounded-full text-white/85 transition hover:bg-white/15 active:scale-95 lg:hidden"
//                 onClick={() => setShowLog(true)}
//                 aria-label="Log"
//                 title="Duel log"
//               >
//                 <ScrollText size={15} />
//               </button>
//               <button
//                 className={clsx('hidden h-9 w-9 place-items-center rounded-full transition hover:bg-white/15 active:scale-95 lg:grid', showSide ? 'bg-white/15 text-white' : 'text-white/85')}
//                 onClick={() => { sfx.click(); setShowSide((v) => !v); }}
//                 title={showSide ? 'Hide duel log' : 'Show duel log'}
//                 aria-label={showSide ? 'Hide duel log' : 'Show duel log'}
//                 aria-pressed={showSide}
//               >
//                 {showSide ? <PanelRightClose size={16} /> : <PanelRightOpen size={16} />}
//               </button>
//               <button
//                 className="grid h-8 w-8 place-items-center rounded-full text-red-200 transition hover:bg-red-500/30 active:scale-95 lg:h-9 lg:w-9"
//                 onClick={() => setConfirmQuit(true)}
//                 aria-label="Concede"
//                 title="Concede"
//               >
//                 <Flag size={15} />
//               </button>
//               <span className="mx-0.5 h-5 w-px bg-white/20 lg:h-6" aria-hidden />
//               <button
//                 className={clsx(
//                   'h-8 rounded-full px-3 text-xs font-extrabold uppercase tracking-wide transition active:scale-95 disabled:cursor-not-allowed lg:h-10 lg:px-5 lg:text-sm',
//                   myTurn && !mode && !g.promote
//                     ? 'bg-gradient-to-b from-yellow-200 to-yellow-400 text-slate-900 shadow-[0_0_18px_rgba(250,204,21,.6)] hover:brightness-110'
//                     : 'bg-white/10 text-white/40',
//                 )}
//                 disabled={!myTurn || !!g.promote}
//                 onClick={() => { sfx.click(); act({ type: 'END_TURN', side: 'player' }); }}
//               >
//                 End Turn
//               </button>
//             </div>
//           </div>
//         </div>

//         {/* ===== your zone (blue) ===== */}
//         <div className="duel-zone is-me flex-1 !items-stretch !justify-start gap-1 px-2 pt-2 sm:px-4 min-h-0 lg:pb-1">
//           {renderSide('player')}
//           <Strip
//             g={g}
//             side="player"
//             onInspect={inspect}
//             onTrapDetail={setTrapDetail}
//             dropState={fieldDropOk ? (over === 'field' ? 'over' : 'ok') : null}
//             onDragOver={(e) => {
//               if (!fieldDropOk) return;
//               e.preventDefault();
//               e.dataTransfer.dropEffect = 'move';
//               if (over !== 'field') setOver('field');
//             }}
//             onDragLeave={() => setOver((o) => (o === 'field' ? null : o))}
//             onDrop={(e) => { e.preventDefault(); dropField(); }}
//           />

//           <div className="flex items-center gap-2 lg:contents">
//             <PlayerBar
//               g={g}
//               side="player"
//               flyers={flyers}
//               floats={floats.filter((f) => f.key === 'player:lp')}
//               flash={flash['player:lp']}
//               active={myTurn}
//             />

//             <EnergyZone
//               g={g}
//               side="player"
//               active={myTurn}
//               armed={mode?.kind === 'attach'}
//               onPick={() => {
//                 if (mode?.kind === 'attach') { cancel(); return; }
//                 if (!canAttachEnergy(g, 'player', null).ok) return;
//                 setSel(null);
//                 startTarget('attach', 'allyMonster', {});
//               }}
//               onDragStart={() => { setSel(null); setMode(null); setDrag({ energy: true }); }}
//               onDragEnd={endDrag}
//             />
//           </div>

//           {/* hand (desktop): to the left of the bench, overlapping. Tidak dirender di HP. */}
//           {!isMobile && (
//             <HandFan
//               width={sideWidth}
//               cards={me.hand}
//               selectedUid={sel?.kind === 'hand' ? sel.uid : null}
//               canUse={(c) => myTurn && usable(c)}
//               canDrag={!promoting && !g.boonOffer}
//               onHover={setHover}
//               onDragStart={(c) => { setSel(null); setMode(null); setDrag({ uid: c.uid, cardId: c.id }); }}
//               onDragEnd={endDrag}
//               onSelect={(c, on) => {
//                 if (promoting || g.boonOffer) return;
//                 sfx.click(); setMode(null); setSel(on ? null : { kind: 'hand', uid: c.uid });
//               }}
//             />
//           )}
//         </div>

//         {/* hand (mobile): footer tinggi tetap di luar zona, supaya tidak pernah terpotong */}
//         <div className="relative z-30 shrink-0 px-2 pb-1 pt-1.5 lg:hidden">
//           <button
//             data-hand-open
//             className="btn w-full !py-3 text-sm"
//             onClick={() => { sfx.click(); setShowHand(true); }}
//           >
//             <Hand size={16} /> View cards
//             <span className="rounded-full bg-black/35 px-2 py-0.5 text-xs tabular-nums">{me.hand.length}</span>
//             {playable > 0 && (
//               <span className="rounded-full bg-green-400/30 px-2 py-0.5 text-[11px] font-bold text-green-100">{playable} playable</span>
//             )}
//           </button>
//         </div>

//         {/* teks giliran: di tengah area duel saja, sidebar tidak dihitung */}
//         <AnimatePresence>
//           {banner && !banner.cardId && (
//             // lapisan gelap hanya memudar; yang membesar cuma teksnya
//             <motion.div
//               key={banner.id}
//               className="pointer-events-none absolute inset-0 z-50 flex items-center justify-center bg-black/60"
//               initial={{ opacity: 0 }}
//               animate={{ opacity: 1 }}
//               exit={{ opacity: 0 }}
//               transition={{ duration: 0.25 }}
//             >
//               <motion.div
//                 className="max-w-full px-4 py-4 text-center text-3xl font-black uppercase tracking-wider text-white sm:text-5xl"
//                 style={{ WebkitTextStroke: '4px #0b2160', paintOrder: 'stroke fill', textShadow: '0 5px 0 #0b2160, 0 10px 18px rgba(0,0,0,.6)' }}
//                 initial={{ scale: 0.7 }}
//                 animate={{ scale: 1 }}
//                 exit={{ scale: 1.1 }}
//                 transition={{ duration: 0.25 }}
//               >
//                 {banner.text}
//               </motion.div>
//             </motion.div>
//           )}
//         </AnimatePresence>

//         {/* flip kartu / koin: di tengah area duel */}
//         <FlipCard item={flip} mult={FLIP_MULT[flip?.color]} />
//       </main>

//       {/* right panel (desktop): details & duel log */}
//       <aside ref={rightRef} onClickCapture={() => requestAnimationFrame(stickLog)} className={clsx('relative z-[2] hidden w-64 shrink-0 flex-col overflow-hidden border-l-2 border-cyan-400/50 bg-[#0a1c4a]/90 p-3 xl:w-72 [&_*]:!overflow-y-hidden [&_*]:![scrollbar-width:none] [&_*::-webkit-scrollbar]:hidden', showSide && 'lg:flex')}>
//         <DuelLog g={g} detail={detail} className="flex-1" />
//       </aside>

//       {/* mobile sheet */}
//       <AnimatePresence>
//         {selInfo && !mode && (
//           <motion.div
//             data-action-popup
//             initial={{ y: 200, opacity: 0 }}
//             animate={{ y: 0, opacity: 1 }}
//             exit={{ y: 200, opacity: 0 }}
//             className="panel fixed inset-x-0 bottom-0 z-30 !rounded-b-none p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden"
//           >
//             <button className="btn btn-sm absolute right-2 top-2 !p-1.5" onClick={clearSel} aria-label="Close"><X size={14} /></button>
//             <div className="flex gap-3">
//               <div className="shrink-0"><Card id={selInfo.cardId} size="md" /></div>
//               <div className="min-w-0 flex-1 space-y-2">
//                 <div>
//                   <p className="pr-8 text-sm font-extrabold leading-tight tracking-tight">{CARDS[selInfo.cardId].name}</p>
//                   <p className="text-[11px] text-white/75">{TYPE_NAMES[CARDS[selInfo.cardId].type]} · {ELEMENTS[CARDS[selInfo.cardId].element].name}</p>
//                 </div>
//                 {selInfo.kind === 'mon' && <InstanceInfo g={g} side={selInfo.side} slot={selInfo.slot} />}
//                 <div className="max-h-24 space-y-0.5 overflow-y-auto text-[11px] leading-snug">
//                   {describeCard(CARDS[selInfo.cardId]).map((l, i) => (
//                     <p key={i}><b className={l.skill ? 'text-violet-300' : 'text-yellow-200'}>{l.k}:</b> {l.text}</p>
//                   ))}
//                   {CARDS[selInfo.cardId].kw?.map((k) => (
//                     <p key={k}><b className="text-white">{KEYWORDS[k]?.name ?? k}:</b> {KEYWORDS[k]?.desc}</p>
//                   ))}
//                 </div>
//               </div>
//             </div>
//             <div className="mt-3">{renderActions()}</div>
//           </motion.div>
//         )}
//         {mode && (
//           <motion.div
//             data-action-popup
//             initial={{ y: 80, opacity: 0 }}
//             animate={{ y: 0, opacity: 1 }}
//             exit={{ y: 80, opacity: 0 }}
//             className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-3 border-t-2 border-red-300 bg-red-800/95 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden"
//           >
//             <p className="flex-1 text-sm font-bold text-white">
//               {mode.kind === 'promote'
//                 ? 'Pick a bench monster to become Active'
//                 : mode.kind === 'attach'
//                   ? 'Tap a monster to attach energy'
//                   : 'Tap a red-highlighted target'}
//             </p>
//             {!promoting && <button className="btn btn-sm" onClick={cancel}>Cancel</button>}
//           </motion.div>
//         )}
//       </AnimatePresence>

//       {/* floating action dock (desktop): sits above the selected card/monster */}
//       <AnimatePresence>
//         {dock && selInfo && hasActions && (() => {
//           const half = (dockW || 160) / 2 + 8;
//           const left = Math.min(Math.max(dock.x, half), window.innerWidth - half);
//           return (
//             <div
//               className="pointer-events-none fixed z-[33] hidden lg:block"
//               style={{ left, top: dock.y - (selInfo.kind === 'hand' ? 32 : 10), transform: 'translate(-50%, -100%)' }}
//             >
//               <motion.div
//                 key={selInfo.kind === 'hand' ? `h${selInfo.card.uid}` : `m${selInfo.slot}`}
//                 initial={{ opacity: 0, y: 8 }}
//                 animate={{ opacity: 1, y: 0 }}
//                 transition={{ duration: 0.15 }}
//               >
//                 <div
//                   data-action-popup
//                   ref={dockRef}
//                   className={clsx('pointer-events-auto relative w-max max-w-[22rem] rounded-xl border border-yellow-200/60 bg-[#0a1c4a]/95 p-1.5 shadow-2xl backdrop-blur [&_.btn]:!min-w-[2.5rem]', selInfo.kind !== 'hand' && 'top-36')}
//                 >
//                   {renderActions()}
//                 </div>
//               </motion.div>
//             </div>
//           );
//         })()}
//       </AnimatePresence>

//       {/* hand list (mobile) */}
//       <AnimatePresence>
//         {isMobile && showHand && !g.winner && (
//           <motion.div
//             key="hand-bg"
//             className="fixed inset-0 z-[34] bg-black/60 lg:hidden"
//             initial={{ opacity: 0 }}
//             animate={{ opacity: 1 }}
//             exit={{ opacity: 0 }}
//             onClick={() => setShowHand(false)}
//           />
//         )}
//         {isMobile && showHand && !g.winner && (
//           <motion.div
//             key="hand-sheet"
//             className="panel fixed inset-x-0 bottom-0 z-[35] flex max-h-[78dvh] flex-col !rounded-b-none pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden"
//             initial={{ y: '100%' }}
//             animate={{ y: 0 }}
//             exit={{ y: '100%' }}
//             transition={{ type: 'spring', damping: 30, stiffness: 300 }}
//           >
//             <div className="mx-auto mt-2 h-1 w-10 shrink-0 rounded-full bg-white/40" />
//             <div className="flex shrink-0 items-center justify-between px-4 py-2">
//               <div>
//                 <p className="text-sm font-extrabold">Hand <span className="font-normal text-white/70">· {me.hand.length} cards</span></p>
//                 <p className="text-[11px] text-white/70">Tap a card to see its actions</p>
//               </div>
//               <button className="btn btn-sm !p-1.5" onClick={() => setShowHand(false)} aria-label="Close"><X size={14} /></button>
//             </div>
//             <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-2">
//               <div className="grid grid-cols-2 justify-center gap-2.5 pt-1 min-[480px]:grid-cols-3">
//                 {me.hand.map((c) => {
//                   const ok = myTurn && usable(c);
//                   const on = sel?.kind === 'hand' && sel.uid === c.uid;
//                   return (
//                     <Card
//                       key={c.uid}
//                       id={c.id}
//                       size="md"
//                       selected={on}
//                       dim={!ok}
//                       onClick={() => { sfx.click(); setMode(null); setSel({ kind: 'hand', uid: c.uid }); setShowHand(false); }}
//                     />
//                   );
//                 })}
//                 {me.hand.length === 0 && <p className="col-span-full px-6 py-10 text-center text-sm text-white/80">Your hand is empty</p>}
//               </div>
//             </div>
//           </motion.div>
//         )}
//       </AnimatePresence>

//       {/* mobile log */}
//       <AnimatePresence>
//         {showLog && (
//           <motion.div className="fixed inset-0 z-40 flex items-end bg-black/60 lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShowLog(false)}>
//             <div className="panel flex h-[62dvh] w-full flex-col !rounded-b-none p-3 text-xs" onClick={(e) => e.stopPropagation()}>
//               <div className="mb-2 flex shrink-0 items-center justify-between font-extrabold"><span>Duel history</span><button onClick={() => setShowLog(false)} aria-label="Close"><X size={16} /></button></div>
//               <DuelLog g={g} detail={detail} className="flex-1" />
//             </div>
//           </motion.div>
//         )}
//       </AnimatePresence>

//       {/* characters sliding in from the screen edge */}
//       <CutIns items={cutIns} />
//       {flyers.map((f) => <Flyer key={f.id} f={f} />)}

//       <AnimatePresence>
//         {intro && (
//           <IntroFlip
//             key="intro"
//             color={intro.color}
//             firstText={intro.firstText}
//             onClose={() => {
//               setBanner({ id: 1, text: intro.bannerText });
//               setIntro(null);
//             }}
//           />
//         )}
//       </AnimatePresence>

//       <CardDetailModal id={trapDetail} onClose={() => setTrapDetail(null)} />
//       {boonDetail && (
//         <div className="fixed inset-0 z-[57] flex items-center justify-center bg-black/70 p-4" onClick={() => setBoonDetail(null)}>
//           <BoonCardFace boon={BOONS[boonDetail]} fontSize={24} />
//         </div>
//       )}

//       {/* banner */}
//       <AnimatePresence>
//         {banner?.cardId && (
//           <motion.div
//             key={banner.id}
//             className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center"
//             initial={{ opacity: 0, scale: 0.7 }}
//             animate={{ opacity: 1, scale: 1 }}
//             exit={{ opacity: 0, scale: 1.1 }}
//             transition={{ duration: 0.25 }}
//           >
//             {banner.cardId && isMobile ? (
//               <div className="panel flex max-w-[92vw] items-center gap-2 !rounded-full px-4 py-2 text-xs">
//                 <span className="shrink-0 text-base leading-none">{CARDS[banner.cardId]?.icon}</span>
//                 <span className="shrink-0 text-white/85">
//                   {banner.trap ? 'Trap triggered' : banner.side === 'player' ? 'You played' : `${g.names.enemy} played`}
//                 </span>
//                 <b className="truncate text-white">{CARDS[banner.cardId]?.name}</b>
//               </div>
//             ) : (
//               <div className="flex flex-col items-center gap-2">
//                 <span className={clsx('tcg-hex-tag text-xs', banner.side === 'player' ? 'is-me' : 'is-foe')}>
//                   {banner.trap ? 'Trap triggered · ' : banner.side === 'player' ? 'You played' : `${g.names.enemy} played`}
//                 </span>
//                 <Card id={banner.cardId} size="lg" glow />
//               </div>
//             )}
//           </motion.div>
//         )}
//       </AnimatePresence>

//       {/* discard pile contents */}
//       <AnimatePresence>
//         {graveOf && (
//           <motion.div className="fixed inset-0 z-[45] flex items-center justify-center bg-black/60 p-3" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setGraveOf(null)}>
//             <div className="panel flex max-h-[80dvh] w-full max-w-2xl flex-col p-3" onClick={(e) => e.stopPropagation()}>
//               <div className="mb-2 flex shrink-0 items-center justify-between text-sm font-extrabold">
//                 <span>{graveOf === 'player' ? 'Your discard' : `${g.names.enemy}'s discard`} · {g.players[graveOf].grave.length} cards</span>
//                 <button onClick={() => setGraveOf(null)} aria-label="Close"><X size={16} /></button>
//               </div>
//               <div className="grid min-h-0 grid-cols-3 gap-2 overflow-y-auto sm:grid-cols-5">
//                 {g.players[graveOf].grave.map((c, i) => <Card key={c.uid ?? i} id={c.id} size="md" />)}
//                 {g.players[graveOf].grave.length === 0 && <p className="col-span-full py-8 text-center text-sm text-white/70">No discarded cards yet</p>}
//               </div>
//             </div>
//           </motion.div>
//         )}
//       </AnimatePresence>

//       {/* concede confirmation */}
//       <AnimatePresence>
//         {confirmQuit && !g.winner && (
//           <motion.div className="fixed inset-0 z-[55] flex items-center justify-center bg-[#031634]/80 p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
//             <div className="panel w-full max-w-sm space-y-3 p-5 text-center">
//               <p className="text-lg font-extrabold tracking-tight">Concede?</p>
//               <p className="text-sm text-white/85">You will be counted as defeated.</p>
//               <div className="flex gap-2">
//                 <button className="btn flex-1" onClick={() => setConfirmQuit(false)}>Keep playing</button>
//                 <button className="btn btn-danger flex-1" onClick={() => { setConfirmQuit(false); act({ type: 'CONCEDE', side: 'player' }); }}>Concede</button>
//               </div>
//             </div>
//           </motion.div>
//         )}
//       </AnimatePresence>

//       {isMobile ? (
//         <MobileBoon
//           offer={g.winner || flip ? null : boonShown}
//           onPick={(id) => { sfx.click(); act({ type: 'BOON', side: 'player', id }); }}
//         />
//       ) : (
//         <BoonPicker
//           offer={g.winner || flip ? null : boonShown}
//           onPick={(id) => act({ type: 'BOON', side: 'player', id })}
//         />
//       )}

//       {/* result */}
//       <AnimatePresence>
//         {g.winner && !flip && (
//           <ResultModal
//             key="result"
//             g={g}
//             reward={reward}
//             CardThumb={CardFit}
//             onRematch={onRematch}
//             onExit={onExit}
//           />
//         )}
//       </AnimatePresence>
//     </div>
//   );
// }
// // flip-feature



import clsx from 'clsx';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowDown, ArrowUp, Flag, Flame, Hand, Hourglass, Layers, Moon, PanelRightClose,
  PanelRightOpen, ScrollText, Shield, ShieldPlus, Snowflake, Sparkles, Sword, Swords, X, Zap,
} from 'lucide-react';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import BoonPicker, { BoonCardFace, BoonIcons } from '../components/BoonPicker.jsx';
import Card, { AbilityBadge } from '../components/Card.jsx';
import { fillPlan } from '../engine/engine.js';
import CardBackFace from '../components/cardBackFace.jsx';
import CardDetailModal from '../components/cardDetailModal.jsx';
import CutIns from '../components/CutIn.jsx';
import DuelLog from '../components/duelLog.jsx';
import EnergyIcon, { EnergyCost } from '../components/EnergyIcon.jsx';
import FlipCard, { FLIP_MS } from '../components/FlipCard.jsx';
import HandFan from '../components/handFan.jsx';
import ResultModal from '../components/ResultModal.jsx';
import { HexField } from '../components/HexField.jsx';
import MobileBoon from '../components/mobileBoon.jsx';
import { Floats, TILE_SIZE } from '../components/MonsterTile.jsx';
import { BOONS } from '../data/boons.js';
import { CARDS } from '../data/cards.js';
import { describeCard } from '../data/describe.js';
import { KEYWORDS } from '../data/effects.js';
import { ELEMENTS } from '../data/elements.js';
import { ABILITIES, FLIP_MULT, abilityOf, canUseAbility } from '../engine/abilities.js';
import { chooseAction } from '../engine/ai.js';
import {
  ACTIVE, ALL_SLOTS, BENCH,
  START_LP, TYPE_NAMES
} from '../engine/constants.js';
import { canPay, retreatCost, skillCost } from '../engine/energy.js';
import {
  KO_TO_WIN, MAX_BOONS, attackTargets,
  canAttachEnergy,
  canAttack,
  canPlayCard,
  canSkill,
  canUltimateNow,
  createGame, needsOpening, reduce,
  statsOf, whyCannotAct
} from '../engine/engine.js';
import { canEvolve } from '../engine/evolution.js';
import { canSwap } from '../engine/lanes.js';
import { explainAction, startEntries } from '../lib/explain.js';
import { sfx } from '../lib/sfx.js';
import { sfxx } from '../lib/sfxfx.js';
import { makeFxRunner } from '../lib/vfx.js';
import PendantBox, { MAX_PENDANTS, PendantDetail } from '../components/PendantBox.jsx';
import { discountRetreat } from '../engine/pendant.js';
import PeekPanel from '../components/PeekPanel.jsx';
import PendantFx, { PENDANT_FX_MS } from '../components/PendantFx.jsx';
import { useStore } from '../store/useStore.js';

const BADGE_BLUE = 'inline-flex items-center gap-1 rounded-md border border-sky-200/80 bg-gradient-to-b from-[#3aa7ea] via-[#1b73c4] to-[#125aa3] px-2 py-0.5 font-extrabold text-white shadow-[inset_0_1px_0_rgba(255,255,255,.5),0_2px_0_#0a3d73,0_3px_6px_rgba(0,0,0,.3)] [text-shadow:0_1px_0_rgba(0,0,0,.4)]';

// 4 slot trofi: terisi saat kartu yang terbang sudah mendarat
function PrizeBar({ g, side, flyers }) {
  const list = g.players[side].prizes || [];
  const pending = new Set(flyers.filter((f) => f.scorer === side).map((f) => f.index));
  return (
    <div className="flex items-center justify-center gap-1">
      {Array.from({ length: KO_TO_WIN }, (_, i) => {
        const id = list[i];
        const filled = id && !pending.has(i);
        return (
          <div
            key={i}
            data-prize={`${side}:${i}`}
            className={clsx(
              'relative shrink-0 overflow-hidden rounded-[3px] border border-dashed',
              !filled && 'empty-slot',
            )}
            style={{
              width: 'min(calc(var(--u, 12px) * 2.4), 28px)',
              height: 'min(calc(var(--u, 12px) * 3.84), 44.8px)', // rasio 10:16
            }}
          >
            {filled && <CardFit id={id} hideStats />}
          </div>
        );
      })}
    </div>
  );
}

// kartu terbang dari slot tempat ia mati ke slot trofi
function Flyer({ f }) {
  const to = document.querySelector(`[data-prize="${f.scorer}:${f.index}"]`)?.getBoundingClientRect();
  if (!to) return null;
  const h = f.from.height;
  const w = (h * 10) / 16;
  const x0 = f.from.left + (f.from.width - w) / 2;
  const y0 = f.from.top;
  const x1 = to.left + (to.width - w) / 2;
  const y1 = to.top + (to.height - h) / 2;
  const s1 = to.height / h;
  return (
    <motion.div
      className="pointer-events-none fixed left-0 top-0 z-[58]"
      style={{ width: w, height: h }}
      initial={{ x: x0, y: y0, scale: 1 }}
      animate={{ x: [x0, x0, x1], y: [y0, y0, y1], scale: [1, 1.08, s1] }}
      transition={{ duration: 1.2, times: [0, 0.3, 1], ease: 'easeInOut' }}
    >
      <CardFit id={f.cardId} hideStats />
    </motion.div>
  );
}

// TCG Live-style player label: hexagon bar (blue = you, red = opponent) + LP + resources
function PlayerBar({ g, side, floats, flash, active, flyers }) {
  const p = g.players[side];
  const pct = Math.max(0, Math.min(100, (p.lp / START_LP) * 100));
  const me = side === 'player';
  return (
    <div data-fx={`${side}:lp`} className={clsx('relative flex items-center gap-2 rounded-md lg:absolute lg:z-10 lg:w-56 lg:flex-col lg:items-stretch lg:gap-1', me ? 'lg:left-3 lg:top-3' : 'lg:bottom-[4.75rem] lg:right-3', flash && `fx-${flash}`)}>
      <div className={clsx('tcg-hex-tag min-w-0 flex-1 flex-col !items-stretch !gap-0.5 !py-1', me ? 'is-me' : 'is-foe', active && 'brightness-125')}>
        <div className="flex items-center gap-2 mb-1.5">
          <span className={clsx(BADGE_BLUE, 'min-w-0 truncate text-xs sm:text-sm')}>{g.names[side]}</span>
          <span className={clsx(BADGE_BLUE, 'ml-auto text-sm tabular-nums sm:text-sm')}>
            {p.lp} <span className="text-[11px] relative top-[0.3px] font-bold opacity-80">LP</span>
          </span>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-black/40">
          <motion.div className="h-full bg-gradient-to-r from-yellow-200 to-yellow-400" animate={{ width: `${pct}%` }} transition={{ duration: 0.5 }} />
        </div>
        <div className="mt-1.5">
          <PrizeBar g={g} side={side} flyers={flyers} />
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2 rounded-full border border-white/30 bg-black/50 px-2.5 py-1 text-[10px] text-white sm:text-xs lg:justify-between">
        <span className="flex items-center gap-1" title="Deck"><Layers size={11} /> {p.deck.length}</span>
        <span className="flex items-center gap-1" title="Hand"><Hand size={11} /> {p.hand.length}</span>
      </div>
      <Floats items={floats} />
    </div>
  );
}

// Energy zone: big orb = energy you can attach now, small circle = next turn's energy.
// Drag it onto a monster, or tap it and then pick a monster.
const ENERGY_SIZE = 'max(40px, calc(var(--u, 12px) * 4.5))'; // big orb (min 40px di HP)
const NEXT_SIZE = 'max(18px, calc(var(--u, 12px) * 2))'; // small circle

function EnergyZone({ g, side, active, armed, onPick, onDragStart, onDragEnd }) {
  const p = g.players[side];
  const me = side === 'player';
  const ready = me && active && !!p.energyNext && !p.attached;
  const next = p.energyUpcoming;
  const title = p.attached ? 'Energy already attached' : ready ? 'Drag or tap to attach energy' : 'Energy zone';
  return (
    <div
      data-fx={`${side}:energy`}
      className={clsx(
        'relative shrink-0 lg:absolute lg:z-10',
        me ? 'lg:bottom-4 lg:right-4' : 'hidden lg:block lg:left-4 lg:top-4',
      )}
      style={{ width: ENERGY_SIZE, height: ENERGY_SIZE }}
    >
      <button
        disabled={!ready}
        draggable={ready}
        onClick={onPick}
        onDragStart={(e) => {
          e.dataTransfer.setData('text/plain', 'energy');
          e.dataTransfer.effectAllowed = 'move';
          onDragStart?.();
        }}
        onDragEnd={onDragEnd}
        aria-label="Energy zone"
        title={title}
        className={clsx(
          'grid h-full w-full overflow-hidden place-items-center rounded-full border bg-slate-900/70',
          ready ? 'cursor-grab border-yellow-300/80' : 'border-white/40',
          armed && 'ring-1 ring-yellow-300',
        )}
      >
        {p.energyNext && !p.attached ? <EnergyIcon type={p.energyNext} size="lg" /> : null}
      </button>

      {next && (
        <span
          className="pointer-events-none absolute grid place-items-center rounded-full border border-white/70 bg-slate-900"
          style={{ width: NEXT_SIZE, height: NEXT_SIZE, left: '85.36%', top: '85.36%', transform: 'translate(-50%, -50%)' }}
          title="Next turn's energy"
        >
          <EnergyIcon type={next} size="sm" />
        </span>
      )}
    </div>
  );
}

function Strip({ g, side, onInspect, onTrapDetail, dropState, onDragOver, onDragLeave, onDrop }) {
  const p = g.players[side];
  const fieldCard = p.field ? CARDS[p.field.id] : null;
  return (
    <div className={clsx(
      'flex flex-wrap items-center justify-between gap-x-2 gap-y-1 px-1 text-[10px] text-white lg:absolute lg:z-10 lg:w-56 lg:px-0 lg:text-xs',
      side === 'player' ? 'lg:left-3 lg:top-[9.5rem]' : 'lg:bottom-10 lg:right-3',
    )}>
      <button
        data-field-drop={side}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
        className={clsx(
          'chip !px-3 !py-0.5 transition',
          !fieldCard && !dropState && 'opacity-40',
          dropState === 'ok' && 'animate-pulse !opacity-100 ring-2 ring-yellow-300',
          dropState === 'over' && 'scale-110 !opacity-100 ring-2 ring-green-300',
        )}
        onClick={() => fieldCard && onInspect({ cardId: fieldCard.id })}
        onMouseEnter={() => fieldCard && onInspect({ cardId: fieldCard.id }, true)}
      >
        {fieldCard ? fieldCard.name : dropState ? 'Drop Field here' : 'Field —'}
      </button>
      {p.traps.map((t, i) => t && (side === 'player'
        ? <button key={i} className="chip !px-2 !py-0.5" onClick={() => onTrapDetail(t.id)}>🪤 {CARDS[t.id].name}</button>
        : <span key={i} className="chip !px-2 !py-0.5" title="Face-down trap">🪤 ?</span>
      ))}
      <BoonIcons player={p} />
    </div>
  );
}

// Boon yang sudah dipilih, di samping spot Active: pemain di kiri, lawan di kanan.
function BoonColumn({ g, side, onDetail }) {
  const picks = g.players[side].picks || [];
  const u = 'var(--u, 12px)';
  const box = { width: `calc(${u} * 3)`, height: `calc(${u} * 4.8)` };
  return (
    <div
      className="absolute top-1/2 z-[4] flex -translate-y-1/2 flex-row"
      style={{
        gap: `calc(${u} * 0.8)`,
        ...(side === 'player'
          ? { right: `calc(50% + ${u} * 6.2)` }
          : { left: `calc(50% + ${u} * 6.2)` }),
      }}
    >
      {Array.from({ length: MAX_BOONS }, (_, i) => {
        const boon = BOONS[picks[i]];
        if (!boon) {
          return <div key={i} style={box} className="empty-slot shrink-0 rounded-[3px] border border-dashed border-white/70 bg-white/30" title="Empty boon slot" />;
        }
        return (
          <button
            key={i}
            style={box}
            onClick={() => onDetail(boon.id)}
            className={clsx(
              'relative shrink-0 overflow-hidden rounded-[3px] shadow-[0_2px_4px_rgba(0,0,0,.5)] outline outline-1 transition hover:-translate-y-0.5 hover:brightness-110',
              boon.kind === 'blessing' ? 'outline-yellow-300' : 'outline-fuchsia-400',
            )}
            title={`${boon.name}: ${boon.desc}`}
          >
            <CardFit boon={boon} />
          </button>
        );
      })}
    </div>
  );
}

// 3 slot Pendant di sisi SEBERANG Boon: pemain di kanan spot Active, lawan di kiri. Klik = detail.
function PendantColumn({ g, side, flash, onPendant }) {
  const p = g.players[side];
  const pendants = p.pendants || [];
  const u = 'var(--u, 12px)';
  return (
    <div
      className="absolute top-1/2 z-[4] flex -translate-y-1/2 flex-row"
      style={{
        gap: `calc(${u} * 0.3)`,
        ...(side === 'player'
          ? { left: `calc(50% + ${u} * 6.2)` }
          : { right: `calc(50% + ${u} * 6.2)` }),
      }}
    >
      {Array.from({ length: MAX_PENDANTS }, (_, i) => (
        <div
          key={i}
          data-pendant={`${side}:${pendants[i]}`}
          className={clsx('relative shrink-0', pendants[i] && flash[`${side}:pd:${pendants[i]}`] && 'pd-proc')}
        >
          <PendantBox
            id={pendants[i]}
            size={`calc(${u} * 3)`}
            onClick={pendants[i] ? () => onPendant(pendants[i], side) : undefined}
          />
        </div>
      ))}
    </div>
  );
}

function Slot({ g, side, slot, sel, mode, floats, flash, attacking, onClick, onHover, dropState, onDragOver, onDragLeave, onDrop }) {
  const m = g.players[side].monsters[slot];
  const key = `${side}:${slot}`;
  const targetable = !!mode?.valid.some((v) => v.side === side && v.slot === slot);
  return (
    <div
      data-fx={key}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      className={clsx(
        'relative transition-transform [&>:nth-child(2)]:!h-full [&>:nth-child(2)]:!w-full',
        TILE_SIZE,
        dropState === 'over' && 'scale-105',
      )}
      style={{ width: '9em', height: slot === ACTIVE ? '12.6em' : '11.5em', fontSize: slot === ACTIVE ? 'calc(var(--u, 12px) * 1.2)' : 'var(--u, 12px)' }}
    >
      {/* occupied = HP number + short bar in the top-right corner; empty = slot name */}
      {m ? (
        <span
          className="pointer-events-none absolute -right-2 -top-2 z-10 flex w-[max(30px,calc(var(--u,12px)*3.2))] flex-col items-center gap-0.5"
          title={`HP ${m.hp}/${m.maxHp}`}
        >
          <b
            className="font-black leading-none tabular-nums text-slate-900 [text-shadow:0_0_2px_#fff,0_0_2px_#fff,0_0_4px_#fff,0_0_6px_#fff]"
            style={{ fontSize: 'max(13px, calc(var(--u, 12px) * 1.45))' }}
          >
            {m.hp}
          </b>
          <span className="block h-1.5 w-full overflow-hidden rounded-full border border-emerald-950 bg-slate-800 shadow-[0_1px_4px_rgba(0,0,0,.6)]">
            <span
              className={clsx('block h-full transition-all', m.hp > m.maxHp * 0.35 ? 'bg-emerald-400' : 'bg-red-400')}
              style={{ width: `${Math.max(0, Math.min(100, (m.hp / m.maxHp) * 100))}%` }}
            />
          </span>
        </span>
      ) : (
        <span
          className={clsx(
            'pointer-events-none absolute -top-2 left-1/2 z-10 -translate-x-1/2 rounded px-1.5 text-[9px] font-extrabold uppercase',
            slot === ACTIVE ? 'bg-yellow-300 text-slate-900' : 'bg-slate-800 text-white',
          )}
        >
          {slot === ACTIVE ? 'Active' : 'Bench'}
        </span>
      )}
      {m ? (
        <BoardCard
          inst={m}
          side={side}
          selected={sel?.kind === 'mon' && sel.side === side && sel.slot === slot}
          targetable={targetable}
          flash={flash[key]}
          attack={attacking?.key === key ? attacking : null}
          onClick={() => onClick(side, slot)}
          onHover={(v) => onHover(v ? { ...v, slot } : null)}
        />
      ) : (
        <div
          className={clsx(
            'absolute inset-y-0 left-1/2 aspect-[10/16] -translate-x-1/2 rounded-[0.5em] border-2 transition-colors',
            !dropState && 'border-dashed border-white bg-white/45 shadow-[inset_0_0_12px_rgba(255,255,255,.6),0_2px_6px_rgba(0,0,0,.25)]',
            dropState === 'ok' && 'border-yellow-300 bg-white/45',
            dropState === 'over' && 'border-green-300 bg-green-300/35',
          )}
        />
      )}

      {m && dropState && (
        <div
          className={clsx(
            'pointer-events-none absolute inset-0 z-20 rounded-[0.5em] border-2',
            dropState === 'ok' && 'border-yellow-300',
            dropState === 'over' && 'border-green-300 bg-green-300/25',
          )}
        />
      )}
      <Floats items={floats.filter((f) => f.key === key)} />
    </div>
  );
}

function InstanceInfo({ g, side, slot }) {
  const m = g.players[side]?.monsters[slot];
  if (!m) return null;
  const st = statsOf(g, side, slot);
  const d = CARDS[m.id];
  const flags = [];
  flags.push(slot === ACTIVE ? 'Active' : 'Bench');
  flags.push(m.pos === 'atk'
  ? 'Posisi Serang: membalas serangan'
  : 'Posisi Bertahan: damage dikurangi DEF');
  if (m.pos === 'def') flags.push('Defending');
  if (m.shield) flags.push('Shield');
  if (m.asleep) flags.push('Asleep');
  if (m.frozen) flags.push('Frozen');
  else if (m.stun > 0) flags.push('Will freeze');
  if (m.burn > 0) flags.push(`Burning ${m.burnDmg}×${m.burn}`);
  if (m.sick) flags.push('Just summoned');
  if (m.acted) flags.push('Already acted');
  flags.push(`Charge ${m.charge || 0}/3`);
  if (m.venom > 0) flags.push(`Poison ${m.venom}`);
  if (m.silence > 0) flags.push('Silenced');
  (m.marks || []).filter((k) => k.turn === g.turn).forEach((k) => flags.push(`Mark ${k.el}`));
  m.equips.forEach((r) => flags.push(`Relic: ${CARDS[r].name}`));
  return (
    <div className="space-y-1 rounded-md border border-white/25 bg-black/35 p-2 text-xs">
      <div className="flex justify-between font-bold">
        <span className={st.atk > d.atk ? 'text-green-300' : st.atk < d.atk ? 'text-red-300' : 'text-white'}>ATK {st.atk}</span>
        <span className={st.def > d.def ? 'text-green-300' : st.def < d.def ? 'text-red-300' : 'text-white'}>DEF {st.def}</span>
        <span className="text-white">HP {m.hp}/{m.maxHp}</span>
      </div>
      {m.energy?.length > 0 && (
        <div className="flex flex-wrap items-center gap-1">
          <span className="text-white/70">Energy:</span>
          {m.energy.map((t, i) => <EnergyIcon key={i} type={t} size="sm" />)}
        </div>
      )}
      {/* {flags.length > 0 && <p className="text-white/80">{flags.join(' · ')}</p>} */}
    </div>
  );
}

function Btn({ children, onClick, primary, danger, disabled, className, title }) {
  return (
    <button
      disabled={disabled}
      onClick={onClick}
      title={title}
      aria-label={title}
      className={clsx('btn w-full !px-2 text-center text-[13px] leading-tight', primary && 'btn-primary', danger && 'btn-danger', className)}
    >
      {children}
    </button>
  );
}

// Scale the content so its width exactly matches the container
function FitWidth({ children }) {
  const boxRef = useRef(null);
  const innerRef = useRef(null);
  const [fit, setFit] = useState({ scale: 1, height: undefined });
  useLayoutEffect(() => {
    const box = boxRef.current;
    const inner = innerRef.current;
    const calc = () => {
      if (!box.clientWidth || !inner.offsetWidth) return;
      const scale = box.clientWidth / inner.offsetWidth;
      setFit({ scale, height: inner.offsetHeight * scale });
    };
    calc();
    const ro = new ResizeObserver(calc);
    ro.observe(box);
    ro.observe(inner);
    return () => ro.disconnect();
  }, []);
  return (
    <div ref={boxRef} className="w-full shrink-0 overflow-hidden" style={{ height: fit.height }}>
      <div ref={innerRef} className="w-max origin-top-left" style={{ transform: `scale(${fit.scale})` }}>
        {children}
      </div>
    </div>
  );
}

// Opponent's hand (desktop): card backs only. It deliberately takes just a count; card contents are never rendered.
function EnemyHand({ count, width, cards }) {
  const h = 'calc(var(--u, 12px) * 9.6)';
  const w = 'calc(var(--u, 12px) * 6)'; // 10:16 sama dengan CardBackFace
  const mid = (count - 1) / 2;
  return (
    <div
      className="pointer-events-none absolute right-3 top-3 z-[5] hidden justify-end pl-1 pr-1 lg:flex"
      style={{ width }}
      role="img"
      aria-label={`Opponent's hand: ${count} cards`}
    >
      {Array.from({ length: count }, (_, i) => (
        <div
          key={i}
          className="relative min-w-0"
          style={{ height: h, flex: i === count - 1 ? `0 0 ${w}` : `0 1 calc(${w} * 0.7)` }}
        >
          <div
            className="absolute left-0 top-0 shadow-[-2px_2px_6px_rgba(0,0,0,.55)]"
            style={{
              width: w,
              height: h,
              fontSize: 'calc(var(--u, 12px) * 0.6)',
              transform: `translateY(${-Math.min(Math.abs(i - mid), 4) * 1.2}%) rotate(${Math.max(-6, Math.min(6, (mid - i) * 1.5))}deg)`,
            }}
          >
            {cards?.[i] ? <CardFit id={cards[i].id} /> : <CardBackFace />}
          </div>
        </div>
      ))}
    </div>
  );
}

// Full card (same design as in hand) scaled to fit its container.
// children = info layer that follows the card's size.
function CardFit({ id, back, boon, hideStats, className, children }) {
  const boxRef = useRef(null);
  const innerRef = useRef(null);
  const [fit, setFit] = useState({ scale: 0, w: 0, h: 0 });
  useLayoutEffect(() => {
    const box = boxRef.current;
    const inner = innerRef.current;
    const calc = () => {
      const { offsetWidth: w, offsetHeight: h } = inner;
      if (!w || !h) return;
      const scale = Math.min(box.clientWidth / w, box.clientHeight / h);
      setFit({ scale, w: w * scale, h: h * scale });
    };
    calc();
    const ro = new ResizeObserver(calc);
    ro.observe(box);
    ro.observe(inner);
    return () => ro.disconnect();
  }, [id, back, boon]);
  return (
    <div ref={boxRef} className="pointer-events-none absolute inset-0 flex items-center justify-center">
      <div className={clsx('relative shrink-0 rounded-[0.5em]', className)} style={{ width: fit.w, height: fit.h }}>
        <div ref={innerRef} className="absolute left-0 top-0 w-max origin-top-left [&>*]:![transform:none] [&>*]:![translate:none]" style={{ transform: `scale(${fit.scale})` }}>
          {boon
            ? <BoonCardFace boon={boon} />
            : back ? <CardBackFace id={id} /> : <Card id={id} dim={false} size="hand" hideStats={hideStats} />}
        </div>
        {children}
      </div>
    </div>
  );
}

const STATUS_ICONS = {
  def:    { Icon: Shield,     label: 'Defending',  bg: 'bg-blue-600' },
  shield: { Icon: ShieldPlus, label: 'Shield',     bg: 'bg-cyan-500' },
  burn:   { Icon: Flame,      label: 'Burning',    bg: 'bg-orange-500' },
  frozen: { Icon: Snowflake,  label: 'Frozen',     bg: 'bg-sky-400' },
  new:    { Icon: Hourglass,  label: 'Just summoned', bg: 'bg-slate-600' },
  asleep: { Icon: Moon,       label: 'Asleep',     bg: 'bg-violet-500' },
};

// Monster on the board: same card face as in hand, plus numbers, status and attached energy
function BoardCard({ inst, side, selected, targetable, flash, attack, onClick, onHover }) {
  const badges = [
    inst.pos === 'def' && 'def',
    inst.shield && 'shield',
    inst.burn > 0 && 'burn',
    (inst.frozen || inst.stun > 0) && 'frozen',
    inst.sick && 'new',
    inst.asleep && 'asleep',
  ].filter(Boolean);
  return (
    <motion.div
      role="button"
      tabIndex={0}
      data-board-card
      aria-label={CARDS[inst.id].name}
      className="relative h-full w-full cursor-pointer"
      animate={{ y: attack ? [0, side === 'player' ? -28 : 28, 0] : 0 }}
      transition={{ duration: 0.4 }}
      onClick={onClick}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onClick(); } }}
      onMouseEnter={() => onHover({})}
      onMouseLeave={() => onHover(null)}
    >
      <CardFit
        id={inst.id}
        hideStats
        className={clsx(
          'shadow-[0_4px_10px_rgba(0,0,0,.5)]',
          selected && 'outline outline-[3px] outline-yellow-300',
          targetable && 'animate-pulse outline outline-[3px] outline-red-500',
          flash && `fx-${flash}`,
        )}
      >
        {/* energy attached to the monster */}
        {inst.energy?.length > 0 && (
          <div className="absolute inset-x-0 bottom-[2%] flex flex-wrap justify-center gap-[0.15em] px-0.5">
            {inst.energy.map((t, i) => <EnergyIcon key={i} type={t} />)}
          </div>
        )}
      </CardFit>

      {/* status icons: column on the card's left edge */}
      {badges.length > 0 && (
        <div className="absolute -left-[0.55em] top-[8%] z-10 flex flex-col gap-[0.25em]">
          {badges.map((k) => {
            const { Icon, label, bg } = STATUS_ICONS[k];
            return (
              <span
                key={k}
                title={label}
                aria-label={label}
                className={clsx('grid h-[1.7em] w-[1.7em] place-items-center rounded-full border border-white/80 text-white shadow-[0_1px_4px_rgba(0,0,0,.6)]', bg)}
              >
                <Icon className="h-[62%] w-[62%]" strokeWidth={2.5} />
              </span>
            );
          })}
        </div>
      )}
    </motion.div>
  );
}

// Piles at the board edge: Discard (tap to view) and Deck
function Pile({ kind, side, count, topId, flash, onClick, disabled }) {
  const label = { deck: 'Deck', discard: 'Discard' }[kind];
  const back = kind !== 'discard';
  const hasCard = !back && !!topId;
  const empty = count === 0;
  return (
    <div
      role="button"
      tabIndex={disabled ? -1 : 0}
      aria-disabled={disabled}
      data-fx={`${side}:${kind}`}
      onClick={disabled ? undefined : onClick}
      onKeyDown={(e) => { if (!disabled && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); onClick(); } }}
      aria-label={label}
      title={label}
      className={clsx(
        TILE_SIZE,
        'relative block shrink-0 overflow-hidden rounded-[0.5em] shadow-[0_3px_8px_rgba(0,0,0,.5)]',
        'h-[calc(var(--u,12px)*10)] lg:h-[calc(var(--u,12px)*11.5)]',
        !disabled && 'cursor-pointer',
        flash && `fx-${flash}`,
        hasCard && 'hover:brightness-110',
        back && empty && 'border-2 border-slate-300 bg-white',
        !back && !topId && 'empty-slot border-2 border-dashed border-white bg-white/45 shadow-[inset_0_0_12px_rgba(255,255,255,.6),0_2px_6px_rgba(0,0,0,.25)]',
      )}
      style={{ aspectRatio: '10 / 16' }}
    >
      {back && !empty && <CardFit back />}
      {hasCard && <CardFit id={topId} />}
      <span className="absolute bottom-0.5 right-0.5 z-10 rounded-full bg-black/75 px-1.5 text-[9px] font-extrabold tabular-nums text-white">{count}</span>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Duel screen                                                       */
/* ------------------------------------------------------------------ */
// Board: Active (largest) + bench per side; piles sit at the left/right edge.
// The hand sits beside the bench, so the full screen height goes to duel cards; leave side room for the hand.
const boardUnit = (side) => `clamp(6px, min(calc((100dvh - 48px) / 53.5), calc((100vw - ${side ? 600 : 310}px) / ${BENCH.length * 9 + 40})), 26px)`;
// HP: tinggi disisakan untuk 2 bar pemain, 2 strip, footer tombol kartu, dan safe-area.
// Lebar: semua slot Bench (9em per slot) + celah harus muat di layar.
const BOARD_UNIT_MOBILE = `clamp(6px, min(calc((100dvh - 300px - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px)) / 55), calc((100vw - 12px) / ${BENCH.length * 9 + 11})), 16px)`;
const KO_FLY_MS = 1300;    // lama kartu terbang ke slot trofi
const BOON_AFTER_MS = 500; // jeda setelah animasi selesai

function useIsMobile() {
  const query = '(max-width: 1023px)';
  const [m, setM] = useState(() => typeof matchMedia !== 'undefined' && matchMedia(query).matches);
  useEffect(() => {
    const mq = matchMedia(query);
    const on = () => setM(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return m;
}

export default function Duel({ config, onExit, onRematch }) {
  const [g, setG] = useState(() =>
    createGame({
      playerDeck: config.deck,
      enemyDeck: config.enemyDeck,
      playerName: config.playerName,
      enemyName: "Computer",
      enemyAvatar: config.enemy.avatar,
      playerPendants: config.pendants || (config.pendant ? [config.pendant] : []),
      enemyPendants: config.enemyPendants || [],
    }),
  );
  // Boon muncul setelah kartu yang mati selesai terbang ke slot trofi, lalu jeda 500 ms
  const [boonShown, setBoonShown] = useState(null);
  const fxBusyUntil = useRef(0);
  useEffect(() => {
    if (!g.boonOffer) { setBoonShown(null); return undefined; }
    const waitFly = Math.max(0, fxBusyUntil.current - Date.now());
    const t = setTimeout(() => setBoonShown(g.boonOffer), waitFly + BOON_AFTER_MS);
    return () => clearTimeout(t);
  }, [g.boonOffer?.seq]); // eslint-disable-line react-hooks/exhaustive-deps
  const [intro, setIntro] = useState(null); // TEMPORARY
  const [flyers, setFlyers] = useState([]);
  const [trapDetail, setTrapDetail] = useState(null);
  const [boonDetail, setBoonDetail] = useState(null);
  const [pendantDetail, setPendantDetail] = useState(null);
  const gRef = useRef(g);
  const [detail, setDetail] = useState(() => startEntries(g));
  const detailId = useRef(0);
  const [sel, setSel] = useState(null);
  const [mode, setMode] = useState(null);
  const [hover, setHover] = useState(null);
  const [floats, setFloats] = useState([]);
  const [flash, setFlash] = useState({});
  const [attacking, setAttacking] = useState(null);
  const [banner, setBanner] = useState(null);
  const [showLog, setShowLog] = useState(false);
  const [confirmQuit, setConfirmQuit] = useState(false);
  const [reward, setReward] = useState(null);
  const doneRef = useRef(false);
  const logRef = useRef(null);
  const idRef = useRef(0);
  const [cutIns, setCutIns] = useState([]);
  const [pdFx, setPdFx] = useState([]); // popup pendant yang sedang aktif
  const cutRef = useRef(0);
  const isMobile = useIsMobile();
  const rightRef = useRef(null);
  const mainRef = useRef(null);
  const [dock, setDock] = useState(null);
  const dockRef = useRef(null);
  const [dockW, setDockW] = useState(0);
  const mobileRef = useRef(isMobile);
  mobileRef.current = isMobile;
  const [showHand, setShowHand] = useState(false);
  const [graveOf, setGraveOf] = useState(null);
  const [drag, setDrag] = useState(null); // hand card / energy currently being dragged
  const [over, setOver] = useState(null); // slot highlighted while dragging
  const [flip, setFlip] = useState(null); // animasi flip kartu / koin
  // right sidebar (desktop): the choice is saved so it stays the same in the next duel
  const [showSide, setShowSide] = useState(() => {
    try { return localStorage.getItem('duel:sidePanel') === '1'; } catch { return false; }
  });
  useEffect(() => {
    try { localStorage.setItem('duel:sidePanel', showSide ? '1' : '0'); } catch { /* ignore */ }
  }, [showSide]);

  // sheet kartu tangan ikut tertutup kalau layar membesar ke ukuran desktop
  useEffect(() => { if (!isMobile) setShowHand(false); }, [isMobile]);

  /* ---------- visual effects ---------- */
  const pushCut = useCallback((item) => {
    if (!item.cardId || mobileRef.current) return;
    if (typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = ++cutRef.current;
    setCutIns((l) => [...l.slice(-1), { ...item, id }]);
    setTimeout(() => setCutIns((l) => l.filter((x) => x.id !== id)), item.kind === 'big' ? 1300 : 850);
  }, []);
  const addFloat = useCallback((key, text, color) => {
    const id = ++idRef.current;
    setFloats((f) => [...f, { id, key, text, color }]);
    setTimeout(() => setFloats((f) => f.filter((x) => x.id !== id)), 1250);
  }, []);
  const setFlashFor = useCallback((key, kind) => {
    setFlash((f) => ({ ...f, [key]: kind }));
    setTimeout(() => setFlash((f) => { const n = { ...f }; if (n[key] === kind) delete n[key]; return n; }), 500);
  }, []);

  const processFx = useCallback(
  (list, prevState) => {
    const runFx = makeFxRunner(() => gRef.current, prevState);
    const monId = (side, slot) => gRef.current.players[side].monsters[slot]?.id ?? prevState?.players[side].monsters[slot]?.id;
    let wait = 0;
    let koEnd = 0; // ms dari sekarang sampai kartu terbang terakhir mendarat
    list.forEach((e, i) => {
      const delay = i * 150 + wait;
      if (e.type === 'flip' || e.type === 'coins') wait += FLIP_MS;
      if (e.type === 'pendant') wait += 350; // beri jeda supaya tiap pendant terlihat
      if (e.type === 'ko') koEnd = Math.max(koEnd, delay + KO_FLY_MS);
      setTimeout(() => {
          try { runFx(e, i, list); } catch (err) { /* animations must never break the duel */ }
          const key = e.slot != null ? `${e.side}:${e.slot}` : `${e.side}:lp`;
          switch (e.type) {
            case 'flip':
            case 'coins': {
              const id = ++idRef.current;
              // damage sebelum flip: ATK penyerang, atau damage kartu sihirnya
              let base = 0;
              if (e.slot != null) {
                if (prevState?.players[e.side].monsters[e.slot]) base = statsOf(prevState, e.side, e.slot).atk;
              } else {
                const cast = list.slice(0, i).reverse().find((x) => x.type === 'cast');
                base = Math.max(0, ...(CARDS[cast?.id]?.fx || []).filter((f) => f.op === 'dmg').map((f) => f.n));
              }
              setFlip({ ...e, id, base });
              setTimeout(() => setFlip((f) => (f?.id === id ? null : f)), FLIP_MS - 50);
              break;
            }
            case 'pendant': {
              const id = ++idRef.current;
              const rect = document.querySelector(`[data-pendant="${e.side}:${e.pendant}"]`)?.getBoundingClientRect();
              setPdFx((l) => [...l.slice(-3), { id, side: e.side, pendant: e.pendant, text: e.text, rect }]);
              setTimeout(() => setPdFx((l) => l.filter((x) => x.id !== id)), PENDANT_FX_MS);
              setFlashFor(`${e.side}:pd:${e.pendant}`, 'buff');
              sfx.buff();
              break;
            }
            case 'sleep': addFloat(key, 'Asleep', '#c4b5fd'); break;
            case 'ko': {
              const r = document.querySelector(`[data-fx="${e.side}:${e.slot}"]`)?.getBoundingClientRect();
              addFloat(`${e.scorer}:lp`, '+1 Trofi', '#fde047');
              if (!r) break;
              const id = ++idRef.current;
              setFlyers((l) => [...l, { id, cardId: e.id, scorer: e.scorer, index: e.index, from: r }]);
              setTimeout(() => setFlyers((l) => l.filter((x) => x.id !== id)), 1300);
              break;
            }
            case 'dmg':
              addFloat(key, e.value > 0 ? `-${e.value}${e.mult > 1 ? ' ▲' : e.mult < 1 ? ' ▼' : ''}` : 'Block', e.mult > 1 ? '#fb923c' : '#f87171');
              setFlashFor(key, 'dmg'); if (e.value > 0) sfx.hit(); else sfxx.defend(); break;
            case 'heal': addFloat(key, `+${e.value}`, '#4ade80'); setFlashFor(key, 'heal'); sfx.heal(); break;
            case 'lpdmg': addFloat(`${e.side}:lp`, `-${e.value}`, '#f87171'); setFlashFor(`${e.side}:lp`, 'dmg'); sfx.hit(); break;
            case 'lpheal': addFloat(`${e.side}:lp`, `+${e.value}`, '#4ade80'); setFlashFor(`${e.side}:lp`, 'heal'); sfx.heal(); break;
            case 'buff': addFloat(key, e.value ? `+${e.value}` : '▲', '#fde047'); setFlashFor(key, 'buff'); sfx.buff(); break;
            case 'attach': addFloat(key, '+Energy', '#fde047'); setFlashFor(key, 'buff'); sfx.buff(); break;
            case 'shield': addFloat(key, 'Absorbed', '#93c5fd'); sfxx.defend(); break;
            case 'shieldup': addFloat(key, 'Shield', '#93c5fd'); sfxx.defend(); break;
            case 'stun': addFloat(key, 'Frozen', '#7dd3fc'); break;
            case 'burn': addFloat(key, 'Burning', '#fb923c'); break;
            case 'summon': setFlashFor(key, 'summon'); sfxx.summon(CARDS[monId(e.side, e.slot)]?.element, CARDS[monId(e.side, e.slot)]?.rarity); pushCut({ kind: 'big', side: e.side, cardId: monId(e.side, e.slot), label: 'Summon!' }); break;
            case 'destroy': addFloat(key, 'Destroyed', '#f87171'); sfx.destroy(); break;
            case 'bounce': addFloat(key, 'Returned to hand', '#a5f3fc'); break;
            case 'attack': setAttacking({ key: `${e.side}:${e.slot}`, id: Math.random() }); sfxx.attack(CARDS[monId(e.side, e.slot)]?.element); setTimeout(() => setAttacking(null), 500); pushCut({ kind: 'peek', side: e.side, cardId: monId(e.side, e.slot) }); break;
            case 'skill': addFloat(key, e.name, '#c4b5fd'); sfxx.skill(CARDS[monId(e.side, e.slot)]?.element); pushCut({ kind: 'big', side: e.side, cardId: monId(e.side, e.slot), label: e.name }); break;
            case 'cast': if (!e.hidden) { setBanner({ id: Math.random(), cardId: e.id, side: e.side }); sfxx.cast(CARDS[e.id]?.element, CARDS[e.id]?.rarity); pushCut({ kind: 'peek', side: e.side, cardId: e.id }); } break;
            case 'trap': setBanner({ id: Math.random(), cardId: e.id, side: e.side, trap: true }); break;
            case 'reaction': addFloat(key, e.name, '#f0abfc'); setFlashFor(key, 'buff'); sfx.buff(); break;
            case 'evolve': addFloat(key, 'Evolve!', '#fde047'); setFlashFor(key, 'summon'); sfx.buff(); pushCut({ kind: 'big', side: e.side, cardId: e.to, label: 'Evolve!' }); break;
            case 'swap': addFloat(`${e.side}:${e.a}`, '⇄', '#a5f3fc'); addFloat(`${e.side}:${e.b}`, '⇄', '#a5f3fc'); break;
            case 'draw': setFlashFor(`${e.side}:deck`, 'buff'); if (e.side === 'player') sfx.draw(); break;
            case 'turn': setBanner({ id: Math.random(), text: e.side === 'player' ? 'Your Turn' : "Opponent's Turn" }); sfx.turn(); break;
            // Boon: nama boon melayang di bar LP sisi yang terkena (Blessing = emas, Curse = ungu)
            case 'boon': addFloat(`${e.side}:lp`, e.name, e.kind === 'curse' ? '#f0abfc' : '#fde047'); setFlashFor(`${e.side}:lp`, 'buff'); sfx.buff(); break;
            default: break;
          }
        }, delay);
      });
      if (koEnd) fxBusyUntil.current = Math.max(fxBusyUntil.current, Date.now() + koEnd);
    },
    [addFloat, setFlashFor, pushCut],
  );

  useEffect(() => {
    if (!banner) return undefined;
    const t = setTimeout(() => setBanner(null), banner.cardId ? 1400 : 1000);
    return () => clearTimeout(t);
  }, [banner]);

  useEffect(() => {
    const first = gRef.current.active;
    setBanner({ id: 1, text: first === 'player' ? 'You go first!' : `${gRef.current.names.enemy} goes first` });
  }, []);

  /* ---------- actions ---------- */
  const act = useCallback(
    (a) => {
      const prev = gRef.current;
      const next = reduce(prev, a);
      if (a.type === 'TOGGLE') sfxx.toggle(next.players[a.side]?.monsters[a.slot]?.pos);

      gRef.current = next;
      setG(next);
      try {
        const items = explainAction(prev, next, a).map((it) => ({ ...it, id: ++detailId.current }));
        if (items.length) setDetail((d) => [...d, ...items].slice(-300));
      } catch (err) {
        /* explanations must never break the duel */
      }
      if (a.side === 'player') { setSel(null); setMode(null); }
      processFx(next.fx, prev);
    },
    [processFx],
  );

  // Opponent AI (pauses while an Active replacement or a Boon choice is pending)
  useEffect(() => {
    if (g.winner || g.active !== 'enemy' || g.promote || g.boonOffer || intro || flip) return undefined;
    const t = setTimeout(() => {
      const a = chooseAction(gRef.current, 'enemy', config.difficulty);
      act(a);
    }, 900);
    return () => clearTimeout(t);
  }, [g, flip, act, config.difficulty]);

  // AI picks its Active replacement, even when it is not its turn
  useEffect(() => {
    if (g.winner || g.promote !== 'enemy' || g.boonOffer || flip) return undefined;
    const t = setTimeout(() => {
      act(chooseAction(gRef.current, 'enemy', config.difficulty));
    }, 700);
    return () => clearTimeout(t);
  }, [g.promote, g.winner, g.boonOffer, flip, act, config.difficulty]);

  // final result
  useEffect(() => {
    if (g.winner && !doneRef.current) {
      doneRef.current = true;
      const won = g.winner === 'player';
      setReward(useStore.getState().finishDuel(won, config.difficulty));
      setTimeout(() => (won ? sfx.win() : sfx.lose()), 400);
    }
  }, [g.winner, config.difficulty]);

  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
  }, [g.log.length, showLog]);

  /* ---------- derived state ---------- */
  const me = g.players.player;
  const myTurn = g.active === 'player' && !g.winner && !g.boonOffer;
  const promoting = g.promote === 'player' && !g.winner && !g.boonOffer;

  // Active pemain mati: masuk mode pilih pengganti dari Bench
  useEffect(() => {
    if (!promoting) return;
    const valid = BENCH
      .filter((s) => gRef.current.players.player.monsters[s])
      .map((slot) => ({ side: 'player', slot }));
    setSel(null);
    setShowHand(false);
    setMode({ kind: 'promote', valid });
  }, [promoting]);

  // tutup popup aksi saat klik di luar / tekan Escape
  useEffect(() => {
    if (!sel || promoting) return undefined;   // promote wajib pilih, jangan bisa ditutup
    const onDown = (e) => {
      if (e.target.closest('[data-action-popup]')) return;
      if (e.target.closest('[data-card-uid]')) return;
      if (e.target.closest('[data-board-card]')) return; // biar onTile yang urus
      if (e.target.closest('[data-hand-open]')) return;  // tombol View cards (HP)
      setSel(null);
      setMode(null);
    };
    const onKey = (e) => { if (e.key === 'Escape') { setSel(null); setMode(null); } };
    document.addEventListener('pointerdown', onDown, true);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown, true);
      document.removeEventListener('keydown', onKey);
    };
  }, [sel, promoting]);

  const selInfo = useMemo(() => {
    if (!sel) return null;
    if (sel.kind === 'hand') {
      const c = me.hand.find((x) => x.uid === sel.uid);
      return c ? { kind: 'hand', card: c, cardId: c.id } : null;
    }
    if (sel.kind === 'mon') {
      const m = g.players[sel.side].monsters[sel.slot];
      return m ? { kind: 'mon', side: sel.side, slot: sel.slot, inst: m, cardId: m.id } : null;
    }
    return { kind: 'card', cardId: sel.cardId };
  }, [sel, g, me.hand]);

  useLayoutEffect(() => {
    if (dockRef.current) setDockW(dockRef.current.offsetWidth);
  }, [dock, selInfo, mode, me.hand.length]);

  const stickLog = useCallback(() => {
    const r = rightRef.current;
    if (!r) return;
    r.querySelectorAll('*').forEach((el) => {
      if (el.scrollHeight > el.clientHeight + 1) el.scrollTop = el.scrollHeight;
    });
  }, []);
  useEffect(() => {
    stickLog();
    const t = setTimeout(stickLog, 60);
    return () => clearTimeout(t);
  }, [detail.length, g.log.length, showSide, stickLog]);

  useLayoutEffect(() => {
    if (isMobile || !selInfo || !myTurn) { setDock(null); return undefined; }

    const find = () => {
      if (selInfo.kind === 'hand') return document.querySelector(`[data-hand-uid="${selInfo.card.uid}"]`);
      if (selInfo.kind === 'mon' && selInfo.side === 'player') return document.querySelector(`[data-fx="player:${selInfo.slot}"]`);
      return null;
    };

    const calc = () => {
      const el = find();
      if (!el) { setDock(null); return; }
      const r = el.getBoundingClientRect();
      setDock({ x: r.left + r.width / 2, y: r.top });
    };

    calc();
    const raf = requestAnimationFrame(calc);
    window.addEventListener('resize', calc);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', calc);
    };
  }, [selInfo, myTurn, mode, isMobile, showSide, me.hand.length]); // eslint-disable-line react-hooks/exhaustive-deps
  const shown = hover || selInfo;
  const shownId = shown?.cardId ?? null;

  const startTarget = (kind, need, extra) => {
    sfx.click();
    const valid = [];
    if (kind === 'evolve') {
      ALL_SLOTS.forEach((slot) => canEvolve(g, 'player', slot, extra.uid).ok && valid.push({ side: 'player', slot }));
    } else if (kind === 'attack') {
      attackTargets(g, 'player', extra.slot).forEach((t) => t !== 'direct' && valid.push({ side: 'enemy', slot: t }));
    } else if (kind === 'retreat') {
      BENCH.forEach((s) => canSwap(g, 'player', extra.slot, s).ok && valid.push({ side: 'player', slot: s }));
    } else {
      // 'attach' (attach energy) uses need 'allyMonster' -> all of our monsters are targets
      const side = need === 'allyMonster' ? 'player' : 'enemy';
      const fillEl = kind === 'play' ? CARDS[me.hand.find((c) => c.uid === extra.uid)?.id]?.energyFill : null;
      g.players[side].monsters.forEach((m, slot) => m && (!fillEl || fillPlan(m, fillEl).length) && valid.push({ side, slot }));
    }
    setMode({ kind, need, valid, ...extra });
  };

  const onTile = (side, slot) => {
    if (g.boonOffer) return; // pilih Boon dulu
    if (mode && mode.valid.some((v) => v.side === side && v.slot === slot)) {
      if (mode.kind === 'moveFrom') {
        const valid = ALL_SLOTS.filter((s) => s !== slot && g.players.player.monsters[s]).map((s) => ({ side: 'player', slot: s }));
        setMode({ kind: 'moveTo', slot: mode.slot, from: slot, valid });
        return;
      }
      if (mode.kind === 'moveTo') {
        act({ type: 'ABILITY', side: 'player', slot: mode.slot, from: mode.from, to: slot });
        return;
      }
      if (mode.kind === 'evolve') act({ type: 'EVOLVE', side: 'player', uid: mode.uid, slot });
      else if (mode.kind === 'play') act({ type: 'PLAY', side: 'player', uid: mode.uid, target: slot });
      else if (mode.kind === 'skill') act({ type: 'SKILL', side: 'player', slot: mode.slot, target: slot });
      else if (mode.kind === 'promote') act({ type: 'PROMOTE', side: 'player', slot });
      else if (mode.kind === 'retreat') act({ type: 'SWAP', side: 'player', a: mode.slot, b: slot });
      else if (mode.kind === 'attack') act({ type: 'ATTACK', side: 'player', slot: mode.slot, target: slot });
      else if (mode.kind === 'attach') act({ type: 'ATTACH', side: 'player', slot });
      return;
    }
    if (promoting) return; // must pick the Active replacement first
    sfx.click();
    setMode(null);
    setSel({ kind: 'mon', side, slot });
  };

  const inspect = (v, isHover) => {
    if (isHover || promoting) return;
    setSel({ kind: 'card', cardId: v.cardId });
    setMode(null);
  };

  const cancel = () => { if (!promoting) setMode(null); };
  const clearSel = () => { setSel(null); if (!promoting) setMode(null); };

  function attackReason(slot) {
    if (slot !== ACTIVE) return 'Only the Active monster can attack';
    if (g.turn <= 1) return 'No attacking on the first turn';
    const m = me.monsters[slot];
    if (m.pos === 'def') return 'Defending monsters cannot attack';
    if (m.asleep) return 'This monster is asleep';
    const why = whyCannotAct(g, 'player', slot);
    if (why) return why;
    if (!canPay(m.energy, skillCost(CARDS[m.id]))) return 'Not enough energy';
    return '';
  }

  /* ---------- action buttons ---------- */
  function renderActions() {
    const actMon = me.monsters[ACTIVE];
    const rc = actMon ? discountRetreat(retreatCost(CARDS[actMon.id]), me) : [];
    const canPayRetreat = !!actMon && canPay(actMon.energy, rc);
    if (!selInfo && !mode) return null;
    if (!myTurn && !promoting) return <p className="text-xs text-white/80">Waiting for your turn…</p>;
    if (mode) {
      return (
        <div className="space-y-2">
          <p className="rounded-md bg-red-600/40 p-2 text-center text-xs font-bold text-white">
            {mode.kind === 'promote'
              ? 'Pick a bench monster to become Active'
              : mode.kind === 'attach'
                ? 'Pick a monster to attach energy to'
                : mode.valid.length ? 'Tap a red-highlighted target' : 'No targets'}
          </p>
          {!promoting && <Btn onClick={cancel}><X size={14} /> Cancel</Btn>}
        </div>
      );
    }
    if (selInfo.kind === 'hand') {
      const d = CARDS[selInfo.cardId];
      if (d.evolvesFrom) {
        const checks = ALL_SLOTS.map((s) => canEvolve(g, 'player', s, selInfo.card.uid));
        if (checks.some((c) => c.ok)) return <Btn primary onClick={() => startTarget('evolve', null, { uid: selInfo.card.uid })}>Evolve</Btn>;
        const why = checks.find((c, i) => me.monsters[i]?.id === d.evolvesFrom)?.reason;
        return <p className="text-xs font-bold text-yellow-300">{why || `Requires ${CARDS[d.evolvesFrom]?.name} on the field`}</p>;
      }
      const chk = canPlayCard(g, 'player', selInfo.card.uid);
      if (!chk.ok) return <p className="text-xs font-bold text-yellow-300">{chk.reason}</p>;
      if (d.type === 'monster') {
        const activeFree = !me.monsters[ACTIVE];
        const benchSlot = BENCH.find((s) => !me.monsters[s]);
        const place = (slot) => act({ type: 'PLAY', side: 'player', uid: selInfo.card.uid, slot });
        return (
          <div className="grid grid-cols-2 gap-2">
            <Btn primary disabled={!activeFree} onClick={() => place(ACTIVE)}>
              Active
            </Btn>
            <Btn
              primary={!activeFree}
              disabled={chk.opening || benchSlot === undefined}
              onClick={() => place(benchSlot)}
            >
              Bench
            </Btn>
          </div>
        );
      }
      if (chk.need) return <Btn primary onClick={() => startTarget('play', chk.need, { uid: selInfo.card.uid })}>Choose target</Btn>;
      const label = d.type === 'trap' ? 'Set trap' : d.type === 'field' ? 'Activate field' : 'Play';
      return <Btn primary onClick={() => act({ type: 'PLAY', side: 'player', uid: selInfo.card.uid })}>{label}</Btn>;
    }
    if (selInfo.kind === 'mon' && selInfo.side === 'player') {
      const { slot, inst } = selInfo;
      const d = CARDS[inst.id];
      const atkOk = canAttack(g, 'player', slot);
      const sc = d.skill ? canSkill(g, 'player', slot) : null;
      const targets = atkOk ? attackTargets(g, 'player', slot) : [];
      const ult = d.ult ? canUltimateNow(g, 'player', slot) : null;
      const icon = '!flex !min-w-0 flex-1 flex-col items-center justify-center gap-0.5 !px-0 !py-2';
      // label kecil di bawah ikon, hanya tampil di HP (di desktop cukup ikon + tooltip)
      const lbl = (t) => <span className="text-[9px] font-bold leading-none lg:hidden">{t}</span>;
      const direct = targets[0] === 'direct';
      const toAtk = inst.pos !== 'atk';
      return (
        <div className="space-y-1.5">
          <div className="flex items-stretch gap-1">
            <Btn
              primary={atkOk}
              disabled={!atkOk}
              className={icon}
              title={direct ? 'Direct attack' : 'Attack'}
              onClick={() => {
                if (direct) act({ type: 'ATTACK', side: 'player', slot, target: 'direct' });
                else if (targets.length === 1) act({ type: 'ATTACK', side: 'player', slot, target: targets[0] });
                else startTarget('attack', 'enemyMonster', { slot });
              }}
            >
              <Swords size={18} />{lbl(direct ? 'Direct' : 'Attack')}
            </Btn>
            {d.skill && (
              <Btn
                disabled={!sc.ok}
                className={icon}
                title={`Skill: ${d.skill.name}`}
                onClick={() => (sc.need ? startTarget('skill', sc.need, { slot }) : act({ type: 'SKILL', side: 'player', slot }))}
              >
                <Sparkles size={18} />{lbl('Skill')}
              </Btn>
            )}
            {d.ult && (
              <Btn
                primary={ult.ok}
                disabled={!ult.ok}
                className={icon}
                title={`Ultimate: ${d.ult.name}`}
                onClick={() => act({ type: 'ULTIMATE', side: 'player', slot })}
              >
                <Zap size={18} />{lbl('Ultimate')}
              </Btn>
            )}
            <Btn
              disabled={inst.acted}
              className={icon}
              title={toAtk ? 'Switch to attack' : 'Switch to defense'}
              onClick={() => act({ type: 'TOGGLE', side: 'player', slot })}
            >
              {toAtk ? <Sword size={18} /> : <Shield size={18} />}{lbl(toAtk ? 'Attack pos' : 'Defend')}
            </Btn>
            {slot === ACTIVE ? (
              <Btn
                disabled={!canPayRetreat || !BENCH.some((s) => canSwap(g, 'player', ACTIVE, s).ok)}
                className={icon}
                title={`Retreat: swap with bench (${rc.length || 'free'} ★)`}
                onClick={() => startTarget('retreat', null, { slot })}
              ><ArrowDown size={18} />{lbl('Retreat')}</Btn>
            ) : (
              <Btn
                disabled={!canPayRetreat || !canSwap(g, 'player', slot, ACTIVE).ok}
                className={icon}
                title={`Make Active (Active pays ${rc.length || 0} ★)`}
                onClick={() => act({ type: 'SWAP', side: 'player', a: slot, b: ACTIVE })}
              ><ArrowUp size={18} />{lbl('Active')}</Btn>
            )}
          </div>
          {abilityOf(inst) && (() => {
            const key = abilityOf(inst);
            const manual = key === 'moveEnergy' || key === 'sleep';
            const chk = manual ? canUseAbility(g, 'player', slot) : null;
            return (
              <div className="space-y-1 text-[11px] text-white/80">
                {manual ? (
                  <Btn
                    primary={chk.ok}
                    disabled={!chk.ok}
                    title={ABILITIES[key].desc}
                    onClick={() => {
                      if (key === 'sleep') { act({ type: 'ABILITY', side: 'player', slot }); return; }
                      sfx.click();
                      const valid = ALL_SLOTS.filter((s) => me.monsters[s]?.energy?.length).map((s) => ({ side: 'player', slot: s }));
                      setMode({ kind: 'moveFrom', slot, valid });
                    }}
                  >
                    {ABILITIES[key].name}
                  </Btn>
                ) : <p><b className="text-white">{ABILITIES[key].name}</b> (pasif)</p>}
                {chk && !chk.ok && <p>{chk.reason}</p>}
              </div>
            );
          })()}
          {d.skill && (
            <div className="flex items-center gap-1 text-[11px] text-white/80">
              Skill cost: <EnergyCost cost={skillCost(d)} size="sm" />
            </div>
          )}
          <div className="flex items-center gap-1 text-[11px] text-white/80">
            Retreat cost: {rc.length ? <EnergyCost cost={rc} size="sm" /> : 'Free'}
          </div>
          {!canPayRetreat && actMon && <p className="text-[11px] text-white/80">Retreat: not enough energy</p>}
          {!atkOk && <p className="text-[11px] text-white/80">Attack: {attackReason(slot)}</p>}
          {d.skill && !sc.ok && <p className="text-[11px] text-white/80">Skill: {sc.reason}</p>}
          {d.ult && !ult.ok && <p className="text-[11px] text-white/80">Ultimate: {ult.reason}</p>}
        </div>
      );
    }
    return null;
  }

  // the dock only appears when there is an action that can be pressed
  const hasActions = (() => {
    if (!selInfo || !myTurn) return false;
    if (mode) return true; // target-picking mode still shows (it has a Cancel button)
    if (selInfo.kind === 'hand') {
      const d = CARDS[selInfo.cardId];
      return d.evolvesFrom
        ? ALL_SLOTS.some((s) => canEvolve(g, 'player', s, selInfo.card.uid).ok)
        : canPlayCard(g, 'player', selInfo.card.uid).ok;
    }
    return selInfo.kind === 'mon' && selInfo.side === 'player';
  })();

  const usable = (c) => (CARDS[c.id].evolvesFrom
    ? ALL_SLOTS.some((i) => canEvolve(g, 'player', i, c.uid).ok)
    : canPlayCard(g, 'player', c.uid).ok);
  const playable = myTurn ? me.hand.filter(usable).length : 0;
  const lines = shownId ? (CARDS[shownId].energyFill ? [{ k: 'Effect', text: CARDS[shownId].desc }] : describeCard(CARDS[shownId])) : [];

  const statusText = g.boonOffer
    ? 'Choose a Boon: Blessing or Curse'
    : promoting
      ? 'Pick a bench monster to become Active'
      : mode?.kind === 'attach'
        ? 'Pick a monster to attach energy to'
          : mode
            ? 'Pick a target…'
          : myTurn && needsOpening(g, 'player')
            ? (playable ? 'Place 1 monster in the Active spot (free)' : 'No monster can be placed. Press End Turn')
            : (() => { const l = [...detail].reverse().find((x) => x.kind !== 'giliran'); return l ? l.text : ''; })();

  // Drag & drop onto slots (desktop). Monster -> empty slot (Active/Bench),
  // evolution card -> its base monster, targeted card -> target monster, energy -> our monster.
  const dropOk = (side, slot) => {
    if (!drag || !myTurn || promoting) return false;
    const m = g.players[side].monsters[slot];
    if (drag.energy) return side === 'player' && !!m && canAttachEnergy(g, 'player', slot).ok;
    const d = CARDS[drag.cardId];
    if (d.evolvesFrom) return side === 'player' && !!m && canEvolve(g, 'player', slot, drag.uid).ok;
    const chk = canPlayCard(g, 'player', drag.uid);
    if (!chk.ok) return false;
    if (d.type === 'field') return false;
    if (d.type === 'monster') return side === 'player' && !m && (!chk.opening || slot === ACTIVE);
    // Trap / Spell tanpa target: boleh dijatuhkan ke slot mana pun di sisimu
    return !!m && side === (chk.need === 'allyMonster' ? 'player' : 'enemy')
    && (!d.energyFill || fillPlan(m, d.energyFill).length > 0);
  };

  const endDrag = () => { setDrag(null); setOver(null); };
  const dropCard = (side, slot) => {
    if (!dropOk(side, slot)) { endDrag(); return; }
    if (drag.energy) { endDrag(); act({ type: 'ATTACH', side: 'player', slot }); return; }
    const d = CARDS[drag.cardId];
    const uid = drag.uid;
    endDrag();
    if (d.evolvesFrom) act({ type: 'EVOLVE', side: 'player', uid, slot });
    else if (d.type === 'monster') act({ type: 'PLAY', side: 'player', uid, pos: 'atk', slot });
    else act({ type: 'PLAY', side: 'player', uid, target: slot });
  };

  // kartu Field yang sedang di-drag boleh dijatuhkan ke badge Field pemain
  const fieldDropOk = !!drag && !drag.energy && myTurn && !promoting
    && CARDS[drag.cardId]?.type === 'field'
    && canPlayCard(g, 'player', drag.uid).ok;

  const dropField = () => {
    if (!fieldDropOk) { endDrag(); return; }
    const uid = drag.uid;
    endDrag();
    act({ type: 'PLAY', side: 'player', uid });
  };

  // TCG Live-style layout. Opponent (top): bench, then active. You (bottom): active, then bench.
  // Discard and Deck sit at the board edge (left for the opponent, right for you).
  const renderSide = (side) => {
    const p = g.players[side];
    const mine = side === 'player';
    const slotEl = (s) => (
      <Slot
        key={s} g={g} side={side} slot={s} sel={sel} mode={mode} floats={floats} flash={flash} attacking={attacking} onClick={onTile}
        dropState={drag && dropOk(side, s) ? (over === `${side}:${s}` ? 'over' : 'ok') : null}
        onDragOver={(e) => {
          if (!dropOk(side, s)) return;
          e.preventDefault();
          e.dataTransfer.dropEffect = 'move';
          if (over !== `${side}:${s}`) setOver(`${side}:${s}`);
        }}
        onDragLeave={() => setOver((o) => (o === `${side}:${s}` ? null : o))}
        onDrop={(e) => { e.preventDefault(); dropCard(side, s); }}
        onHover={(v) => setHover(v ? { ...v, cardId: g.players[side].monsters[s]?.id, side, slot: s } : null)}
      />
    );

    const piles = (
      <div
        className={clsx(
          'absolute z-[3] flex gap-1 lg:gap-2',
          mine
            ? 'right-0 top-[calc(var(--u,12px)*7.56)] -translate-y-1/2 flex-row lg:top-1/2'
            : 'left-0 bottom-[calc(var(--u,12px)*7.56)] translate-y-1/2 flex-row-reverse lg:bottom-auto lg:top-1/2 lg:-translate-y-1/2',
        )}
      >
        <Pile kind="discard" side={side} count={p.grave.length} topId={p.grave[p.grave.length - 1]?.id} onClick={() => setGraveOf(side)} />
        <Pile kind="deck" side={side} count={p.deck.length} flash={flash[`${side}:deck`]} disabled />
      </div>
    );

    const active = (
      <div className="relative flex justify-center">
        {slotEl(ACTIVE)}
        <BoonColumn g={g} side={side} onDetail={setBoonDetail} />
        <PendantColumn g={g} side={side} flash={flash} onPendant={(id, sd) => setPendantDetail({ id, side: sd })} />
      </div>
    );
    // bench slightly fanned (opponent mirrored); spacing stays fixed
    const bench = (
      <div className="flex justify-center gap-1.5 sm:gap-2">
        {BENCH.map((s, i) => {
          const tilt = Math.max(-3, Math.min(3, (i - (BENCH.length - 1) / 2) * 3));
          return <div key={s} style={{ transform: `rotate(${mine ? tilt : -tilt}deg)` }}>{slotEl(s)}</div>;
        })}
      </div>
    );
    return (
      <div className="relative flex w-full flex-1 flex-col justify-between gap-1.5">
        {piles}
        {mine ? <>{active}{bench}</> : <>{bench}{active}</>}
      </div>
    );
  };

  // width of the empty space beside the bench (used by your hand and the opponent's hand)
  const sideWidth = `calc(50% - var(--u, 12px) * ${BENCH.length * 4.5} - 64px)`;

  /* ---------- view ---------- */
  return (
    <div className="no-select duel-root relative flex h-[100dvh] w-full overflow-hidden overscroll-none">
      {/* left panel (desktop): card details & actions */}
      <aside className="relative z-[2] hidden w-64 shrink-0 flex-col border-r-2 border-cyan-400/50 bg-[#0a1c4a]/90 lg:flex xl:w-72">
        <div className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-x-hidden overflow-y-scroll p-3 [scrollbar-gutter:stable]">
          <div className="shrink-0 space-y-1.5">
            <span className={clsx('tcg-hex-tag text-xs', g.active === 'player' ? 'is-me' : 'is-foe')}>
              Turn {g.turn} · {g.active === 'player' ? 'You' : 'Opponent'}
            </span>
            <div className={clsx('rounded bg-black/55 px-2 py-1.5 text-xs leading-snug', mode ? 'font-bold text-yellow-200' : 'text-white')}>
              {statusText || '—'}
            </div>
          </div>

          {shownId ? (
            <>
              <FitWidth>
                <div className="pointer-events-none">
                  <Card id={shownId} size="lg" className="!text-[21px] xl:!text-[24px]" />
                </div>
              </FitWidth>

              {shown?.side != null && shown.slot != null && <InstanceInfo g={g} side={shown.side} slot={shown.slot} />}

              {lines.filter((l) => !l.skill).length > 0 && (
                <div className="space-y-1.5 rounded-md border border-white/25 bg-black/35 p-2.5 text-xs leading-snug">
                  {lines.filter((l) => !l.skill).map((l, i) => (
                    <p key={i}><b className="text-yellow-200">{l.k}:</b> <span className="text-white/90">{l.text}</span></p>
                  ))}
                </div>
              )}
              {CARDS[shownId].ability === 'flip' && <AbilityBadge ability="flip" />}
            </>
          ) : (
            <p className="rounded-md border border-dashed border-white/30 p-4 text-center text-xs text-white/70">
              Hover or tap a card to see its details and actions.
            </p>
          )}
        </div>
      </aside>

      {/* board */}
      <main
        ref={mainRef}
        className="duel-main relative flex min-h-0 min-w-0 flex-1 flex-col gap-0 overflow-hidden pb-[max(0.25rem,env(safe-area-inset-bottom))]"
        style={{ '--u': isMobile ? BOARD_UNIT_MOBILE : boardUnit(showSide) }}
      >
        {/* latar miring: hanya dekorasi, tidak membungkus isi */}
        <div className="duel-stage" aria-hidden><HexField /></div>
        {/* ===== opponent zone (red) ===== */}
        <div className="duel-zone is-foe flex-1 min-h-0 !items-stretch !justify-end gap-1 px-2 pb-2 pt-[max(0.5rem,env(safe-area-inset-top))] sm:px-4">
          <PlayerBar g={g} side="enemy" flyers={flyers} floats={floats.filter((f) => f.key === 'enemy:lp')} flash={flash['enemy:lp']} active={g.active === 'enemy' && !g.winner} />
          <Strip g={g} side="enemy" onInspect={inspect} />
          {renderSide('enemy')}
          <EnemyHand count={g.players.enemy.hand.length} width={sideWidth} cards={g.players.player.peekHand === g.turn ? g.players.enemy.hand : null} />
          <EnergyZone g={g} side="enemy" active={g.active === 'enemy'} />
        </div>

        {/* ===== controls floating on the line between the two zones (takes no space) ===== */}
        <div className="relative z-20 h-0">
          <div className="pointer-events-none absolute inset-x-2 top-0 flex -translate-y-1/2 items-center justify-between gap-2 sm:inset-x-4 lg:justify-end">
            <span className={clsx('tcg-hex-tag shrink-0 text-[11px] lg:hidden', g.active === 'player' ? 'is-me' : 'is-foe')}>
              Turn {g.turn} · {g.active === 'player' ? 'You' : 'Opponent'}
            </span>
            <div className="pointer-events-auto flex items-center gap-0.5 rounded-full border border-white/25 bg-[#0a1c4a]/75 p-1 shadow-[0_8px_24px_rgba(0,0,0,.45)] backdrop-blur-md lg:gap-1 lg:p-1.5">
              <button
                className="grid h-8 w-8 place-items-center rounded-full text-white/85 transition hover:bg-white/15 active:scale-95 lg:hidden"
                onClick={() => setShowLog(true)}
                aria-label="Log"
                title="Duel log"
              >
                <ScrollText size={15} />
              </button>
              <button
                className={clsx('hidden h-9 w-9 place-items-center rounded-full transition hover:bg-white/15 active:scale-95 lg:grid', showSide ? 'bg-white/15 text-white' : 'text-white/85')}
                onClick={() => { sfx.click(); setShowSide((v) => !v); }}
                title={showSide ? 'Hide duel log' : 'Show duel log'}
                aria-label={showSide ? 'Hide duel log' : 'Show duel log'}
                aria-pressed={showSide}
              >
                {showSide ? <PanelRightClose size={16} /> : <PanelRightOpen size={16} />}
              </button>
              <button
                className="grid h-8 w-8 place-items-center rounded-full text-red-200 transition hover:bg-red-500/30 active:scale-95 lg:h-9 lg:w-9"
                onClick={() => setConfirmQuit(true)}
                aria-label="Concede"
                title="Concede"
              >
                <Flag size={15} />
              </button>
              <span className="mx-0.5 h-5 w-px bg-white/20 lg:h-6" aria-hidden />
              <button
                className={clsx(
                  'h-8 rounded-full px-3 text-xs font-extrabold uppercase tracking-wide transition active:scale-95 disabled:cursor-not-allowed lg:h-10 lg:px-5 lg:text-sm',
                  myTurn && !mode && !g.promote
                    ? 'bg-gradient-to-b from-yellow-200 to-yellow-400 text-slate-900 shadow-[0_0_18px_rgba(250,204,21,.6)] hover:brightness-110'
                    : 'bg-white/10 text-white/40',
                )}
                disabled={!myTurn || !!g.promote}
                onClick={() => { sfx.click(); act({ type: 'END_TURN', side: 'player' }); }}
              >
                End Turn
              </button>
            </div>
          </div>
        </div>

        {/* ===== your zone (blue) ===== */}
        <div className="duel-zone is-me flex-1 !items-stretch !justify-start gap-1 px-2 pt-2 sm:px-4 min-h-0 lg:pb-1">
          {renderSide('player')}
          <Strip
            g={g}
            side="player"
            onInspect={inspect}
            onTrapDetail={setTrapDetail}
            dropState={fieldDropOk ? (over === 'field' ? 'over' : 'ok') : null}
            onDragOver={(e) => {
              if (!fieldDropOk) return;
              e.preventDefault();
              e.dataTransfer.dropEffect = 'move';
              if (over !== 'field') setOver('field');
            }}
            onDragLeave={() => setOver((o) => (o === 'field' ? null : o))}
            onDrop={(e) => { e.preventDefault(); dropField(); }}
          />

          <div className="flex items-center gap-2 lg:contents">
            <PlayerBar
              g={g}
              side="player"
              flyers={flyers}
              floats={floats.filter((f) => f.key === 'player:lp')}
              flash={flash['player:lp']}
              active={myTurn}
            />

            <EnergyZone
              g={g}
              side="player"
              active={myTurn}
              armed={mode?.kind === 'attach'}
              onPick={() => {
                if (mode?.kind === 'attach') { cancel(); return; }
                if (!canAttachEnergy(g, 'player', null).ok) return;
                setSel(null);
                startTarget('attach', 'allyMonster', {});
              }}
              onDragStart={() => { setSel(null); setMode(null); setDrag({ energy: true }); }}
              onDragEnd={endDrag}
            />
          </div>

          {/* hand (desktop): to the left of the bench, overlapping. Tidak dirender di HP. */}
          {!isMobile && (
            <HandFan
              width={sideWidth}
              cards={me.hand}
              selectedUid={sel?.kind === 'hand' ? sel.uid : null}
              canUse={(c) => myTurn && usable(c)}
              canDrag={!promoting && !g.boonOffer}
              onHover={setHover}
              onDragStart={(c) => { setSel(null); setMode(null); setDrag({ uid: c.uid, cardId: c.id }); }}
              onDragEnd={endDrag}
              onSelect={(c, on) => {
                if (promoting || g.boonOffer) return;
                sfx.click(); setMode(null); setSel(on ? null : { kind: 'hand', uid: c.uid });
              }}
            />
          )}
        </div>

        {/* hand (mobile): footer tinggi tetap di luar zona, supaya tidak pernah terpotong */}
        <div className="relative z-30 shrink-0 px-2 pb-1 pt-1.5 lg:hidden">
          <button
            data-hand-open
            className="btn w-full !py-3 text-sm"
            onClick={() => { sfx.click(); setShowHand(true); }}
          >
            <Hand size={16} /> View cards
            <span className="rounded-full bg-black/35 px-2 py-0.5 text-xs tabular-nums">{me.hand.length}</span>
            {playable > 0 && (
              <span className="rounded-full bg-green-400/30 px-2 py-0.5 text-[11px] font-bold text-green-100">{playable} playable</span>
            )}
          </button>
        </div>

        {/* teks giliran: di tengah area duel saja, sidebar tidak dihitung */}
        <AnimatePresence>
          {banner && !banner.cardId && (
            // lapisan gelap hanya memudar; yang membesar cuma teksnya
            <motion.div
              key={banner.id}
              className="pointer-events-none absolute inset-0 z-50 flex items-center justify-center bg-black/60"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
            >
              <motion.div
                className="max-w-full px-4 py-4 text-center text-3xl font-black uppercase tracking-wider text-white sm:text-5xl"
                style={{ WebkitTextStroke: '4px #0b2160', paintOrder: 'stroke fill', textShadow: '0 5px 0 #0b2160, 0 10px 18px rgba(0,0,0,.6)' }}
                initial={{ scale: 0.7 }}
                animate={{ scale: 1 }}
                exit={{ scale: 1.1 }}
                transition={{ duration: 0.25 }}
              >
                {banner.text}
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* flip kartu / koin: di tengah area duel */}
        <FlipCard item={flip} mult={FLIP_MULT[flip?.color]} />
      </main>

      {/* right panel (desktop): details & duel log */}
      <aside ref={rightRef} onClickCapture={() => requestAnimationFrame(stickLog)} className={clsx('relative z-[2] hidden w-64 shrink-0 flex-col overflow-hidden border-l-2 border-cyan-400/50 bg-[#0a1c4a]/90 p-3 xl:w-72 [&_*]:!overflow-y-hidden [&_*]:![scrollbar-width:none] [&_*::-webkit-scrollbar]:hidden', showSide && 'lg:flex')}>
        <DuelLog g={g} detail={detail} className="flex-1" />
      </aside>

      {/* mobile sheet */}
      <AnimatePresence>
        {selInfo && !mode && (
          <motion.div
            data-action-popup
            initial={{ y: 200, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 200, opacity: 0 }}
            className="panel fixed inset-x-0 bottom-0 z-30 !rounded-b-none p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden"
          >
            <button className="btn btn-sm absolute right-2 top-2 !p-1.5" onClick={clearSel} aria-label="Close"><X size={14} /></button>
            <div className="flex gap-3">
              <div className="shrink-0"><Card id={selInfo.cardId} size="md" /></div>
              <div className="min-w-0 flex-1 space-y-2">
                <div>
                  <p className="pr-8 text-sm font-extrabold leading-tight tracking-tight">{CARDS[selInfo.cardId].name}</p>
                  <p className="text-[11px] text-white/75">{TYPE_NAMES[CARDS[selInfo.cardId].type]} · {ELEMENTS[CARDS[selInfo.cardId].element].name}</p>
                </div>
                {selInfo.kind === 'mon' && <InstanceInfo g={g} side={selInfo.side} slot={selInfo.slot} />}
                <div className="max-h-24 space-y-0.5 overflow-y-auto text-[11px] leading-snug">
                  {describeCard(CARDS[selInfo.cardId]).map((l, i) => (
                    <p key={i}><b className={l.skill ? 'text-violet-300' : 'text-yellow-200'}>{l.k}:</b> {l.text}</p>
                  ))}
                  {CARDS[selInfo.cardId].kw?.map((k) => (
                    <p key={k}><b className="text-white">{KEYWORDS[k]?.name ?? k}:</b> {KEYWORDS[k]?.desc}</p>
                  ))}
                </div>
              </div>
            </div>
            <div className="mt-3">{renderActions()}</div>
          </motion.div>
        )}
        {mode && (
          <motion.div
            data-action-popup
            initial={{ y: 80, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 80, opacity: 0 }}
            className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-3 border-t-2 border-red-300 bg-red-800/95 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden"
          >
            <p className="flex-1 text-sm font-bold text-white">
              {mode.kind === 'promote'
                ? 'Pick a bench monster to become Active'
                : mode.kind === 'attach'
                  ? 'Tap a monster to attach energy'
                  : 'Tap a red-highlighted target'}
            </p>
            {!promoting && <button className="btn btn-sm" onClick={cancel}>Cancel</button>}
          </motion.div>
        )}
      </AnimatePresence>

      {/* floating action dock (desktop): sits above the selected card/monster */}
      <AnimatePresence>
        {dock && selInfo && hasActions && (() => {
          const half = (dockW || 160) / 2 + 8;
          const left = Math.min(Math.max(dock.x, half), window.innerWidth - half);
          return (
            <div
              className="pointer-events-none fixed z-[33] hidden lg:block"
              style={{ left, top: dock.y - (selInfo.kind === 'hand' ? 32 : 10), transform: 'translate(-50%, -100%)' }}
            >
              <motion.div
                key={selInfo.kind === 'hand' ? `h${selInfo.card.uid}` : `m${selInfo.slot}`}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.15 }}
              >
                <div
                  data-action-popup
                  ref={dockRef}
                  className={clsx('pointer-events-auto relative w-max max-w-[22rem] rounded-xl border border-yellow-200/60 bg-[#0a1c4a]/95 p-1.5 shadow-2xl backdrop-blur [&_.btn]:!min-w-[2.5rem]', selInfo.kind !== 'hand' && 'top-36')}
                >
                  {renderActions()}
                </div>
              </motion.div>
            </div>
          );
        })()}
      </AnimatePresence>

      {/* hand list (mobile) */}
      <AnimatePresence>
        {isMobile && showHand && !g.winner && (
          <motion.div
            key="hand-bg"
            className="fixed inset-0 z-[34] bg-black/60 lg:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowHand(false)}
          />
        )}
        {isMobile && showHand && !g.winner && (
          <motion.div
            key="hand-sheet"
            className="panel fixed inset-x-0 bottom-0 z-[35] flex max-h-[78dvh] flex-col !rounded-b-none pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 300 }}
          >
            <div className="mx-auto mt-2 h-1 w-10 shrink-0 rounded-full bg-white/40" />
            <div className="flex shrink-0 items-center justify-between px-4 py-2">
              <div>
                <p className="text-sm font-extrabold">Hand <span className="font-normal text-white/70">· {me.hand.length} cards</span></p>
                <p className="text-[11px] text-white/70">Tap a card to see its actions</p>
              </div>
              <button className="btn btn-sm !p-1.5" onClick={() => setShowHand(false)} aria-label="Close"><X size={14} /></button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-2">
              <div className="grid grid-cols-2 justify-center gap-2.5 pt-1 min-[480px]:grid-cols-3">
                {me.hand.map((c) => {
                  const ok = myTurn && usable(c);
                  const on = sel?.kind === 'hand' && sel.uid === c.uid;
                  return (
                    <Card
                      key={c.uid}
                      id={c.id}
                      size="md"
                      selected={on}
                      dim={!ok}
                      onClick={() => { sfx.click(); setMode(null); setSel({ kind: 'hand', uid: c.uid }); setShowHand(false); }}
                    />
                  );
                })}
                {me.hand.length === 0 && <p className="col-span-full px-6 py-10 text-center text-sm text-white/80">Your hand is empty</p>}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* mobile log */}
      <AnimatePresence>
        {showLog && (
          <motion.div className="fixed inset-0 z-40 flex items-end bg-black/60 lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShowLog(false)}>
            <div className="panel flex h-[62dvh] w-full flex-col !rounded-b-none p-3 text-xs" onClick={(e) => e.stopPropagation()}>
              <div className="mb-2 flex shrink-0 items-center justify-between font-extrabold"><span>Duel history</span><button onClick={() => setShowLog(false)} aria-label="Close"><X size={16} /></button></div>
              <DuelLog g={g} detail={detail} className="flex-1" />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* characters sliding in from the screen edge */}
      <CutIns items={cutIns} />
      <PendantFx items={pdFx} />
      {flyers.map((f) => <Flyer key={f.id} f={f} />)}

      <AnimatePresence>
        {intro && (
          <IntroFlip
            key="intro"
            color={intro.color}
            firstText={intro.firstText}
            onClose={() => {
              setBanner({ id: 1, text: intro.bannerText });
              setIntro(null);
            }}
          />
        )}
      </AnimatePresence>

      <PeekPanel g={g} />
      <CardDetailModal id={trapDetail} onClose={() => setTrapDetail(null)} />
      {pendantDetail && (
        <PendantDetail id={pendantDetail.id} onClose={() => setPendantDetail(null)} />
      )}
      {boonDetail && (
        <div className="fixed inset-0 z-[57] flex items-center justify-center bg-black/70 p-4" onClick={() => setBoonDetail(null)}>
          <BoonCardFace boon={BOONS[boonDetail]} fontSize={24} />
        </div>
      )}

      {/* banner */}
      <AnimatePresence>
        {banner?.cardId && (
          <motion.div
            key={banner.id}
            className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center"
            initial={{ opacity: 0, scale: 0.7 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.1 }}
            transition={{ duration: 0.25 }}
          >
            {banner.cardId && isMobile ? (
              <div className="panel flex max-w-[92vw] items-center gap-2 !rounded-full px-4 py-2 text-xs">
                <span className="shrink-0 text-base leading-none">{CARDS[banner.cardId]?.icon}</span>
                <span className="shrink-0 text-white/85">
                  {banner.trap ? 'Trap triggered' : banner.side === 'player' ? 'You played' : `${g.names.enemy} played`}
                </span>
                <b className="truncate text-white">{CARDS[banner.cardId]?.name}</b>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2">
                <span className={clsx('tcg-hex-tag text-xs', banner.side === 'player' ? 'is-me' : 'is-foe')}>
                  {banner.trap ? 'Trap triggered · ' : banner.side === 'player' ? 'You played' : `${g.names.enemy} played`}
                </span>
                <Card id={banner.cardId} size="lg" glow />
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* discard pile contents */}
      <AnimatePresence>
        {graveOf && (
          <motion.div className="fixed inset-0 z-[45] flex items-center justify-center bg-black/60 p-3" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setGraveOf(null)}>
            <div className="panel flex max-h-[80dvh] w-full max-w-2xl flex-col p-3" onClick={(e) => e.stopPropagation()}>
              <div className="mb-2 flex shrink-0 items-center justify-between text-sm font-extrabold">
                <span>{graveOf === 'player' ? 'Your discard' : `${g.names.enemy}'s discard`} · {g.players[graveOf].grave.length} cards</span>
                <button onClick={() => setGraveOf(null)} aria-label="Close"><X size={16} /></button>
              </div>
              <div className="grid min-h-0 grid-cols-3 gap-2 overflow-y-auto sm:grid-cols-5">
                {g.players[graveOf].grave.map((c, i) => <Card key={c.uid ?? i} id={c.id} size="md" />)}
                {g.players[graveOf].grave.length === 0 && <p className="col-span-full py-8 text-center text-sm text-white/70">No discarded cards yet</p>}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* concede confirmation */}
      <AnimatePresence>
        {confirmQuit && !g.winner && (
          <motion.div className="fixed inset-0 z-[55] flex items-center justify-center bg-[#031634]/80 p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="panel w-full max-w-sm space-y-3 p-5 text-center">
              <p className="text-lg font-extrabold tracking-tight">Concede?</p>
              <p className="text-sm text-white/85">You will be counted as defeated.</p>
              <div className="flex gap-2">
                <button className="btn flex-1" onClick={() => setConfirmQuit(false)}>Keep playing</button>
                <button className="btn btn-danger flex-1" onClick={() => { setConfirmQuit(false); act({ type: 'CONCEDE', side: 'player' }); }}>Concede</button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {isMobile ? (
        <MobileBoon
          offer={g.winner || flip ? null : boonShown}
          onPick={(id) => { sfx.click(); act({ type: 'BOON', side: 'player', id }); }}
        />
      ) : (
        <BoonPicker
          offer={g.winner || flip ? null : boonShown}
          onPick={(id) => act({ type: 'BOON', side: 'player', id })}
        />
      )}

      {/* result */}
      <AnimatePresence>
        {g.winner && !flip && (
          <ResultModal
            key="result"
            g={g}
            reward={reward}
            CardThumb={CardFit}
            onRematch={onRematch}
            onExit={onExit}
          />
        )}
      </AnimatePresence>
    </div>
  );
}