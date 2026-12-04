"use client";

// The small dialog over the library: paste a link (or write a skill), see what was found, add it.
import { cloneElement, useId, useState, type FormEvent, type InputHTMLAttributes, type ReactElement } from "react";
import { Info } from "lucide-react";
// @ts-ignore: the builder app is plain JS
import { parse } from "@/components/builder-app/components/PluginsSkills/SkillForm.jsx";
import { skillTitle, type Item, type Kind } from "./catalog";
import { Seg, Tile } from "./parts";

export type Way = "url" | "command" | "write" | "link";
type SignIn = "browser" | "token" | "none";
const SIGN_IN: Record<SignIn, string> = {
  browser: "A sign-in window opens after you add it.",
  token: "Copy the token from the tool’s settings.",
  none: "Only for servers that are open to anyone.",
};

const toUrl = (s: string) => {
  const t = s.trim();
  if (!t || /\s/.test(t)) return null;
  try {
    const u = new URL(/^https?:\/\//.test(t) ? t : `https://${t}`);
    return u.hostname.includes(".") || u.hostname === "localhost" ? u : null;
  } catch {
    return null;
  }
};
const slug = (s: string) => s.toLowerCase().trim().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "");
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
// mcp.acme.com → Acme
const hostName = (host: string) => {
  const parts = host.replace(/^(www|mcp|api)\./, "").split(".");
  return cap(parts.length > 1 ? parts[parts.length - 2] : parts[0]);
};
// npx -y @acme/tools-mcp → Tools
const commandName = (s: string) => {
  const pkg = s.trim().split(/\s+/).slice(1).find((w) => !w.startsWith("-"));
  return pkg ? cap(pkg.replace(/^@[^/]+\//, "").replace(/@[^/]*$/, "").replace(/-?mcp(-server)?-?/i, "") || pkg) : "";
};
export const looksLikeLink = (s: string) => /^https?:\/\/\S+\.\S+/.test(s.trim()) || /^(npx|uvx|docker)\s+\S+/.test(s.trim());

// What a field is for sits behind the small i after its name; only an error goes under it
function Field({ label, hint, error, children }: { label: string; hint?: string; error?: string | false; children: ReactElement<InputHTMLAttributes<HTMLInputElement>> }) {
  const id = useId();
  return (
    <div className={`mcr-field${error ? " mcr-bad" : ""}`}>
      <div className="mcr-label">
        <label htmlFor={id}>{label}</label>
        {hint && <button type="button" className="mcr-info" aria-label={`About ${label}`} aria-describedby={`${id}-tip`}><Info /><span role="tooltip" id={`${id}-tip`} className="mcr-tip">{hint}</span></button>}
      </div>
      {cloneElement(children, { id, "aria-invalid": !!error, "aria-describedby": error ? `${id}-error` : hint ? `${id}-tip` : undefined })}
      {error && <small id={`${id}-error`}>{error}</small>}
    </div>
  );
}

export default function AddDialog({ kind, start, first, library, taken, onCancel, onAdd }: {
  kind: Kind;
  start: string;
  first?: Way; // picked in the Add menu
  library: Item[];
  taken: (name: string) => boolean;
  onCancel: () => void;
  onAdd: (item: Item) => void;
}) {
  const mcp = kind === "mcp";
  const command = /^(npx|uvx|docker)\s/.test(start);
  const [way, setWay] = useState<Way>(first || (mcp ? (command ? "command" : "url") : start ? "link" : "write"));
  const [d, setD] = useState({ url: command ? "" : start, command: command ? start : "", link: start, token: "", skill: "", when: "", what: "" });
  const [signIn, setSignIn] = useState<SignIn>("browser");
  const [tried, setTried] = useState(false);
  const bind = (k: keyof typeof d) => ({ value: d[k], onChange: (e: { target: { value: string } }) => setD({ ...d, [k]: e.target.value }) });

  const url = toUrl(d.url);
  // A server we already know: use its name and logo, and its own sign-in
  const known = way === "url" && url ? library.find((it) => url.hostname.split(".").includes(slug(it.name))) : undefined;
  const skill = parse(d.link) as { name: string; src: string } | null;

  const name = way === "url" ? known?.name || (url ? hostName(url.hostname) : "")
    : way === "command" ? commandName(d.command)
    : way === "write" ? slug(d.skill) : skill?.name || "";
  const dupe = !!name && taken(name) && "You’ve already added this one.";
  const errors: Partial<Record<keyof typeof d, string | false>> =
    way === "url" ? { url: !url ? "Paste the full web address, like https://example.com/mcp" : dupe, token: !known && signIn === "token" && !d.token.trim() && "Paste the token first." }
    : way === "command" ? { command: !name ? "Paste the whole command, like npx -y some-mcp" : dupe }
    : way === "write" ? { skill: !name ? "Give it a name." : dupe, when: !d.when.trim() && "Say when the AI should use it.", what: !d.what.trim() && "Tell the AI what to do." }
    : { link: !skill ? "Paste a GitHub link, an npx command or a web link." : dupe };
  const err = (k: keyof typeof d) => tried && errors[k];

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (Object.values(errors).some(Boolean)) return setTried(true);
    if (known) onAdd(known);
    else if (way === "url") onAdd({ name, desc: url!.host + url!.pathname.replace(/\/$/, ""), meta: url!.href });
    else if (way === "command") onAdd({ name, desc: d.command.trim(), meta: "Runs on this computer" });
    else if (way === "write") onAdd({ name, desc: d.when.trim(), meta: "Written by you" });
    else onAdd({ name, desc: `From ${skill!.src}`, meta: skill!.src });
  };
  const goWay = (w: typeof way) => { setWay(w); setTried(false); };
  const signsIn = way === "url" && (!!known || signIn === "browser");

  return (
    <div className="mcr-over" onMouseDown={(e) => { if (e.target === e.currentTarget) onCancel(); }}>
      <form className={`mcr-dialog${way === "write" ? " mcr-wide" : ""}`} role="dialog" aria-modal="true" aria-labelledby="mcr-add" onSubmit={submit} noValidate>
        <h2 id="mcr-add">{mcp ? "Add your own MCP" : "Add your own skill"}</h2>
        <p>{mcp ? "Any MCP works. Paste its web address to start." : "Write it in plain words, or paste a link to one someone else made."}</p>

        {mcp
          ? <Seg label="How to add it" value={way} options={[["url", "Web address"], ["command", "Command"]]} onPick={goWay} />
          : <Seg label="How to add it" value={way} options={[["write", "Write it"], ["link", "Paste a link"]]} onPick={goWay} />}

        {way === "url" && (
          <>
            <Field label="Web address" hint={url ? undefined : "It’s in the tool’s help pages and often ends in /mcp."} error={err("url")}>
              <input key="url" autoFocus className="mcr-mono" inputMode="url" spellCheck={false} autoComplete="off" placeholder="https://example.com/mcp" {...bind("url")} />
            </Field>
            {url && (
              <div className="mcr-found" role="status">
                <Tile kind="mcp" it={known || { name, desc: "" }} />
                <span className="mcr-text"><strong>{name}</strong><span className={known ? undefined : "mcr-addr"}>{known ? known.desc : url.host}</span></span>
                <em className={known ? "mcr-ok" : ""}>{known ? "In the library" : "New"}</em>
              </div>
            )}
            {url && !known && (
              <div className="mcr-field" role="group" aria-labelledby="mcr-signin">
                <span id="mcr-signin">How do you sign in to it?</span>
                <Seg label="Sign-in" value={signIn} options={[["browser", "In the browser"], ["token", "With a token"], ["none", "No sign-in"]]} onPick={setSignIn} />
                <small>{SIGN_IN[signIn]}</small>
              </div>
            )}
            {url && !known && signIn === "token" && (
              <Field label="Token" error={err("token")}>
                <input key="token" type="password" className="mcr-mono" autoComplete="off" placeholder="Paste it here" {...bind("token")} />
              </Field>
            )}
          </>
        )}
        {way === "command" && (
          <Field label="Command" hint="For MCPs that run on this computer." error={err("command")}>
            <input key="command" autoFocus className="mcr-mono" spellCheck={false} autoComplete="off" placeholder="npx -y @acme/mcp" {...bind("command")} />
          </Field>
        )}
        {way === "write" && (
          <>
            <div className="mcr-pair">
              <Field label="Name" error={err("skill")}>
                <input key="skill" autoFocus placeholder="Friendly headlines" {...bind("skill")} />
              </Field>
              <Field label="When should the AI use it?" error={err("when")}>
                <input maxLength={200} placeholder="When writing a headline" {...bind("when")} />
              </Field>
            </div>
            <Field label="What should it do?" hint="Write it like a note to a new teammate." error={err("what")}>
              <textarea rows={7} placeholder={"Keep it under eight words.\nSay what the customer gets.\nNo exclamation marks."} {...bind("what")} />
            </Field>
          </>
        )}
        {way === "link" && (
          <>
            <Field label="Link" hint={skill ? undefined : "A GitHub link, an npx command or a web link."} error={err("link")}>
              <input key="link" autoFocus className="mcr-mono" spellCheck={false} autoComplete="off" placeholder="https://github.com/owner/skill" {...bind("link")} />
            </Field>
            {skill && (
              <div className="mcr-found" role="status">
                <Tile kind="skill" it={{ name: skill.name, desc: "" }} />
                <span className="mcr-text"><strong>{skillTitle(skill.name)}</strong><span>{skill.src}</span></span>
              </div>
            )}
          </>
        )}

        <div className="mcr-foot">
          <button type="button" className="mcr-btn mcr-quiet" onClick={onCancel}>Cancel</button>
          <button type="submit" className="mcr-btn mcr-action">{!mcp ? "Add skill" : signsIn ? "Add and sign in" : "Add MCP"}</button>
        </div>
      </form>
    </div>
  );
}
