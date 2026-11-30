import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CuratorProfileData } from '../data/portfolioData';

interface PreloaderProps {
  profile: CuratorProfileData;
  onComplete: () => void;
}

export function Preloader({ profile, onComplete }: PreloaderProps) {
  const [progress, setProgress] = useState(0);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setProgress(100);
      setVisible(false);
      onComplete();
      return;
    }

    const duration = 1150;
    const start = performance.now();
    let frameId = 0;

    const tick = (now: number) => {
      const elapsed = now - start;
      const ratio = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - ratio, 3);
      setProgress(Math.round(eased * 100));

      if (ratio < 1) {
        frameId = requestAnimationFrame(tick);
      } else {
        setTimeout(() => {
          setVisible(false);
          onComplete();
        }, 160);
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [onComplete]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="clean-preloader"
          initial={{ opacity: 1, y: 0 }}
          exit={{
            y: '-100%',
            transition: { duration: 0.62, ease: [0.16, 1, 0.3, 1] },
          }}
          className="fixed inset-0 z-50 flex flex-col justify-between bg-imperial-banner text-white px-6 sm:px-12 py-10 overflow-hidden no-print"
          aria-label="Загрузка портфолио"
          role="status"
        >
          {/* Delicate editorial outer frame */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-4 sm:inset-7 rounded-2xl border border-white/10"
          />

          <div className="relative flex items-center justify-between text-xs text-slate-300/85 max-w-6xl w-full mx-auto">
            <span className="font-mono-num tracking-wider">2026</span>
            <span className="font-medium">Группа {profile.groupName}</span>
          </div>

          <div className="relative max-w-3xl w-full mx-auto text-center">
            <div className="inline-flex items-center gap-3 mb-5" aria-hidden="true">
              <span className="w-10 h-px bg-[#F5C431]/55" />
              <span className="w-1.5 h-1.5 rotate-45 bg-[#F5C431]" />
              <span className="w-10 h-px bg-[#F5C431]/55" />
            </div>

            <motion.p
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="text-xs sm:text-sm font-medium text-[#F5C431] tracking-wide mb-3"
            >
              {profile.contestTitle}
            </motion.p>
            <div className="overflow-hidden">
              <motion.h1
                initial={{ y: '100%' }}
                animate={{ y: 0 }}
                transition={{ duration: 0.55, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
                className="font-display text-4xl sm:text-6xl lg:text-7xl font-bold tracking-tight text-white"
              >
                ПОРТФОЛИО
              </motion.h1>
            </div>
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.9 }}
              transition={{ duration: 0.4, delay: 0.24 }}
              className="text-sm sm:text-base text-slate-200 mt-5 font-medium"
            >
              {profile.fullName}
            </motion.p>
          </div>

          <div className="relative max-w-6xl w-full mx-auto">
            <div className="h-[2px] w-full bg-white/15 overflow-hidden mb-3 rounded-full">
              <div
                className="h-full bg-gradient-to-r from-[#F5C431] via-[#FFE07D] to-[#F5C431] origin-left"
                style={{ transform: `scaleX(${progress / 100})` }}
              />
            </div>
            <div className="flex items-center justify-between text-xs text-slate-300/85">
              <button
                type="button"
                onClick={() => {
                  setVisible(false);
                  onComplete();
                }}
                className="hover:text-white transition-colors"
              >
                Пропустить
              </button>
              <span className="font-mono-num text-[#F5C431]">{progress}%</span>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
