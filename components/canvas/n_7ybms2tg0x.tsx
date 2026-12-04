"use client";

import { useState, type CSSProperties } from "react";
import BuilderScreen from "@/components/builder-app/Screen";
import "@/components/canvas/n_7ybms2tg0x/caps.css";

// Each line: the quiet lead-in (soft grey) and the words that carry it (full white).
const LINES: { soft: string; strong: string }[] = [
  { soft: "If you can", strong: "imagine it," },
  { soft: "You can", strong: "build it." },
];

function Line({ soft, strong, n }: { soft: string; strong: string; n: number }) {
  const text = `${soft} ${strong}`;
  const chars = Array.from(text);
  const mid = (chars.length - 1) / 2;
  return (
    <span className={`splash-cine-line l${n}`} aria-hidden="true">
      {chars.map((ch, i) => {
        const o = i - mid; // signed distance from the centre: sets spread and stagger
        const cls = [
          "splash-cine-ch",
          i < soft.length ? "is-soft" : "",
          ch === " " ? "is-space" : "",
        ].join(" ");
        return (
          <span
            key={i}
            className={cls}
            style={{ "--o": o.toFixed(2), "--d": Math.abs(o).toFixed(2) } as CSSProperties}
          >
            {ch === " " ? " " : ch}
          </span>
        );
      })}
    </span>
  );
}

// Splash (held) with a film-title tagline: letters converge into focus, then the flame mark pulls focus.
export default function Screen() {
  const [run, setRun] = useState(0); // the splash replays itself on click; the title follows in step
  return (
    <div className="splash-cine-take" onClick={() => setRun((r) => r + 1)}>
      <BuilderScreen route="/splash?hold&tagline" />
      <div className="splash-cine-title" key={run}>
        <p className="splash-cine-lines" aria-label="If you can imagine it, you can build it.">
          {LINES.map((l, i) => (
            <Line key={i} soft={l.soft} strong={l.strong} n={i + 1} />
          ))}
        </p>
      </div>
    </div>
  );
}
