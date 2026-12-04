"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import BuilderScreen from "@/components/builder-app/Screen";
import LightShaftText from "@/components/originkit/ui/light-shaft-text";
import "@/components/canvas/n_omneco8ff0/shafts.css";

const TAGLINE = "If you can imagine it, you can build it.";
const FILL: CSSProperties = { width: "100%", height: "100%", minWidth: 0, minHeight: 0 };

const HEAT_W = 128;
const HEAT_H = 80;
const REACH = 3.1;   // how much taller than the real flames their light stands

/** The live fire, stretched upward and softened: multiplied over the white shafts, it's the light they're made of. */
function FireLight() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const embers = ctx.createLinearGradient(0, 0, 0, HEAT_H);
    embers.addColorStop(0, "#7A1E06");   // what's left where no flame reaches: low, so the flames decide how bright a letter is
    embers.addColorStop(0.35, "#D8480F");
    embers.addColorStop(1, "#D8480F");
    let fire: HTMLCanvasElement | null = null;
    let raf = 0;
    let last = -1e9;
    const draw = (t: number) => {
      raf = requestAnimationFrame(draw);
      if (t - last < 33) return;   // the fire's own pace
      last = t;
      if (!fire?.isConnected) fire = document.querySelector<HTMLCanvasElement>(".splash-shafts-take canvas.flames");
      ctx.globalCompositeOperation = "source-over";
      ctx.fillStyle = embers;
      ctx.fillRect(0, 0, HEAT_W, HEAT_H);
      if (!fire?.width || !fire.height) return;
      ctx.globalCompositeOperation = "lighten";
      ctx.drawImage(fire, 0, HEAT_H * (1 - REACH), HEAT_W, HEAT_H * REACH);
      ctx.globalCompositeOperation = "multiply";   // dim gold reads green: keep it on the orange side
      ctx.fillStyle = "#FFB080";
      ctx.fillRect(0, 0, HEAT_W, HEAT_H);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, []);

  return <canvas ref={ref} className="splash-shafts__light" width={HEAT_W} height={HEAT_H} aria-hidden="true" />;
}

/** Light on the tips: in every column it starts at the letter's top edge, pale there, and burns down through amber into ember.
    Multiplied over the shafts with the fire's light, so it only shows on their lines and flickers with them. */
function TipLight({ w, h, fontSize }: { w: number; h: number; fontSize: number }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d", { willReadFrequently: true });
    if (!canvas || !ctx) return;
    let gone = false;
    const font = `800 ${fontSize}px Inter`;
    const up = fontSize * 0.3;      // into the streaks above the letter
    const down = fontSize * 0.46;   // into the letter
    const strip = document.createElement("canvas");
    strip.width = 1;
    strip.height = Math.ceil(up + down);
    const s = strip.getContext("2d");
    if (!s) return;
    const g = s.createLinearGradient(0, 0, 0, strip.height);
    const at = (px: number) => (up + px) / (up + down);
    g.addColorStop(0, "rgb(255 84 16 / 0)");
    g.addColorStop(at(-up * 0.4), "rgb(255 92 20 / .4)");
    g.addColorStop(at(-1), "rgb(255 112 34 / .6)");    // orange in the air, so no grey haze gathers round the letters
    g.addColorStop(at(0), "rgb(255 196 138 / 1)");
    g.addColorStop(at(down * 0.12), "rgb(255 150 72 / 1)");
    g.addColorStop(at(down * 0.36), "rgb(255 104 28 / .8)");
    g.addColorStop(at(down * 0.68), "rgb(236 72 14 / .35)");
    g.addColorStop(1, "rgb(216 60 12 / 0)");
    s.fillStyle = g;
    s.fillRect(0, 0, 1, strip.height);

    const draw = () => {
      if (gone) return;
      canvas.width = w;
      canvas.height = h;
      // the same word in the same place as the shafts', only to find where each column's letter starts
      ctx.font = font;
      ctx.letterSpacing = `${fontSize * -0.03}px`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("OriginKit", w / 2, h * 0.25);
      const rows = Math.min(h, Math.ceil(h * 0.25 + fontSize));
      const px = ctx.getImageData(0, 0, w, rows).data;
      ctx.clearRect(0, 0, w, h);
      for (let x = 0; x < w; x++) {
        for (let y = 0; y < rows; y++) {
          if (px[(y * w + x) * 4 + 3] < 100) continue;
          ctx.drawImage(strip, x, y - up);
          break;
        }
      }
    };
    draw();
    document.fonts.load(font).then(draw, () => {});
    return () => { gone = true; };
  }, [w, h, fontSize]);

  return <canvas ref={ref} className="splash-shafts__tips" aria-hidden="true" />;
}

/** "OriginKit" in light shafts, sized to the screen: as wide as it fits, resting above the mark. */
function ShaftWord() {
  const [size, setSize] = useState<{ w: number; h: number; still: boolean } | null>(null);

  useEffect(() => {
    const measure = () =>
      setSize({ w: window.innerWidth, h: window.innerHeight, still: matchMedia("(prefers-reduced-motion: reduce)").matches });
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  const w = size?.w ?? 1280;
  const h = size?.h ?? 800;
  const fontSize = Math.round(Math.min(w * 0.23, h * 0.32));
  const font = useMemo(() => ({ fontFamily: "Inter", fontWeight: 800, fontSize, letterSpacing: "-0.03em" }), [fontSize]);

  if (!size) return null;
  return (
    <div className="splash-shafts__word">
      <LightShaftText
        text="OriginKit"
        font={font}
        background="#0A0A0A"   /* a little light everywhere: the fire's haze, inside the letters too */
        textColor="#0A0A0A"
        lineColor="#FFFFFF"
        speed={size.still ? 0 : 45}
        offsetY={-25}
        pointerIntensity={20}
        lines={{ density: Math.max(90, Math.min(260, Math.round(w / 7.5))), width: 46, softness: 95, depth: 100, overshoot: 48, flicker: 70 }}
        style={FILL}
      />
      <div className="splash-shafts__lights">
        <FireLight />
        <TipLight w={w} h={h} fontSize={fontSize} />
      </div>
    </div>
  );
}

// Splash (held): "OriginKit" as light shafts in the fire, the mark on the centre, the tagline under it, the orbit loader at the bottom.
export default function Screen() {
  return (
    <div className="splash-shafts-take">
      <BuilderScreen route="/splash?hold&tagline" />
      <ShaftWord />
      <img className="splash-shafts__mark" src="/assets/logo.svg" alt="" width={84} height={84} />
      <p className="splash-shafts__tagline">
        {TAGLINE.split(" ").map((word, i) => (
          <span key={i}>
            <span className="splash-shafts__w" style={{ "--i": i } as CSSProperties}>{word}</span>{" "}
            {word.endsWith(",") && <br />}
          </span>
        ))}
      </p>
      <div className="splash-shafts__orbit" role="progressbar" aria-label="Starting OriginKit">
        <svg className="splash-shafts__ring" viewBox="0 0 18 18" fill="none" aria-hidden="true">
          <circle className="is-track" cx="9" cy="9" r="7.5" />
          <circle className="is-arc" cx="9" cy="9" r="7.5" />
          <circle className="is-done" cx="9" cy="9" r="7.5" />
        </svg>
        <span className="splash-shafts__labels" aria-hidden="true">
          <span className="is-start">Starting up</span>
          <span className="is-ready">Ready</span>
        </span>
      </div>
    </div>
  );
}
