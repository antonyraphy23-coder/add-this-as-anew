"use client";

// The dialog over the library, the same for an MCP and a skill: a title, the way to add it, only the fields everyone needs,
// the rest folded under Advanced, then the buttons. Adding an MCP checks that it answers first.
import { cloneElement, useEffect, useId, useRef, useState, type ClipboardEvent, type FormEvent, type InputHTMLAttributes, type KeyboardEvent, type ReactElement, type ReactNode } from "react";
import { ChevronRight, CircleAlert, Eye, EyeOff, Loader2 } from "lucide-react";
import "./dialog.css";
// @ts-ignore: the builder app is plain JS
import { parse } from "@/components/builder-app/components/PluginsSkills/SkillForm.jsx";
import { skillTitle, type Item, type Kind } from "./catalog";
import Pairs, { pairError, usedNames, type Pair } from "./Pairs";
import { Seg, Tile } from "./parts";
import SignInPicker, { type SignIn } from "./SignIn";
import type { SkillFile } from "./readSkill";

export type Way = "url" | "command" | "write" | "link";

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

// The ways to add one, side by side at the top
const WAYS: Record<Kind, [Way, string][]> = {
  mcp: [["url", "Remote URL"], ["command", "Local command"]],
  skill: [["write", "Write it"], ["link", "Paste a link"]],
};
// The skill's icon follows what it's about
const ABOUT: [string, RegExp][] = [
  ["3D", /\b3d\b|three\.?js|webgl/i],
  ["Motion", /animat|motion|scroll|transition/i],
  ["Code", /\bcod(e|ing)\b|component|typescript|react\b/i],
  ["Marketing", /\bseo\b|campaign|newsletter|advert|marketing/i],
  ["Writing", /headline|writ(e|ing)|wording|\bcopy\b|\btone\b|\bvoice\b/i],
  ["Design", /colou?r|\bfonts?\b|layout|spacing|design|photo/i],
];

// Stands in for really reaching the MCP: an address that can't exist or a program we don't know fails, the rest answer
const RUNNERS = /^(npx|bunx|pnpm|uvx|uv|docker|node|deno|bun|python3?)$/;
const tryIt = (url: URL | null, command: string) => {
  const run = command.trim().split(/\s+/)[0];
  return url ? (/\.(invalid|test|example)$/.test(url.hostname) ? `No answer from ${url.host}. Check the URL.` : "")
    : RUNNERS.test(run) ? "" : `Couldn’t run “${run}”. Check it’s installed on this Mac.`;
};

// Names are lowercase with hyphens: tidied as you type, the cursor kept where it was
const tidy = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-/, "");
const MAX = { skill: 64, when: 1024, what: 20000 };
const count = (n: number) => n.toLocaleString("en-US");

// One thing asked, always in the same order: its name, its control across the full width, then one line about it.
// What's wrong takes that line's place. A logo or a button sits at the far end, so every field's words start on the same line
function Field({ label, hint, length = 0, max, error, end, children }: {
  label: string; hint?: string; length?: number; max?: number; error?: string | false; end?: ReactNode; children: ReactElement<InputHTMLAttributes<HTMLInputElement>>;
}) {
  const id = useId(), note = error || hint;
  return (
    <div className="mcn-field">
      <div className="mcn-label">
        <label htmlFor={id}>{label}</label>
        {max && length > max * 0.8 && <span className={length > max ? "mcn-fail" : undefined}>{count(length)} of {count(max)}</span>}
      </div>
      <div className="mcn-box">
        {cloneElement(children, { id, "aria-invalid": !!error, "aria-describedby": note ? `${id}-note` : undefined })}
        {end}
      </div>
      {note && <small id={`${id}-note`} className={error ? "mcn-fail" : undefined}>{note}</small>}
    </div>
  );
}

