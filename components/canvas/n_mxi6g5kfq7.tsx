import BuilderScreen from "@/components/builder-app/Screen";
import TextEmerge from "@/components/canvas/n_mxi6g5kfq7/TextEmerge";
import Frame from "@/components/canvas/n_mxi6g5kfq7/Frame";
import CrosshairLoader from "@/components/canvas/n_mxi6g5kfq7/CrosshairLoader";
import "@/components/canvas/n_3drp5uzaua/caps.css";
import "@/components/canvas/n_3drp5uzaua/orbit.css";
import "@/components/canvas/n_mxi6g5kfq7/stacked.css";

// Splash (held), "Precision frame": the logo and the Inter tagline arrive together, and the
// crosshair is the loader: it traces the selection frame corner by corner, each bracket snapping
// on as it lands, its chip counting "Loading 0–100%"; the size chip appears on "Ready".
export default function Screen() {
  return (
    <div className="splash-caps-take splash-precision-take">
      <BuilderScreen route="/splash?hold&tagline" />
      <Frame>
        <TextEmerge
          lines={["If you can imagine it, you can build it."]}
          softWords={[[5, 6, 7, 8]]}
        />
      </Frame>
      <CrosshairLoader
        mode="trace"
        look={{
          line: "rgb(255 255 255 / .4)",
          dot: "#ffffff",
          chipBg: "#ffffff",
          chipFg: "#0a0a0a",
        }}
      />
    </div>
  );
}
