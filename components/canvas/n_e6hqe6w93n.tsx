import BuilderScreen from "@/components/builder-app/Screen";
import "@/components/canvas/n_e6hqe6w93n/caps.css";

// Splash (held), caps tagline whose key words ignite in flame-orange, ember-flare logo.
export default function Screen() {
  return (
    <div className="splash-ember-take">
      <BuilderScreen route="/splash?hold&tagline" />
    </div>
  );
}
