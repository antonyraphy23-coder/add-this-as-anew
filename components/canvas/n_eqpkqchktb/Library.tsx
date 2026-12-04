"use client";

// The library as a sibling of the Settings window: icon rail, one section at a time, simple rows.
// It works on the app's own lists, so the sidebar count and the prompt's + menu follow along.
import { useEffect, useRef, useState } from "react";
import { Box, Check, CircleCheck, Code, Palette, PenLine, Plug, Plus, Search, Shapes, TrendingUp, X, Zap, type LucideIcon } from "lucide-react";
// @ts-ignore: the builder app is plain JS
import { PLUGINS, SKILLS, update, useExt } from "@/components/builder-app/components/PluginsSkills/store.js";
// @ts-ignore: the builder app is plain JS
import BrandMark from "@/components/builder-app/components/PluginsSkills/BrandMark.jsx";
import AddOwn from "./AddOwn";
import { LOGOS, MCP_CATS, MORE_MCPS, MORE_SKILLS, SKILL_CAT, SKILL_CATS, skillTitle, type Item, type Kind } from "./catalog";

type View = "library" | "yours" | "own";
type Section = Kind | "yours" | "own";

const KINDS: Kind[] = ["mcp", "skill"];
const STORE: Record<Kind, Item[]> = { mcp: PLUGINS, skill: SKILLS };
const CATS: Record<Kind, string[]> = { mcp: MCP_CATS, skill: SKILL_CATS };
const ICONS: Record<string, LucideIcon> = { Design: Palette, Motion: Zap, "3D": Box, Writing: PenLine, Marketing: TrendingUp, Code };
const SECTIONS: [Section, LucideIcon, string][] = [["mcp", Plug, "MCPs"], ["skill", Shapes, "Skills"], ["yours", CircleCheck, "Yours"], ["own", Plus, "Add your own"]];
const ABOUT: Record<Kind, string> = { mcp: "MCPs connect the AI to your tools.", skill: "Skills teach the AI how you work." };

const catOf = (kind: Kind, it: Item) => it.cat || (kind === "skill" ? SKILL_CAT[it.name] : undefined);
const titleOf = (kind: Kind, it: Item) => (kind === "skill" ? skillTitle(it.name) : it.name);
const plural = (kind: Kind) => (kind === "mcp" ? "MCPs" : "skills");
const unique = (items: Item[]) => items.filter((it, i) => items.findIndex((x) => x.name === it.name) === i);

function Mark({ kind, it }: { kind: Kind; it: Item }) {
  if (kind === "skill") {
    const Icon = ICONS[catOf(kind, it) || ""] || Shapes;
    return <Icon />;
  }
  if (LOGOS[it.name]) return <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d={LOGOS[it.name]} /></svg>;
  return <BrandMark it={it} />;
}

