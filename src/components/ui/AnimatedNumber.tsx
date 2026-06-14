import { useEffect, useRef, useState } from "react";

export function AnimatedNumber({ value, decimals = 0, duration = 700 }: { value: number; decimals?: number; duration?: number }) {
  const [display, setDisplay] = useState(value);
  const prev = useRef(value);
  const start = useRef<number | null>(null);

  useEffect(() => {
    const from = prev.current;
    const to = value;
    start.current = null;
    let raf = 0;
    const tick = (t: number) => {
      if (start.current === null) start.current = t;
      const p = Math.min(1, (t - start.current) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setDisplay(from + (to - from) * eased);
      if (p < 1) raf = requestAnimationFrame(tick);
      else prev.current = to;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, duration]);

  return <>{display.toFixed(decimals)}</>;
}