export default function AddDialog({ kind, start, first, file, problem, onPickFile, library, taken, onCancel, onAdd }: {
  kind: Kind;
  start: string;
  first?: Way; // picked in the Add menu
  file?: SkillFile; // an uploaded SKILL.md, already read
  problem?: string; // why the last file chosen couldn't be used
  onPickFile: () => void;
  library: Item[];
  taken: (name: string) => boolean;
  onCancel: () => void;
  onAdd: (item: Item) => void;
}) {
  const mcp = kind === "mcp";
  const command = /^(npx|uvx|docker)\s/.test(start);
  const [way, setWay] = useState<Way>(first || (mcp ? (command ? "command" : "url") : start ? "link" : "write"));
  const [run0, ...rest] = command ? start.trim().split(/\s+/) : [""];
  const [d, setD] = useState({ url: command ? "" : start, command: run0, args: rest.join(" "), dir: "", link: start, token: "", skill: file ? slug(file.name).slice(0, MAX.skill) : "", when: file?.about || "", what: file?.what || "" });
  const [picked, setPicked] = useState<SignIn | null>(null); // your own choice, in place of the one we know
  const [custom, setCustom] = useState<string | null>(null); // your own name for it, in place of the one worked out
  const [transport, setTransport] = useState<"http" | "sse">("http");
  const [headers, setHeaders] = useState<Pair[]>([]);
  const [env, setEnv] = useState<Pair[]>([]);
  const [more, setMore] = useState(false); // Advanced is open
  const [seen, setSeen] = useState(false); // the secret is readable
  const [check, setCheck] = useState<{ of: string; busy?: boolean; bad?: string } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined), latest = useRef("");
  useEffect(() => () => clearTimeout(timer.current), []);
  const [tried, setTried] = useState(false);
  const when = useRef<HTMLTextAreaElement>(null), what = useRef<HTMLTextAreaElement>(null);
  const bind = (k: keyof typeof d) => ({ value: d[k], onChange: (e: { target: { value: string } }) => setD({ ...d, [k]: e.target.value }) });

  const url = toUrl(d.url);
  // A server we already know: use its name and logo, and its own sign-in
  const known = way === "url" && url ? library.find((it) => url.hostname.split(".").includes(slug(it.name))) : undefined;
  const signIn = picked ?? (known ? "oauth" : "none"), secret = signIn === "key" || signIn === "bearer";
  const line = `${d.command.trim()} ${d.args.trim()}`.trim();
  const skill = parse(d.link) as { name: string; src: string } | null;

  const guess = way === "url" ? known?.name || (url ? hostName(url.hostname) : "")
    : way === "command" ? commandName(line)
    : way === "write" ? slug(d.skill) : skill?.name || "";
  const name = (mcp && custom?.trim()) || guess;
  const dupe = !!name && taken(name) && (mcp ? `You already have ${name}. Give this one another name.` : "You’ve already added this one.");
  const errors: Partial<Record<keyof typeof d | "name" | "pairs", string | false>> =
    way === "url" ? { url: !url && "Paste the full URL, like https://mcp.example.com/mcp", token: secret && !d.token.trim() && `Paste the ${signIn === "key" ? "key" : "token"} first.`, name: dupe, pairs: pairError("header", headers) }
    : way === "command" ? { command: !d.command.trim() && "Type the program to run, like npx.", args: !!d.command.trim() && !guess && "Add what it should run, like -y @acme/mcp", name: dupe, pairs: pairError("variable", env) }
    : way === "write" ? {
      skill: !name ? "Give it a name." : dupe,
      when: !d.when.trim() ? "Say when the AI should use it." : d.when.length > MAX.when && `Shorten it to ${count(MAX.when)} characters.`,
      what: !d.what.trim() ? "Tell the AI what to do." : d.what.length > MAX.what && `Shorten it to ${count(MAX.what)} characters.`,
    }
    : { link: !skill ? "Paste a GitHub link, an npx command or a web link." : dupe };
  const err = (k: keyof typeof errors) => tried && errors[k];

  // Renamed, a tool we know keeps its logo
  const logo = library.some((it) => it.name === guess) ? guess : undefined;

  // A check holds only for what was checked: change anything and it goes
  const checking = JSON.stringify([way, d.url, line, d.dir, d.token, signIn, transport, headers, env, name]);
  const result = check?.of === checking ? check : null;
  useEffect(() => { latest.current = checking; });

  // A whole line pasted into Command is shared out over its two fields
  const pasteLine = (e: ClipboardEvent<HTMLInputElement>) => {
    const [run, ...args] = e.clipboardData.getData("text").trim().split(/\s+/);
    if (!args.length || d.command) return;
    e.preventDefault();
    setD({ ...d, command: run, args: args.join(" ") });
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (Object.values(errors).some(Boolean)) {
      setTried(true);
      if (errors.name || errors.pairs) setMore(true);
      const form = e.currentTarget as HTMLElement;
      requestAnimationFrame(() => form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
      return;
    }
    if (!mcp) {
      if (way === "write") onAdd({ name, desc: d.when.trim(), cat: about, meta: file ? `Uploaded from ${file.file}` : "Written by you" });
      else onAdd({ name, desc: `From ${skill!.src}`, meta: skill!.src });
      return;
    }
    if (result?.busy) return;
    const names = usedNames(way === "url" ? headers : env);
    const extra = { keys: names.length ? names : undefined, facts: way === "url" ? (transport === "sse" ? [["Transport", "SSE"]] : undefined) : d.dir.trim() ? [["Runs in", d.dir.trim()]] : undefined } as Pick<Item, "keys" | "facts">;
    const item: Item = known && name === known.name ? known
      : known ? { name, desc: known.desc, cat: known.cat, meta: url!.href, logo }
      : way === "url" ? { name, desc: url!.host + url!.pathname.replace(/\/$/, ""), meta: url!.href }
      : { name, desc: line, meta: "Runs on this computer", logo };
    clearTimeout(timer.current);
    setCheck({ of: checking, busy: true });
    timer.current = setTimeout(() => {
      if (latest.current !== checking) return;
      const bad = tryIt(way === "url" ? url : null, line);
      if (bad) setCheck({ of: checking, bad }); else onAdd(Object.assign(item, extra));
    }, 900);
  };
  const about = ABOUT.find(([, words]) => words.test(`${d.skill} ${d.when}`))?.[0];
  const started = way === "write" ? !!(d.skill || d.when || d.what) : way === "command" ? line !== (command ? start.trim() : "") || env.length > 0 : (!!d[way].trim() && d[way] !== start) || !!d.token || headers.length > 0;
  const ready = way === "write" ? !!(d.skill && d.when.trim() && d.what.trim()) : way === "link" ? !!skill : !!guess && (way === "command" || !secret || !!d.token.trim());

  // Enter goes on to the next line; in the last one it's a new line, and ⌘ Enter adds the skill
  const next = (to: { current: HTMLElement | null }) => (e: KeyboardEvent) => {
    if (e.key === "Enter" && !e.metaKey && !e.ctrlKey && !e.nativeEvent.isComposing) { e.preventDefault(); to.current?.focus(); }
  };
  const send = (e: KeyboardEvent<HTMLFormElement>) => {
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); e.currentTarget.requestSubmit(); }
  };

  const intro = way === "url" ? "Paste the server’s URL. We check that it answers before adding it."
    : way === "command" ? "Run an MCP server from a command, like an npx package."
    : way === "link" ? "Use a skill someone else made."
    : "Teach the AI how you like something done.";

  return (
    // A stray click outside doesn't throw away what was written
    <div className="mcn-over" onMouseDown={(e) => { if (e.target === e.currentTarget && !started) onCancel(); }}>
      <form className="mcn-dialog" role="dialog" aria-modal="true" aria-labelledby="mcn-add" aria-describedby="mcn-add-about" onSubmit={submit} onKeyDown={send} noValidate>
        <header>
          <h2 id="mcn-add">{mcp ? "Add MCP server" : "Add skill"}</h2>
          <p id="mcn-add-about">{intro}</p>
        </header>

        <div className="mcn-rows">
          {file ? (
            <div className="mcn-field">
              <div className="mcn-label"><b>File</b></div>
              <div className="mcn-file"><span>{file.file}</span><button type="button" className="mcn-btn" onClick={onPickFile}>Change</button></div>
              {problem ? <small className="mcn-fail" role="alert">{problem}</small> : <small>Everything below is filled in from it.</small>}
            </div>
          ) : (
            <Seg label="How to add it" value={way} options={WAYS[kind]} onPick={(w) => { if (w !== way) { setWay(w); setTried(false); } }} />
          )}
          {way === "write" && (
            <>
              <Field label="Name" hint="Lowercase, joined by hyphens." error={err("skill")}>
                <input autoFocus maxLength={MAX.skill} spellCheck={false} autoCapitalize="none" autoComplete="off" placeholder="landing-page-copy" value={d.skill} onKeyDown={next(when)}
                  onChange={(e) => {
                    const el = e.target, to = tidy(el.value), at = tidy(el.value.slice(0, el.selectionStart ?? el.value.length)).length;
                    if (to !== el.value) { el.value = to; el.setSelectionRange(at, at); }
                    setD({ ...d, skill: to });
                  }} />
              </Field>
              <Field label="When to use it" hint="The AI reads only this line to decide when to use the skill." length={d.when.length} max={MAX.when} error={err("when")}>
                <textarea ref={when as never} rows={1} placeholder="Writing or fixing the words on a page" onKeyDown={next(what)} {...bind("when")} />
              </Field>
              <Field label="Instructions" hint="What the AI does once it uses the skill. Markdown works too." length={d.what.length} max={MAX.what} error={err("what")}>
                <textarea ref={what as never} className="mcn-long" placeholder={"Write it like a note to a teammate:\n\n- Say the benefit first, then the feature\n- Keep headlines under eight words\n- Read it aloud before you finish"} {...bind("what")} />
              </Field>
            </>
          )}
          {way === "link" && (
            <Field label="Link" hint={skill ? `Adds ${skillTitle(skill.name)} from ${skill.src}.` : "A GitHub link, an npx command or any web page."} error={err("link")}>
              <input autoFocus spellCheck={false} autoComplete="off" className="mcn-mono" placeholder="https://github.com/owner/skill" {...bind("link")} />
            </Field>
          )}
          {way === "url" && (
            <>
              <Field label="URL" hint={name ? `Saved as ${name}.` : "It’s in the tool’s docs and often ends in /mcp."} error={err("url")} end={guess && <Tile key={guess} kind="mcp" it={known || { name: guess, desc: "", logo }} />}>
                <input autoFocus className="mcn-mono" inputMode="url" spellCheck={false} autoComplete="off" placeholder="https://mcp.example.com/mcp" {...bind("url")} />
              </Field>
              <SignInPicker value={signIn} onPick={setPicked} />
              {secret && (
                <Field key={signIn} label={signIn === "key" ? "API key" : "Bearer token"} hint={signIn === "key" ? "Sent as the X-API-Key header. Kept in this Mac’s Keychain." : "Sent as the Authorization header. Kept in this Mac’s Keychain."} error={err("token")}
                  end={<button type="button" className="mcn-x mcn-eye" aria-label={seen ? "Hide it" : "Show it"} onClick={() => setSeen(!seen)}>{seen ? <EyeOff /> : <Eye />}</button>}>
                  <input type={seen ? "text" : "password"} className="mcn-mono" spellCheck={false} autoComplete="off" placeholder={signIn === "key" ? "Paste the API key" : "Paste the token"} {...bind("token")} />
                </Field>
              )}
            </>
          )}
          {way === "command" && (
            <>
              <Field label="Command" error={err("command")}>
                <input autoFocus className="mcn-mono" spellCheck={false} autoCapitalize="none" autoComplete="off" placeholder="npx" onPaste={pasteLine} {...bind("command")} />
              </Field>
              <Field label="Arguments" hint={`${name ? `Saved as ${name}. ` : ""}No sign-in step for local commands.`} error={err("args")} end={guess && <Tile key={guess} kind="mcp" it={{ name: guess, desc: "", logo }} />}>
                <input className="mcn-mono" spellCheck={false} autoCapitalize="none" autoComplete="off" placeholder="-y @upstash/context7-mcp" {...bind("args")} />
              </Field>
            </>
          )}
          {mcp && (
            <div className="mcn-adv">
              <button type="button" className="mcn-fold" aria-expanded={more} aria-controls="mcn-more" onClick={() => setMore(!more)}>
                <ChevronRight aria-hidden="true" />Advanced{!more && (way === "url" ? ": name, transport, custom headers" : ": name, working directory, environment")}
              </button>
              <div id="mcn-more" className="mcn-rows" hidden={!more}>
                <Field label="Name" error={err("name")}>
                  <input maxLength={40} spellCheck={false} autoComplete="off" placeholder={guess || (way === "url" ? "Filled in from the URL" : "Filled in from the command")} value={custom ?? guess} onBlur={() => { if (!custom?.trim()) setCustom(null); }} onChange={(e) => setCustom(e.target.value)} />
                </Field>
                {way === "url" ? (
                  <>
                    <div className="mcn-field">
                      <div className="mcn-label"><b>Transport</b></div>
                      <Seg label="Transport" value={transport} options={[["http", "Streamable HTTP"], ["sse", "SSE"]]} onPick={setTransport} />
                      <small>{transport === "http" ? "What most servers use." : "For older servers."}</small>
                    </div>
                    <Pairs key="headers" kind="header" label="Custom headers" hint="Sent with every request. Kept in this Mac’s Keychain." all={headers} onChange={setHeaders} error={err("pairs")} />
                  </>
                ) : (
                  <>
                    <Field label="Working directory" hint="Where the command runs. Left empty, it’s your home folder.">
                      <input className="mcn-mono" spellCheck={false} autoCapitalize="none" autoComplete="off" placeholder="~/projects/my-site" {...bind("dir")} />
                    </Field>
                    <Pairs key="env" kind="variable" label="Environment" hint="Keys the command needs. Kept in this Mac’s Keychain." all={env} onChange={setEnv} error={err("pairs")} />
                  </>
                )}
              </div>
            </div>
          )}
        </div>

        <div role="status">
          {result?.bad && <p className="mcn-result mcn-fail"><CircleAlert aria-hidden="true" />{result.bad}</p>}
        </div>

        <footer>
          <p>Works in all your projects.</p>
          <button type="button" className="mcn-btn mcn-quiet" onClick={onCancel}>Cancel</button>
          <button type="submit" className={`mcn-btn mcn-action${ready ? "" : " mcn-wait"}`} aria-disabled={!!result?.busy}>{result?.busy && <Loader2 className="mcn-spin" />}{result?.busy ? "Checking" : mcp ? "Add server" : way === "write" ? "Create skill" : "Add skill"}</button>
        </footer>
      </form>
    </div>
  );
}
