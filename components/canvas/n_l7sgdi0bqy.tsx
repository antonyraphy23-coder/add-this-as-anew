import BuilderScreen from "@/components/builder-app/Screen";
import "@/components/canvas/n_l7sgdi0bqy/caps.css";
import "@/components/canvas/n_l7sgdi0bqy/embers.css";

// Splash (held) with the tagline in Inter, all caps, widely tracked,
// plus a row of ember dots low on the screen that catch in turn while it opens.
export default function Screen() {
  return (
    <div className="splash-caps-take">
      <BuilderScreen route="/splash?hold&tagline" />
      <div className="splash-embers" role="progressbar" aria-label="Loading OriginKit">
        <span className="splash-embers-dot" />
        <span className="splash-embers-dot" />
        <span className="splash-embers-dot" />
        <span className="splash-embers-dot" />
      </div>
    </div>
  );
}
