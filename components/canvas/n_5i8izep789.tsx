import BuilderScreen from "@/components/builder-app/Screen";
import "@/components/canvas/n_5i8izep789/caps.css";

// Splash (held) with the tagline as an editorial serif: mixed case, italic white key words, masked rise.
export default function Screen() {
  return (
    <div className="splash-serif-take">
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&display=swap"
        precedence="default"
      />
      <BuilderScreen route="/splash?hold&tagline" />
    </div>
  );
}
