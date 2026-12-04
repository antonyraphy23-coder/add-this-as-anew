"use client";

import { useState } from "react";
import BuilderScreen from "@/components/builder-app/Screen";
import FocusReveal from "@/components/canvas/n_l2x5bvqln1/FocusReveal";
import "@/components/canvas/n_3drp5uzaua/orbit.css";
import "@/components/canvas/n_l2x5bvqln1/stacked.css";

// Splash (held): the logo and the whole caps tagline arrive together in one moment.
// The tagline uses Focus Reveal: every character on both lines snaps from a soft blur into focus with a small scale-in.
// Below, the stacked orbit spinner turns, closes its ring and settles on "Ready". A click replays it all.
export default function Screen() {
  const [run, setRun] = useState(0);
  return (
    <div className="splash-fr-take" onClick={() => setRun((n) => n + 1)}>
      <BuilderScreen route="/splash?hold&tagline" />
      <FocusReveal
        key={`t${run}`}
        label="If you can imagine it, you can build it."
        start={0.3}
        step={22}
        lines={[
          { words: ["If", "you", "can", "imagine", "it,"], soft: 3 },
          { words: ["you", "can", "build", "it."], soft: 2 },
        ]}
      />
      <div key={`s${run}`} className="splash-orbit-loader is-stacked" role="status" aria-live="polite">
        <svg className="splash-orbit-loader__ring" viewBox="0 0 18 18" fill="none" aria-hidden="true">
          <circle className="splash-orbit-loader__track" cx="9" cy="9" r="7.5" strokeWidth="1.25" />
          <circle
            className="splash-orbit-loader__arc"
            cx="9" cy="9" r="7.5" strokeWidth="1.25" strokeLinecap="round"
            strokeDasharray="11.8 47.1"
          />
          <circle
            className="splash-orbit-loader__done"
            cx="9" cy="9" r="7.5" strokeWidth="1.25" strokeLinecap="round"
            strokeDasharray="47.13 47.13"
          />
        </svg>
        <span className="splash-orbit-loader__labels">
          <span className="splash-orbit-loader__label is-start">Starting up</span>
          <span className="splash-orbit-loader__label is-ready">Ready</span>
        </span>
      </div>
    </div>
  );
}
