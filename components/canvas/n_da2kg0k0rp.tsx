import BuilderScreen from "@/components/builder-app/Screen";
import TypedPrompt from "@/components/canvas/n_da2kg0k0rp/TypedPrompt";
import "@/components/canvas/n_3drp5uzaua/caps.css";
import "@/components/canvas/n_da2kg0k0rp/stacked.css";

// Splash (held), "Designing overlay": Typed prompt, worked on live by the canvas's Designing overlay;
// the selection takes the brand, the prompt, the status, then frames the whole splash on "Ready".
export default function Screen() {
  return (
    <div className="splash-caps-take splash-typed-take splash-overlay-take">
      <BuilderScreen route="/splash?hold&tagline" />
      <TypedPrompt text="If you can imagine it, you can build it." />
    </div>
  );
}
