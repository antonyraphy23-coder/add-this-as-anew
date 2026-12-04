"use client";

import { useEffect, useRef } from "react";

type Spark = {
  x: number; y: number;      // where it lands, on a letter
  dx: number; dy: number;    // how far away it starts
  delay: number; span: number;
  phase: number; sway: number; size: number;
};

// Room around the text for the sparks to travel through (px)
const PAD = { x: 130, top: 70, bottom: 190 };
const DURATION = 2100;
const SETTLED_BY = 2600; // the ring is closing here; "Ready" follows at 3.2s

// Flame red, through orange and gold, to the white of the text
const STOPS = [[240, 68, 14], [255, 138, 31], [255, 207, 86], [255, 255, 255]];
const PALETTE = Array.from({ length: 24 }, (_, i) => {
  const p = (i / 23) * (STOPS.length - 1);
  const s = Math.min(Math.floor(p), STOPS.length - 2);
  const c = STOPS[s].map((v, k) => Math.round(v + (STOPS[s + 1][k] - v) * (p - s)));
  return `rgb(${c.join(",")})`;
});

const clamp = (v: number) => Math.min(1, Math.max(0, v));

// Sparks rise off the fire and gather into the tagline once; the real text then takes their place.
export default function DustTagline({ lines }: { lines: string[] }) {
  const textRef = useRef<HTMLParagraphElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const text = textRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!text || !canvas || !ctx) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const spans = Array.from(text.querySelectorAll<HTMLElement>(".splash-dust__line"));
    let frame = 0;
    let stopped = false;

    const setText = (opacity: string) => {
      for (const s of spans) {
        s.style.animation = "none";
        s.style.opacity = opacity;
      }
    };
    const finish = () => {
      stopped = true;
      cancelAnimationFrame(frame);
      setText("1");
      canvas.style.display = "none";
    };

    const start = () => {
      if (stopped) return;
      // Loaded late: use the time that's left, or leave the text to arrive by itself
      const elapsed = Number(spans[0]?.getAnimations?.()[0]?.currentTime ?? 0);
      if (elapsed > SETTLED_BY - 900) return;
      const duration = Math.min(DURATION, SETTLED_BY - elapsed);

      const box = text.getBoundingClientRect();
      const zoom = box.width / text.offsetWidth || 1; // the page may be shown scaled
      const w = Math.ceil(text.offsetWidth + PAD.x * 2);
      const h = Math.ceil(text.offsetHeight + PAD.top + PAD.bottom);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.display = "block";
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      canvas.style.left = `${-PAD.x}px`;
      canvas.style.top = `${-PAD.top}px`;

      // Draw each letter exactly where the browser set it, then read the ink back as landing points
      const stamp = document.createElement("canvas");
      stamp.width = canvas.width;
      stamp.height = canvas.height;
      const ink = stamp.getContext("2d", { willReadFrequently: true });
      if (!ink) return finish();
      const style = getComputedStyle(text);
      ink.scale(dpr, dpr);
      ink.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      ink.textBaseline = "alphabetic";
      ink.fillStyle = "#fff";
      const ascent = ink.measureText("Hg").fontBoundingBoxAscent;
      const range = document.createRange();
      for (const s of spans) {
        const node = s.firstChild;
        const value = node?.textContent ?? "";
        if (!node) continue;
        for (let i = 0; i < value.length; i++) {
          if (value[i] === " ") continue;
          range.setStart(node, i);
          range.setEnd(node, i + 1);
          const r = range.getBoundingClientRect();
          ink.fillText(value[i], (r.left - box.left) / zoom + PAD.x, (r.top - box.top) / zoom + PAD.top + ascent);
        }
      }

      const data = ink.getImageData(0, 0, stamp.width, stamp.height).data;
      const step = Math.max(1, Math.round(1.25 * dpr));
      const middle = PAD.top + text.offsetHeight / 2;
      const sparks: Spark[] = [];
      for (let py = 0; py < stamp.height; py += step) {
        for (let px = 0; px < stamp.width; px += step) {
          if (data[(py * stamp.width + px) * 4 + 3] < 110) continue;
          const y = py / dpr;
          sparks.push({
            x: px / dpr, y,
            dx: (Math.random() - 0.5) * 190,
            dy: 25 + Math.random() ** 1.6 * 150,
            delay: Math.random() * 0.26 + (y > middle ? 0 : 0.06),
            span: 0.36 + Math.random() * 0.12,
            phase: Math.random() * Math.PI * 2,
            sway: 6 + Math.random() * 16,
            size: 0.8 + Math.random() * 0.9,
          });
        }
      }
      if (!sparks.length) return finish();

      setText("0");
      const grain = step / dpr;
      let began = 0;

      const draw = (now: number) => {
        if (stopped) return;
        began ||= now;
        const t = (now - began) / duration;
        if (t >= 1) return finish();

        const textIn = clamp((t - 0.7) / 0.2);
        const dustOut = 1 - clamp((t - 0.84) / 0.16);
        for (const s of spans) s.style.opacity = String(textIn * textIn * (3 - 2 * textIn));

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);
        for (const p of sparks) {
          const u = clamp((t - p.delay) / p.span);
          if (u <= 0) continue;
          const away = (1 - u) ** 3;
          const x = p.x + p.dx * away + Math.sin(u * 7 + p.phase) * p.sway * away;
          const y = p.y + p.dy * away + Math.cos(u * 5 + p.phase) * p.sway * 0.4 * away;
          const size = p.size + (grain - p.size) * u;
          ctx.globalAlpha = Math.min(1, u * 5) * (0.55 + 0.45 * u) * dustOut;
          ctx.fillStyle = PALETTE[Math.round(u * u * 23)];
          ctx.fillRect(x, y, size, size);
        }
        frame = requestAnimationFrame(draw);
      };
      frame = requestAnimationFrame(draw);
      window.addEventListener("resize", finish, { once: true });
    };

    // Sample the real typeface, but never hold the opening up for it
    const { fontWeight, fontSize, fontFamily } = getComputedStyle(text);
    const font = document.fonts?.load(`${fontWeight} ${fontSize} ${fontFamily}`).catch(() => []);
    const timer = new Promise((resolve) => setTimeout(resolve, 400));
    void Promise.race([font ?? timer, timer]).then(start);

    return () => {
      stopped = true;
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", finish);
      canvas.style.display = "none";
      for (const s of spans) {
        s.style.animation = "";
        s.style.opacity = "";
      }
    };
  }, [lines.join("\n")]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <p ref={textRef} className="splash-emerge splash-dust">
      {lines.map((line, i) => (
        <span key={i} className="splash-emerge__line splash-dust__line">{i < lines.length - 1 ? `${line} ` : line}</span>
      ))}
      <canvas ref={canvasRef} className="splash-dust__canvas" style={{ display: "none" }} aria-hidden="true" />
    </p>
  );
}
