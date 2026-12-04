"use client";

// Names with secret values, one on each line: a server's headers, or a command's environment.
import { useRef, type ClipboardEvent } from "react";
import { Plus, X } from "lucide-react";

export type Pair = { id: number; k: string; v: string };
type PairKind = "header" | "variable";
const NAME: Record<PairKind, RegExp> = { header: /^[A-Za-z0-9-]+$/, variable: /^[A-Za-z_]\w*$/ };
const LINE: Record<PairKind, RegExp> = { header: /^\s*([A-Za-z0-9-]+)\s*:\s+(.*?)\s*$/, variable: /^\s*(?:export\s+)?([A-Za-z_]\w*)\s*=\s*(.*?)\s*$/ };
const SAMPLE: Record<PairKind, string> = { header: "X-Workspace", variable: "NOTION_TOKEN" };

export const usedNames = (all: Pair[]) => all.map((x) => x.k.trim()).filter(Boolean);
export const pairError = (kind: PairKind, all: Pair[]) => {
  const used = all.filter((x) => x.k.trim() || x.v.trim()), names = used.map((x) => x.k.trim());
  return names.some((n) => !n) ? `Give each ${kind} its name, like ${SAMPLE[kind]}.`
    : names.some((n) => !NAME[kind].test(n)) ? `A ${kind}’s name has only letters, numbers and ${kind === "header" ? "hyphens" : "underscores"}.`
    : used.some((x) => !x.v.trim()) ? `Paste the value for each ${kind}.`
    : new Set(names).size < names.length && `Two ${kind}s have the same name.`;
};

export default function Pairs({ kind, label, hint, all, onChange, error }: { kind: PairKind; label: string; hint: string; all: Pair[]; onChange: (to: Pair[]) => void; error?: string | false }) {
  const next = useRef(0), add = useRef<HTMLButtonElement>(null);
  const set = (id: number, to: Partial<Pair>) => onChange(all.map((x) => (x.id === id ? { ...x, ...to } : x)));
  // Several lines at once, as a help page gives them, fill a row each
  const paste = (id: number) => (e: ClipboardEvent) => {
    const got = e.clipboardData.getData("text").split(/\r?\n/).map((l) => LINE[kind].exec(l)).filter((m) => !!m);
    if (!got.length) return;
    e.preventDefault();
    onChange(all.flatMap((x) => (x.id === id ? got.map((m) => ({ id: ++next.current, k: m[1], v: m[2].replace(/^(["'])(.*)\1$/, "$2") })) : [x])));
  };
  return (
    <div className="mcn-field" role="group" aria-label={label}>
      <div className="mcn-label"><b>{label}</b></div>
      {all.length > 0 && <div className="mcn-keys">{all.map((x, i) => (
        <div className="mcn-key" key={x.id}>
          <input autoFocus={!x.k} className="mcn-mono" aria-label={`${label}, name ${i + 1}`} aria-invalid={!!error && (!NAME[kind].test(x.k.trim()) && !!(x.k.trim() || x.v.trim()))} spellCheck={false} autoComplete="off" placeholder={SAMPLE[kind]} value={x.k} onPaste={paste(x.id)} onChange={(e) => set(x.id, { k: e.target.value })} />
          <input type="password" className="mcn-mono" aria-label={`${label}, value ${i + 1}`} aria-invalid={!!error && !!x.k.trim() && !x.v.trim()} autoComplete="new-password" placeholder="Value" value={x.v} onChange={(e) => set(x.id, { v: e.target.value })} />
          <button type="button" className="mcn-x" aria-label={`Remove ${x.k || `${kind} ${i + 1}`}`} onClick={() => { onChange(all.filter((y) => y !== x)); add.current?.focus(); }}><X /></button>
        </div>
      ))}</div>}
      <button ref={add} type="button" className="mcn-btn mcn-more" onClick={() => onChange([...all, { id: ++next.current, k: "", v: "" }])}><Plus />Add a {kind}</button>
      <small className={error ? "mcn-fail" : undefined} role={error ? "alert" : undefined}>{error || hint}</small>
    </div>
  );
}
