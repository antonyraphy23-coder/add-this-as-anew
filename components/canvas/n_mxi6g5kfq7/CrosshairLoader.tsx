"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import AxisCursor from "@/components/originkit/ui/axis-cursor";
import "./crosshair.css";

// The crosshair as the splash's loader. It plays a choreography of its own (scan, hunt or trace),
// its chip counting "Loading 0–100%" beside a live X/Y readout, settles on "Ready", then fades;
// after that, on a fine pointer, the first mouse move hands over to the live OriginKit Axis Cursor.
type Mode = "scan" | "hunt" | "trace";
type Pt = { x: number; y: number };
type Leg = { to: () => Pt; ms: number; hold?: number; step?: number; ping?: boolean };

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const START_DELAY = 250;
const FADE_AFTER = 1500;

function centre(sel: string, fallback: Pt): Pt {
  const el = document.querySelector<HTMLElement>(sel);
  if (el) {
    const r = el.getBoundingClientRect();
    if (r.width) return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }
  return fallback;
}
const logo = () =>
  centre(".page-splash .splash-brand img", { x: innerWidth / 2, y: innerHeight / 2 - 27 });
const at = (fx: number, fy: number) => () => ({ x: innerWidth * fx, y: innerHeight * fy });
function frameCorner(cx: 0 | 1, cy: 0 | 1) {
  return () => {
    const el = document.querySelector<HTMLElement>(".splash-precision-frame");
    if (!el) return { x: innerWidth / 2, y: innerHeight / 2 };
    const r = el.getBoundingClientRect();
    return { x: cx ? r.right : r.left, y: cy ? r.bottom : r.top };
  };
}

function plan(mode: Mode): { from: () => Pt; legs: Leg[] } {
  if (mode === "scan")
    return {
      from: at(0.18, 0.3),
      legs: [
        { to: at(0.82, 0.3), ms: 560 },
        { to: at(0.82, 0.5), ms: 240 },
        { to: at(0.18, 0.5), ms: 560 },
        { to: at(0.18, 0.7), ms: 240 },
        { to: at(0.82, 0.7), ms: 560 },
        { to: logo, ms: 620 },
      ],
    };
  if (mode === "hunt")
    return {
      from: () => ({ x: 0, y: 0 }),
      legs: [
        { to: at(0.27, 0.3), ms: 520, hold: 130, ping: true },
        { to: at(0.72, 0.64), ms: 440, hold: 130, ping: true },
        { to: at(0.61, 0.27), ms: 380, hold: 130, ping: true },
        { to: logo, ms: 520 },
      ],
    };
  return {
    from: frameCorner(0, 0),
    legs: [
      { to: frameCorner(0, 0), ms: 1, hold: 160, step: 1 },
      { to: frameCorner(1, 0), ms: 560, hold: 90, step: 2 },
      { to: frameCorner(1, 1), ms: 320, hold: 90, step: 3 },
      { to: frameCorner(0, 1), ms: 560, hold: 90, step: 4 },
      { to: frameCorner(1, 1), ms: 520, step: 5 },
    ],
  };
}

type CursorLook = { line: string; dot: string; chipBg: string; chipFg: string };

