"use client";

import type { CSSProperties } from "react";
import BuilderScreen from "@/components/builder-app/Screen";
import "@/components/canvas/n_7hd6zbnm4o/shafts.css";

const TAGLINE = "If you can imagine it, you can build it.";

// Splash (held): the orange fire, the mark on the centre, the tagline under it, the orbit loader at the bottom.
export default function Screen() {
  return (
    <div className="shafts-mono-take">
      <BuilderScreen route="/splash?hold&tagline" />
      <img className="shafts-mono__mark" src="/assets/logo.svg" alt="" width={84} height={84} />
      <p className="shafts-mono__tagline">
        {TAGLINE.split(" ").map((word, i) => (
          <span key={i}>
            <span className="shafts-mono__w" style={{ "--i": i } as CSSProperties}>{word}</span>{" "}
            {word.endsWith(",") && <br />}
          </span>
        ))}
      </p>
      <div className="shafts-mono__orbit" role="progressbar" aria-label="Starting OriginKit">
        <svg className="shafts-mono__ring" viewBox="0 0 18 18" fill="none" aria-hidden="true">
          <circle className="is-track" cx="9" cy="9" r="7.5" />
          <circle className="is-arc" cx="9" cy="9" r="7.5" />
          <circle className="is-done" cx="9" cy="9" r="7.5" />
        </svg>
        <span className="shafts-mono__labels" aria-hidden="true">
          <span className="is-start">Starting up</span>
          <span className="is-ready">Ready</span>
        </span>
      </div>
    </div>
  );
}
