"use client";

// The MCPs & skills modal: what's added on the left, one guided step at a time on the right.
// It reads and writes the app's own lists, so the sidebar count and the prompt's menu stay in step.
import { useEffect, useRef, useState } from "react";
import type { ComponentType, FormEvent, ReactNode } from "react";
import { ArrowLeft, ArrowRight, Check, Link as LinkIcon, LoaderCircle, PenLine, Plug, Plus, Search, Shapes, Sparkles, Trash2, X } from "lucide-react";
// @ts-ignore: the builder app is plain JS
import * as store from "@/components/builder-app/components/PluginsSkills/store.js";
import BrandMark from "@/components/builder-app/components/PluginsSkills/BrandMark.jsx";

export type Kind = "mcp" | "skill";
type Item = { name: string; desc: string; on?: boolean; meta?: string; cat?: string; added?: boolean };
type View =
  | { at: "start" }
  | { at: "mcp"; tab: "popular" | "own" }
  | { at: "skill"; tab: "popular" | "write" | "link" }
  | { at: "done"; kind: Kind; name: string }
  | { at: "item"; kind: Kind; name: string };

const MCPS = store.PLUGINS as unknown as Item[];
const SKILLS = store.SKILLS as unknown as Item[];
const update = store.update as unknown as (fn: () => void) => void;
const Mark = BrandMark as unknown as ComponentType<{ it: Item }>;

const MORE_MCPS: Item[] = [
  { name: "Figma", cat: "Design", desc: "Your design files, styles and components" },
  { name: "Slack", cat: "Project", desc: "Find messages and decisions in your channels" },
  { name: "Stripe", cat: "Code", desc: "Your products, prices and plans" },
  { name: "Supabase", cat: "Code", desc: "Your database tables and data" },
  { name: "Airtable", cat: "Content", desc: "Your bases, tables and records" },
  { name: "Sentry", cat: "Code", desc: "Errors and crashes from your live site" },
  { name: "Asana", cat: "Project", desc: "Your tasks, projects and due dates" },
  { name: "HubSpot", cat: "Content", desc: "Your contacts, deals and companies" },
];
const POPULAR_SKILLS: Item[] = [
  { name: "copywriting", desc: "Writes clear, persuasive page copy", meta: "coreyhaines31/marketingskills" },
  { name: "frontend-design", desc: "Makes pages look designed, not generated", meta: "anthropics/skills" },
  { name: "seo-audit", desc: "Finds what stops a page from ranking", meta: "coreyhaines31/marketingskills" },
  { name: "brand-guidelines", desc: "Keeps colours and type on brand", meta: "anthropics/skills" },
  { name: "page-cro", desc: "Helps more visitors sign up or buy", meta: "coreyhaines31/marketingskills" },
  { name: "web-design-guidelines", desc: "Checks a page for design and access issues", meta: "vercel-labs/agent-skills" },
  { name: "webapp-testing", desc: "Clicks through your app to find bugs", meta: "anthropics/skills" },
  { name: "theme-factory", desc: "Creates matching colour and font themes", meta: "anthropics/skills" },
];
const STARTERS = [
  { label: "Brand voice", name: "Brand voice", when: "Writing or editing any words on the page", body: "Write like we talk: short, warm and direct.\nUse “you” more than “we”.\nNo buzzwords and no exclamation marks." },
  { label: "Pricing page", name: "Pricing page rules", when: "Making or changing a pricing section", body: "Show three plans at most.\nPut the most popular plan in the middle.\nSay what each plan is for in one line." },
  { label: "Final check", name: "Final check", when: "Finishing a page, before I publish it", body: "Check the page on a phone.\nCheck every button goes somewhere.\nFix typos and tell me what you changed." },
];
const LINKS = ["benjitaylor/skills", "https://github.com/anthropics/skills"];

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
const isAdded = (it: Item) => !!(it.on || it.added);
const listOf = (kind: Kind) => (kind === "mcp" ? MCPS.filter(isAdded) : SKILLS);
const taken = (kind: Kind, name: string) => listOf(kind).some((it) => same(it.name, name));
const sayFor = (kind: Kind, name: string) => (kind === "mcp" ? `Use what’s in ${name} to write my landing page.` : `Use ${name} on this page.`);