export default function Library({ open, tab, setTab, onClose }: { open: boolean; tab: Kind; setTab: (k: Kind) => void; onClose: () => void }) {
  useExt();
  // Everything on offer, and what's been added (added things can be switched off and still be yours)
  const [all, setAll] = useState<Record<Kind, Item[]>>(() => ({
    mcp: unique([...PLUGINS, ...MORE_MCPS]),
    skill: unique([...MORE_SKILLS.slice(0, 5), ...SKILLS, ...MORE_SKILLS.slice(5)]),
  }));
  const [mine, setMine] = useState<Item[]>(() => [...PLUGINS.filter((p: Item) => p.on), ...SKILLS]);
  const [view, setView] = useState<View>("library");
  const [cat, setCat] = useState("all");
  const [show, setShow] = useState<"all" | Kind>("all"); // in Yours
  const [q, setQ] = useState("");
  const [fresh, setFresh] = useState("");
  const [toast, setToast] = useState<{ text: string; undo?: () => void } | null>(null);
  const search = useRef<HTMLInputElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const wasOpen = useRef(open); // open from the start: don't take the cursor

  useEffect(() => {
    if (open && !wasOpen.current) search.current?.focus({ preventScroll: true });
    wasOpen.current = open;
    if (!open) {
      setView("library"); setCat("all"); setQ(""); setFresh(""); setToast(null);
      return;
    }
    // Escape leaves the form, then clears the search, then closes
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (view === "own") setView("library"); else if (q) setQ(""); else onClose();
    };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, [open, onClose, view, q]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(t);
  }, [toast]);
  // Bring the one just added, or just asked for, into sight
  useEffect(() => {
    const row = fresh && body.current?.querySelector<HTMLElement>(".lsl-fresh");
    if (row && body.current) body.current.scrollTop = row.offsetTop - 60;
  }, [fresh, view]);

  if (!open) return null;

  const add = (kind: Kind, it: Item) => {
    update(() => { it.on = true; if (!STORE[kind].includes(it)) STORE[kind].push(it); });
    setMine((m) => (m.includes(it) ? m : [...m, it]));
    setToast({ text: `${titleOf(kind, it)} added. The AI can use it now.` });
  };
  const remove = (kind: Kind, it: Item) => {
    const was = !!it.on;
    update(() => { it.on = false; const i = STORE[kind].indexOf(it); if (i >= 0) STORE[kind].splice(i, 1); });
    setMine((m) => m.filter((x) => x !== it));
    body.current?.focus({ preventScroll: true });
    setToast({ text: `${titleOf(kind, it)} removed`, undo: () => {
      update(() => { it.on = was; if (!STORE[kind].includes(it)) STORE[kind].push(it); });
      setMine((m) => (m.includes(it) ? m : [...m, it]));
      setToast(null);
    } });
  };
  const go = (s: Section) => {
    setQ(""); setCat("all"); setShow("all"); setFresh(""); setToast(null);
    if (s === "mcp" || s === "skill") { setTab(s); setView("library"); } else setView(s);
  };
  const manage = (kind: Kind, it: Item) => { go("yours"); setShow(kind); setFresh(it.name); };
  const addOwn = (kind: Kind, it: Item) => {
    setAll((a) => ({ ...a, [kind]: [it, ...a[kind]] }));
    manage(kind, it);
    add(kind, it);
  };

  const section: Section = view === "library" ? tab : view;
  const yours = view === "yours";
  const query = q.trim().toLowerCase();
  const matches = (kind: Kind) => all[kind].filter((it) =>
    (!query || `${titleOf(kind, it)} ${it.name} ${it.desc} ${catOf(kind, it) || ""}`.toLowerCase().includes(query)));
  const owned = (kind: Kind) => matches(kind).filter((it) => mine.includes(it));
  const groups = (yours ? KINDS.filter((k) => show === "all" || show === k).map((k) => ({ kind: k, items: owned(k) }))
    : [{ kind: tab, items: matches(tab).filter((it) => cat === "all" || catOf(tab, it) === cat) }]).filter((g) => g.items.length);
  const count = groups.reduce((n, g) => n + g.items.length, 0);
  const other: Kind = tab === "mcp" ? "skill" : "mcp";
  const what = yours && show === "all" ? "MCPs or skills" : plural(yours && show !== "all" ? show : tab);

  return (
    <div className="lsl-scrim" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="lsl-win" role="dialog" aria-modal="true" aria-label="MCPs and skills">
        <nav className="lsl-rail" aria-label="Library sections">
          {SECTIONS.map(([k, Icon, label]) => (
            <button key={k} aria-label={label} data-tip={label} aria-current={k === section ? "page" : undefined} onClick={() => go(k)}>
              <Icon />
            </button>
          ))}
        </nav>

        <div className="lsl-main">
          <header className="lsl-head">
            <h2>{SECTIONS.find((s) => s[0] === section)![2]}</h2>
            {view !== "own" && <button className="lsl-btn" onClick={() => go("own")}><Plus />Add your own</button>}
            <button className="lsl-x" aria-label="Close" onClick={onClose}><X /></button>
          </header>

          {view === "own" ? (
            <AddOwn kind={tab} setKind={setTab} onCancel={() => go(tab)} onAdd={addOwn}
              taken={(k, name) => all[k].some((it) => it.name.toLowerCase() === name.toLowerCase() && mine.includes(it))} />
          ) : (
            <>
              <div className="lsl-tools">
                <label className="lsl-search">
                  <Search />
                  <input ref={search} value={q} aria-label={yours ? "Search yours" : `Search ${plural(tab)}`}
                    placeholder={yours ? "Search what you’ve added" : tab === "mcp" ? "Search for a tool, like Notion or Figma" : "Search for a skill, like brand voice"}
                    onChange={(e) => { setQ(e.target.value); setCat("all"); }} />
                  {q && <button type="button" className="lsl-x" aria-label="Clear search" onClick={() => { setQ(""); search.current?.focus(); }}><X /></button>}
                </label>
                {yours ? (
                  <div className="lsl-seg" role="group" aria-label="Show">
                    {(["all", ...KINDS] as const).map((k) => (
                      <button key={k} aria-pressed={show === k} onClick={() => setShow(k)}>
                        {k === "all" ? "All" : k === "mcp" ? "MCPs" : "Skills"}
                        <small>{k === "all" ? owned("mcp").length + owned("skill").length : owned(k).length}</small>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="lsl-seg" role="group" aria-label="Category" key={tab}>
                    {["all", ...CATS[tab]].map((c) => <button key={c} aria-pressed={cat === c} onClick={() => setCat(c)}>{c === "all" ? "All" : c}</button>)}
                  </div>
                )}
                <p className="lsl-status">
                  {yours ? "The AI can use anything that’s switched on." : ABOUT[tab]}
                  {!yours && <small>{count} to choose from</small>}
                </p>
              </div>

              <div className="lsl-body" ref={body} tabIndex={-1} key={`${section}-${cat}-${show}`}>
                {groups.length === 0 && (
                  <div className="lsl-empty">
                    <b>{query ? `No ${what} match “${q.trim()}”` : yours ? `You haven’t added any ${what} yet` : "Nothing here yet"}</b>
                    <p>{query ? "You can still add it yourself." : "Pick one from the library, or add your own."}</p>
                    <div>
                      <button className="lsl-btn lsl-primary" onClick={() => go("own")}><Plus />Add your own</button>
                      {yours ? <button className="lsl-btn" onClick={() => go(show === "all" ? tab : show)}>Browse the library</button>
                        : query && matches(other).length > 0 && <button className="lsl-btn" onClick={() => { setTab(other); setCat("all"); }}>See matching {plural(other)}</button>}
                    </div>
                  </div>
                )}
                {groups.map(({ kind, items }) => (
                  <section key={kind} aria-label={kind === "mcp" ? "MCPs" : "Skills"}>
                    {yours && show === "all" && <h3 className="lsl-k">{kind === "mcp" ? "MCPs" : "Skills"}</h3>}
                    <ul className="lsl-list">
                      {items.map((it) => {
                        const added = mine.includes(it), title = titleOf(kind, it);
                        return (
                          <li key={it.name} className={`lsl-row${yours && !it.on ? " lsl-off" : ""}${yours && fresh === it.name ? " lsl-fresh" : ""}`}>
                            <span className="lsl-mark" aria-hidden="true"><Mark kind={kind} it={it} /></span>
                            <div className="lsl-text"><b>{title}</b><span>{it.desc}</span></div>
                            {yours ? (
                              <>
                                <button className="lsl-btn lsl-remove" aria-label={`Remove ${title}`} onClick={() => remove(kind, it)}>Remove</button>
                                <button className="lsl-switch" role="switch" aria-checked={!!it.on} aria-label={`Use ${title}`} onClick={() => update(() => { it.on = !it.on; })} />
                              </>
                            ) : (
                              <button className={`lsl-btn${added ? " lsl-added" : ""}`} data-tip={added ? "Manage in Yours" : undefined}
                                aria-label={added ? `${title} is added. Manage it in Yours` : `Add ${title}`} onClick={() => (added ? manage(kind, it) : add(kind, it))}>
                                {added ? <><Check />Added</> : "Add"}
                              </button>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  </section>
                ))}
              </div>
            </>
          )}

          <div role="status">
            {toast && (
              <div className="lsl-toast">
                {!toast.undo && <Check />}<span>{toast.text}</span>
                {toast.undo && <button className="lsl-btn" onClick={toast.undo}>Undo</button>}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
