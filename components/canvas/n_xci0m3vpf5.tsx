import type { CSSProperties } from "react";
import BuilderScreen from "@/components/builder-app/Screen";
import "@/components/canvas/n_xci0m3vpf5/sides.css";

const LINES = ["If you can imagine it,", "you can build it."];
const FIRST = LINES[0].split(" ").length;
const STATUSES = ["Starting up", "Loading your projects", "Almost ready"];

// Splash (held): logo on the left, tagline on the right, top-aligned just above the screen's middle; under the tagline, a rotating status and a 0 to 100% count.
export default function Screen() {
  return (
    <div className="splash-sides-take">
      <BuilderScreen route="/splash?hold&tagline" />
      <div className="splash-sides__right">
        <p className="splash-sides__tagline">
          {LINES.map((line, l) => (
            <span key={line} className="splash-sides__line">
              {line.split(" ").map((w, i) => (
                <span key={i}>
                  <span className="splash-sides__word" style={{ "--i": l * FIRST + i } as CSSProperties}>{w}</span>{" "}
                </span>
              ))}
            </span>
          ))}
        </p>
        <div className="splash-sides__row" role="progressbar" aria-label="Starting OriginKit">
          <span className="splash-sides__status" aria-hidden="true">
            {STATUSES.map((status) => (
              <span key={status} className="splash-sides__phrase">
                {status.split(" ").map((w, i) => (
                  <span key={i}>
                    <span className="splash-sides__step" style={{ "--i": i } as CSSProperties}>{w}</span>{" "}
                  </span>
                ))}
              </span>
            ))}
          </span>
          <span className="splash-sides__count" aria-hidden="true" />
        </div>
      </div>
    </div>
  );
}
