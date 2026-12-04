import BuilderScreen from "@/components/builder-app/Screen";
import "@/components/canvas/n_3drp5uzaua/caps.css";
import "@/components/canvas/n_3drp5uzaua/orbit.css";
import "@/components/canvas/n_6ez9ht0n4a/stacked.css";
import "@/components/canvas/n_nb0ukgsruz/drawn.css";

// Splash (held) with the caps tagline drawn in word by word, the way the Canvas draws a design as it builds,
// plus a small orbit spinner low on the screen, ring stacked above its label, that fades once the logo has settled.
export default function Screen() {
  return (
    <div className="splash-caps-take splash-build-take">
      <BuilderScreen route="/splash?hold&tagline" />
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
