// <FlameBackground /> — animated flames, ordered-dithered (Bayer 4x4) between a 5-colour palette (port of ds/flame.js).
//
// Placement: render it as a child of a positioned container with overflow: hidden. It renders
// <canvas class="flames flame-bg"> that absolutely fills that container and ignores the pointer.
// Give the container's other children position: relative so they paint above it.
//   Login:       <main className="panel"><FlameBackground />…</main>
//   Login split: <section className="fire"><FlameBackground />…</section>
//   Home:        <main className="main"><FlameBackground />…</main>
//
// Props: className (extra classes on the canvas). That's it; the palette follows <html data-theme>
// at mount (theme changes reload the page, as in the reference).
//
// Flare (a quick surge when a prompt is sent): call ignite() from this module, or click a `.btn.send`
// / press Enter in a `.prompt textarea` inside the same container (same hooks ds/flame.js had).
// Reduced motion: draws one still frame and never animates.
import { useEffect, useRef } from 'react';
import { emit, on } from '../../lib/bus.js';
import './FlameBackground.css';

export const ignite = () => emit('flame:ignite');

const CELL = 3; // CSS px per dither pixel
const DITHER = 0.22; // 0 = smooth gradient, 1 = full dither
const LIFT = 0.06;    // how far the flames rise (share of height)
const STRETCH = 1.2;  // how tall the flames are
const FIRE = 1;       // strength of the fire turbulence
const FLARE_MS = 1600;
const FLARE = 0.22;   // how far the flames surge on send
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16);
const rgb = hexes => hexes.map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)));
const PALETTE_DARK = rgb(['#0A0A0B', '#8A1A04', '#E8440C', '#FF8E1A', '#FFCF55']);
const PALETTE_LIGHT = rgb(['#F7F0E6', '#FFB52E', '#FF7A0A', '#E8330A', '#6A0A02']);

// Flame bodies in container-relative units: x, y, radius x, radius y, strength
const FLAMES = [
  [0.11, 1.02, 0.30, 0.46, 1.0],
  [0.26, 0.96, 0.26, 0.30, 0.7],
  [0.50, 1.06, 0.45, 0.22, 0.4],
  [0.73, 1.04, 0.17, 0.56, 1.0],
  [0.86, 1.00, 0.28, 0.36, 0.7],
  [0.98, 0.88, 0.15, 0.66, 1.0],
];

