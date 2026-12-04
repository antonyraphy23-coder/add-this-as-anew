import BuilderScreen from "@/components/builder-app/Screen";
import TypedPrompt from "@/components/canvas/n_irilz4v82y/TypedPrompt";
import "@/components/canvas/n_3drp5uzaua/caps.css";
import "@/components/canvas/n_irilz4v82y/stacked.css";

// Splash (held), "Typed prompt": the logo resolves in the centre, the tagline is typed into a slim
// prompt pill beneath it, the send arrow presses, and a quiet "Building…" settles on "Ready".
export default function Screen() {
  return (
    <div className="splash-caps-take splash-typed-take">
      <BuilderScreen route="/splash?hold&tagline" />
      <TypedPrompt text="If you can imagine it, you can build it." />
    </div>
  );
}
