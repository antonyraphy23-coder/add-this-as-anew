import BuilderScreen from "@/components/builder-app/Screen";
import "./n_gs807u5a19/caps.css";

// Splash (held) with the tagline in Inter, all caps, widely tracked.
export default function Screen() {
  return (
    <div className="splash-caps-take">
      <BuilderScreen route="/splash?hold&tagline" />
    </div>
  );
}