// Cheap smooth value noise, used for rising turbulence and flicker
const hash = (i, j) => {
  let h = Math.imul(i | 0, 374761393) + Math.imul(j | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

export default function FlameBackground({ className = '' }) {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current, ctx = canvas.getContext('2d');
    const dark = document.documentElement.dataset.theme === 'dark';
    const HEAT = dark ? 0.9 : 0.62, CURVE = dark ? 1.05 : 1.25;
    const PALETTE = dark ? PALETTE_DARK : PALETTE_LIGHT;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    // Animates only while its window has focus or the pointer is over it; otherwise it holds a still frame.
    // On a design canvas full of live copies that means only the one you're working in moves (saves a lot of CPU).
    let img, W, H, flareAt = -1e9, raf = 0, running = false, lastT = 0, hover = false;

    const flare = t => {
      const k = (t - flareAt) / FLARE_MS;
      if (k < 0 || k > 1) return 0;
      return k < 0.15 ? k / 0.15 : Math.pow(1 - (k - 0.15) / 0.85, 2); // fast rise, soft fall
    };

    function draw(t) {
      const s = t / 1000, d = img.data, fl = flare(t);
      const live = FLAMES.map(([x, y, rx, ry, k], i) => [
        x + 0.015 * Math.sin(s * 0.4 + i * 2.3),
        y - LIFT + 0.03 * Math.sin(s * 0.6 + i),
        rx,
        ry * STRETCH * (1 + 0.1 * Math.sin(s * 0.9 + i * 1.7)) * (1 + FLARE * fl),
        k * (1 + FIRE * 0.12 * (noise(i * 7.3, s * 2.2) - 0.5)) * (1 + FLARE * 0.5 * fl), // fuel flicker + flare
      ]);
      for (let py = 0, p = 0; py < H; py++) {
        const v0 = py / H;
        for (let px = 0; px < W; px++, p += 4) {
          const u = px / W;
          const v = v0 + 0.035 * v0 * Math.sin(u * 16 + s * 1.8) + 0.02 * Math.sin(u * 7 - s * 1.1);
          const tu = u + FIRE * 0.018 * (noise(u * 9, v0 * 6 + s * 1.6) - 0.5);
          const tv = v + FIRE * 0.05 * v0 * (noise(u * 14 + 40, v0 * 9 + s * 2.4) - 0.5);
          let f = 0;
          for (const [x, y, rx, ry, k] of live) {
            const dx = (tu - x) / rx, dy = (tv - y) / ry;
            f += k * Math.exp(-3.2 * (dx * dx + dy * dy));
          }
          if (f > 0.02 && f < 0.9) f *= 1 - FIRE * 0.18 * (1 - f / 0.9) * noise(u * 18, v0 * 14 + s * 3);
          const pos = Math.min(Math.pow(f * HEAT, CURVE), 1) * 4;
          const lo = Math.min(Math.floor(pos), 3), fr = pos - lo;
          const a = PALETTE[lo], b = PALETTE[lo + 1];
          const dot = fr > BAYER[(py & 3) * 4 + (px & 3)] ? b : a;
          for (let ch = 0; ch < 3; ch++) {
            const smooth = a[ch] + (b[ch] - a[ch]) * fr;
            d[p + ch] = smooth + (dot[ch] - smooth) * DITHER;
          }
          d[p + 3] = 255;
        }
      }
      ctx.putImageData(img, 0, 0);
    }

    function resize() {
      W = Math.max(1, Math.ceil(canvas.clientWidth / CELL));
      H = Math.max(1, Math.ceil(canvas.clientHeight / CELL));
      canvas.width = W; canvas.height = H;
      img = ctx.createImageData(W, H);
      if (still || !running) draw(lastT);
    }

    // Follows the container's size (not just the window), so it also tracks sidebar/layout changes.
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    resize();

    const loop = t => {
      if (!running) return;
      if (t - lastT > 33) { draw(t); lastT = t; } // ~30fps is plenty for slow flames
      raf = requestAnimationFrame(loop);
    };
    const start = () => { if (still || running || document.hidden) return; running = true; raf = requestAnimationFrame(loop); };
    const stop = () => { running = false; cancelAnimationFrame(raf); };
    const sync = () => ((hover || document.hasFocus()) && !document.hidden ? start() : stop());
    const enter = () => { hover = true; sync(); }, leave = () => { hover = false; sync(); };
    const root = document.documentElement;
    document.addEventListener('visibilitychange', sync);
    addEventListener('focus', sync); addEventListener('blur', sync);
    root.addEventListener('pointerenter', enter); root.addEventListener('pointerleave', leave);
    sync();

    const fire = () => { flareAt = performance.now(); start(); };
    const box = canvas.parentElement;
    const onClick = e => { if (e.target.closest('.btn.send:not(.is-voice)')) fire(); };   // the round Voice button (empty prompt) doesn't flare
    const onKey = e => { if (e.key === 'Enter' && !e.shiftKey && e.target.matches('.prompt textarea')) fire(); };
    box.addEventListener('click', onClick);
    box.addEventListener('keydown', onKey);
    const off = on('flame:ignite', fire);

    return () => {
      stop(); ro.disconnect(); off();
      document.removeEventListener('visibilitychange', sync);
      removeEventListener('focus', sync); removeEventListener('blur', sync);
      root.removeEventListener('pointerenter', enter); root.removeEventListener('pointerleave', leave);
      box.removeEventListener('click', onClick);
      box.removeEventListener('keydown', onKey);
    };
  }, []);

  return <canvas ref={ref} className={`flames flame-bg ${className}`.trim()} aria-hidden="true" />;
}
