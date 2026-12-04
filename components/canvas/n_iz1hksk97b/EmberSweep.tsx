import type { CSSProperties } from "react";

// Text colour sweep: one band of flame colours crosses every letter, line after line, then leaves them white.
export default function EmberSweep({ lines }: { lines: string[] }) {
  return (
    <p className="splash-emerge" aria-label={lines.join(" ")}>
      {lines.map((line, l) => {
        const start = lines.slice(0, l).join("").length;
        return (
          <span key={l} className="splash-emerge__line" aria-hidden="true">
            {Array.from(line).map((letter, i) => (
              <span key={i} className="splash-ember__letter" style={{ "--i": start + i } as CSSProperties}>
                {letter}
              </span>
            ))}
          </span>
        );
      })}
    </p>
  );
}
