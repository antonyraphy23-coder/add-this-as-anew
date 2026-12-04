import BuilderScreen from "@/components/builder-app/Screen";
import EmberSweep from "@/components/canvas/n_iz1hksk97b/EmberSweep";
import "@/components/canvas/n_3drp5uzaua/caps.css";
import "@/components/canvas/n_3drp5uzaua/orbit.css";
import "@/components/canvas/n_0f9ppofy4u/stacked.css";
import "@/components/canvas/n_iz1hksk97b/poles.css";

// Splash (held): logo at the top, tagline in the exact middle, loader at the bottom, all on one centre line.
// The tagline is lit letter by letter by the flame's colours; the loader closes its ring and stays on "Ready".
export default function Screen() {
  return (
    <div className="splash-caps-take splash-emerge-take splash-ember-take">
      <BuilderScreen route="/splash?hold&tagline" />
      <EmberSweep lines={["If you can imagine it,", "you can build it."]} />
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
