import type { CSSProperties } from "react";
import BuilderScreen from "@/components/builder-app/Screen";
import "@/components/canvas/n_h72rwpstzz/sides.css";

const LINES = ["If you can imagine it,", "you can build it."];
const FIRST = LINES[0].split(" ").length;

// Splash (held): logo on the left, tagline on the right, both resting on one hairline loader that crosses the screen's middle.
export default function Screen() {
  return (
    <div className="splash-horizon-take">
      <BuilderScreen route="/splash?hold&tagline" />
      <p className="splash-horizon__tagline">
        {LINES.map((line, l) => (
          <span key={line} className="splash-horizon__line">
            {line.split(" ").map((w, i) => (
              <span key={i}>
                <span className="splash-horizon__word" style={{ "--i": l * FIRST + i } as CSSProperties}>{w}</span>{" "}
              </span>
            ))}
          </span>
        ))}
      </p>
      <div className="splash-horizon__loader" role="progressbar" aria-label="Starting OriginKit">
        <span className="splash-horizon__fill" />
      </div>
    </div>
  );
}
