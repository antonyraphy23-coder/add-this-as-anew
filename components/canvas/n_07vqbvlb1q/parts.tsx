"use client";

import { Box, Code, Palette, PenLine, Shapes, TrendingUp, Zap, type LucideIcon } from "lucide-react";
// @ts-ignore: the builder app is plain JS
import BrandMark from "@/components/builder-app/components/PluginsSkills/BrandMark.jsx";
import { COLOUR } from "./logos";
import { LOGOS, SKILL_CAT, skillTitle, type Item, type Kind } from "./catalog";

const ICONS: Record<string, LucideIcon> = { Design: Palette, Motion: Zap, "3D": Box, Writing: PenLine, Marketing: TrendingUp, Code };

export const catOf = (kind: Kind, it: Item) => it.cat || (kind === "skill" ? SKILL_CAT[it.name] : undefined);
export const titleOf = (kind: Kind, it: Item) => (kind === "skill" ? skillTitle(it.name) : it.name);

export function Tile({ kind, it }: { kind: Kind; it: Item }) {
  const Icon = ICONS[catOf(kind, it) || ""] || Shapes;
  return (
    <span className="mcr-tile" aria-hidden="true">
      {kind === "skill" ? <Icon />
        : COLOUR[it.name] ? <img src={COLOUR[it.name]} alt="" width={24} height={24} decoding="async" />
        : LOGOS[it.name] ? <svg viewBox="0 0 24 24" fill="currentColor"><path d={LOGOS[it.name]} /></svg>
        : <BrandMark it={it} />}
    </span>
  );
}

export function Seg<T extends string>({ label, value, options, onPick }: { label: string; value: T; options: [T, string, number?][]; onPick: (v: T) => void }) {
  return (
    <div className="mcr-seg" role="group" aria-label={label}>
      {options.map(([v, text, n]) => (
        <button key={v} type="button" aria-pressed={value === v} onClick={() => onPick(v)}>{text}{n !== undefined && <small>{n}</small>}</button>
      ))}
    </div>
  );
}
