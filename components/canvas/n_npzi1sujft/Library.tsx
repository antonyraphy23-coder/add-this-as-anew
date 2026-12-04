"use client";

// The library modal. It works on the app's own lists, so the sidebar count and the prompt's + menu follow along.
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Box, Check, Code, Palette, PenLine, Plus, Search, Shapes, TrendingUp, X, Zap, type LucideIcon } from "lucide-react";
// @ts-ignore: the builder app is plain JS
import { PLUGINS, SKILLS, update, useExt } from "@/components/builder-app/components/PluginsSkills/store.js";
// @ts-ignore: the builder app is plain JS
import BrandMark from "@/components/builder-app/components/PluginsSkills/BrandMark.jsx";
import AddOwn from "./AddOwn";
import { LOGOS, MCP_CATS, MORE_MCPS, MORE_SKILLS, SKILL_CAT, SKILL_CATS, skillTitle, type Item, type Kind } from "./catalog";

const STORE: Record<Kind, Item[]> = { mcp: PLUGINS, skill: SKILLS };
const CATS: Record<Kind, string[]> = { mcp: MCP_CATS, skill: SKILL_CATS };
const ICONS: Record<string, LucideIcon> = { Design: Palette, Motion: Zap, "3D": Box, Writing: PenLine, Marketing: TrendingUp, Code };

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
  const [cat, setCat] = useState("all"); // 'all' | 'yours' | a category
  const [q, setQ] = useState("");
  const [form, setForm] = useState(false);
  const [fresh, setFresh] = useState("");
  const [toast, setToast] = useState<{ text: string; undo?: () => void } | null>(null);
  const search = useRef<HTMLInputElement>(null);
  const wasOpen = useRef(open); // open from the start: don't take the cursor

  useEffect(() => {
    if (open && !wasOpen.current) search.current?.focus({ preventScroll: true });
    wasOpen.current = open;
    if (!open) return;
    // Escape leaves the form, then clears the search, then closes
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (form) setForm(false); else if (q) setQ(""); else onClose();
    };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, [open, onClose, form, q]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(t);
  }, [toast]);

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
    setToast({ text: `${titleOf(kind, it)} removed`, undo: () => {
      update(() => { it.on = was; if (!STORE[kind].includes(it)) STORE[kind].push(it); });
      setMine((m) => (m.includes(it) ? m : [...m, it]));
      setToast(null);
    } });
  };
  const addOwn = (kind: Kind, it: Item) => {
    setAll((a) => ({ ...a, [kind]: [it, ...a[kind]] }));
    add(kind, it);
    setTab(kind); setCat("yours"); setQ(""); setFresh(it.name); setForm(false);
  };
  const goTab = (k: Kind) => { setTab(k); if (cat !== "yours") setCat("all"); };
  const openForm = () => { setToast(null); setForm(true); };

  const query = q.trim().toLowerCase();
  const matches = (kind: Kind) => all[kind].filter((it) =>
    (!query || `${titleOf(kind, it)} ${it.name} ${it.desc} ${catOf(kind, it) || ""}`.toLowerCase().includes(query)));
  const yours = cat === "yours";
  const items = matches(tab).filter((it) => cat === "all" || (yours ? mine.includes(it) : catOf(tab, it) === cat));
  const other: Kind = tab === "mcp" ? "skill" : "mcp";
  const otherCount = matches(other).length;

  return (
    <div className="mlb-scrim" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="mlb-modal" role="dialog" aria-modal="true" aria-labelledby="mlb-title">
        <header className="mlb-head">
          {form && <button className="mlb-x" aria-label="Back to the library" onClick={() => setForm(false)}><ArrowLeft /></button>}
          <div className="mlb-heading">
            <h2 id="mlb-title">{form ? "Add your own" : "MCPs & skills"}</h2>
            <p>{form ? "Use something that isn’t in the library." : "MCPs connect the AI to your tools. Skills teach it how you work."}</p>
          </div>
          {!form && <button className="mlb-btn mlb-primary" onClick={openForm}><Plus />Add your own</button>}
          <button className="mlb-x" aria-label="Close" onClick={onClose}><X /></button>
        </header>

        {form ? (
          <AddOwn kind={tab} setKind={setTab} onCancel={() => setForm(false)} onAdd={addOwn}
            taken={(k, name) => all[k].some((it) => it.name.toLowerCase() === name.toLowerCase() && mine.includes(it))} />
        ) : (
          <>
            <div className="mlb-tools">
              <label className="mlb-search">
                <Search />
                <input ref={search} value={q} aria-label="Search MCPs and skills" placeholder={tab === "mcp" ? "Search for a tool, like Notion or Figma" : "Search for a skill, like brand voice"}
                  onChange={(e) => { setQ(e.target.value); if (!yours) setCat("all"); }} />
                {q && <button type="button" className="mlb-x" aria-label="Clear search" onClick={() => { setQ(""); search.current?.focus(); }}><X /></button>}
              </label>
              <div className="mlb-filters">
                <div className="mlb-seg" role="group" aria-label="Show">
                  {(["mcp", "skill"] as const).map((k) => (
                    <button key={k} aria-pressed={tab === k} onClick={() => goTab(k)}>{k === "mcp" ? "MCPs" : "Skills"}<small>{matches(k).length}</small></button>
                  ))}
                </div>
                <div className="mlb-chips" role="group" aria-label="Category">
                  {["all", ...CATS[tab]].map((c) => (
                    <button key={c} className="mlb-chip" aria-pressed={cat === c} onClick={() => setCat(c)}>{c === "all" ? "All" : c}</button>
                  ))}
                </div>
                <button className="mlb-chip mlb-yours" aria-pressed={yours} onClick={() => setCat(yours ? "all" : "yours")}>
                  <Check />Yours<small>{all[tab].filter((it) => mine.includes(it)).length}</small>
                </button>
              </div>
            </div>

            <div className="mlb-scroll" key={`${tab}-${cat}`}>
              {items.length === 0 && (query || yours) ? (
                <div className="mlb-empty">
                  <strong>{query ? `No ${plural(tab)} match “${q.trim()}”` : `You haven’t added any ${plural(tab)} yet`}</strong>
                  <p>{query ? "You can still add it yourself." : "Pick one from the library, or add your own."}</p>
                  <div>
                    <button className="mlb-btn mlb-primary" onClick={openForm}><Plus />Add your own</button>
                    {yours ? <button className="mlb-btn" onClick={() => setCat("all")}>Browse all {plural(tab)}</button>
                      : otherCount > 0 && <button className="mlb-btn" onClick={() => goTab(other)}>See matching {plural(other)}</button>}
                  </div>
                </div>
              ) : (
                <ul className="mlb-grid">
                  <li>
                    <button className="mlb-card mlb-own" onClick={openForm}>
                      <span className="mlb-tile"><Plus /></span>
                      <span className="mlb-text">
                        <strong>Add your own</strong>
                        <span>{tab === "mcp" ? "Any MCP works. Just paste its server URL." : "Write a skill in plain words, or paste a link."}</span>
                      </span>
                    </button>
                  </li>
                  {items.map((it) => {
                    const added = mine.includes(it), title = titleOf(tab, it);
                    return (
                      <li key={it.name} className={`mlb-card${yours && !it.on ? " mlb-off" : ""}${yours && fresh === it.name ? " mlb-fresh" : ""}`}>
                        <div className="mlb-row">
                          <span className="mlb-tile" aria-hidden="true"><Mark kind={tab} it={it} /></span>
                          {yours ? (
                            <span className="mlb-manage">
                              <button className="mlb-remove" aria-label={`Remove ${title}`} onClick={() => remove(tab, it)}>Remove</button>
                              <button className="mlb-switch" role="switch" aria-checked={!!it.on} aria-label={`Use ${title}`} onClick={() => update(() => { it.on = !it.on; })} />
                            </span>
                          ) : added ? (
                            <button className="mlb-add mlb-added" aria-label={`${title} is added. Manage it in Yours`} data-tip="Manage in Yours" onClick={() => { setFresh(it.name); setCat("yours"); }}><Check />Added</button>
                          ) : (
                            <button className="mlb-add" aria-label={`Add ${title}`} onClick={() => add(tab, it)}><Plus />Add</button>
                          )}
                        </div>
                        <div className="mlb-text"><strong>{title}</strong><span>{it.desc}</span></div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </>
        )}

        <div role="status">
          {toast && (
            <div className="mlb-toast">
              {!toast.undo && <Check />}<span>{toast.text}</span>
              {toast.undo && <button onClick={toast.undo}>Undo</button>}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
