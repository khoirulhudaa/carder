  import clsx from 'clsx';
import { motion } from 'framer-motion';
import { Coins, Home, RotateCcw, Skull } from 'lucide-react';
import { BOONS } from '../data/boons.js';
import PendantBox from './PendantBox.jsx';
import { getPendant } from '../data/pendants.js';
import { CARDS } from '../data/cards.js';
import { START_LP } from '../engine/constants.js';
import { KO_TO_WIN } from '../engine/engine.js';

  // alasan dari engine -> kalimat yang lebih jelas
  function reasonText(reason = '', won) {
    const who = won ? 'Opponent' : 'You';
    if (reason === 'LP habis') return `${who} ran out of LP`;
    if (reason === 'Menyerah') return `${who} conceded`;
    if (reason === 'Tidak punya monster') return `${who} had no monsters left`;
    if (reason === 'Semua monster habis') return 'All monsters were defeated';
    if (reason.startsWith('Mengalahkan')) return `${won ? 'You' : 'Opponent'} defeated ${KO_TO_WIN} monsters`;
    if (reason.startsWith('Batas')) return 'Turn limit reached';
    return reason;
  }

  function Side({ g, side, CardThumb }) {
    const p = g.players[side];
    const mine = side === 'player';
    const winner = g.winner === side;
    const prizes = p.prizes || [];
    const picks = p.picks || [];

    return (
      <section
        className={clsx(
          'space-y-3 rounded-lg border p-3 text-left',
          winner ? 'border-yellow-300/80 bg-yellow-300/10' : 'border-red-300/80 bg-black/30',
        )}
      >

        <div>
          <div className="flex justify-between text-xs">
            <span className="text-white/70">LP</span>
            <b className="tabular-nums text-white">{p.lp} / {START_LP}</b>
          </div>
          <div className="mt-1 h-2 overflow-hidden rounded-full bg-black/50">
            <motion.div
              className={clsx('h-full', mine ? 'bg-sky-400' : 'bg-red-400')}
              initial={{ width: 0 }}
              animate={{ width: `${Math.min(100, (p.lp / START_LP) * 100)}%` }}
              transition={{ delay: 1.3, duration: 0.7 }}
            />
          </div>
        </div>

        <div>
          <p className="mb-1 flex items-center gap-1 text-xs text-white/70">
            <Skull size={12} /> Defeated {prizes.length}/{KO_TO_WIN}
          </p>
          <div className="grid grid-cols-4 gap-1">
            {Array.from({ length: KO_TO_WIN }, (_, i) => (
              <div
                key={i}
                title={prizes[i] ? CARDS[prizes[i]].name : 'Empty'}
                className={clsx(
                  'relative aspect-[10/16] overflow-hidden rounded',
                  !prizes[i] && 'border border-dashed border-white/30',
                )}
              >
                {prizes[i] && <CardThumb id={prizes[i]} hideStats />}
              </div>
            ))}
          </div>
        </div>

        <div>
          <p className="mb-1 text-xs text-white/70">Pendants</p>
          {(p.pendants || []).length === 0 ? (
            <span className="text-xs text-white/40">None</span>
          ) : (
            <div className="grid grid-cols-4 gap-1.5">
              {p.pendants.map((id) => {
                const pd = getPendant(id);
                if (!pd) return null;
                return (
                  <div key={id} className="flex min-w-0 flex-col items-center gap-0.5" title={`${pd.name}: ${pd.desc}`}>
                    <PendantBox id={id} size={40} />
                    <span className="w-full truncate text-center text-[9px] font-bold leading-tight text-white/80">{pd.name}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div>
          <p className="mb-1 text-xs text-white/70">Boons</p>
          <div className="flex min-h-[1.5rem] flex-wrap gap-1">
            {picks.length === 0 && <span className="text-xs text-white/40">None</span>}
            {picks.map((id, i) => (
              <span
                key={`${id}-${i}`}
                title={BOONS[id].desc}
                className={clsx(
                  'rounded-full border px-2 py-0.5 text-[11px] text-white',
                  BOONS[id].kind === 'blessing' ? 'border-yellow-200/60 bg-sky-700/60' : 'border-fuchsia-300/60 bg-fuchsia-800/60',
                )}
              >
                {BOONS[id].icon} {BOONS[id].name}
              </span>
            ))}
          </div>
        </div>
      </section>
    );
  }

  export default function ResultModal({ g, reward, CardThumb, onRematch, onExit }) {
    const won = g.winner === 'player';
    return (
      <motion.div
        className="fixed inset-0 z-[56] flex items-center justify-center bg-[#031634]/85 p-3 backdrop-blur-sm"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1 }}
      >
        <motion.div
          role="dialog"
          aria-modal="true"
          className={clsx(
            'flex max-h-[94dvh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border-2 bg-[#0a1c4a] shadow-2xl',
            won ? 'border-yellow-300' : 'border-red-400',
          )}
          initial={{ scale: 0.85, y: 30 }}
          animate={{ scale: 1, y: 0 }}
          transition={{ delay: 1, type: 'spring', damping: 18 }}
        >
          <header
            className={clsx(
              'shrink-0 bg-gradient-to-b px-3 py-4 text-center',
              won ? 'from-yellow-500/50 to-transparent' : 'from-red-600/50 to-transparent',
            )}
          >
            <h2
              className={clsx('mt-1 italic text-4xl font-black uppercase tracking-wider', won ? 'text-yellow-200' : 'text-red-300')}
              style={{ textShadow: '0 3px 0 rgba(0,0,0,.5)' }}
            >
              {won ? 'Victory' : 'Defeat'}
            </h2>
            <p className="text-sm text-white/90">{reasonText(g.reason, won)}</p>
            <br />
            <div className="mt-2 w-full flex items-center justify-center gap-2 text-xs font-bold text-white">
              <div className="w-1/2 rounded-lg bg-transparent text-center px-3 py-3 text-white border border-white">{g.turn} turns</div>
              {reward != null && (
                <span className="w-1/2 flex items-center gap-1 text-center justify-center rounded-lg bg-transparent px-3 py-3 text-white border border-white">
                  <Coins size={13} /> +{reward} coins
                </span>
              )}
            </div>
          </header>

          <div className="grid min-h-0 grid-cols-2 items-start gap-2 overflow-y-auto px-3 pb-3">
            <Side g={g} side="player" CardThumb={CardThumb} />
            <Side g={g} side="enemy" CardThumb={CardThumb} />
          </div>

          <footer className="grid shrink-0 grid-cols-2 gap-2 border-t border-white/10 px-3 py-1 pb-4">
            <button className="btn" onClick={onExit}><Home size={15} /> Menu</button>
            <button className="btn btn-primary" onClick={onRematch}><RotateCcw size={15} /> Rematch</button>
          </footer>
        </motion.div>
      </motion.div>
    );
  }