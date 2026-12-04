import type { CSSProperties } from "react";

type Props = {
  text: string;
  className?: string;
};

// Focus Reveal: the line is pulled into focus word by word, left to right,
// each word fading up from a soft blur until it sits sharp.
export default function FocusReveal({ text, className = "" }: Props) {
  const words = text.split(" ");
  return (
    <p className={`splash-focus ${className}`} aria-label={text}>
      {words.map((w, i) => (
        <span key={i} aria-hidden="true">
          {i ? " " : ""}
          <span className="splash-focus__word" style={{ "--i": i } as CSSProperties}>
            {w}
          </span>
        </span>
      ))}
    </p>
  );
}
