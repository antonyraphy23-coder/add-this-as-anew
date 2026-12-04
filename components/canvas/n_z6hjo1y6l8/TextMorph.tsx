"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";

type Props = {
  /** the lines, in order; the last one stays */
  items: string[];
  /** when each line after the first takes over, in ms from mount */
  at: number[];
  className?: string;
};

// Text Morph: one line becomes the next. Letters the two lines share in place stay still,
// the rest blur up and away while the new ones settle in, and the box eases to the new width.
export default function TextMorph({ items, at, className = "" }: Props) {
  const [index, setIndex] = useState(0);
  const [prev, setPrev] = useState<number | null>(null);
  const [width, setWidth] = useState<number | undefined>(undefined);
  const measure = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const timers = at.slice(0, items.length - 1).map((ms, i) =>
      window.setTimeout(() => {
        setPrev(i);
        setIndex(i + 1);
      }, ms),
    );
    return () => timers.forEach(clearTimeout);
  }, [items, at]);

  useLayoutEffect(() => {
    if (measure.current) setWidth(measure.current.getBoundingClientRect().width);
  }, [index]);

  const current = items[index];
  const before = prev !== null ? items[prev] : "";
  const isFinal = index === items.length - 1;

  return (
    <span
      className={`splash-morph${isFinal ? " is-final" : ""} ${className}`}
      style={{ width }}
      aria-live="polite"
    >
      <span ref={measure} className="splash-morph__measure" aria-hidden="true">{current}</span>
      <span className="sr-only">{current}</span>
      {prev !== null && (
        <span key={`out-${prev}`} className="splash-morph__text is-out" aria-hidden="true">
          {[...before].map((c, i) => (
            <span
              key={i}
              className="splash-morph__char"
              style={{ "--i": i, ...(current[i] === c ? { opacity: 0, animation: "none" } : null) } as CSSProperties}
            >
              {c}
            </span>
          ))}
        </span>
      )}
      <span key={`in-${index}`} className="splash-morph__text is-in" aria-hidden="true">
        {[...current].map((c, i) => (
          <span
            key={i}
            className="splash-morph__char"
            style={{ "--i": i, ...(prev !== null && before[i] === c ? { animation: "none" } : null) } as CSSProperties}
          >
            {c}
          </span>
        ))}
      </span>
    </span>
  );
}
