"use client";

// The library modal: pick any number of tiles, across both tabs, then add them in one go.
// It works on the app's own lists, so the sidebar count and the prompt's + menu follow along.
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, Box, Check, Code, Palette, PenLine, Plus, Search, Shapes, TrendingUp, X, Zap, type LucideIcon } from "lucide-react";
// @ts-ignore: the builder app is plain JS
import { PLUGINS, SKILLS, update, useExt } from "@/components/builder-app/components/PluginsSkills/store.js";
// @ts-ignore: the builder app is plain JS
import BrandMark from "@/components/builder-app/components/PluginsSkills/BrandMark.jsx";
import AddOwn from "./AddOwn";
import { LOGOS, MCP_CATS, MORE_MCPS, MORE_SKILLS, SKILL_CAT, SKILL_CATS, skillTitle, type Item, type Kind } from "./catalog";

type Pick = { kind: Kind; it: Item };

const STORE: Record<Kind, Item[]> = { mcp: PLUGINS, skill: SKILLS };
const CATS: Record<Kind, string[]> = { mcp: MCP_CATS, skill: SKILL_CATS };
const ICONS: Record<string, LucideIcon> = { Design: Palette, Motion: Zap, "3D": Box, Writing: PenLine, Marketing: TrendingUp, Code };

const catOf = (kind: Kind, it: Item) => it.cat || (kind === "skill" ? SKILL_CAT[it.name] : undefined);
const titleOf = (kind: Kind, it: Item) => (kind === "skill" ? skillTitle(it.name) : it.name);
const plural = (kind: Kind) => (kind === "mcp" ? "MCPs" : "skills");
const unique = (items: Item[]) => items.filter((it, i) => items.findIndex((x) => x.name === it.name) === i);

function Logo({ kind, it, small }: Pick & { small?: boolean }) {
  const Icon = ICONS[catOf(kind, it) || ""] || Shapes;
  return (
    <span className={`mpk-logo${small ? " mpk-small" : ""}`} aria-hidden="true">
      {kind === "skill" ? <Icon />
        : LOGOS[it.name] ? <svg viewBox="0 0 24 24" fill="currentColor"><path d={LOGOS[it.name]} /></svg>
        : <BrandMark it={it} />}
    </span>
  );
}

