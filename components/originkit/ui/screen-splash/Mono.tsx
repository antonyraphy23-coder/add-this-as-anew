import type { CSSProperties } from "react";
import BuilderScreen from "@/components/builder-app/Screen";
import "@/components/originkit/ui/screen-splash/sides.css";    // the hairline loader
import "@/components/originkit/ui/screen-splash/lockup.css";   // the orbit loader
import "@/components/originkit/ui/screen-splash/mono.css";

type Props = { loader: "none" | "hairline" | "spinner" };

const LINES = ["If you can imagine it,", "you can build it."];
const FIRST = LINES[0].split(" ").length;

/** The tagline's two lines, word by word. */
const Words = ({ base }: { base: string }) =>
  LINES.map((line, l) => (
    <span key={line} className={`${base}__line`}>
      {line.split(" ").map((w, i) => (
        <span key={i}>
          <span className={`${base}__word`} style={{ "--i": l * FIRST + i } as CSSProperties}>{w}</span>{" "}
        </span>
      ))}
    </span>
  ));

const Hairline = () => (
  <div className="splash-sides__loader" role="progressbar" aria-label="Starting OriginKit">
    <span className="splash-sides__fill" />
  </div>
);

const Orbit = () => (
  <div className="splash-lockup__orbit" role="progressbar" aria-label="Starting OriginKit">
    <svg className="splash-lockup__ring" viewBox="0 0 18 18" fill="none" aria-hidden="true">
      <circle className="is-track" cx="9" cy="9" r="7.5" />
      <circle className="is-arc" cx="9" cy="9" r="7.5" />
      <circle className="is-done" cx="9" cy="9" r="7.5" />
    </svg>
    <span className="splash-lockup__labels" aria-hidden="true">
      <span className="is-start">Starting up</span>
      <span className="is-ready">Ready</span>
    </span>
  </div>
);

/** The mark just above the middle, the two-line tagline under it, the loader at the bottom. */
export default function Mono({ loader }: Props) {
  return (
    <div className="splash-mono-take">
      <BuilderScreen route="/splash?hold&tagline" />
      <img className="splash-mono__mark" src="/assets/logo.svg" alt="" width={84} height={84} />
      <p className="splash-mono__tagline"><Words base="splash-mono" /></p>
      {loader === "hairline" && <Hairline />}
      {loader === "spinner" && <Orbit />}
    </div>
  );
}
