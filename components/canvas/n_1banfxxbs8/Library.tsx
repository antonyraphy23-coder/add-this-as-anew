"use client";

// What you've connected first, the library right under it, and a small dialog for adding your own.
// It works on the app's own lists, so the sidebar count and the prompt's + menu follow along.
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Check, ChevronDown, Link2, Plus, Search, Trash2, X } from "lucide-react";
// @ts-ignore: the builder app is plain JS
import { PLUGINS, SKILLS, update, useExt } from "@/components/builder-app/components/PluginsSkills/store.js";
import AddDialog, { looksLikeLink } from "./AddDialog";
import { MCP_CATS, MORE_MCPS, MORE_SKILLS, SKILL_CATS, type Item, type Kind } from "./catalog";
import { Seg, Tile, catOf, titleOf } from "./parts";

const STORE: Record<Kind, Item[]> = { mcp: PLUGINS, skill: SKILLS };
const CATS: Record<Kind, string[]> = { mcp: MCP_CATS, skill: SKILL_CATS };
const POPULAR = 6, FOLD = 3;
const COPY = {
  mcp: { yours: "Your MCPs", about: "MCPs connect the AI to your tools. It only uses the ones that are on.", own: "Add your own", all: "MCPs",
    library: "Add from the library", pick: "Pick one, sign in, and the AI can use it.", find: "Search, or paste a link to any MCP", col: "Status" },
  skill: { yours: "Your skills", about: "Skills teach the AI how you work. It uses them when they fit the job.", own: "Add your own", all: "skills",
    library: "Add from the library", pick: "Pick one and the AI starts using it.", find: "Search, or paste a link to any skill", col: "From" },
};
const unique = (items: Item[]) => items.filter((it, i) => items.findIndex((x) => x.name === it.name) === i);
const lastly = (items: Item[], late: (it: Item) => boolean) => unique([...items.filter((it) => !late(it)), ...items.filter(late)]);

// Sample state, so every kind of row can be seen: Figma is connected, GitHub's sign-in has run out
const SAMPLE = [MORE_MCPS.find((x) => x.name === "Figma"), PLUGINS.find((x: Item) => x.name === "GitHub")].filter(Boolean) as Item[];

