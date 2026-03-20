import { useEffect, useMemo, useRef, useState } from 'react';

/**
 * useAnimatedNumber
 * Smoothly interpolates between numbers over `durationMs`.
 * Uses requestAnimationFrame for 60fps cap and minimal layout work.
 */
export default function useAnimatedNumber(value, { durationMs = 500 } = {}) {
  const [display, setDisplay] = useState(Number(value) || 0);
  const rafRef = useRef(null);
  const fromRef = useRef(display);
  const startRef = useRef(0);

  const target = useMemo(() => Number(value) || 0, [value]);

  useEffect(() => {
    const from = Number(fromRef.current) || 0;
    const to = target;
    if (from === to) {
      setDisplay(to);
      return;
    }

    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    startRef.current = performance.now();

    const tick = (now) => {
      const t = Math.min(1, (now - startRef.current) / durationMs);
      // Ease-out cubic
      const eased = 1 - Math.pow(1 - t, 3);
      const next = from + (to - from) * eased;
      setDisplay(next);
      if (t < 1) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        fromRef.current = to;
      }
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target, durationMs]);

  return display;
}

