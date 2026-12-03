import { useEffect, useState } from 'react';
import { SkillSwapMark } from './SkillSwapLogo';

// Plays cleanly once per browser page load / refresh without replaying during client-side navigation
let hasPlayedIntro = false;

export const BrandSplashIntro = ({ onComplete }) => {
  const [phase, setPhase] = useState(() => {
    if (hasPlayedIntro) return 'done';
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      hasPlayedIntro = true;
      return 'done';
    }
    return 'entering';
  });

  useEffect(() => {
    if (phase === 'done') {
      onComplete?.();
      return undefined;
    }

    hasPlayedIntro = true;

    const exitTimer = setTimeout(() => {
      setPhase('exiting');
    }, 1000);

    const doneTimer = setTimeout(() => {
      setPhase('done');
      onComplete?.();
    }, 1450);

    return () => {
      clearTimeout(exitTimer);
      clearTimeout(doneTimer);
    };
    // Run once on initial landing mount; timeouts handle entering -> exiting -> done
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (phase === 'done') return null;

  return (
    <div
      aria-label="SkillSwap loading introduction"
      onClick={() => {
        hasPlayedIntro = true;
        setPhase('done');
        onComplete?.();
      }}
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-white transition-all duration-450 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        phase === 'exiting' ? 'pointer-events-none -translate-y-3 opacity-0' : 'opacity-100'
      }`}
    >
      <div className="flex flex-col items-center px-6 text-center">
        <div className="animate-splash-mark rounded-2xl p-1 shadow-[0_12px_36px_rgba(67,56,202,0.18)]">
          <SkillSwapMark size={64} variant="color" />
        </div>

        <div className="animate-splash-word mt-5">
          <p className="font-display text-3xl font-extrabold tracking-tight text-[#172033]">
            Skill<span className="text-[#4338CA]">Swap</span>
          </p>
          <p className="mt-1.5 text-sm font-medium text-[#64748B]">
            Learn together. Grow together.
          </p>
        </div>

        <div className="mt-7 h-1 w-36 overflow-hidden rounded-full bg-[#EEF2FF]">
          <div className="animate-splash-bar h-full w-full rounded-full bg-[#4338CA]" />
        </div>
      </div>
    </div>
  );
};
