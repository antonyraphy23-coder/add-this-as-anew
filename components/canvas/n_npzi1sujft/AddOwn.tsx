"use client";

import { cloneElement, useId, useState, type FormEvent, type InputHTMLAttributes, type ReactElement } from "react";
import { Check, Info, Plug, Shapes } from "lucide-react";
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

// What a field is for sits behind the small i after its name; only an error goes under it
function Field({ label, hint, error, children }: { label: string; hint?: string; error?: string | false; children: ReactElement<InputHTMLAttributes<HTMLInputElement>> }) {
  const id = useId();
  return (
    <div className={`mlb-field${error ? " mlb-bad" : ""}`}>
      <div className="mlb-label">
        <label htmlFor={id}>{label}</label>
        {hint && <button type="button" className="mlb-info" aria-label={`About ${label}`} aria-describedby={`${id}-tip`}><Info /><span role="tooltip" id={`${id}-tip`} className="mlb-tip">{hint}</span></button>}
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
  const [way, setWay] = useState<"write" | "link">("write");
  const [d, setD] = useState({ name: "", url: "", skill: "", when: "", what: "", link: "" });
  const [tried, setTried] = useState(false);
  const bind = (k: keyof typeof d) => ({ value: d[k], onChange: (e: { target: { value: string } }) => setD({ ...d, [k]: e.target.value }) });

  const mcp = kind === "mcp";
  const found = parse(d.link) as { name: string; src: string } | null;
  const name = mcp ? d.name.trim() : way === "write" ? slug(d.skill) : found?.name || "";
  const dupe = !!name && taken(kind, name) && "You already have one with this name.";
  const bad = {
    name: !name ? "Give it a name." : dupe,
    url: !isUrl(d.url) && "Paste the full URL, starting with https://",
    when: !d.when.trim() && "Say when the AI should use it.",
    what: !d.what.trim() && "Tell the AI what to do.",
    link: !found ? "Paste a GitHub link, an npx command or a web link." : dupe,
  };
  const show = (k: keyof typeof bad) => tried && bad[k];
  const pick = (fn: () => void) => () => { fn(); setTried(false); };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const need: (keyof typeof bad)[] = mcp ? ["name", "url"] : way === "write" ? ["name", "when", "what"] : ["link"];
    if (need.some((k) => bad[k])) return setTried(true);
    if (mcp) onAdd("mcp", { name, desc: new URL(d.url.trim()).host, meta: d.url.trim() });
    else if (way === "write") onAdd("skill", { name, desc: d.when.trim(), meta: "Written by you" });
    else onAdd("skill", { name, desc: `From ${found!.src}`, meta: found!.src });
  };

  return (
    <form className="mlb-form" onSubmit={submit} noValidate>
      <div className="mlb-fields">
        <div>
          <div className="mlb-kinds" role="group" aria-label="What to add">
            <button type="button" className="mlb-kind" aria-pressed={mcp} onClick={pick(() => setKind("mcp"))}>
              <span className="mlb-tile"><Plug /></span>
              <span className="mlb-text"><strong>MCP</strong><span>Connect a tool</span></span>
            </button>
            <button type="button" className="mlb-kind" aria-pressed={!mcp} onClick={pick(() => setKind("skill"))}>
              <span className="mlb-tile"><Shapes /></span>
              <span className="mlb-text"><strong>Skill</strong><span>Teach the AI something</span></span>
            </button>
          </div>

          {mcp ? (
            <>
              <Field label="Name" error={show("name")}>
                <input key="mcp-name" autoFocus placeholder="Our product database" {...bind("name")} />
              </Field>
              <Field label="Server URL" hint="You’ll find this in the tool’s help pages. It often ends in /mcp." error={show("url")}>
                <input type="url" inputMode="url" spellCheck={false} placeholder="https://example.com/mcp" {...bind("url")} />
              </Field>
            </>
          ) : (
            <>
              <div className="mlb-seg" role="group" aria-label="How to add the skill" style={{ justifySelf: "start" }}>
                <button type="button" aria-pressed={way === "write"} onClick={pick(() => setWay("write"))}>Write it</button>
                <button type="button" aria-pressed={way === "link"} onClick={pick(() => setWay("link"))}>Paste a link</button>
              </div>
              {way === "write" ? (
                <>
                  <Field label="Name" error={show("name")}>
                    <input key="skill-name" autoFocus placeholder="Friendly headlines" {...bind("skill")} />
                  </Field>
                  <Field label="When should the AI use it?" error={show("when")}>
                    <input maxLength={200} placeholder="When writing a headline" {...bind("when")} />
                  </Field>
                  <Field label="What should it do?" hint="Write it like a note to a new teammate." error={show("what")}>
                    <textarea rows={6} placeholder={"Keep it under eight words.\nSay what the customer gets.\nNo exclamation marks."} {...bind("what")} />
                  </Field>
                </>
              ) : (
                <>
                  <Field label="Link to the skill" hint="A GitHub link, an npx command or a web link." error={show("link")}>
                    <input key="skill-link" autoFocus spellCheck={false} placeholder="https://github.com/anthropics/skills" {...bind("link")} />
                  </Field>
                  {found && (
                    <div className="mlb-found">
                      <span className="mlb-tile"><Check /></span>
                      <span className="mlb-text"><strong>{skillTitle(found.name)}</strong><span>{found.src}</span></span>
                    </div>
                  )}
                </>
              )}
            </>
          )}
        </div>
      </div>
      <div className="mlb-foot">
        <button type="button" className="mlb-btn mlb-quiet" onClick={onCancel}>Cancel</button>
        <button type="submit" className="mlb-btn mlb-action">{mcp ? "Add MCP" : "Add skill"}</button>
      </div>
    </form>
  );
}
