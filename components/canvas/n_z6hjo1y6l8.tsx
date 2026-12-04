import BuilderScreen from "@/components/builder-app/Screen";
import TextEmerge from "@/components/canvas/n_z6hjo1y6l8/TextEmerge";
import TextMorph from "@/components/canvas/n_z6hjo1y6l8/TextMorph";
import "@/components/canvas/n_3drp5uzaua/caps.css";
import "@/components/canvas/n_3drp5uzaua/orbit.css";
import "@/components/canvas/n_z6hjo1y6l8/stacked.css";

const STATUSES = ["Starting up", "Loading your projects", "Warming the canvas", "Ready"];

// Splash (held), morphing status: the logo and the one-line tagline arrive together via Text Emerge;
// below, the orbit ring turns beside a Text Morph label that walks through the start-up steps,
// and the ring closes as the label settles on "Ready".
export default function Screen() {
  return (
    <div className="splash-caps-take splash-emerge-take">
      <BuilderScreen route="/splash?hold&tagline" />
      <TextEmerge lines={["If you can imagine it, you can build it."]} />
      <div className="splash-orbit-loader is-morph" role="status">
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
        <TextMorph items={STATUSES} at={[1150, 2200, 3550]} />
      </div>
    </div>
  );
}
