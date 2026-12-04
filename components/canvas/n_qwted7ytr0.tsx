import BuilderScreen from "@/components/builder-app/Screen";
import TextEmerge from "@/components/canvas/n_qwted7ytr0/TextEmerge";
import CrosshairLoader from "@/components/canvas/n_qwted7ytr0/CrosshairLoader";
import "@/components/canvas/n_3drp5uzaua/caps.css";
import "@/components/canvas/n_3drp5uzaua/orbit.css";
import "@/components/canvas/n_qwted7ytr0/stacked.css";

// Splash (held), "Crosshair blueprint": a faint drafting grid, the logo and an Inter tagline
// with a blinking caret arriving together, while the crosshair is the loader: it scans the
// screen line by line, its chip counting "Loading 0–100%", then locks on the logo on "Ready".
export default function Screen() {
  return (
    <div className="splash-caps-take splash-emerge-take splash-blueprint-take">
      <BuilderScreen route="/splash?hold&tagline" />
      <TextEmerge lines={["If you can imagine it, you can build it."]} caret />
      <CrosshairLoader
        mode="scan"
        look={{
          line: "rgb(237 237 237 / .16)",
          dot: "rgb(237 237 237 / .8)",
          chipBg: "rgb(237 237 237 / .08)",
          chipFg: "rgb(237 237 237 / .72)",
        }}
      />
    </div>
  );
}
