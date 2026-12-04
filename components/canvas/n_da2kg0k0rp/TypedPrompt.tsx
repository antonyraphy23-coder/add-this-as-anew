"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";

type Phase = "waiting" | "typing" | "armed" | "sent" | "building" | "ready";
type Target = "brand" | "pill" | "status" | "all" | null;
type Box = { x: number; y: number; w: number; h: number; rw: number; rh: number };
type Gap = { x: number; y: number; h: number } | null;

const HOP = 720;
const CHIP_ROOM = 150; // room the side chip needs before it moves under the box
const NAMES: Record<Exclude<Target, null>, string> = {
  brand: "OriginKit",
  pill: "Prompt",
  status: "Status",
  all: "Splash",
};
const SEL: Record<"brand" | "pill" | "status", string> = {
  brand: ".page-splash .splash-brand",
  pill: ".splash-typed__pill",
  status: ".splash-typed__status .splash-typed__label.is-building",
};

// A steady human pace: a little uneven per key, a short breath after punctuation.
function keyDelay(text: string, i: number) {
  const ch = text[i - 1];
  let d = 46 + ((i * 37) % 5) * 9;
  if (ch === "," || ch === ".") d += 240;
  else if (ch === " ") d += 18;
  return d;
}

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

// Typed prompt, worked on live by the canvas's "Designing" overlay: the selection takes the brand,
// then the prompt as it types, then the status (orange spacing marks show the gap to what's above),
// and on "Ready" it widens to frame the whole splash before fading away.
export default function TypedPrompt({ text }: { text: string }) {
  const [n, setN] = useState(0);
  const [phase, setPhase] = useState<Phase>("waiting");
  const [target, setTarget] = useState<Target>(null);
  const [done, setDone] = useState(false);
  const [box, setBox] = useState<Box | null>(null);
  const [gap, setGap] = useState<Gap>(null);
  const [below, setBelow] = useState(false);
  const [live, setLive] = useState(false);
  const [size, setSize] = useState({ w: 0, h: 0 });

  const ovRef = useRef<HTMLDivElement>(null);
  const sizeRef = useRef(size);
  sizeRef.current = size;

  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];
    const at = (ms: number, fn: () => void) => timers.push(setTimeout(fn, ms));
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reduced) {
      setN(text.length);
      setPhase("ready");
      return () => timers.forEach(clearTimeout);
    }

    at(700, () => setTarget("brand"));
    let t = 1600;
    at(t, () => {
      setPhase("typing");
      setTarget("pill");
    });
    t += 260;
    for (let i = 1; i <= text.length; i++) {
      t += keyDelay(text, i);
      at(t, () => setN(i));
    }
    t += 480;
    at(t, () => setPhase("armed"));
    t += 400;
    at(t, () => setPhase("sent"));
    t += 360;
    at(t, () => {
      setPhase("building");
      setTarget("status");
    });
    t += 1900;
    at(t, () => setPhase("ready"));
    t += 450;
    at(t, () => setTarget("all"));
    t += 1500;
    at(t, () => setDone(true));
    return () => timers.forEach(clearTimeout);
  }, [text]);

  // measures the real elements, in the overlay's own (unscaled) space
  const measure = useCallback((which: Target) => {
    const ov = ovRef.current;
    if (!ov || !which) return null;
    const scope: ParentNode = ov.closest(".splash-typed-take") ?? document;
    const o = ov.getBoundingClientRect();
    const s = ov.offsetWidth ? o.width / ov.offsetWidth : 1;
    const rect = (sel: string) => {
      const el = scope.querySelector(sel);
      const r = el?.getBoundingClientRect();
      if (!r || !r.width) return null;
      return { l: (r.left - o.left) / s, t: (r.top - o.top) / s, r: (r.right - o.left) / s, b: (r.bottom - o.top) / s };
    };

    let r = which === "all" ? null : rect(SEL[which]);
    let pad = 6;
    if (which === "all") {
      const a = rect(SEL.brand);
      const z = rect(SEL.pill);
      const c = rect(".splash-typed__status");
      if (!a || !z || !c) return null;
      r = { l: Math.min(a.l, z.l, c.l), t: a.t, r: Math.max(a.r, z.r, c.r), b: c.b };
      pad = 18;
    }
    if (!r) return null;

    const rw = r.r - r.l;
    const rh = r.b - r.t;
    const b: Box = { x: r.l - pad, y: r.t - pad, w: rw + pad * 2, h: rh + pad * 2, rw, rh };

    // the spacing to the element above, drawn from its bottom to this one's top
    let g: Gap = null;
    const above = which === "pill" ? rect(SEL.brand) : which === "status" ? rect(SEL.pill) : null;
    if (above && r.t > above.b) g = { x: (r.l + r.r) / 2, y: above.b, h: r.t - above.b };

    const side = b.x + b.w + 10 + CHIP_ROOM > ov.offsetWidth - 8;
    return { b, g, side };
  }, []);

  const apply = useCallback(
    (which: Target) => {
      const m = measure(which);
      if (!m) return false;
      setBox(m.b);
      setGap(m.g);
      setBelow(m.side);
      return true;
    },
    [measure],
  );

  useLayoutEffect(() => {
    if (!apply(target)) return;
    // elements may still be settling from their entrance: measure once more after it
    const again = setTimeout(() => apply(target), 480);
    let id = 0;
    if (!live) {
      const m = measure(target);
      if (m) setSize({ w: m.b.rw, h: m.b.rh });
      id = requestAnimationFrame(() => requestAnimationFrame(() => setLive(true)));
    }
    return () => {
      clearTimeout(again);
      cancelAnimationFrame(id);
    };
  }, [target, apply, measure, live]);

  useEffect(() => {
    const on = () => apply(target);
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, [target, apply]);

  // the chip counts its W × H along with the hop
  useEffect(() => {
    if (!box || !live) return;
    const from = sizeRef.current;
    const to = { w: box.rw, h: box.rh };
    const start = performance.now();
    let id = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / HOP);
      const e = ease(p);
      setSize({ w: from.w + (to.w - from.w) * e, h: from.h + (to.h - from.h) * e });
      if (p < 1) id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [box, live]);

  const sent = phase === "sent" || phase === "building" || phase === "ready";
  const cls = [
    "splash-typed",
    phase === "typing" && "is-typing",
    phase === "armed" && "is-armed",
    sent && "is-sent",
    (phase === "building" || phase === "ready") && "is-building",
    phase === "ready" && "is-ready",
  ]
    .filter(Boolean)
    .join(" ");

  const b = box ?? { x: 0, y: 0, w: 0, h: 0, rw: 0, rh: 0 };
  const tr = (x: number, y: number, extra = ""): CSSProperties => ({ transform: `translate(${x}px, ${y}px)${extra}` });
  const sx = ` scaleX(${b.w / 100})`;
  const sy = ` scaleY(${b.h / 100})`;
  const corners: [number, number][] = [
    [b.x, b.y],
    [b.x + b.w, b.y],
    [b.x, b.y + b.h],
    [b.x + b.w, b.y + b.h],
  ];
  const chipStyle = below
    ? tr(b.x + b.w / 2, b.y + b.h + 10, " translateX(-50%)")
    : tr(b.x + b.w + 10, b.y + b.h / 2, " translateY(-50%)");
  const lastGap = useRef<Gap>(null);
  if (gap) lastGap.current = gap;
  const g = gap ?? lastGap.current ?? { x: 0, y: 0, h: 0 };

  return (
    <>
      <div
        ref={ovRef}
        className={[
          "splash-design",
          box && "is-on",
          live && "is-live",
          target === "all" && "is-all",
          done && "is-done",
        ]
          .filter(Boolean)
          .join(" ")}
        aria-hidden="true"
      >
        <span className="splash-design__part splash-design__guide-h" style={tr(0, b.y)} />
        <span className="splash-design__part splash-design__guide-h" style={tr(0, b.y + b.h)} />
        <span className="splash-design__part splash-design__guide-v" style={tr(b.x, 0)} />
        <span className="splash-design__part splash-design__guide-v" style={tr(b.x + b.w, 0)} />

        <span className={`splash-design__gap${gap ? " is-shown" : ""}`}>
          <span className="splash-design__part splash-design__gap-line" style={tr(g.x, g.y, ` scaleY(${g.h / 100})`)} />
          <span className="splash-design__part splash-design__gap-cap" style={tr(g.x - 3, g.y)} />
          <span className="splash-design__part splash-design__gap-cap" style={tr(g.x - 3, g.y + g.h - 1)} />
          <span className="splash-design__part splash-design__gap-num" style={tr(g.x + 6, g.y + g.h / 2, " translateY(-50%)")}>
            {Math.round(g.h)}
          </span>
        </span>

        <span className="splash-design__part splash-design__edge-h" style={tr(b.x, b.y, sx)} />
        <span className="splash-design__part splash-design__edge-h" style={tr(b.x, b.y + b.h, sx)} />
        <span className="splash-design__part splash-design__edge-v" style={tr(b.x, b.y, sy)} />
        <span className="splash-design__part splash-design__edge-v" style={tr(b.x + b.w, b.y, sy)} />

        {corners.map(([x, y], i) => (
          <span key={i} className="splash-design__part splash-design__handle" style={tr(x - 3.5, y - 3.5)} />
        ))}

        <span className="splash-design__part splash-design__chip" style={chipStyle}>
          <b>{target ? NAMES[target] : ""}</b>
          <span>
            {Math.round(size.w)}
            <i>×</i>
            {Math.round(size.h)}
          </span>
        </span>
      </div>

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
          <span className="splash-typed__label is-building">
            <span className="splash-typed__spin" aria-hidden="true" />
            Designing
          </span>
          <span className="splash-typed__label is-ready">
            <svg className="splash-typed__check" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M3.5 8.5 6.5 11.5 12.5 4.75" />
            </svg>
            Ready
          </span>
        </div>
      </div>
    </>
  );
}

function Arrow() {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M8 13V3.5M3.75 7.5 8 3.25l4.25 4.25" />
    </svg>
  );
}
