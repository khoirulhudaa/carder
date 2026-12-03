import { AnimatePresence, motion } from 'framer-motion';

const FACE = {
  green: { bg: 'from-emerald-300 to-emerald-700', title: 'HIJAU', sub: 'Damage ×2' },
  yellow: { bg: 'from-yellow-200 to-yellow-600', title: 'KUNING', sub: 'Damage normal' },
  red: { bg: 'from-red-400 to-red-800', title: 'MERAH', sub: 'Tanpa damage' },
};

export default function FlipOverlay({ item }) {
  return (
    <AnimatePresence>
      {item && (
        <motion.div
          key={item.id}
          className="pointer-events-none fixed inset-0 z-[52] flex items-center justify-center"
          style={{ perspective: 900 }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          {item.type === 'flip' ? (
            <motion.div
              className="relative h-56 w-40"
              style={{ transformStyle: 'preserve-3d' }}
              initial={{ rotateY: 0 }}
              animate={{ rotateY: 180 }}
              transition={{ delay: 0.15, duration: 0.55 }}
            >
              <div className="absolute inset-0 grid place-items-center rounded-xl border-4 border-yellow-300 bg-[#0d1437] text-5xl font-black text-yellow-200" style={{ backfaceVisibility: 'hidden' }}>?</div>
              <div
                className={`absolute inset-0 flex flex-col items-center justify-center rounded-xl border-4 border-white bg-gradient-to-b text-white shadow-2xl ${FACE[item.color].bg}`}
                style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}
              >
                <b className="text-2xl">{FACE[item.color].title}</b>
                <span className="text-sm font-bold">{FACE[item.color].sub}</span>
              </div>
            </motion.div>
          ) : (
            <div className="flex flex-col items-center gap-3">
              <div className="flex gap-3">
                {item.results.map((on, i) => (
                  <motion.div
                    key={i}
                    className={`grid h-16 w-16 place-items-center rounded-full border-4 text-2xl font-black ${on ? 'border-yellow-100 bg-yellow-400 text-slate-900' : 'border-slate-400 bg-slate-700 text-slate-300'}`}
                    initial={{ rotateX: 0 }}
                    animate={{ rotateX: 720 }}
                    transition={{ delay: i * 0.1, duration: 0.5 }}
                  >
                    {on ? '★' : '✕'}
                  </motion.div>
                ))}
              </div>
              <span className="rounded-full bg-black/75 px-4 py-1 text-lg font-black text-white">Damage ×{item.value}</span>
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}