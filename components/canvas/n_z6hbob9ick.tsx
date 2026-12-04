import BuilderScreen from "@/components/builder-app/Screen";
import "@/components/canvas/n_3drp5uzaua/caps.css";
import "@/components/canvas/n_3drp5uzaua/orbit.css";
import "@/components/canvas/n_z6hbob9ick/stacked.css";

// Splash (held) with the logo and the whole caps tagline fading in together and staying still,
// plus the stacked orbit spinner whose label melts (Text Morph) from Starting up → Loading projects → Ready
// as the ring closes.
export default function Screen() {
  return (
    <div className="splash-caps-take splash-morph-take">
      <BuilderScreen route="/splash?hold&tagline" />
      <div className="splash-orbit-loader is-stacked" role="status" aria-live="polite">
        <svg className="splash-morph-svg" aria-hidden="true" focusable="false">
          <defs>
            <filter id="splash-morph-goo">
              <feColorMatrix
                in="SourceGraphic"
                type="matrix"
                values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 255 -140"
              />
            </filter>
          </defs>
        </svg>
        <svg className="splash-orbit-loader__ring" viewBox="0 0 18 18" fill="none" aria-hidden="true">
          <circle className="splash-orbit-loader__track" cx="9" cy="9" r="7.5" strokeWidth="1.25" />
          <circle
            className="splash-orbit-loader__arc"
            cx="9" cy="9" r="7.5" strokeWidth="1.25" strokeLinecap="round"
            strokeDasharray="11.8 47.1"
          />
          <circle
            className="splash-orbit-loader__done"
            cx="9" cy="9" r="7.5" strokeWidth="1.25" strokeLinecap="round"
            strokeDasharray="47.13 47.13"
          />
        </svg>
        <span className="splash-orbit-loader__labels splash-morph-labels">
          <span className="splash-orbit-loader__label splash-morph-label is-start">Starting up</span>
          <span className="splash-orbit-loader__label splash-morph-label is-loading" aria-hidden="true">Loading projects</span>
          <span className="splash-orbit-loader__label splash-morph-label is-ready" aria-hidden="true">Ready</span>
        </span>
      </div>
    </div>
  );
}
