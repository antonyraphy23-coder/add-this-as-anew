"use client";

import type { CSSProperties } from "react";
import BuilderScreen from "@/components/builder-app/Screen";
import "@/components/canvas/n_x1dzl8vkr1/shafts.css";

const TAGLINE = "If you can imagine it, you can build it.";

// Splash (held): the orange fire, the mark on the centre, the tagline under it.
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
    </div>
  );
}
