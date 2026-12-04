"use client";

import type { CSSProperties } from "react";
import BuilderScreen from "@/components/builder-app/Screen";
import "@/components/canvas/n_g25mawb26q/login.css";

const LINES = ["If you can imagine it,", "you can build it."];
const FIRST = LINES[0].split(" ").length;

// The "Light shafts, monochrome" opening that becomes the log-in screen:
// the mark and tagline glide up, then the description and the Log in button surface below.
export default function Screen() {
  return (
    <div className="shafts-login">
      <BuilderScreen route="/splash?hold&tagline" />
      <div className="shafts-login__col">
        <img className="shafts-login__mark" src="/assets/logo.svg" alt="OriginKit" width={84} height={84} />
        <h1 className="shafts-login__tagline">
          {LINES.map((line, l) => (
            <span key={line} className="shafts-login__line">
              {line.split(" ").map((word, i) => (
                <span key={i}>
                  <span className="shafts-login__word" style={{ "--i": l * FIRST + i } as CSSProperties}>{word}</span>{" "}
                </span>
              ))}
            </span>
          ))}
        </h1>
        <p className="shafts-login__about">Design and ship websites by chatting with AI.</p>
        <a className="shafts-login__btn" href="/login-split">Log in</a>
      </div>
    </div>
  );
}
