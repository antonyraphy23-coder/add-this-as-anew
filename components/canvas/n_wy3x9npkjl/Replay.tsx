"use client";

import { useEffect, useRef, type ReactNode } from "react";

// Replays every CSS animation inside it: every `every` ms, and on a click,
// so the whole opening (grey breathing logo → sheen → colour and "Ready") keeps showing on the canvas.
export default function Replay({ children, every = 7000, className = "" }: { children: ReactNode; every?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // Switch each animated element's animations off for a frame and back on, so every one starts over,
    // finished ones included (those no longer show in getAnimations()). The fire keeps burning.
    const restart = () => {
      const nodes = Array.from(el.querySelectorAll<HTMLElement>("*")).filter(
        (n) => !n.closest(".splash-fire") && getComputedStyle(n).animationName !== "none"
      );
      nodes.forEach((n) => n.style.setProperty("animation-name", "none", "important"));
      void el.offsetWidth;
      nodes.forEach((n) => n.style.removeProperty("animation-name"));
    };
    const onClick = () => restart();
    el.addEventListener("click", onClick);
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const t = reduced ? undefined : window.setInterval(restart, every);
    return () => { el.removeEventListener("click", onClick); if (t) clearInterval(t); };
  }, [every]);

  return <div ref={ref} className={className}>{children}</div>;
}
