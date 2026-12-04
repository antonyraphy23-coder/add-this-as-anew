import BuilderScreen from "@/components/builder-app/Screen";
import "@/components/canvas/n_m0mtmy1f55/caps.css";
import "@/components/canvas/n_m0mtmy1f55/progress.css";

// Splash (held) with the tagline in Inter, all caps, widely tracked,
// plus a quiet hairline progress bar low on the screen that fills across the opening.
export default function Screen() {
  return (
    <div className="splash-caps-take">
      <BuilderScreen route="/splash?hold&tagline" />
      <div className="splash-hp-loader" role="progressbar" aria-label="Loading">
        <div className="splash-hp-track">
          <div className="splash-hp-fill" />
        </div>
      </div>
    </div>
  );
}
