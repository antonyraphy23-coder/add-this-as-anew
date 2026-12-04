"use client";

import { useLayoutEffect, useRef } from "react";
import { Box, Code, Palette, PenLine, Shapes, TrendingUp, Zap, type LucideIcon } from "lucide-react";
// @ts-ignore: the builder app is plain JS
import BrandMark from "@/components/builder-app/components/PluginsSkills/BrandMark.jsx";
import { COLOUR } from "./logos";
import { LOGOS, SKILL_CAT, skillTitle, type Item, type Kind } from "./catalog";

const ICONS: Record<string, LucideIcon> = { Design: Palette, Motion: Zap, "3D": Box, Writing: PenLine, Marketing: TrendingUp, Code };

export const catOf = (kind: Kind, it: Item) => it.cat || (kind === "skill" ? SKILL_CAT[it.name] : undefined);
export const titleOf = (kind: Kind, it: Item) => (kind === "skill" ? skillTitle(it.name) : it.name);

export function Tile({ kind, it }: { kind: Kind; it: Item }) {
  const Icon = ICONS[catOf(kind, it) || ""] || Shapes, brand = it.logo || it.name;
  return (
    <span className="mcn-tile" aria-hidden="true">
      {kind === "skill" ? <Icon />
        : COLOUR[brand] ? <img src={COLOUR[brand]} alt="" width={24} height={24} decoding="async" />
        : LOGOS[brand] ? <svg viewBox="0 0 24 24" fill="currentColor"><path d={LOGOS[brand]} /></svg>
        : <BrandMark it={{ ...it, name: brand }} />}
    </span>
  );
}

// One of a few. What's picked is lit by a thumb that slides between them: it fills the groove and is clipped to the button, so nothing is laid out again
export function Seg<T extends string>({ label, value, options, onPick }: { label: string; value: T; options: [T, string, LucideIcon?][]; onPick: (v: T) => void }) {
  const track = useRef<HTMLDivElement>(null), thumb = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const el = track.current;
    if (!el) return;
    const place = () => {
      const on = el.querySelector<HTMLElement>('[aria-pressed="true"]');
      if (on && thumb.current) thumb.current.style.clipPath = `inset(2px ${el.clientWidth - on.offsetLeft - on.offsetWidth}px 2px ${on.offsetLeft}px round 8px)`;
    };
    place();
    const seen = new ResizeObserver(place);
    seen.observe(el);
    return () => seen.disconnect();
  }, [value]);
  return (
    <div ref={track} className="mcn-seg" role="group" aria-label={label}>
      <span ref={thumb} className="mcn-thumb" aria-hidden="true" />
      {options.map(([v, text, Icon]) => (
        <button key={v} type="button" aria-pressed={value === v} onClick={() => onPick(v)}>{Icon && <Icon aria-hidden="true" />}{text}</button>
      ))}
    </div>
  );
}