export default function Library({ open, tab, setTab, onClose }: { open: boolean; tab: Kind; setTab: (k: Kind) => void; onClose: () => void }) {
  useExt();
  // Everything on offer, and what's been added (added things can be switched off and still be yours)
  const [all, setAll] = useState<Record<Kind, Item[]>>(() => ({
    mcp: unique([...PLUGINS, ...MORE_MCPS]),
    skill: unique([...MORE_SKILLS.slice(0, 5), ...SKILLS, ...MORE_SKILLS.slice(5)]),
  }));
  const [mine, setMine] = useState<Item[]>(() => [...PLUGINS.filter((p: Item) => p.on), ...SKILLS]);
  const [picks, setPicks] = useState<Pick[]>([]);
  const [done, setDone] = useState<Pick[] | null>(null);
  const [cat, setCat] = useState("all"); // 'all' | 'yours' | a category
  const [q, setQ] = useState("");
  const [form, setForm] = useState(false);
  const [fresh, setFresh] = useState("");
  const [toast, setToast] = useState<{ text: string; undo: () => void } | null>(null);
  const search = useRef<HTMLInputElement>(null);
  const modal = useRef<HTMLDivElement>(null);
  const wasOpen = useRef(open); // open from the start: don't take the cursor

  const close = useCallback(() => { setDone(null); onClose(); }, [onClose]);

  useEffect(() => {
    if (open && !wasOpen.current) search.current?.focus({ preventScroll: true });
    wasOpen.current = open;
    if (!open) return;
    // Escape leaves the form, then clears the search, then closes
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (form) setForm(false); else if (q) setQ(""); else close();
    };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, [open, close, form, q]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(t);
  }, [toast]);

  if (!open) return null;

  const toggle = (kind: Kind, it: Item) => setPicks((p) => (p.some((x) => x.it === it) ? p.filter((x) => x.it !== it) : [...p, { kind, it }]));
  // The pressed button is about to go, so the cursor stays in the modal
  const holdFocus = () => modal.current?.focus({ preventScroll: true });
  const addAll = (list: Pick[]) => {
    update(() => list.forEach(({ kind, it }) => { it.on = true; if (!STORE[kind].includes(it)) STORE[kind].push(it); }));
    setMine((m) => [...m, ...list.map((x) => x.it).filter((it) => !m.includes(it))]);
    setPicks((p) => p.filter((x) => !list.some((y) => y.kind === x.kind && y.it.name === x.it.name)));
    setToast(null);
    setDone(list);
  };
  const addOwn = (kind: Kind, it: Item) => {
    setAll((a) => ({ ...a, [kind]: [it, ...a[kind].filter((x) => x.name !== it.name)] }));
    setForm(false);
    addAll([{ kind, it }]);
  };
  const remove = (kind: Kind, it: Item) => {
    const was = !!it.on;
    update(() => { it.on = false; const i = STORE[kind].indexOf(it); if (i >= 0) STORE[kind].splice(i, 1); });
    setMine((m) => m.filter((x) => x !== it));
    setToast({ text: `${titleOf(kind, it)} removed`, undo: () => {
      update(() => { it.on = was; if (!STORE[kind].includes(it)) STORE[kind].push(it); });
      setMine((m) => (m.includes(it) ? m : [...m, it]));
      setPicks((p) => p.filter((x) => x.it !== it));
      setToast(null);
    } });
  };
  const goTab = (k: Kind) => { setTab(k); if (cat !== "yours") setCat("all"); };
  const openForm = () => { setToast(null); setForm(true); };
  const addMore = () => { setDone(null); setCat("all"); setQ(""); holdFocus(); };

  const query = q.trim().toLowerCase();
  const matches = (kind: Kind) => all[kind].filter((it) =>
    (!query || `${titleOf(kind, it)} ${it.name} ${it.desc} ${catOf(kind, it) || ""}`.toLowerCase().includes(query)));
  const yours = cat === "yours";
  const items = matches(tab).filter((it) => cat === "all" || (yours ? mine.includes(it) : catOf(tab, it) === cat));
  const other: Kind = tab === "mcp" ? "skill" : "mcp";
  const otherCount = matches(other).length;
  const last = picks[picks.length - 1];

  return (
    <div className="mpk-scrim" onMouseDown={(e) => { if (e.target === e.currentTarget) close(); }}>
      <div ref={modal} tabIndex={-1} className="mpk-modal" role="dialog" aria-modal="true" aria-labelledby="mpk-title">
        <header className="mpk-head">
          {form && <button className="mpk-x" aria-label="Back to the library" onClick={() => setForm(false)}><ArrowLeft /></button>}
          <div className="mpk-heading">
            <h2 id="mpk-title">{form ? "Add your own" : "MCPs & skills"}</h2>
            {!done && <p>{form ? "Use something that isn’t in the library." : "MCPs connect the AI to your tools. Skills teach it how you work. Pick as many as you like."}</p>}
          </div>
          {!form && !done && <button className="mpk-btn" onClick={openForm}><Plus />Add your own</button>}
          <button className="mpk-x" aria-label="Close" onClick={close}><X /></button>
        </header>

        {form ? (
          <AddOwn kind={tab} setKind={setTab} onCancel={() => setForm(false)} onAdd={addOwn}
            taken={(k, name) => all[k].some((it) => it.name.toLowerCase() === name.toLowerCase() && mine.includes(it))} />
        ) : done ? (
          <div className="mpk-done">
            <div>
              <span className="mpk-ok"><Check /></span>
              <h3 id="mpk-added">{done.length === 1 ? `${titleOf(done[0].kind, done[0].it)} added` : `${done.length} added`}</h3>
              <p>The AI can use {done.length === 1 ? "it" : "them"} now.</p>
              <ul>
                {done.map(({ kind, it }) => (
                  <li key={`${kind}-${it.name}`}><Logo kind={kind} it={it} small />{titleOf(kind, it)}<small>{kind === "mcp" ? "MCP" : "Skill"}</small></li>
                ))}
              </ul>
              <div className="mpk-acts">
                <button className="mpk-btn" onClick={close}>Done</button>
                <button className="mpk-btn mpk-primary" autoFocus aria-describedby="mpk-added" onClick={addMore}><Plus />Add more</button>
              </div>
            </div>
          </div>
        ) : (
          <>
            <div className="mpk-tools">
              <div className="mpk-find">
                <div className="mpk-seg" role="group" aria-label="Show">
                  {(["mcp", "skill"] as const).map((k) => (
                    <button key={k} aria-pressed={tab === k} onClick={() => goTab(k)}>{k === "mcp" ? "MCPs" : "Skills"}<small>{matches(k).length}</small></button>
                  ))}
                </div>
                <label className="mpk-search">
                  <Search />
                  <input ref={search} value={q} aria-label="Search MCPs and skills" placeholder={tab === "mcp" ? "Search for a tool, like Notion or Figma" : "Search for a skill, like brand voice"}
                    onChange={(e) => { setQ(e.target.value); if (!yours) setCat("all"); }} />
                  {q && <button type="button" className="mpk-x" aria-label="Clear search" onClick={() => { setQ(""); search.current?.focus(); }}><X /></button>}
                </label>
              </div>
              <div className="mpk-filters">
                <div className="mpk-cats" role="group" aria-label="Category">
                  {["all", ...CATS[tab]].map((c) => (
                    <button key={c} className="mpk-cat" aria-pressed={cat === c} onClick={() => setCat(c)}>{c === "all" ? "All" : c}</button>
                  ))}
                </div>
                <button className="mpk-cat" aria-pressed={yours} onClick={() => setCat(yours ? "all" : "yours")}>
                  <Check />Yours<small>{all[tab].filter((it) => mine.includes(it)).length}</small>
                </button>
              </div>
            </div>

            <div className="mpk-scroll" key={`${tab}-${cat}`}>
              {items.length === 0 && (query || yours) ? (
                <div className="mpk-empty">
                  <strong>{query ? `No ${plural(tab)} match “${q.trim()}”` : `You haven’t added any ${plural(tab)} yet`}</strong>
                  <p>{query ? "You can still add it yourself." : "Pick some from the library, or add your own."}</p>
                  <div>
                    <button className="mpk-btn mpk-primary" onClick={openForm}><Plus />Add your own</button>
                    {yours ? <button className="mpk-btn" onClick={() => setCat("all")}>Browse all {plural(tab)}</button>
                      : otherCount > 0 && <button className="mpk-btn" onClick={() => goTab(other)}>See matching {plural(other)}</button>}
                  </div>
                </div>
              ) : yours ? (
                <ul className="mpk-rows">
                  {items.map((it) => (
                    <li key={it.name} className={`${it.on ? "" : "mpk-off"}${fresh === it.name ? " mpk-fresh" : ""}`}>
                      <Logo kind={tab} it={it} />
                      <div className="mpk-text"><strong>{titleOf(tab, it)}</strong><span>{it.desc}</span></div>
                      <button className="mpk-remove" aria-label={`Remove ${titleOf(tab, it)}`} onClick={() => { remove(tab, it); holdFocus(); }}>Remove</button>
                      <button className="mpk-switch" role="switch" aria-checked={!!it.on} aria-label={`Use ${titleOf(tab, it)}`} onClick={() => update(() => { it.on = !it.on; })} />
                    </li>
                  ))}
                </ul>
              ) : (
                <ul className="mpk-wall">
                  <li>
                    <button className="mpk-tile mpk-own" onClick={openForm}>
                      <span className="mpk-face">
                        <span className="mpk-logo"><Plus /></span>
                        <span className="mpk-about">{tab === "mcp" ? "Any MCP works. Just paste its server URL." : "Write a skill in plain words, or paste a link."}</span>
                      </span>
                      <span className="mpk-name">Add your own</span>
                    </button>
                  </li>
                  {items.map((it) => {
                    const added = mine.includes(it), picked = !added && picks.some((x) => x.it === it);
                    return (
                      <li key={it.name}>
                        <button className={`mpk-tile${added ? " mpk-has" : ""}`} aria-pressed={added ? undefined : picked} data-tip={added ? "Manage in Yours" : undefined}
                          onClick={() => { if (added) { setFresh(it.name); setCat("yours"); } else toggle(tab, it); }}>
                          <span className="mpk-face">
                            <Logo kind={tab} it={it} />
                            <span className="mpk-about">{it.desc}</span>
                          </span>
                          <span className="mpk-name">{titleOf(tab, it)}</span>
                          {added && <span className="mpk-got"><Check />Added</span>}
                          {picked && <span className="mpk-tick"><Check /></span>}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            <div className="mpk-say" role="status">
              {toast && <div className="mpk-toast"><span>{toast.text}</span><button onClick={toast.undo}>Undo</button></div>}
            </div>

            <div className={`mpk-tray${last ? " mpk-up" : ""}`} role="group" aria-label="Your picks" inert={!last}>
              <div>
                {last && <p className="mpk-last"><strong>{titleOf(last.kind, last.it)}</strong> {last.it.desc}</p>}
                <div className="mpk-bar">
                  <ul className="mpk-picks">
                    {picks.map(({ kind, it }) => (
                      <li key={`${kind}-${it.name}`}>
                        <button className="mpk-pick" aria-label={`Take out ${titleOf(kind, it)}`} title={titleOf(kind, it)} onClick={() => { toggle(kind, it); holdFocus(); }}>
                          <Logo kind={kind} it={it} small /><X />
                        </button>
                      </li>
                    ))}
                  </ul>
                  <button className="mpk-btn mpk-quiet" onClick={() => { setPicks([]); holdFocus(); }}>Clear</button>
                  <button className="mpk-btn mpk-action" onClick={() => addAll(picks)}>Add {picks.length || ""}</button>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
