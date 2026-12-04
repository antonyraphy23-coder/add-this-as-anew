import BuilderScreen from "@/components/builder-app/Screen";
import TextEmerge from "@/components/canvas/n_ph2ep9jf3y/TextEmerge";
import "@/components/canvas/n_3drp5uzaua/caps.css";
import "@/components/canvas/n_3drp5uzaua/orbit.css";
import "@/components/canvas/n_ph2ep9jf3y/stacked.css";
import "@/components/canvas/n_ph2ep9jf3y/glow.css";

// Splash (held), ambient glow take: the logo, the one-line tagline (Text Emerge) and the orbit spinner
// as before, over a quiet dark aurora with fine grain; a faint shimmer crosses the tagline once it lands.
// All motion is CSS, so the builder's motion gate pauses it, and reduced motion stills it.
export default function Screen() {
  return (
    <div className="splash-caps-take splash-emerge-take splash-glow-take">
      <BuilderScreen route="/splash?hold&tagline" />
      <div className="splash-glow" aria-hidden="true">
        <span className="splash-glow__blob is-a" />
        <span className="splash-glow__blob is-b" />
        <span className="splash-glow__blob is-c" />
        <span className="splash-glow__grain" />
      </div>
      <TextEmerge
        lines={["If you can imagine it, you can build it."]}
      />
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
