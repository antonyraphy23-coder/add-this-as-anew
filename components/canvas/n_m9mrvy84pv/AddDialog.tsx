"use client";

// The dialog over the library, the same for an MCP and a skill: a title, the way to add it, its fields, then the buttons.
import { cloneElement, useEffect, useId, useRef, useState, type ClipboardEvent, type FormEvent, type InputHTMLAttributes, type KeyboardEvent, type ReactElement, type ReactNode } from "react";
import { CircleAlert, CircleCheck, Link2, Loader2, PenLine, Plug, Plus, Terminal, X } from "lucide-react";
import "./dialog.css";
// @ts-ignore: the builder app is plain JS
import { parse } from "@/components/builder-app/components/PluginsSkills/SkillForm.jsx";
import { skillTitle, type Item, type Kind } from "./catalog";
import { Seg, Tile } from "./parts";

export type Way = "url" | "command" | "write" | "link";
type SignIn = "browser" | "token" | "none";
const SIGN_IN: Record<SignIn, string> = {
  browser: "A sign-in window opens after you add it.",
  token: "Kept in this Mac’s Keychain.",
  none: "Only for tools open to anyone.",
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

// The ways to add one, side by side at the top
const WAYS: Record<Kind, [Way, string, typeof Link2, string][]> = {
  mcp: [["url", "Web address", Link2, "For a tool that’s online."], ["command", "Command", Terminal, "For a tool that runs on this Mac."]],
  skill: [["write", "Write it", PenLine, "In your own words."], ["link", "Paste a link", Link2, "One that’s already online."]],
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

type Key = { id: number; k: string; v: string };
// NOTION_TOKEN=abc, one on each line, as a tool's help page gives them
const readKeys = (s: string) => s.split(/\r?\n/).map((l) => /^\s*(?:export\s+)?([A-Za-z_]\w*)\s*=\s*(.*?)\s*$/.exec(l)).filter((m) => !!m).map((m) => ({ k: m[1], v: m[2].replace(/^(["'])(.*)\1$/, "$2") }));
const keyError = (keys: Key[]) => {
  const used = keys.filter((x) => x.k.trim() || x.v.trim()), names = used.map((x) => x.k.trim());
  return names.some((n) => !n) ? "Give each key its name, like NOTION_TOKEN."
    : names.some((n) => !/^[A-Za-z_]\w*$/.test(n)) ? "A key’s name has only letters, numbers and underscores."
    : used.some((x) => !x.v.trim()) ? "Paste the value for each key."
    : new Set(names).size < names.length && "Two keys have the same name.";
};

// Stands in for really reaching the MCP: an address that can't exist or a program we don't know fails, the rest answer
const RUNNERS = /^(npx|bunx|pnpm|uvx|uv|docker|node|deno|bun|python3?)$/;
const tryIt = (url: URL | null, command: string) => {
  const run = command.trim().split(/\s+/)[0];
  return url ? (/\.(invalid|test|example)$/.test(url.hostname) ? `No answer from ${url.host}. Check the address.` : "")
    : RUNNERS.test(run) ? "" : `Couldn’t run “${run}”. Check it’s installed on this Mac.`;
};

// Names are lowercase with hyphens: tidied as you type, the cursor kept where it was
const tidy = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-/, "");
const MAX = { skill: 64, when: 1024, what: 20000 };
const count = (n: number) => n.toLocaleString("en-US");

// A row: its name and one line about it, then its box, beside them or (wide) under them. What's wrong takes that line's place, so nothing jumps
function Field({ label, hint, length = 0, max, error, wide, icon, children }: {
  label: string; hint: string; length?: number; max?: number; error?: string | false; wide?: boolean; icon?: ReactNode; children: ReactElement<InputHTMLAttributes<HTMLInputElement>>;
}) {
  const id = useId();
  return (
    <div className={`mcs-field${wide ? "" : " mcs-inline"}`}>
      <div className="mcs-label">
        {max && length > max * 0.8 && <span className={length > max ? "mcs-fail" : undefined}>{count(length)} of {count(max)}</span>}
        <label htmlFor={id}>{label}</label>
        <small id={`${id}-note`} className={error ? "mcs-fail" : undefined}>{error || hint}</small>
      </div>
      <div className={icon ? "mcs-box" : undefined}>
        {icon}
        {cloneElement(children, { id, "aria-invalid": !!error, "aria-describedby": `${id}-note` })}
      </div>
    </div>
  );
}

// A row with its buttons on the right
function Pick({ label, hint, children }: { label: ReactNode; hint: ReactNode; children: ReactNode }) {
  return (
    <div className="mcs-field mcs-pick">
      <div className="mcs-label"><b>{label}</b><small>{hint}</small></div>
      {children}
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
  const [custom, setCustom] = useState<string | null>(null); // your own name for it, in place of the one worked out
  const [keys, setKeys] = useState<Key[]>([]);
  const [test, setTest] = useState<{ of: string; busy?: boolean; bad?: string } | null>(null);
  const keyId = useRef(0), timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const addKey = useRef<HTMLButtonElement>(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  const [tried, setTried] = useState(false);
  const when = useRef<HTMLTextAreaElement>(null), what = useRef<HTMLTextAreaElement>(null);
  const bind = (k: keyof typeof d) => ({ value: d[k], onChange: (e: { target: { value: string } }) => setD({ ...d, [k]: e.target.value }) });

  const url = toUrl(d.url);
  // A server we already know: use its name and logo, and its own sign-in
  const known = way === "url" && url ? library.find((it) => url.hostname.split(".").includes(slug(it.name))) : undefined;
  const skill = parse(d.link) as { name: string; src: string } | null;

  const guess = way === "url" ? known?.name || (url ? hostName(url.hostname) : "")
    : way === "command" ? commandName(d.command)
    : way === "write" ? slug(d.skill) : skill?.name || "";
  const name = (mcp && custom?.trim()) || guess;
  const dupe = !!name && taken(name) && (mcp ? `You already have ${name}. Give this one another name.` : "You’ve already added this one.");
  const errors: Partial<Record<keyof typeof d | "name" | "keys", string | false>> =
    way === "url" ? { url: !url ? "Paste the full web address, like https://example.com/mcp" : false, name: dupe, token: signIn === "token" && !d.token.trim() && "Paste the token first." }
    : way === "command" ? { command: !guess && "Paste the whole command, like npx -y some-mcp", name: dupe, keys: keyError(keys) }
    : way === "write" ? {
      skill: !name ? "Give it a name." : dupe,
      when: !d.when.trim() ? "Say when the AI should use it." : d.when.length > MAX.when && `Shorten it to ${count(MAX.when)} characters.`,
      what: !d.what.trim() ? "Tell the AI what to do." : d.what.length > MAX.what && `Shorten it to ${count(MAX.what)} characters.`,
    }
    : { link: !skill ? "Paste a GitHub link, an npx command or a web link." : dupe };
  const err = (k: keyof typeof errors) => tried && errors[k];

  // Renamed, a tool we know keeps its logo
  const logo = library.some((it) => it.name === guess) ? guess : undefined;
  const used = keys.map((x) => x.k.trim()).filter(Boolean);

  // A result holds only for what was tested: change anything and it goes
  const testing = JSON.stringify([way, d.url, d.command, d.token, signIn, keys]);
  const result = test?.of === testing ? test : null;
  const runTest = () => {
    if (result?.busy) return;
    if (errors.url || errors.command || errors.token || errors.keys) return setTried(true);
    clearTimeout(timer.current);
    setTest({ of: testing, busy: true });
    timer.current = setTimeout(() => setTest({ of: testing, bad: tryIt(way === "url" ? url : null, d.command) }), 1100);
  };

  const setKey = (id: number, to: Partial<Key>) => setKeys((all) => all.map((x) => (x.id === id ? { ...x, ...to } : x)));
  const pasteKeys = (id: number) => (e: ClipboardEvent) => {
    const got = readKeys(e.clipboardData.getData("text"));
    if (!got.length) return;
    e.preventDefault();
    setKeys((all) => all.flatMap((x) => (x.id === id ? got.map((g) => ({ ...g, id: ++keyId.current })) : [x])));
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (Object.values(errors).some(Boolean)) {
      setTried(true);
      const form = e.currentTarget as HTMLElement;
      requestAnimationFrame(() => form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
      return;
    }
    if (known && name === known.name) onAdd(known);
    else if (known) onAdd({ name, desc: known.desc, cat: known.cat, meta: url!.href, logo });
    else if (way === "url") onAdd({ name, desc: url!.host + url!.pathname.replace(/\/$/, ""), meta: url!.href });
    else if (way === "command") onAdd({ name, desc: d.command.trim(), meta: "Runs on this computer", logo, keys: used.length ? used : undefined });
    else if (way === "write") onAdd({ name, desc: d.when.trim(), cat: about, meta: "Written by you" });
    else onAdd({ name, desc: `From ${skill!.src}`, meta: skill!.src });
  };
  const signsIn = way === "url" && signIn === "browser";
  const about = ABOUT.find(([, words]) => words.test(`${d.skill} ${d.when}`))?.[0];
  const started = way === "write" ? !!(d.skill || d.when || d.what) : (!!d[way].trim() && d[way] !== start) || keys.some((x) => x.k || x.v);
  const ready = way === "write" ? !!(d.skill && d.when.trim() && d.what.trim()) : way === "link" ? !!skill : !!guess && (way === "command" || signIn !== "token" || !!d.token.trim());

  // Enter goes on to the next line; in the last one it's a new line, and ⌘ Enter adds the skill
  const next = (to: { current: HTMLElement | null }) => (e: KeyboardEvent) => {
    if (e.key === "Enter" && !e.metaKey && !e.ctrlKey && !e.nativeEvent.isComposing) { e.preventDefault(); to.current?.focus(); }
  };
  const send = (e: KeyboardEvent<HTMLFormElement>) => {
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); e.currentTarget.requestSubmit(); }
  };

  const intro = mcp ? "Connect a tool so the AI can work with it."
    : way === "link" ? "Use a skill someone else made."
    : "Teach the AI how you like something done.";

  return (
    // A stray click outside doesn't throw away what was written
    <div className="mcs-over" onMouseDown={(e) => { if (e.target === e.currentTarget && !started) onCancel(); }}>
      <form className="mcs-dialog" role="dialog" aria-modal="true" aria-labelledby="mcs-add" aria-describedby="mcs-add-about" onSubmit={submit} onKeyDown={send} noValidate>
        <header>
          <div>
            <h2 id="mcs-add">{mcp ? "New MCP" : "New skill"}</h2>
            <p id="mcs-add-about">{intro}</p>
          </div>
          <button type="button" className="mcs-x" aria-label="Close" onClick={onCancel}><X /></button>
        </header>

        <div className="mcs-rows">
          <Pick label={mcp ? "Connect with" : "Start from"} hint={WAYS[kind].find(([w]) => w === way)?.[3]}>
            <Seg label="How to add it" value={way} options={WAYS[kind].map(([w, text, Icon]) => [w, text, Icon])} onPick={(w) => { if (w !== way) { setWay(w); setTried(false); } }} />
          </Pick>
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
              <Field wide label="When to use it" hint="The AI reads only this line to decide when to use the skill." length={d.when.length} max={MAX.when} error={err("when")}>
                <textarea ref={when as never} rows={1} placeholder="Writing or fixing the words on a page" onKeyDown={next(what)} {...bind("when")} />
              </Field>
              <Field wide label="Instructions" hint="What the AI does once it uses the skill. Markdown works too." length={d.what.length} max={MAX.what} error={err("what")}>
                <textarea ref={what as never} className="mcs-long" placeholder={"Write it like a note to a teammate:\n\n- Say the benefit first, then the feature\n- Keep headlines under eight words\n- Read it aloud before you finish"} {...bind("what")} />
              </Field>
            </>
          )}
          {way === "link" && (
            <Field wide label="Link" hint={skill ? `Adds ${skillTitle(skill.name)} from ${skill.src}.` : "A GitHub link, an npx command or any web page."} error={err("link")}>
              <input autoFocus className="mcs-mono" spellCheck={false} autoComplete="off" placeholder="https://github.com/owner/skill" {...bind("link")} />
            </Field>
          )}
          {way === "url" && (
            <Field wide label="Address" hint={known ? `This is ${known.name}, from the library.` : "It’s in the tool’s help pages and often ends in /mcp."} error={err("url")}>
              <input autoFocus className="mcs-mono" inputMode="url" spellCheck={false} autoComplete="off" placeholder="https://example.com/mcp" {...bind("url")} />
            </Field>
          )}
          {way === "command" && (
            <Field wide label="Command to run" hint="Copy the whole line from the tool’s help pages." error={err("command")}>
              <input autoFocus className="mcs-mono" spellCheck={false} autoComplete="off" placeholder="npx -y @acme/mcp" {...bind("command")} />
            </Field>
          )}
          {mcp && (
            <Field label="Name" hint="Fills itself in. You can change it." error={err("name")}
              icon={guess ? <Tile key={guess} kind="mcp" it={known || { name: guess, desc: "", logo }} /> : <span className="mcs-tile" aria-hidden="true"><Plug /></span>}>
              <input maxLength={40} spellCheck={false} autoComplete="off" placeholder={guess || "Notion"} value={custom ?? guess} onBlur={() => { if (!custom?.trim()) setCustom(null); }} onChange={(e) => setCustom(e.target.value)} />
            </Field>
          )}
          {way === "url" && (
            <Pick label="Sign in" hint={SIGN_IN[signIn]}>
              <Seg label="How you sign in to it" value={signIn} options={[["browser", "Browser"], ["token", "Token"], ["none", "None"]]} onPick={setSignIn} />
            </Pick>
          )}
          {way === "url" && signIn === "token" && (
            <Field label="Token" hint="Copy it from the tool’s settings." error={err("token")}>
              <input type="password" className="mcs-mono" autoComplete="off" placeholder="Paste it here" {...bind("token")} />
            </Field>
          )}
          {way === "command" && (
            <div className="mcs-field mcs-pick" role="group" aria-label="Keys">
              <div className="mcs-label">
                <b>Keys</b><i>Optional</i>
                {err("keys") ? <small className="mcs-fail" role="alert">{err("keys")}</small> : <small>Only if the tool asks. Kept in this Mac’s Keychain.</small>}
              </div>
              <button ref={addKey} type="button" className="mcs-btn" onClick={() => setKeys([...keys, { id: ++keyId.current, k: "", v: "" }])}><Plus />Add a key</button>
              {keys.length > 0 && <div className="mcs-keys">{keys.map((x, i) => (
                <div className="mcs-key" key={x.id}>
                  <input autoFocus={!x.k} className="mcs-mono" aria-label={`Key ${i + 1} name`} aria-invalid={!!err("keys") && !!x.v.trim() && !x.k.trim()} spellCheck={false} autoComplete="off" placeholder="NOTION_TOKEN" value={x.k} onPaste={pasteKeys(x.id)} onChange={(e) => setKey(x.id, { k: e.target.value })} />
                  <input type="password" className="mcs-mono" aria-label={`Key ${i + 1} value`} aria-invalid={!!err("keys") && !!x.k.trim() && !x.v.trim()} autoComplete="new-password" placeholder="Paste its value" value={x.v} onChange={(e) => setKey(x.id, { v: e.target.value })} />
                  <button type="button" className="mcs-x" aria-label={`Remove ${x.k || `key ${i + 1}`}`} onClick={() => { setKeys(keys.filter((y) => y !== x)); addKey.current?.focus(); }}><X /></button>
                </div>
              ))}</div>}
            </div>
          )}
        </div>

        <div role="status">
          {result && !result.busy && (
            <p className={`mcs-result ${result.bad ? "mcs-fail" : "mcs-pass"}`}>
              {result.bad ? <CircleAlert aria-hidden="true" /> : <CircleCheck aria-hidden="true" />}
              {result.bad || (signsIn ? "It answers. You’ll sign in after you add it." : "It works. Ready to add.")}
            </p>
          )}
        </div>

        <footer>
          {mcp && <button type="button" className="mcs-btn mcs-test" aria-disabled={!!result?.busy} onClick={runTest}>{result?.busy && <Loader2 className="mcs-spin" />}{result?.busy ? "Testing" : "Test connection"}</button>}
          <button type="button" className="mcs-btn mcs-quiet" onClick={onCancel}>Cancel</button>
          <button type="submit" className={`mcs-btn mcs-action${ready ? "" : " mcs-wait"}`}>{way === "write" ? "Create skill" : !mcp ? "Add skill" : signsIn ? "Add and sign in" : "Add MCP"}</button>
        </footer>
      </form>
    </div>
  );
}
