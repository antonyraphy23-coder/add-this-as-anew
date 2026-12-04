import BuilderScreen from "@/components/builder-app/Screen";
import "@/components/canvas/n_6lru805oct/caps.css";

// Splash (held): one caps line that swaps "IMAGINE" for "BUILD" in place, then condenses into the flame mark.
export default function Screen() {
  return (
    <div className="splash-caps-take">
      <BuilderScreen route="/splash?hold&tagline" />
    </div>
  );
}
