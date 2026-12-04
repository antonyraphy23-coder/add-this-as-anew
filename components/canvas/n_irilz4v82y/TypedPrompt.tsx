"use client";

import { useEffect, useState } from "react";

type Phase = "waiting" | "typing" | "armed" | "sent" | "building" | "ready";

// A steady human pace: a little uneven per key, a short breath after punctuation.
function keyDelay(text: string, i: number) {
  const ch = text[i - 1];
  let d = 48 + ((i * 37) % 5) * 9;
  if (ch === "," || ch === ".") d += 260;
  else if (ch === " ") d += 20;
  return d;
}

// Typed prompt: the line is typed into a slim prompt pill, sent, and the status settles on "Ready".
export default function TypedPrompt({ text }: { text: string }) {
  const [n, setN] = useState(0);
  const [phase, setPhase] = useState<Phase>("waiting");

  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];
    const at = (ms: number, fn: () => void) => timers.push(setTimeout(fn, ms));
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reduced) {
      setN(text.length);
      setPhase("sent");
      at(200, () => setPhase("building"));
      at(1800, () => setPhase("ready"));
      return () => timers.forEach(clearTimeout);
    }

    let t = 1100;
    at(t, () => setPhase("typing"));
    for (let i = 1; i <= text.length; i++) {
      t += keyDelay(text, i);
      at(t, () => setN(i));
    }
    t += 520;
    at(t, () => setPhase("armed"));
    t += 420;
    at(t, () => setPhase("sent"));
    t += 380;
    at(t, () => setPhase("building"));
    t += 1900;
    at(t, () => setPhase("ready"));
    return () => timers.forEach(clearTimeout);
  }, [text]);

  const sent = phase === "sent" || phase === "building" || phase === "ready";
  const cls = [
    "splash-typed",
    phase === "typing" && "is-typing",
    phase === "armed" && "is-armed",
    sent && "is-sent",
    phase === "building" && "is-building",
    phase === "ready" && "is-ready",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={cls}>
      <div className="splash-typed__pill">
        <span className="splash-typed__field" aria-label={text}>
          <span className="splash-typed__ghost" aria-hidden="true">{text}</span>
          <span className="splash-typed__typed" aria-hidden="true">
            {text.slice(0, n)}
            <span className="splash-typed__caret" />
          </span>
        </span>
        <span className="splash-typed__send" aria-hidden="true">
          <Arrow />
          <span className="splash-typed__send-lit"><Arrow /></span>
        </span>
      </div>
      <div className="splash-typed__status" role="status" aria-live="polite">
        <span className="splash-typed__label is-building">Building…</span>
        <span className="splash-typed__label is-ready">Ready</span>
      </div>
    </div>
  );
}

function Arrow() {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M8 13V3.5M3.75 7.5 8 3.25l4.25 4.25" />
    </svg>
  );
}
