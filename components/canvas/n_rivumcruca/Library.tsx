"use client";

// The library modal, organised by goal. It works on the app's own lists, so the sidebar count and the prompt's + menu follow along.
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Box, Check, Code, Palette, PenLine, Plus, Search, Shapes, TrendingUp, X, Zap, type LucideIcon } from "lucide-react";
// @ts-ignore: the builder app is plain JS
import { PLUGINS, SKILLS, update, useExt } from "@/components/builder-app/components/PluginsSkills/store.js";
// @ts-ignore: the builder app is plain JS
import BrandMark from "@/components/builder-app/components/PluginsSkills/BrandMark.jsx";
import AddOwn from "./AddOwn";
import { LOGOS, MCP_CATS, MORE_MCPS, MORE_SKILLS, SKILL_CAT, SKILL_CATS, skillTitle, type Item, type Kind } from "./catalog";
import { GOALS } from "./goals";

type Entry = { kind: Kind; it: Item };

const KINDS: Kind[] = ["mcp", "skill"];
const STORE: Record<Kind, Item[]> = { mcp: PLUGINS, skill: SKILLS };
const CATS: Record<Kind, string[]> = { mcp: MCP_CATS, skill: SKILL_CATS };
const ICONS: Record<string, LucideIcon> = { Design: Palette, Motion: Zap, "3D": Box, Writing: PenLine, Marketing: TrendingUp, Code };

const catOf = (kind: Kind, it: Item) => it.cat || (kind === "skill" ? SKILL_CAT[it.name] : undefined);
const titleOf = (kind: Kind, it: Item) => (kind === "skill" ? skillTitle(it.name) : it.name);
const plural = (kind: Kind) => (kind === "mcp" ? "MCPs" : "skills");
const unique = (items: Item[]) => items.filter((it, i) => items.findIndex((x) => x.name === it.name) === i);
const has = (text: string, words: string[]) => words.every((w) => text.toLowerCase().includes(w));
const goalText = (name: string) => GOALS.filter((g) => g.helps.includes(name)).map((g) => g.title).join(" ");

