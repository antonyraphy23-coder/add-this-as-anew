"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

// A selected-layer frame: four L-shaped corner brackets and a live "W × H" size chip.
export default function Frame({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState("480 × 132");

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => setSize(`${Math.round(el.offsetWidth)} × ${Math.round(el.offsetHeight)}`);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div ref={ref} className="splash-precision-frame">
      <span className="splash-precision-frame__corner is-tl" aria-hidden="true" />
      <span className="splash-precision-frame__corner is-tr" aria-hidden="true" />
      <span className="splash-precision-frame__corner is-bl" aria-hidden="true" />
      <span className="splash-precision-frame__corner is-br" aria-hidden="true" />
      {children}
      <span className="splash-precision-frame__size" aria-hidden="true">{size}</span>
    </div>
  );
}
