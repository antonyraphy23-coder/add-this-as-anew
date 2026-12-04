import type { CSSProperties } from "react";

type Props = {
  lines: string[];
  /** words (per line, by index) shown in the softer grey */
  softWords?: number[][];
  /** words (per line, by index) shown in the accent colour */
  accentWords?: number[][];
  className?: string;
};

// Text Emerge: every word lands out of a blur, staggered outward from the centre of its line,
// all lines at once.
export default function TextEmerge({ lines, softWords = [], accentWords = [], className = "" }: Props) {
  return (
    <p className={`splash-emerge ${className}`} aria-label={lines.join(" ")}>
      {lines.map((line, l) => {
        const words = line.split(" ");
        const mid = (words.length - 1) / 2;
        return (
          <span key={l} className="splash-emerge__line" aria-hidden="true">
            {words.map((w, i) => {
              const tone = accentWords[l]?.includes(i) ? " is-accent" : softWords[l]?.includes(i) ? " is-soft" : "";
              return (
                <span key={i}>
                  {i ? " " : ""}
                  <span
                    className={`splash-emerge__word${tone}`}
                    style={{ "--d": Math.abs(i - mid) * 2 } as CSSProperties}
                  >
                    {w}
                  </span>
                </span>
              );
            })}
          </span>
        );
      })}
    </p>
  );
}
