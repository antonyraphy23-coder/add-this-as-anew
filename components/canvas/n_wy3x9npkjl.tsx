import BuilderScreen from "@/components/builder-app/Screen";
import TextEmerge from "@/components/canvas/n_0f9ppofy4u/TextEmerge";
import "@/components/canvas/n_3drp5uzaua/caps.css";
import "@/components/canvas/n_3drp5uzaua/orbit.css";
import "@/components/canvas/n_0f9ppofy4u/stacked.css";
import "@/components/canvas/n_wy3x9npkjl/pulse.css";
import Replay from "@/components/canvas/n_wy3x9npkjl/Replay";

// Splash (held), after a loading-state pattern: the logo itself is the loader.
// Logo and tagline arrive together, held back in grey while the flame mark breathes;
// a sheen of light sweeps across "Starting up". Then everything resolves at once:
// the mark takes its colour, the wordmark and tagline brighten, and the label turns to "Ready".
export default function Screen() {
  return (
    <Replay className="splash-caps-take splash-emerge-take splash-pulse-take">
      <BuilderScreen route="/splash?hold&tagline" />
      <TextEmerge
        lines={["If you can imagine it,", "you can build it."]}
        softWords={[[0, 1, 2], [0, 1]]}
      />
      <div className="splash-orbit-loader is-stacked" role="status" aria-live="polite">
        <span className="splash-orbit-loader__labels">
          <span className="splash-orbit-loader__label is-start splash-shimmer">
            <span className="splash-shimmer__base">Starting up</span>
            <span className="splash-shimmer__sweep" aria-hidden="true">
              <span className="splash-shimmer__peak">Starting up</span>
            </span>
          </span>
          <span className="splash-orbit-loader__label is-ready">Ready</span>
        </span>
      </div>
    </Replay>
  );
}