export default function CrosshairLoader({ mode, look }: { mode: Mode; look: CursorLook }) {
  const [phase, setPhase] = useState<"intro" | "rest" | "live">("intro");
  const [status, setStatus] = useState("Starting up");
  const rootRef = useRef<HTMLDivElement>(null);
  const vRef = useRef<HTMLDivElement>(null);
  const hRef = useRef<HTMLDivElement>(null);
  const pinRef = useRef<HTMLDivElement>(null);
  const xyRef = useRef<HTMLSpanElement>(null);
  const pctRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
    const setStep = (n: number) => {
      const f = document.querySelector<HTMLElement>(".splash-precision-frame");
      if (f) f.dataset.step = String(n);
    };
    const toLive = () => fine && setPhase("live");
    let timers: number[] = [];
    let raf = 0;

    if (reduced || !root) {
      setStep(5);
      setStatus("Ready");
      setPhase("rest");
      if (fine) window.addEventListener("mousemove", toLive, { once: true });
      return () => window.removeEventListener("mousemove", toLive);
    }

    const { from, legs } = plan(mode);
    const total = legs.reduce((s, l) => s + l.ms + (l.hold ?? 0), 0);
    const start = performance.now() + START_DELAY;
    let lastLeg = -1;

    const place = ({ x, y }: Pt) => {
      if (vRef.current) vRef.current.style.transform = `translate3d(${x}px,0,0)`;
      if (hRef.current) hRef.current.style.transform = `translate3d(0,${y}px,0)`;
      if (pinRef.current) {
        pinRef.current.style.transform = `translate3d(${x}px,${y}px,0)`;
        pinRef.current.classList.toggle("is-flip-x", x > innerWidth - 220);
        pinRef.current.classList.toggle("is-flip-y", y > innerHeight - 60);
      }
      if (xyRef.current) xyRef.current.textContent = `X ${Math.round(x)}  Y ${Math.round(y)}`;
    };
    const ping = () => {
      root.classList.remove("is-ping");
      void root.offsetWidth;
      root.classList.add("is-ping");
    };
    place(from());

    const tick = (now: number) => {
      const elapsed = Math.max(0, now - start);
      if (elapsed > 0) root.classList.add("is-on");
      let t = elapsed;
      let prev = from();
      let done = true;
      for (let i = 0; i < legs.length; i++) {
        const leg = legs[i];
        const span = leg.ms + (leg.hold ?? 0);
        const target = leg.to();
        if (t < span) {
          const k = ease(Math.min(1, t / leg.ms));
          place({ x: prev.x + (target.x - prev.x) * k, y: prev.y + (target.y - prev.y) * k });
          if (t >= leg.ms && lastLeg < i) {
            lastLeg = i;
            if (leg.step) setStep(leg.step);
            if (leg.ping) ping();
          }
          done = false;
          break;
        }
        if (lastLeg < i) {
          lastLeg = i;
          if (leg.step) setStep(leg.step);
          if (leg.ping) ping();
        }
        t -= span;
        prev = target;
      }
      if (pctRef.current) {
        const p = Math.min(100, Math.round((elapsed / total) * 100));
        pctRef.current.textContent = done ? "Ready" : `Loading ${p}%`;
      }
      if (done) {
        place(prev);
        root.classList.add("is-locked");
        ping();
        setStatus("Ready");
        timers.push(window.setTimeout(() => root.classList.add("is-gone"), FADE_AFTER));
        timers.push(
          window.setTimeout(() => {
            setPhase("rest");
            if (fine) window.addEventListener("mousemove", toLive, { once: true });
          }, FADE_AFTER + 400),
        );
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      timers.forEach(clearTimeout);
      timers = [];
      window.removeEventListener("mousemove", toLive);
    };
  }, [mode]);

  return (
    <>
      <span className="xh-sr" role="status" aria-live="polite">{status}</span>
      {phase === "intro" && (
        <div
          ref={rootRef}
          className={`xh-intro is-${mode}`}
          aria-hidden="true"
          style={{ "--xh-line": look.line, "--xh-dot": look.dot, "--xh-chip-bg": look.chipBg, "--xh-chip-fg": look.chipFg } as CSSProperties}
        >
          <div ref={vRef} className="xh-v" />
          <div ref={hRef} className="xh-h" />
          <div ref={pinRef} className="xh-pin">
            <span className="xh-ring" />
            <span className="xh-dot" />
            <span className="xh-chip">
              <span ref={xyRef}>X 0  Y 0</span>
              <span ref={pctRef} className="xh-pct">Loading 0%</span>
            </span>
          </div>
        </div>
      )}
      {phase === "live" && (
        <div className="xh-live" aria-hidden="true">
          <AxisCursor
            verticalColor={look.line}
            horizontalColor={look.line}
            dotColor={look.dot}
            dotSize={5}
            labelBg={look.chipBg}
            labelColor={look.chipFg}
            labelRadius={4}
            labelPaddingX={6}
            labelPaddingY={4}
            labelFont={{
              fontFamily: "Inter, system-ui, sans-serif",
              fontWeight: 500,
              fontSize: 11,
              lineHeight: "1.3em",
              letterSpacing: "0em",
              fontVariantNumeric: "tabular-nums",
            }}
          />
        </div>
      )}
    </>
  );
}
