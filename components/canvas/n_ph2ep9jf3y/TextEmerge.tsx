import type { CSSProperties } from "react";

type Props = {
  lines: string[];
  /** words (per line, by index) shown in the softer grey */
  softWords?: number[][];
  className?: string;
};

// Text Emerge: every word scales up out of a blur, staggered outward from the centre of its line,
// all lines at once. Each line carries its text as data-text for an optional shimmer overlay.
export default function TextEmerge({ lines, softWords = [], className = "" }: Props) {
  return (
    <p className={`splash-emerge ${className}`} aria-label={lines.join(" ")}>
      {lines.map((line, l) => {
        const words = line.split(" ");
        const mid = (words.length - 1) / 2;
        return (
          <span key={l} className="splash-emerge__line" data-text={line} aria-hidden="true">
            {words.map((w, i) => (
              <span key={i}>
                {i ? " " : ""}
                <span
                  className={`splash-emerge__word${softWords[l]?.includes(i) ? " is-soft" : ""}`}
                  style={{ "--d": Math.abs(i - mid) * 2 } as CSSProperties}
                >
                  {w}
                </span>
              </span>
            ))}
          </span>
        );
      })}
    </p>
  );
}
