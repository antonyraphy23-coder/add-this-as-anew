"use client";

import { cloneElement, useId, useState, type FormEvent, type InputHTMLAttributes, type ReactElement } from "react";
import { Check, Info } from "lucide-react";
// @ts-ignore: the builder app is plain JS
import { parse } from "@/components/builder-app/components/PluginsSkills/SkillForm.jsx";
import { skillTitle, type Item, type Kind } from "./catalog";

const isUrl = (s: string) => {
  try {
    return /^https?:$/.test(new URL(s.trim()).protocol);
  } catch {
    return false;
  }
};
const slug = (s: string) => s.toLowerCase().trim().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "");

type Way = "mcp" | "write" | "link";
const WAYS: [Way, string, string][] = [
  ["mcp", "MCP", "Connect a tool that isn’t in the library."],
  ["write", "Write a skill", "Teach the AI something in plain words."],
  ["link", "Skill link", "Use a skill someone has already made."],
];

// What a field is for sits behind the small i after its name; only an error goes under it
function Field({ label, hint, error, children }: { label: string; hint?: string; error?: string | false; children: ReactElement<InputHTMLAttributes<HTMLInputElement>> }) {
  const id = useId();
  return (
    <div className={`lsl-field${error ? " lsl-bad" : ""}`}>
      <div className="lsl-label">
        <label htmlFor={id}>{label}</label>
        {hint && <button type="button" className="lsl-info" aria-label={`About ${label}`} aria-describedby={`${id}-tip`}><Info /><span role="tooltip" id={`${id}-tip`} className="lsl-tip">{hint}</span></button>}
      </div>
      {cloneElement(children, { id, "aria-invalid": !!error, "aria-describedby": error ? `${id}-error` : hint ? `${id}-tip` : undefined })}
      {error && <small id={`${id}-error`}>{error}</small>}
    </div>
  );
}

export default function AddOwn({ kind, setKind, taken, onCancel, onAdd }: {
  kind: Kind;
  setKind: (k: Kind) => void;
  taken: (k: Kind, name: string) => boolean;
  onCancel: () => void;
  onAdd: (k: Kind, item: Item) => void;
}) {
  const [way, setWay] = useState<Way>(kind === "mcp" ? "mcp" : "write");
  const [d, setD] = useState({ name: "", url: "", skill: "", when: "", what: "", link: "" });
  const [tried, setTried] = useState(false);
  const bind = (k: keyof typeof d) => ({ value: d[k], onChange: (e: { target: { value: string } }) => setD({ ...d, [k]: e.target.value }) });

  const mcp = way === "mcp";
  const found = parse(d.link) as { name: string; src: string } | null;
  const name = mcp ? d.name.trim() : way === "write" ? slug(d.skill) : found?.name || "";
  const dupe = !!name && taken(mcp ? "mcp" : "skill", name) && "You already have one with this name.";
  const bad = {
    name: !name ? "Give it a name." : dupe,
    url: !isUrl(d.url) && "Paste the full URL, starting with https://",
    when: !d.when.trim() && "Say when the AI should use it.",
    what: !d.what.trim() && "Tell the AI what to do.",
    link: !found ? "Paste a GitHub link, an npx command or a web link." : dupe,
  };
  const show = (k: keyof typeof bad) => tried && bad[k];
  const pick = (w: Way) => { setWay(w); setKind(w === "mcp" ? "mcp" : "skill"); setTried(false); };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const need: (keyof typeof bad)[] = mcp ? ["name", "url"] : way === "write" ? ["name", "when", "what"] : ["link"];
    if (need.some((k) => bad[k])) return setTried(true);
    if (mcp) onAdd("mcp", { name, desc: new URL(d.url.trim()).host, meta: d.url.trim() });
    else if (way === "write") onAdd("skill", { name, desc: d.when.trim(), meta: "Written by you" });
    else onAdd("skill", { name, desc: `From ${found!.src}`, meta: found!.src });
  };

  return (
    <form className="lsl-form" onSubmit={submit} noValidate>
      <div className="lsl-fields">
        <div className="lsl-seg" role="group" aria-label="What to add">
          {WAYS.map(([w, label]) => <button key={w} type="button" aria-pressed={way === w} onClick={() => pick(w)}>{label}</button>)}
        </div>
        <p className="lsl-status">{WAYS.find((w) => w[0] === way)![2]}</p>

        {way === "mcp" && (
          <>
            <Field label="Name" error={show("name")}>
              <input key="mcp-name" autoFocus placeholder="Our product database" {...bind("name")} />
            </Field>
            <Field label="Server URL" hint="You’ll find this in the tool’s help pages. It often ends in /mcp." error={show("url")}>
              <input type="url" inputMode="url" spellCheck={false} placeholder="https://example.com/mcp" {...bind("url")} />
            </Field>
          </>
        )}
        {way === "write" && (
          <>
            <Field label="Name" error={show("name")}>
              <input key="skill-name" autoFocus placeholder="Friendly headlines" {...bind("skill")} />
            </Field>
            <Field label="When should the AI use it?" error={show("when")}>
              <input maxLength={200} placeholder="When writing a headline" {...bind("when")} />
            </Field>
            <Field label="What should it do?" hint="Write it like a note to a new teammate." error={show("what")}>
              <textarea rows={4} placeholder={"Keep it under eight words.\nSay what the customer gets.\nNo exclamation marks."} {...bind("what")} />
            </Field>
          </>
        )}
        {way === "link" && (
          <>
            <Field label="Link to the skill" hint="A GitHub link, an npx command or a web link." error={show("link")}>
              <input key="skill-link" autoFocus spellCheck={false} placeholder="https://github.com/anthropics/skills" {...bind("link")} />
            </Field>
            {found && (
              <div className="lsl-row lsl-found">
                <span className="lsl-mark"><Check /></span>
                <div className="lsl-text"><b>{skillTitle(found.name)}</b><span>{found.src}</span></div>
              </div>
            )}
          </>
        )}
      </div>
      <div className="lsl-foot">
        <button type="button" className="lsl-btn lsl-quiet" onClick={onCancel}>Cancel</button>
        <button type="submit" className="lsl-btn lsl-action">{mcp ? "Add MCP" : "Add skill"}</button>
      </div>
    </form>
  );
}