function readUrl(value: string) {
  try {
    const url = new URL(value.trim());
    const local = url.hostname === "localhost" || url.hostname === "127.0.0.1";
    return url.protocol === "https:" || (local && url.protocol === "http:") ? url : null;
  } catch {
    return null;
  }
}

// owner/repo, a GitHub link, "npx skills add …" or any https link
function readSkillLink(value: string) {
  const s = value.trim().replace(/^npx\s+skills\s+add\s+/, "");
  const repo = s.match(/^(?:https?:\/\/(?:www\.)?github\.com\/)?([\w.-]+)\/([\w.-]+)(?:\/(?:tree|blob)\/[^/]+\/(.+))?\/?$/);
  if (repo) {
    const last = repo[3]?.split("/").filter((p) => p && !/^skill\.md$/i.test(p)).pop();
    return { name: last || (repo[2] === "skills" ? `${repo[1]} skills` : repo[2]), from: `github.com/${repo[1]}/${repo[2]}` };
  }
  const url = readUrl(s);
  if (!url) return null;
  const last = url.pathname.split("/").filter((p) => p && !/^skill\.md$/i.test(p)).pop();
  return { name: (last || url.hostname.replace(/^www\./, "").split(".")[0]).replace(/\.md$/i, ""), from: url.hostname };
}

function Tile({ kind, it, large }: { kind: Kind; it: Item; large?: boolean }) {
  return <span className={`gtp-tile${large ? " gtp-lg" : ""}`} aria-hidden="true">{kind === "mcp" ? <Mark it={it} /> : <Shapes />}</span>;
}

function Switch({ it }: { it: Item }) {
  return (
    <button type="button" className="gtp-switch" role="switch" aria-checked={!!it.on} aria-label={`Use ${it.name}`}
      onClick={() => update(() => { it.on = !it.on; it.added = true; })} />
  );
}

function Field({ label, optional, hint, bad, children }: { label: string; optional?: boolean; hint?: string; bad?: boolean; children: ReactNode }) {
  return (
    <label className="gtp-field">
      <span>{label}{optional && <i> (optional)</i>}</span>
      {children}
      {hint && <span className={`gtp-hint${bad ? " gtp-bad" : ""}`} role={bad ? "alert" : undefined}>{hint}</span>}
    </label>
  );
}

type FormProps = { busy: boolean; onAdd: (it: Item) => void };

function OwnMcp({ busy, onAdd }: FormProps) {
  const [url, setUrl] = useState("");
  const [name, setName] = useState("");
  const [key, setKey] = useState("");
  const [tried, setTried] = useState(false);
  const good = readUrl(url);
  const dupe = taken("mcp", name);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (good && name.trim() && !dupe) onAdd({ name: name.trim(), desc: `Connected from ${good.host}`, meta: good.host });
  };
  const badUrl = tried && !good;
  const badName = dupe || (tried && !name.trim());
  return (
    <form className="gtp-form" onSubmit={submit} noValidate>
      <Field label="Server URL" bad={badUrl} hint={badUrl ? "Enter a full link that starts with https://" : "Look for “MCP” in your tool’s settings or help pages, then copy the link."}>
        <input data-autofocus className="gtp-input" type="url" inputMode="url" autoComplete="off" spellCheck={false} placeholder="https://mcp.yourtool.com"
          value={url} aria-invalid={badUrl} onChange={(e) => setUrl(e.target.value)} />
      </Field>
      <Field label="Name" bad={badName} hint={dupe ? "You already have an MCP with this name." : badName ? "Give it a name." : undefined}>
        <input className="gtp-input" autoComplete="off" placeholder="Our help centre" value={name} aria-invalid={badName} onChange={(e) => setName(e.target.value)} />
      </Field>
      <Field label="Access key" optional hint="Only if your tool gave you one.">
        <input className="gtp-input" type="password" autoComplete="off" value={key} onChange={(e) => setKey(e.target.value)} />
      </Field>
      <div><button type="submit" className="gtp-btn gtp-main" disabled={busy}>{busy ? <><LoaderCircle className="gtp-spin" />Connecting</> : "Connect MCP"}</button></div>
    </form>
  );
}

