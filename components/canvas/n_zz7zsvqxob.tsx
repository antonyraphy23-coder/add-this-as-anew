import type { CSSProperties } from "react";
import BuilderScreen from "@/components/builder-app/Screen";
import "@/components/canvas/n_zz7zsvqxob/sides.css";

const LINES = ["If you can imagine it,", "you can build it."];

// Splash (held): logo on the left, tagline on the right, top-aligned just above the screen's middle; the tagline rises line by line, the orbit loader sits at the bottom centre.
export default function Screen() {
  return (
    <div className="splash-sides-take">
      <BuilderScreen route="/splash?hold&tagline" />
      <div className="splash-sides__right">
        <p className="splash-sides__tagline">
          {LINES.map((line, l) => (
            <span key={line} className="splash-sides__line">
              <span className="splash-sides__rise" style={{ "--l": l } as CSSProperties}>{line}</span>{" "}
            </span>
          ))}
        </p>
      </div>
      <div className="splash-sides__orbit" role="progressbar" aria-label="Starting OriginKit">
        <svg className="splash-sides__ring" viewBox="0 0 18 18" fill="none" aria-hidden="true">
          <circle className="is-track" cx="9" cy="9" r="7.5" />
          <circle className="is-arc" cx="9" cy="9" r="7.5" />
          <circle className="is-done" cx="9" cy="9" r="7.5" />
        </svg>
        <span className="splash-sides__labels" aria-hidden="true">
          <span className="is-start">Starting up</span>
          <span className="is-ready">Ready</span>
        </span>
      </div>
    </div>
  );
}
