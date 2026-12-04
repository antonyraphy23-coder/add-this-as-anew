import BuilderScreen from "@/components/builder-app/Screen";
import TextEmerge from "@/components/canvas/n_74xby76vrs/TextEmerge";
import CrosshairLoader from "@/components/canvas/n_74xby76vrs/CrosshairLoader";
import "@/components/canvas/n_3drp5uzaua/caps.css";
import "@/components/canvas/n_3drp5uzaua/orbit.css";
import "@/components/canvas/n_74xby76vrs/stacked.css";

// Splash (held), "Coordinates as loader": an accent crosshair hunts across the screen,
// pinging at each stop while its chip counts "Loading 0–100%", then locks onto the logo
// as it resolves ("Ready"), and the Inter tagline lands, "build it." in the accent.
export default function Screen() {
  return (
    <div className="splash-caps-take splash-emerge-take splash-axis-take">
      <BuilderScreen route="/splash?hold&tagline" />
      <TextEmerge
        lines={["If you can imagine it, you can build it."]}
        accentWords={[[7, 8]]}
      />
      <CrosshairLoader
        mode="hunt"
        look={{
          line: "color-mix(in srgb, #4F7CF0 55%, transparent)",
          dot: "#4F7CF0",
          chipBg: "#4F7CF0",
          chipFg: "#ffffff",
        }}
      />
    </div>
  );
}