function Mark({ kind, it }: Entry) {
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
  const [trail, setTrail] = useState<string[]>(["goals"]); // where you've been: 'goals' | 'all' | 'yours' | a goal's id
  const [cat, setCat] = useState("all");
  const [q, setQ] = useState("");
  const [form, setForm] = useState(false);
  const [fresh, setFresh] = useState("");
  const [toast, setToast] = useState<{ text: string; undo?: () => void } | null>(null);
  const search = useRef<HTMLInputElement>(null);
  const modal = useRef<HTMLDivElement>(null);
  const moved = useRef(""); // the view just left, so the cursor can follow
  const wasOpen = useRef(open); // open from the start: don't take the cursor
  const view = trail[trail.length - 1];

  useEffect(() => {
    if (open && !wasOpen.current) search.current?.focus({ preventScroll: true });
    wasOpen.current = open;
    if (!open) {
      // Next time starts from the goals again
      setTrail(["goals"]); setCat("all"); setQ(""); setForm(false); setToast(null);
      return;
    }
    // Escape leaves the form, then clears the search, then closes
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (form) closeForm(); else if (q) setQ(""); else onClose();
    };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, [open, onClose, form, q]);
  useEffect(() => {
    if (!moved.current || form) return;
    const tile = view === "goals" && modal.current?.querySelector<HTMLElement>(`[data-goal="${moved.current}"]`);
    (tile || modal.current?.querySelector<HTMLElement>("h3"))?.focus();
    moved.current = "";
  }, [view, form]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(t);
  }, [toast]);

  if (!open) return null;

  const go = (to: string) => {
    if (to === view) return;
    moved.current = view;
    setTrail([...trail, to]); setQ(""); setCat("all");
  };
  const back = () => {
    moved.current = view;
    setTrail(trail.slice(0, -1)); setQ(""); setCat("all");
  };
  const openForm = () => { setToast(null); setForm(true); };
  const closeForm = () => { moved.current = "form"; setForm(false); };

  const add = (kind: Kind, it: Item) => {
    update(() => { it.on = true; if (!STORE[kind].includes(it)) STORE[kind].push(it); });
    setMine((m) => (m.includes(it) ? m : [...m, it]));
    setToast({ text: `${titleOf(kind, it)} added. The AI can use it now.` });
  };
  const remove = (kind: Kind, it: Item) => {
    const was = !!it.on;
    update(() => { it.on = false; const i = STORE[kind].indexOf(it); if (i >= 0) STORE[kind].splice(i, 1); });
    setMine((m) => m.filter((x) => x !== it));
    setToast({ text: `${titleOf(kind, it)} removed`, undo: () => {
      update(() => { it.on = was; if (!STORE[kind].includes(it)) STORE[kind].push(it); });
      setMine((m) => (m.includes(it) ? m : [...m, it]));
      setToast(null);
    } });
  };
  const addOwn = (kind: Kind, it: Item) => {
    setAll((a) => ({ ...a, [kind]: unique([it, ...a[kind]]) }));
    add(kind, it);
    setTab(kind); setFresh(it.name); go("yours"); closeForm();
  };

  const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const everything: Entry[] = KINDS.flatMap((kind) => all[kind].map((it) => ({ kind, it })));
  const matches = everything.filter(({ kind, it }) => has(`${titleOf(kind, it)} ${it.name} ${it.desc} ${catOf(kind, it) || ""} ${goalText(it.name)}`, words));
  const yours = everything.filter(({ it }) => mine.includes(it));
  const helping = (names: string[]) => names.flatMap((n) => everything.find(({ it }) => it.name === n) || []);
  const goal = GOALS.find((g) => g.id === view);
  const goalHits = words.length ? GOALS.filter((g) => has(`${g.title} ${g.line} ${g.words}`, words)) : [];
  const other: Kind = tab === "mcp" ? "skill" : "mcp";

  const atGoals = view === "goals", atAll = view === "all", atYours = view === "yours";
  const shown = goal ? helping(goal.helps)
    : atYours ? yours
    : atAll ? matches.filter(({ kind, it }) => kind === tab && (cat === "all" || catOf(kind, it) === cat))
    : matches;
  const tiles = atGoals && !words.length;
  const typed = q.trim();

  const heading = goal ? goal.title : atAll ? "Browse everything" : atYours ? "Yours" : "What do you want the AI to do?";
  const line = goal ? `${goal.line}. Add any of these to help.`
    : atYours ? "What the AI can use now. Switch something off to pause it."
    : "MCPs connect the AI to your tools. Skills teach it how you work.";

  return (
    <div className="mgo-scrim" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div ref={modal} className="mgo-modal" role="dialog" aria-modal="true" aria-labelledby="mgo-title">
        <header className="mgo-bar">
          <h2 id="mgo-title">MCPs &amp; skills</h2>
          {!form && (
            <>
              <button className="mgo-btn mgo-quiet" aria-pressed={atYours} onClick={() => { setFresh(""); go("yours"); }}>Yours<small>{yours.length}</small></button>
              <button className="mgo-btn mgo-primary" onClick={openForm}><Plus />Add your own</button>
            </>
          )}
          <button className="mgo-x" aria-label="Close" onClick={onClose}><X /></button>
        </header>

        {form ? (
          <>
            <div className="mgo-top">
              <button className="mgo-back" onClick={closeForm}><ArrowLeft />Back</button>
              <h3>Add your own</h3>
              <p>Use something that isn’t in the library.</p>
            </div>
            <AddOwn kind={tab} setKind={setTab} onCancel={closeForm} onAdd={addOwn}
              taken={(k, name) => all[k].some((it) => it.name.toLowerCase() === name.toLowerCase() && mine.includes(it))} />
          </>
        ) : (
          <>
            <div className="mgo-top">
              {!atGoals && <button className="mgo-back" onClick={back}><ArrowLeft />Back</button>}
              <h3 tabIndex={-1}>{heading}</h3>
              <p>{line}</p>
              {(atGoals || atAll) && (
                <label className="mgo-search">
                  <Search />
                  <input ref={search} value={q} aria-label="Search MCPs and skills"
                    placeholder={atGoals ? "Or search, like “payments” or “Notion”" : tab === "mcp" ? "Search for a tool, like Notion or Figma" : "Search for a skill, like brand voice"}
                    onChange={(e) => { setQ(e.target.value); setCat("all"); }} />
                  {q && <button type="button" className="mgo-x" aria-label="Clear search" onClick={() => { setQ(""); search.current?.focus(); }}><X /></button>}
                </label>
              )}
              {atAll && (
                <div className="mgo-filters">
                  <div className="mgo-seg" role="group" aria-label="Show">
                    {KINDS.map((k) => (
                      <button key={k} aria-pressed={tab === k} onClick={() => { setTab(k); setCat("all"); }}>
                        {k === "mcp" ? "MCPs" : "Skills"}<small>{matches.filter((m) => m.kind === k).length}</small>
                      </button>
                    ))}
                  </div>
                  <div className="mgo-chips" role="group" aria-label="Category">
                    {["all", ...CATS[tab]].map((c) => (
                      <button key={c} className="mgo-chip" aria-pressed={cat === c} onClick={() => setCat(c)}>{c === "all" ? "All" : c}</button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className={`mgo-scroll${tiles ? "" : " mgo-list"}`} key={`${view}-${tiles}-${atAll ? tab + cat : ""}`}>
              {tiles ? (
                <ul className="mgo-goals">
                  {GOALS.map((g) => {
                    const helps = helping(g.helps);
                    return (
                      <li key={g.id}>
                        <button className="mgo-goal" data-goal={g.id} onClick={() => go(g.id)}>
                          <strong>{g.title}</strong>
                          <span>{g.line}</span>
                          <span className="mgo-stack" aria-hidden="true">
                            {helps.slice(0, 3).map((e) => <span key={e.it.name} className="mgo-tile"><Mark {...e} /></span>)}
                            <small>+{helps.length - 3}</small>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <>
                  {atGoals && goalHits.length > 0 && (
                    <div className="mgo-hits" role="group" aria-label="Matching goals">
                      {goalHits.map((g) => <button key={g.id} className="mgo-btn" onClick={() => go(g.id)}>{g.title}<ArrowRight /></button>)}
                    </div>
                  )}
                  {shown.length > 0 ? (
                    <>
                      <ul className="mgo-rows">
                        {shown.map(({ kind, it }) => {
                          const title = titleOf(kind, it);
                          return (
                            <li key={`${kind}-${it.name}`} className={`mgo-row${atYours && !it.on ? " mgo-off" : ""}${atYours && fresh === it.name ? " mgo-fresh" : ""}`}>
                              <span className="mgo-tile" aria-hidden="true"><Mark kind={kind} it={it} /></span>
                              <div className="mgo-text">
                                <div className="mgo-name">
                                  <strong>{title}</strong>
                                  {!atAll && <span className={`mgo-tag${kind === "skill" ? " mgo-skill" : ""}`}>{kind === "mcp" ? "MCP" : "Skill"}</span>}
                                </div>
                                <span>{it.desc}</span>
                              </div>
                              {atYours ? (
                                <span className="mgo-manage">
                                  <button className="mgo-remove" aria-label={`Remove ${title}`} onClick={() => remove(kind, it)}>Remove</button>
                                  <button className="mgo-switch" role="switch" aria-checked={!!it.on} aria-label={`Use ${title}`} onClick={() => update(() => { it.on = !it.on; })} />
                                </span>
                              ) : mine.includes(it) ? (
                                <button className="mgo-add mgo-added" aria-label={`${title} is added. Manage it in Yours`} data-tip="Manage in Yours" onClick={() => { setFresh(it.name); go("yours"); }}><Check />Added</button>
                              ) : (
                                <button className="mgo-add" aria-label={`Add ${title}`} onClick={() => add(kind, it)}><Plus />Add</button>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                      {!atYours && (
                        <div className="mgo-missing">
                          <span>Can’t see what you need?</span>
                          <button className="mgo-btn" onClick={openForm}><Plus />Add your own</button>
                        </div>
                      )}
                    </>
                  ) : goalHits.length > 0 && atGoals ? null : (
                    <div className="mgo-empty">
                      <strong>{atYours ? "You haven’t added anything yet" : typed ? `No ${atAll ? plural(tab) : "MCPs or skills"} match “${typed}”` : `No ${plural(tab)} here yet`}</strong>
                      <p>{atYours ? "Start from a goal, or add your own." : "You can still add it yourself."}</p>
                      <div>
                        <button className="mgo-btn mgo-primary" onClick={openForm}><Plus />Add your own</button>
                        {atYours && <button className="mgo-btn" onClick={() => go("goals")}>Start from a goal</button>}
                        {atAll && matches.some((m) => m.kind === other) && <button className="mgo-btn" onClick={() => { setTab(other); setCat("all"); }}>See matching {plural(other)}</button>}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>

            {atGoals && (
              <div className="mgo-every">
                <p>Know what you’re looking for? See all {everything.length} in one list.</p>
                <button className="mgo-btn" onClick={() => go("all")}>Browse everything<ArrowRight /></button>
              </div>
            )}
          </>
        )}

        <div role="status">
          {toast && (
            <div className="mgo-toast">
              {!toast.undo && <Check />}<span>{toast.text}</span>
              {toast.undo && <button onClick={toast.undo}>Undo</button>}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
