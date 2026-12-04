import BuilderScreen from "@/components/builder-app/Screen";
import "@/components/canvas/n_3drp5uzaua/caps.css";
import "@/components/canvas/n_3drp5uzaua/orbit.css";
import "@/components/canvas/n_0f9ppofy4u/stacked.css";
import "@/components/canvas/n_jgmyqcg8rx/poles.css";

// Splash (held): logo at the top, tagline in the exact middle, loader at the bottom, all on one centre line.
// The tagline rises from behind a hidden edge, line one then line two; the loader closes its ring and stays on "Ready".
export default function Screen() {
  return (
    <div className="splash-caps-take splash-emerge-take splash-maskrise-take">
      <BuilderScreen route="/splash?hold&tagline" />
      <p className="splash-emerge">
        <span className="splash-maskrise__line">
          <span className="splash-maskrise__text">If you can imagine it,</span>
        </span>{" "}
        <span className="splash-maskrise__line is-second">
          <span className="splash-maskrise__text">you can build it.</span>
        </span>
      </p>
      <div className="splash-orbit-loader is-stacked" role="status" aria-live="polite">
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
        <span className="splash-orbit-loader__labels">
          <span className="splash-orbit-loader__label is-start">Starting up</span>
          <span className="splash-orbit-loader__label is-ready">Ready</span>
        </span>
      </div>
    </div>
  );
}