export default function Library({ open, tab, setTab, onClose }: { open: boolean; tab: Kind; setTab: (k: Kind) => void; onClose: () => void }) {
  useExt();
  const [all, setAll] = useState<Record<Kind, Item[]>>(() => ({
    // What's already connected goes last, so the top of the library is all new
    mcp: lastly([...PLUGINS, ...MORE_MCPS], (it) => !!it.on || SAMPLE.includes(it)),
    skill: unique([...MORE_SKILLS, ...SKILLS]),
  }));
  const [mine, setMine] = useState<Record<Kind, Item[]>>(() => ({ mcp: unique([...PLUGINS.filter((p: Item) => p.on), ...SAMPLE]), skill: [...SKILLS] }));
  const [expired, setExpired] = useState<string[]>(["GitHub"]); // needs signing in again
  const [busy, setBusy] = useState<string[]>([]); // signing in
  const [cat, setCat] = useState("all");
  const [q, setQ] = useState("");
  const [unfold, setUnfold] = useState(false);
  const [dialog, setDialog] = useState<string | null>(null); // what it starts with
  const [fresh, setFresh] = useState("");
  const [toast, setToast] = useState<{ text: string; undo?: () => void } | null>(null);
  const search = useRef<HTMLInputElement>(null), scroll = useRef<HTMLDivElement>(null), opener = useRef<HTMLElement | null>(null);
  const wasOpen = useRef(open); // open from the start: don't take the cursor
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    update(() => SAMPLE.forEach((it) => { it.on = true; if (!PLUGINS.includes(it)) PLUGINS.push(it); }));
    const list = timers.current;
    return () => list.forEach(clearTimeout);
  }, []);
  useEffect(() => {
    if (open && !wasOpen.current) search.current?.focus({ preventScroll: true });
    wasOpen.current = open;
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (dialog !== null) setDialog(null); else if (q) setQ(""); else onClose();
    };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, [open, dialog, q, onClose]);
  // Closing the dialog hands the cursor back
  useEffect(() => {
    if (dialog === null && opener.current) { opener.current.focus({ preventScroll: true }); opener.current = null; }
  }, [dialog]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(t);
  }, [toast]);

  if (!open) return null;

  const c = COPY[tab], mcp = tab === "mcp";
  const keep = (kind: Kind, it: Item) => setMine((m) => (m[kind].includes(it) ? m : { ...m, [kind]: [it, ...m[kind]] }));
  const turnOn = (kind: Kind, it: Item, on = true) => update(() => { it.on = on; if (!STORE[kind].includes(it)) STORE[kind].push(it); });
  // Stands in for the tool's own sign-in window
  const signIn = (it: Item) => {
    setBusy((b) => [...b, it.name]);
    timers.current.push(setTimeout(() => {
      setBusy((b) => b.filter((n) => n !== it.name));
      setExpired((x) => x.filter((n) => n !== it.name));
      setToast({ text: `${it.name} is connected. The AI can use it now.` });
    }, 1100));
  };
  const add = (kind: Kind, it: Item) => {
    turnOn(kind, it); keep(kind, it); setFresh(it.name);
    if (kind === "mcp") signIn(it); else setToast({ text: `${titleOf(kind, it)} added. The AI can use it now.` });
  };
  const remove = (kind: Kind, it: Item) => {
    const was = !!it.on, before = mine[kind];
    update(() => { it.on = false; const i = STORE[kind].indexOf(it); if (i >= 0) STORE[kind].splice(i, 1); });
    setMine((m) => ({ ...m, [kind]: m[kind].filter((x) => x !== it) }));
    setToast({ text: `${titleOf(kind, it)} removed`, undo: () => { turnOn(kind, it, was); setMine((m) => ({ ...m, [kind]: before })); setToast(null); } });
  };
  const openDialog = (start = "") => { opener.current = document.activeElement as HTMLElement; setToast(null); setDialog(start); };
  const addOwn = (it: Item) => {
    setAll((a) => (a[tab].includes(it) ? a : { ...a, [tab]: [...a[tab], it] }));
    add(tab, it); setQ(""); setDialog(null); scroll.current?.scrollTo({ top: 0 });
  };
  const goTab = (k: Kind) => { setTab(k); setCat("all"); setUnfold(false); setFresh(""); scroll.current?.scrollTo({ top: 0 }); };
  const manage = (it: Item) => { setUnfold(true); setFresh(it.name); scroll.current?.scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); };

  const query = q.trim().toLowerCase(), link = looksLikeLink(q);
  const yours = mine[tab], shown = unfold || yours.length <= FOLD + 1 ? yours : yours.slice(0, FOLD);
  const hits = (kind: Kind) => all[kind].filter((it) => !query || `${titleOf(kind, it)} ${it.name} ${it.desc} ${catOf(kind, it) || ""}`.toLowerCase().includes(query));
  const items = hits(tab).filter((it) => cat === "all" || catOf(tab, it) === cat);
  const other: Kind = mcp ? "skill" : "mcp", otherHits = hits(other).length;
  const groups: [string, Item[]][] = query || cat !== "all"
    ? [[query ? `${items.length} ${items.length === 1 ? "result" : "results"}` : cat, items]]
    : [["Popular", items.slice(0, POPULAR)], [`All ${c.all}`, items.slice(POPULAR)]];

  const status = (it: Item) =>
    busy.includes(it.name) ? <span className="mcf-status mcf-wait">Connecting</span>
    : expired.includes(it.name) ? (
      <span className="mcf-status mcf-warn">Signed out
        <button onClick={() => signIn(it)} aria-label={`Sign in to ${it.name} again`}>Sign in again<ArrowRight /></button>
      </span>
    ) : <span className={`mcf-status${it.on ? " mcf-good" : ""}`}>{it.on ? "Connected" : "Off"}</span>;

  return (
    <div className="mcf-scrim" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="mcf-modal" role="dialog" aria-modal="true" aria-labelledby="mcf-title" inert={dialog !== null}>
        <header className="mcf-head">
          <h2 id="mcf-title">MCPs &amp; skills</h2>
          <Seg label="Show" value={tab} options={[["mcp", "MCPs"], ["skill", "Skills"]]} onPick={goTab} />
          <button className="mcf-x" aria-label="Close" onClick={onClose}><X /></button>
        </header>

        <div className="mcf-scroll" ref={scroll}>
          <section aria-labelledby="mcf-yours">
            <div className="mcf-sec">
              <div><h3 id="mcf-yours">{c.yours}</h3><p>{c.about}</p></div>
              <button className="mcf-btn mcf-primary" onClick={() => openDialog()}><Plus />{c.own}</button>
            </div>
            {yours.length === 0 ? (
              <p className="mcf-none">Nothing here yet. Pick one below, or add your own.</p>
            ) : (
              <div className="mcf-list">
                <div className="mcf-cols" aria-hidden="true"><span>Name</span><span>{c.col}</span><span>On</span></div>
                <ul>
                  {shown.map((it) => {
                    const title = titleOf(tab, it);
                    return (
                      <li key={it.name} className={fresh === it.name ? "mcf-fresh" : ""}>
                        <Tile kind={tab} it={it} />
                        <span className="mcf-text"><strong>{title}</strong><span className={mcp && it.meta && looksLikeLink(it.meta) ? "mcf-addr" : undefined}>{it.desc}</span></span>
                        {mcp ? status(it) : <span className="mcf-status mcf-from" title={it.meta}>{it.meta || "OriginKit library"}</span>}
                        <button className="mcf-switch" role="switch" aria-checked={!!it.on} aria-label={`Let the AI use ${title}`} onClick={() => update(() => { it.on = !it.on; })} />
                        <button className="mcf-x mcf-bin" aria-label={`Remove ${title}`} data-tip="Remove" onClick={() => remove(tab, it)}><Trash2 /></button>
                      </li>
                    );
                  })}
                </ul>
                {shown.length < yours.length && <button className="mcf-more" onClick={() => setUnfold(true)}>Show all {yours.length}<ChevronDown /></button>}
              </div>
            )}
          </section>

          <section aria-labelledby="mcf-library">
            <div className="mcf-sec"><div><h3 id="mcf-library">{c.library}</h3><p>{all[tab].length} {mcp ? "tools" : "skills"} to choose from. {c.pick}</p></div></div>
            <div className="mcf-find">
              <label className="mcf-search">
                <Search />
                <input ref={search} value={q} aria-label={c.find} placeholder={c.find} spellCheck={false} autoComplete="off"
                  onChange={(e) => { setQ(e.target.value); setCat("all"); }}
                  onKeyDown={(e) => { if (e.key === "Enter" && link) { e.preventDefault(); openDialog(q.trim()); } }} />
                {q && <button type="button" className="mcf-x" aria-label="Clear search" onClick={() => { setQ(""); search.current?.focus(); }}><X /></button>}
              </label>
              <div className="mcf-chips" role="group" aria-label="Category">
                {["all", ...CATS[tab]].map((x) => <button key={x} aria-pressed={cat === x} onClick={() => setCat(x)}>{x === "all" ? "All" : x}</button>)}
              </div>
            </div>

            {link ? (
              <button className="mcf-card mcf-paste" onClick={() => openDialog(q.trim())}>
                <span className="mcf-tile"><Link2 /></span>
                <span className="mcf-text"><strong>Add this {mcp ? "MCP" : "skill"}</strong><span>{q.trim()}</span></span>
                <ArrowRight />
              </button>
            ) : items.length === 0 ? (
              <div className="mcf-empty">
                <strong>Nothing matches “{q.trim()}”</strong>
                <p>You can still add it yourself.</p>
                <div>
                  <button className="mcf-btn" onClick={() => openDialog()}><Plus />{c.own}</button>
                  {otherHits > 0 && <button className="mcf-btn" onClick={() => goTab(other)}>See {otherHits} in {other === "mcp" ? "MCPs" : "skills"}</button>}
                </div>
              </div>
            ) : groups.map(([label, list]) => list.length > 0 && (
              <div key={label}>
                <h4>{label}</h4>
                <ul className="mcf-grid">
                  {list.map((it) => {
                    const title = titleOf(tab, it), added = yours.includes(it);
                    return (
                      <li key={it.name} className="mcf-card">
                        <Tile kind={tab} it={it} />
                        <span className="mcf-text"><strong>{title}{added && <small>Added</small>}</strong><span>{it.desc}</span></span>
                        {added
                          ? <button className="mcf-btn mcf-quiet" aria-label={`Manage ${title}`} onClick={() => manage(it)}>Manage</button>
                          : <button className="mcf-btn" aria-label={`Add ${title}`} onClick={() => add(tab, it)}>Add</button>}
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </section>
        </div>

        <div role="status">
          {toast && (
            <div className="mcf-toast">
              {!toast.undo && <Check />}<span>{toast.text}</span>
              {toast.undo && <button onClick={toast.undo}>Undo</button>}
            </div>
          )}
        </div>
      </div>

      {dialog !== null && (
        <AddDialog kind={tab} start={dialog} library={all.mcp} onCancel={() => setDialog(null)} onAdd={addOwn}
          taken={(name) => mine[tab].some((it) => it.name.toLowerCase() === name.toLowerCase())} />
      )}
    </div>
  );
}
