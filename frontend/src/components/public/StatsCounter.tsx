'use client';

import { useEffect, useRef, useState } from 'react';
import { useInView, useReducedMotion } from '@/hooks/useMotion';

function Counter({ value, suffix }: { value: number; suffix?: string | null }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { rootMargin: '0px 0px -40px 0px' });
  const reduce = useReducedMotion();
  const [n, setN] = useState(0);

  useEffect(() => {
    if (!inView) return;
    if (reduce) return setN(value);
    const duration = 1800;
    const start = performance.now();
    let raf = 0;
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / duration);
      setN(Math.round(value * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, value, reduce]);

  return (
    <span ref={ref}>
      <span className="visually-hidden">{`${value.toLocaleString('en-IN')}${suffix ?? ''}`}</span>
      <span aria-hidden="true">
        {n.toLocaleString('en-IN')}
        {suffix}
      </span>
    </span>
  );
}

export default function StatsCounter({ items }: { items: { id: string; label: string; value: number; suffix: string | null; icon: React.ReactNode }[] }) {
  return (
    <div className="row g-4 justify-content-center">
      {items.map((s) => (
        <div key={s.id} className="col-6 col-md-4 col-lg">
          <div className="stat-item">
            <div className="stat-icon">{s.icon}</div>
            <div className="stat-value">
              <Counter value={s.value} suffix={s.suffix} />
            </div>
            <div className="stat-label">{s.label}</div>
          </div>
        </div>
      ))}
    </div>
  );
}
