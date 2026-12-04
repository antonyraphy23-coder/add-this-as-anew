import BuilderScreen from "@/components/builder-app/Screen";
import TextEmerge from "@/components/canvas/n_unjeb5knuv/TextEmerge";
import "@/components/canvas/n_3drp5uzaua/caps.css";
import "@/components/canvas/n_3drp5uzaua/orbit.css";
import "@/components/canvas/n_unjeb5knuv/stacked.css";

// Splash (held): the logo and the whole caps tagline arrive together in one moment.
// The tagline uses Text Emerge (words scale and un-blur, staggered outward from each line's centre),
// starting with the logo; the stacked orbit spinner turns, closes and finishes on "Ready".
export default function Screen() {
  return (
    <div className="splash-caps-take splash-emerge-take">
      <BuilderScreen route="/splash?hold&tagline" />
      <TextEmerge
        lines={["If you can imagine it,", "you can build it."]}
        softWords={[[0, 1, 2], [0, 1]]}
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
