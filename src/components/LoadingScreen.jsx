import { motion, useReducedMotion } from 'framer-motion';
import { useEffect, useState } from 'react';
import CardBackFace from './cardBackFace.jsx';

export default function LoadingScreen() {
  const reduce = useReducedMotion();
  const [progress, setProgress] = useState(8);

  // perkiraan: naik cepat lalu melambat, berhenti di bawah 100 sampai data siap
  useEffect(() => {
    const t = setInterval(() => setProgress((p) => p + (95 - p) * 0.08), 150);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="page-root flex h-[100dvh] flex-col items-center justify-center gap-8 px-6 text-white">
      {/* tiga kartu tertutup */}
      <div className="flex items-end justify-center">
        {[-1, 0, 1].map((k) => (
          <motion.div
            key={k}
            className={k === 0 ? 'z-10 drop-shadow-2xl' : '-mx-6 drop-shadow-xl'}
            style={{ rotate: k * 12, y: k === 0 ? -12 : 0 }}
          >
            <motion.div
              animate={reduce ? undefined : { y: [0, -10, 0] }}
              transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut', delay: (k + 1) * 0.2 }}
            >
              <CardBackFace className={k === 0 ? '!text-[13px]' : '!text-[10px]'} />
            </motion.div>
          </motion.div>
        ))}
      </div>

      <div className="w-full max-w-xs mt-2">
        <div className="mb-1.5 flex justify-between text-xs font-bold uppercase tracking-wide">
          <span>Memuat…</span>
          <span className="tabular-nums text-[#35f2c0]">{Math.round(progress)}%</span>
        </div>
        <div
          role="progressbar"
          aria-label="Memuat"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progress)}
          className="h-3 overflow-hidden border-2 border-white bg-[#0b1238]/70"
        >
          <div
            className="h-full bg-gradient-to-r from-pink-500 to-[#35f2c0] transition-[width] duration-150"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>
    </div>
  );
}