function WriteSkill({ busy, onAdd }: FormProps) {
  const [d, setD] = useState({ name: "", when: "", body: "" });
  const [tried, setTried] = useState(false);
  const dupe = taken("skill", d.name);
  const miss = (k: keyof typeof d) => tried && !d[k].trim();
  const submit = (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (d.name.trim() && d.when.trim() && d.body.trim() && !dupe) onAdd({ name: d.name.trim(), desc: d.when.trim(), meta: "Written by you" });
  };
  return (
    <form className="gtp-form" onSubmit={submit} noValidate>
      <div className="gtp-chips">Start from:
        {STARTERS.map((s) => <button type="button" key={s.label} onClick={() => setD({ name: s.name, when: s.when, body: s.body })}>{s.label}</button>)}
      </div>
      <Field label="Name" bad={dupe || miss("name")} hint={dupe ? "You already have a skill with this name." : miss("name") ? "Give it a name." : undefined}>
        <input data-autofocus className="gtp-input" autoComplete="off" placeholder="Brand voice" value={d.name} aria-invalid={dupe || miss("name")} onChange={(e) => setD({ ...d, name: e.target.value })} />
      </Field>
      <Field label="When should the AI use it?" bad={miss("when")} hint={miss("when") ? "Say when to use it, in one line." : undefined}>
        <input className="gtp-input" autoComplete="off" placeholder="Writing or editing any words on the page" value={d.when} aria-invalid={miss("when")} onChange={(e) => setD({ ...d, when: e.target.value })} />
      </Field>
      <Field label="What should it do?" bad={miss("body")} hint={miss("body") ? "Write at least one instruction." : "Write it like you’d explain it to a new teammate."}>
        <textarea className="gtp-input" rows={4} placeholder="Write like we talk: short, warm and direct." value={d.body} aria-invalid={miss("body")} onChange={(e) => setD({ ...d, body: e.target.value })} />
      </Field>
      <div><button type="submit" className="gtp-btn gtp-main" disabled={busy}>{busy ? <><LoaderCircle className="gtp-spin" />Saving</> : "Save skill"}</button></div>
    </form>
  );
}

function LinkSkill({ busy, onAdd }: FormProps) {
  const [src, setSrc] = useState("");
  const [tried, setTried] = useState(false);
  const found = readSkillLink(src);
  const dupe = !!found && taken("skill", found.name);
  const bad = dupe || (tried && !found);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (found && !dupe) onAdd({ name: found.name, desc: `Added from ${found.from}`, meta: found.from });
  };
  return (
    <form className="gtp-form" onSubmit={submit} noValidate>
      <Field label="Link to the skill" bad={bad} hint={dupe ? "You already have this skill." : bad ? "Paste a GitHub link or a link that starts with https://" : "A GitHub link, a website link or an “npx skills add” command."}>
        <input data-autofocus className="gtp-input" autoComplete="off" spellCheck={false} placeholder="https://github.com/…" value={src} aria-invalid={bad} onChange={(e) => setSrc(e.target.value)} />
      </Field>
      {found && !dupe ? (
        <div className="gtp-pick">
          <Tile kind="skill" it={{ name: found.name, desc: "" }} />
          <div className="gtp-pick-text"><strong>{found.name}</strong><span>{found.from}</span></div>
        </div>
      ) : (
        <div className="gtp-chips">Try one:{LINKS.map((l) => <button type="button" key={l} onClick={() => setSrc(l)}>{l}</button>)}</div>
      )}
      <div><button type="submit" className="gtp-btn gtp-main" disabled={busy}>{busy ? <><LoaderCircle className="gtp-spin" />Adding</> : "Add skill"}</button></div>
    </form>
  );
}

