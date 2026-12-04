import type { CSSProperties } from "react";

// Focus Reveal: each character snaps from a soft blur into focus with a small scale-in.
// Every line starts at the same moment and staggers its own characters, so the whole text arrives together.
type Line = { words: string[]; soft?: number };

export default function FocusReveal({
  lines,
  label,
  start = 0.3,
  step = 22,
  className = "",
}: {
  lines: Line[];
  label: string;
  start?: number;
  step?: number;
  className?: string;
}) {
  return (
    <p
      className={`splash-fr-tagline ${className}`}
      aria-label={label}
      style={{ "--fr-start": `${start}s`, "--fr-step": `${step}ms` } as CSSProperties}
    >
      {lines.map((line, l) => {
        let i = 0;
        return (
          <span key={l} className="splash-fr-tagline__line" aria-hidden="true">
            {line.words.map((w, wi) => (
              <span key={wi}>
                {wi ? " " : ""}
                <span className={`splash-fr-tagline__word${wi < (line.soft ?? 0) ? " is-soft" : ""}`}>
                  {Array.from(w).map((c, ci) => (
                    <span
                      key={ci}
                      className="splash-fr-tagline__char"
                      style={{ "--i": i++ } as CSSProperties}
                    >
                      {c}
                    </span>
                  ))}
                </span>
              </span>
            ))}
          </span>
        );
      })}
    </p>
  );
}
