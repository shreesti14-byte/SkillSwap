import { useEffect, useRef, useState } from 'react';

const DIRECTION_CLASSES = {
  up: 'translate-y-5 opacity-0',
  down: '-translate-y-5 opacity-0',
  left: 'translate-x-5 opacity-0',
  right: '-translate-x-5 opacity-0',
  scale: 'scale-[0.97] opacity-0',
};

export const RevealOnScroll = ({
  children,
  delay = 0,
  direction = 'up',
  className = '',
}) => {
  const ref = useRef(null);
  const [visible, setVisible] = useState(() => {
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      return true;
    }
    return false;
  });

  useEffect(() => {
    if (visible) return undefined;
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return undefined;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -24px 0px' }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [visible]);

  const hiddenClass = DIRECTION_CLASSES[direction] || DIRECTION_CLASSES.up;

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={`transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        visible ? 'translate-x-0 translate-y-0 scale-100 opacity-100' : hiddenClass
      } ${className}`}
    >
      {children}
    </div>
  );
};

export const AnimatedCounter = ({ value, suffix = '' }) => {
  const ref = useRef(null);
  const [displayValue, setDisplayValue] = useState(0);
  const numericTarget = typeof value === 'number' && !Number.isNaN(value) ? value : null;

  useEffect(() => {
    if (numericTarget === null) return undefined;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      setDisplayValue(numericTarget);
      return undefined;
    }

    const el = ref.current;
    let frameId = null;
    let started = false;

    const startCounting = () => {
      if (started) return;
      started = true;
      const duration = 950;
      const startTime = performance.now();

      const tick = (now) => {
        const progress = Math.min((now - startTime) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        setDisplayValue(Math.round(eased * numericTarget));
        if (progress < 1) {
          frameId = requestAnimationFrame(tick);
        }
      };

      frameId = requestAnimationFrame(tick);
    };

    if (!el || typeof IntersectionObserver === 'undefined') {
      startCounting();
      return () => {
        if (frameId) cancelAnimationFrame(frameId);
      };
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          startCounting();
          observer.disconnect();
        }
      },
      { threshold: 0.25 }
    );

    observer.observe(el);
    return () => {
      observer.disconnect();
      if (frameId) cancelAnimationFrame(frameId);
    };
  }, [numericTarget]);

  return (
    <span ref={ref} className="tabular-nums">
      {numericTarget !== null ? `${displayValue}${suffix}` : '—'}
    </span>
  );
};