export default function Modal({ start, onClose }: { start: Kind | null; onClose: () => void }) {
  (store.useExt as unknown as () => number)();
  const [view, setView] = useState<View>(start ? { at: start, tab: "popular" } : { at: "start" });
  const [pane, setPane] = useState<"work" | "list">("work");
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState("");
  const [removed, setRemoved] = useState<{ kind: Kind; it: Item; index: number; on: boolean } | null>(null);
  const modal = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const viewKey = Object.values(view).join(":");

  useEffect(() => {
    modal.current?.focus({ preventScroll: true });
    return () => clearTimeout(timer.current);
  }, []);
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") { e.preventDefault(); onClose(); } };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [onClose]);
  // A new step: the cursor goes to its first field, or to its title when the button that led here is gone
  useEffect(() => {
    const field = modal.current?.querySelector<HTMLElement>("[data-autofocus]");
    if (field) field.focus({ preventScroll: true });
    else if (!modal.current?.contains(document.activeElement)) title.current?.focus({ preventScroll: true });
  }, [viewKey]);

  const go = (next: View) => {
    clearTimeout(timer.current);
    setBusy(""); setQ(""); setRemoved(null); setPane("work"); setView(next);
  };
  // ponytail: a short wait stands in for the real sign-in
  const add = (kind: Kind, it: Item) => {
    if (busy) return;
    setBusy(it.name);
    timer.current = setTimeout(() => {
      update(() => {
        const list = kind === "mcp" ? MCPS : SKILLS;
        const had = list.find((x) => same(x.name, it.name));
        if (had) Object.assign(had, { on: true, added: true, meta: it.meta ?? had.meta });
        else list.push({ ...it, on: true, added: true });
      });
      go({ at: "done", kind, name: it.name });
    }, 650);
  };
  const remove = (kind: Kind, it: Item) => {
    const index = SKILLS.indexOf(it);
    const on = !!it.on;
    update(() => {
      if (kind === "mcp") { it.on = false; it.added = false; }
      else if (index >= 0) SKILLS.splice(index, 1);
    });
    go({ at: "start" });
    setRemoved({ kind, it, index, on });
  };
  const undo = () => {
    if (!removed) return;
    const { kind, it, index, on } = removed;
    update(() => {
      if (kind === "mcp") { it.on = on; it.added = true; }
      else SKILLS.splice(index, 0, it);
    });
    go({ at: "item", kind, name: it.name });
  };

  const mcps = listOf("mcp");
  const total = mcps.length + SKILLS.length;
  const group = (kind: Kind, label: string, items: Item[]) => (
    <section aria-label={label}>
      <div className="gtp-group"><span>{label}</span><span>{items.length}</span></div>
      {items.length === 0 && <p className="gtp-none">{kind === "mcp" ? "No MCPs yet." : "No skills yet."}</p>}
      {items.map((it) => {
        const current = (view.at === "item" || view.at === "done") && view.kind === kind && view.name === it.name;
        return (
          <div key={it.name} className={`gtp-row${current ? " gtp-on" : ""}${it.on ? "" : " gtp-off"}`}>
            <button type="button" className="gtp-row-open" title={it.name} aria-current={current || undefined} onClick={() => go({ at: "item", kind, name: it.name })}>
              <Tile kind={kind} it={it} /><span>{it.name}</span>
            </button>
            <Switch it={it} />
          </div>
        );
      })}
    </section>
  );

  const picks = (kind: Kind) => {
    const base = kind === "mcp" ? MCPS : POPULAR_SKILLS;
    const all = kind === "mcp" ? [...base, ...MORE_MCPS.filter((m) => !MCPS.some((p) => same(p.name, m.name)))] : base;
    const words = q.trim().toLowerCase();
    const shown = all.filter((it) => `${it.name} ${it.desc}`.toLowerCase().includes(words));
    return (
      <>
        {shown.length > 0 && (
          <div className="gtp-picks">
            {shown.map((it) => (
              <div className="gtp-pick" key={it.name}>
                <Tile kind={kind} it={it} />
                <div className="gtp-pick-text"><strong title={it.name}>{it.name}</strong><span>{it.desc}</span></div>
                {taken(kind, it.name)
                  ? <span className="gtp-added"><Check />Added</span>
                  : <button type="button" className="gtp-btn gtp-small" disabled={!!busy} aria-label={`${kind === "mcp" ? "Connect" : "Add"} ${it.name}`} onClick={() => add(kind, it)}>
                      {busy === it.name ? <LoaderCircle className="gtp-spin" /> : kind === "mcp" ? "Connect" : "Add"}
                    </button>}
              </div>
            ))}
          </div>
        )}
        <div className="gtp-own">
          <span><strong>{shown.length ? "Don’t see yours?" : `Nothing here called “${q.trim()}”`}</strong>
            {kind === "mcp" ? "You can connect any tool that has an MCP link." : "You can write any skill you like."}</span>
          <button type="button" className="gtp-btn gtp-small" onClick={() => go(kind === "mcp" ? { at: "mcp", tab: "own" } : { at: "skill", tab: "write" })}>
            {kind === "mcp" ? "Use your own" : "Write a skill"}
          </button>
        </div>
      </>
    );
  };
  const search = (label: string) => (
    <label className="gtp-search"><Search /><input placeholder={label} aria-label={label} value={q} onChange={(e) => setQ(e.target.value)} /></label>
  );

  const step = () => {
    if (view.at === "mcp") return (
      <>
        <h2 className="gtp-title" ref={title} tabIndex={-1}>Connect a tool</h2>
        <p className="gtp-sub">An MCP is a safe link between the AI and a tool you use. Pick a popular one, or use your own.</p>
        <div className="gtp-tools">
          <div className="gtp-seg" role="group" aria-label="How to connect">
            <button type="button" aria-pressed={view.tab === "popular"} onClick={() => go({ at: "mcp", tab: "popular" })}><Sparkles />Popular</button>
            <button type="button" aria-pressed={view.tab === "own"} onClick={() => go({ at: "mcp", tab: "own" })}><LinkIcon />Use your own</button>
          </div>
          {view.tab === "popular" && search("Search tools")}
        </div>
        {view.tab === "popular" ? picks("mcp") : <OwnMcp busy={!!busy} onAdd={(it) => add("mcp", it)} />}
      </>
    );
    if (view.at === "skill") return (
      <>
        <h2 className="gtp-title" ref={title} tabIndex={-1}>Teach a skill</h2>
        <p className="gtp-sub">A skill is a set of instructions the AI follows when it needs them. Pick one, or add your own.</p>
        <div className="gtp-tools">
          <div className="gtp-seg" role="group" aria-label="How to add a skill">
            <button type="button" aria-pressed={view.tab === "popular"} onClick={() => go({ at: "skill", tab: "popular" })}><Sparkles />Popular</button>
            <button type="button" aria-pressed={view.tab === "write"} onClick={() => go({ at: "skill", tab: "write" })}><PenLine />Write it</button>
            <button type="button" aria-pressed={view.tab === "link"} onClick={() => go({ at: "skill", tab: "link" })}><LinkIcon />Paste a link</button>
          </div>
          {view.tab === "popular" && search("Search skills")}
        </div>
        {view.tab === "popular" ? picks("skill")
          : view.tab === "write" ? <WriteSkill busy={!!busy} onAdd={(it) => add("skill", it)} />
          : <LinkSkill busy={!!busy} onAdd={(it) => add("skill", it)} />}
      </>
    );
    const it = view.at === "start" ? undefined : listOf(view.kind).find((x) => same(x.name, view.name));
    if (view.at === "done" && it) return (
      <div className="gtp-done" role="status">
        <div className="gtp-done-mark"><Tile kind={view.kind} it={it} large /><i><Check /></i></div>
        <h2 className="gtp-title" ref={title} tabIndex={-1}>{it.name} is {view.kind === "mcp" ? "connected" : "ready"}</h2>
        <p className="gtp-sub">It’s switched on. {view.kind === "mcp" ? "The AI can use it in your next message." : "The AI will use it when it fits."}</p>
        <span className="gtp-example"><small>Try asking</small>“{sayFor(view.kind, it.name)}”</span>
        <div className="gtp-actions">
          <button type="button" className="gtp-btn gtp-main" onClick={() => go({ at: "start" })}><Plus />Add another</button>
          <button type="button" className="gtp-btn" onClick={onClose}>Done</button>
        </div>
      </div>
    );
    if (view.at === "item" && it) return (
      <>
        <div className="gtp-item-head">
          <Tile kind={view.kind} it={it} large />
          <div><h2 className="gtp-title" ref={title} tabIndex={-1}>{it.name}</h2><p>{view.kind === "mcp" ? "MCP" : "Skill"}</p></div>
        </div>
        <div className="gtp-facts">
          <div className="gtp-fact"><span>Status</span><span className="gtp-state">{it.on ? "On" : "Off"}<Switch it={it} /></span></div>
          <div className="gtp-fact"><span>{view.kind === "mcp" ? "What it gives the AI" : "What it’s for"}</span><span>{it.desc}</span></div>
          {it.meta && <div className="gtp-fact"><span>{view.kind === "mcp" ? "Connection" : "Where it’s from"}</span><span>{it.meta}</span></div>}
        </div>
        <span className="gtp-example"><small>Try asking</small>“{sayFor(view.kind, it.name)}”</span>
        <div className="gtp-actions">
          <button type="button" className="gtp-btn gtp-danger" onClick={() => remove(view.kind, it)}><Trash2 />Remove</button>
        </div>
      </>
    );
    return (
      <>
        {removed && <div className="gtp-undo" role="status"><span>{removed.it.name} was removed.</span><button type="button" className="gtp-link" onClick={undo}>Undo</button></div>}
        <h2 className="gtp-title" ref={title} tabIndex={-1}>What do you want to add?</h2>
        <p className="gtp-sub">MCPs connect the AI to your tools. Skills teach it how you work.</p>
        <div className="gtp-choices">
          <button type="button" className="gtp-choice" onClick={() => go({ at: "mcp", tab: "popular" })}>
            <span className="gtp-choice-icon"><Plug /><ArrowRight /></span>
            <span className="gtp-choice-name">Connect a tool (MCP)</span>
            <span className="gtp-choice-text">Let the AI read and use things from your other apps.</span>
            <span className="gtp-example"><small>With Notion, you can ask</small>“Write my landing page from the launch brief in Notion.”</span>
          </button>
          <button type="button" className="gtp-choice" onClick={() => go({ at: "skill", tab: "popular" })}>
            <span className="gtp-choice-icon"><Shapes /><ArrowRight /></span>
            <span className="gtp-choice-name">Teach a skill</span>
            <span className="gtp-choice-text">Explain how you like something done, once. The AI remembers.</span>
            <span className="gtp-example"><small>A brand voice skill can say</small>“Keep sentences short and friendly. Never use buzzwords.”</span>
          </button>
        </div>
        <p className="gtp-help"><b>Not sure?</b> If the AI needs something from another app, connect a tool. If you keep repeating yourself, teach a skill.</p>
      </>
    );
  };

  const back: View | null = view.at === "mcp" || view.at === "skill" ? { at: "start" } : null;
  return (
    <div className="gtp-layer">
      <div className="gtp-scrim" onClick={onClose} />
      <div className="gtp-modal" ref={modal} role="dialog" aria-modal="true" aria-label="MCPs and skills" tabIndex={-1} data-pane={pane}>
        <div className="gtp-tabs">
          <div className="gtp-seg" role="group" aria-label="MCPs and skills">
            <button type="button" aria-pressed={pane === "work"} onClick={() => go({ at: "start" })}><Plus />Add new</button>
            <button type="button" aria-pressed={pane === "list"} onClick={() => setPane("list")}>Added ({total})</button>
          </div>
          <button type="button" className="gtp-x" aria-label="Close" onClick={onClose}><X /></button>
        </div>
        <aside className="gtp-left" aria-label="What you’ve added">
          <div className="gtp-left-head">
            <h2>MCPs &amp; skills</h2>
            <button type="button" className="gtp-btn gtp-main" onClick={() => go({ at: "start" })}><Plus />Add new</button>
          </div>
          <div className="gtp-list">
            {group("mcp", "MCPs", mcps)}
            {group("skill", "Skills", SKILLS)}
          </div>
        </aside>
        <div className="gtp-right">
          <div className="gtp-top">
            {back && <button type="button" className="gtp-back" onClick={() => go(back)}><ArrowLeft />Back</button>}
            <button type="button" className="gtp-x" aria-label="Close" onClick={onClose}><X /></button>
          </div>
          <div className="gtp-step" key={viewKey}>{step()}</div>
        </div>
      </div>
    </div>
  );
}
