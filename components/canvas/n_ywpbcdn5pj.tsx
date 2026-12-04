import type { CSSProperties } from "react";
import BuilderScreen from "@/components/builder-app/Screen";
import "@/components/canvas/n_ywpbcdn5pj/lockup.css";

const LINES = ["If you can imagine it,", "you can build it."];
const FIRST = LINES[0].split(" ").length;

// Splash (held): mark, wordmark, divider and tagline as one centred row, the orbit loader at the bottom of the screen.
export default function Screen() {
  return (
    <div className="splash-lockup-take">
      <BuilderScreen route="/splash?hold&tagline" />
      <div className="splash-lockup">
        <div className="splash-lockup__brand">
          <img className="splash-lockup__mark" src="/assets/logo.svg" alt="" width={84} height={84} />
          <span className="splash-lockup__name">OriginKit</span>
        </div>
        <span className="splash-lockup__rule" aria-hidden="true" />
        <p className="splash-lockup__tagline">
          {LINES.map((line, l) => (
            <span key={line} className="splash-lockup__line">
              {line.split(" ").map((w, i) => (
                <span key={i}>
                  <span className="splash-lockup__word" style={{ "--i": l * FIRST + i } as CSSProperties}>{w}</span>{" "}
                </span>
              ))}
            </span>
          ))}
        </p>
      </div>
      <div className="splash-lockup__orbit" role="progressbar" aria-label="Starting OriginKit">
        <svg className="splash-lockup__ring" viewBox="0 0 18 18" fill="none" aria-hidden="true">
          <circle className="is-track" cx="9" cy="9" r="7.5" />
          <circle className="is-arc" cx="9" cy="9" r="7.5" />
          <circle className="is-done" cx="9" cy="9" r="7.5" />
        </svg>
        <span className="splash-lockup__labels" aria-hidden="true">
          <span className="is-start">Starting up</span>
          <span className="is-ready">Ready</span>
        </span>
      </div>
    </div>
  );
}
