"use client";

// The library modal, yours on top: a band of what the AI can use, then everything else to add.
// It works on the app's own lists, so the sidebar count and the prompt's + menu follow along.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowLeft, Box, Check, Code, Palette, PenLine, Plus, Search, Shapes, TrendingUp, X, Zap, type LucideIcon } from "lucide-react";
// @ts-ignore: the builder app is plain JS
import { PLUGINS, SKILLS, update, useExt } from "@/components/builder-app/components/PluginsSkills/store.js";
// @ts-ignore: the builder app is plain JS
import BrandMark from "@/components/builder-app/components/PluginsSkills/BrandMark.jsx";
import AddOwn from "./AddOwn";
import { LOGOS, MCP_CATS, MORE_MCPS, MORE_SKILLS, SKILL_CAT, SKILL_CATS, skillTitle, type Item, type Kind } from "./catalog";

type Mine = { kind: Kind; it: Item };

const STORE: Record<Kind, Item[]> = { mcp: PLUGINS, skill: SKILLS };
const CATS: Record<Kind, string[]> = { mcp: MCP_CATS, skill: SKILL_CATS };
const ICONS: Record<string, LucideIcon> = { Design: Palette, Motion: Zap, "3D": Box, Writing: PenLine, Marketing: TrendingUp, Code };

const catOf = (kind: Kind, it: Item) => it.cat || (kind === "skill" ? SKILL_CAT[it.name] : undefined);
const titleOf = (kind: Kind, it: Item) => (kind === "skill" ? skillTitle(it.name) : it.name);
const plural = (kind: Kind) => (kind === "mcp" ? "MCPs" : "skills");
const keyOf = (kind: Kind, it: Item) => `${kind}:${it.name}`;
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
  const [mine, setMine] = useState<Mine[]>(() => [
    ...PLUGINS.filter((p: Item) => p.on).map((it: Item) => ({ kind: "mcp" as const, it })),
    ...SKILLS.map((it: Item) => ({ kind: "skill" as const, it })),
  ]);
  const [kept, setKept] = useState<Item[]>([]); // just added: their places stay until the list changes, so nothing jumps
  const [cat, setCat] = useState("all");
  const [q, setQ] = useState("");
  const [form, setForm] = useState(false);
  const [note, setNote] = useState<{ text: string; key?: string; undo: () => void } | null>(null);

  const scrim = useRef<HTMLDivElement>(null);
  const modal = useRef<HTMLDivElement>(null);
  const chips = useRef<HTMLUListElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const before = useRef<Map<string, DOMRect> | null>(null); // where the chips were
  const landing = useRef<{ key: string; from?: DOMRect } | null>(null); // the one arriving, and from where
  const wasOpen = useRef(open); // open from the start: don't take the cursor

  useEffect(() => {
    if (open && !wasOpen.current) search.current?.focus({ preventScroll: true });
    wasOpen.current = open;
    if (!open) return;
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, [open, onClose]);
  useEffect(() => {
    if (!note) return;
    const t = setTimeout(() => setNote(null), 6000);
    return () => clearTimeout(t);
  }, [note]);

  // The added item travels from the list to its place in the band; the other chips make room
  useLayoutEffect(() => {
    const list = chips.current, old = before.current, land = landing.current;
    before.current = landing.current = null;
    if (!list || !old) return;
    if (land?.from) list.scrollTo({ top: 0, left: 0, behavior: "instant" });
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const ease = "cubic-bezier(.2, .8, .2, 1)";
    list.querySelectorAll<HTMLElement>("[data-key]").forEach((chip) => {
      const to = chip.getBoundingClientRect();
      if (land && chip.dataset.key === land.key) {
        if (still || !land.from || !scrim.current) {
          chip.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, easing: "ease-out" });
          return;
        }
        // A copy makes the trip, as the band clips what's outside it
        const ghost = chip.cloneNode(true) as HTMLElement;
        ghost.classList.add("yot-ghost");
        ghost.removeAttribute("data-key");
        ghost.setAttribute("aria-hidden", "true");
        ghost.inert = true;
        Object.assign(ghost.style, { left: `${to.left}px`, top: `${to.top}px`, width: `${to.width}px` });
        scrim.current.append(ghost);
        chip.animate([{ opacity: 0 }, { opacity: 0 }], { duration: 440 });
        const trip = ghost.animate(
          [{ transform: `translate(${land.from.left - to.left}px, ${land.from.top - to.top}px)` }, { transform: "none" }],
          { duration: 440, easing: ease, fill: "forwards" },
        );
        trip.onfinish = trip.oncancel = () => ghost.remove();
        return;
      }
      const was = old.get(chip.dataset.key || "");
      if (still || !was || (was.left === to.left && was.top === to.top)) return;
      chip.animate([{ transform: `translate(${was.left - to.left}px, ${was.top - to.top}px)` }, { transform: "none" }], { duration: 300, easing: ease });
    });
  }, [mine]);

  if (!open) return null;

  const has = (it: Item) => mine.some((m) => m.it === it);
  const snap = (key?: string, from?: DOMRect) => {
    before.current = new Map(Array.from(chips.current?.querySelectorAll<HTMLElement>("[data-key]") || [], (c) => [c.dataset.key || "", c.getBoundingClientRect()]));
    landing.current = key ? { key, from } : null;
  };
  const refocus = () => modal.current?.focus({ preventScroll: true });

  const add = (kind: Kind, it: Item, from?: DOMRect) => {
    if (has(it)) return;
    const stored = STORE[kind].includes(it);
    snap(keyOf(kind, it), from);
    update(() => { it.on = true; if (!stored) STORE[kind].push(it); });
    setMine((m) => [{ kind, it }, ...m]);
    setKept((k) => [...k, it]);
    setNote({ text: `${titleOf(kind, it)} added. The AI can use it now.`, key: keyOf(kind, it), undo: () => {
      snap();
      update(() => { it.on = false; const i = STORE[kind].indexOf(it); if (!stored && i >= 0) STORE[kind].splice(i, 1); });
      setMine((m) => m.filter((x) => x.it !== it));
      setNote(null);
      refocus();
    } });
  };
  const remove = (kind: Kind, it: Item) => {
    const was = !!it.on, at = mine.findIndex((m) => m.it === it), slot = STORE[kind].indexOf(it);
    snap();
    update(() => { it.on = false; if (slot >= 0) STORE[kind].splice(slot, 1); });
    setMine((m) => m.filter((x) => x.it !== it));
    setNote({ text: `${titleOf(kind, it)} removed`, undo: () => {
      snap(keyOf(kind, it));
      update(() => { it.on = was; if (!STORE[kind].includes(it)) STORE[kind].splice(slot < 0 ? STORE[kind].length : slot, 0, it); });
      setMine((m) => (m.some((x) => x.it === it) ? m : [...m.slice(0, at), { kind, it }, ...m.slice(at)]));
      setNote(null);
      refocus();
    } });
    refocus();
  };
  const addOwn = (kind: Kind, it: Item) => {
    setAll((a) => ({ ...a, [kind]: [it, ...a[kind].filter((x) => x.name !== it.name)] }));
    add(kind, it);
    setTab(kind); setCat("all"); setQ(""); setKept([]); setForm(false);
  };
  const goTab = (k: Kind) => { setTab(k); setCat("all"); setKept([]); };
  const goCat = (c: string) => { setCat(c); setKept([]); };
  const type = (s: string) => { setQ(s); setCat("all"); setKept([]); };
  const openForm = () => { setNote(null); setForm(true); };

  const query = q.trim().toLowerCase();
  const matches = (kind: Kind) => all[kind].filter((it) =>
    (!query || `${titleOf(kind, it)} ${it.name} ${it.desc} ${catOf(kind, it) || ""}`.toLowerCase().includes(query)));
  const toAdd = (kind: Kind) => matches(kind).filter((it) => !has(it));
  const items = matches(tab).filter((it) => (!has(it) || kept.includes(it)) && (cat === "all" || catOf(tab, it) === cat));
  const owned = query ? matches(tab).filter(has) : [];
  const other: Kind = tab === "mcp" ? "skill" : "mcp";

  return (
    <div ref={scrim} className="yot-scrim" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div ref={modal} className="yot-modal" role="dialog" aria-modal="true" aria-labelledby="yot-title" tabIndex={-1}>
        <header className="yot-head">
          {form && <button className="yot-x" aria-label="Back to the library" onClick={() => setForm(false)}><ArrowLeft /></button>}
          <div className="yot-heading">
            <h2 id="yot-title">{form ? "Add your own" : "MCPs & skills"}</h2>
            <p>{form ? "Use something that isn’t in the library." : "MCPs connect the AI to your tools. Skills teach it how you work."}</p>
          </div>
          <button className="yot-x" aria-label="Close" onClick={onClose}><X /></button>
        </header>

        {form ? (
          <AddOwn kind={tab} setKind={setTab} onCancel={() => setForm(false)} onAdd={addOwn}
            taken={(k, name) => mine.some((m) => m.kind === k && m.it.name.toLowerCase() === name.toLowerCase())} />
        ) : (
          <>
            <section className="yot-band" aria-labelledby="yot-yours">
              <div className="yot-bandtop">
                <h3 id="yot-yours">Your AI can use</h3>
                <span className="yot-count">{mine.filter((m) => m.it.on).length}</span>
                <div className="yot-status" role="status">
                  {note && (
                    <div className="yot-note" key={note.text}>
                      {note.key && <Check />}<span>{note.text}</span>
                      <button onClick={note.undo}>Undo</button>
                    </div>
                  )}
                </div>
              </div>
              <div className="yot-shelf">
                <ul ref={chips} className="yot-chips">
                  {mine.length === 0 && <li className="yot-none">Nothing yet. Add something below and it shows up here.</li>}
                  {mine.map(({ kind, it }) => {
                    const key = keyOf(kind, it), title = titleOf(kind, it), what = kind === "mcp" ? "MCP" : "skill";
                    return (
                      <li key={key} data-key={key} title={`${title}: ${it.desc}`} className={`yot-chip${it.on ? "" : " yot-off"}${note?.key === key ? " yot-fresh" : ""}`}>
                        <span className={`yot-tile${kind === "skill" ? " yot-round" : ""}`} aria-hidden="true"><Mark kind={kind} it={it} /></span>
                        <strong>{title}</strong>
                        <button className="yot-switch" role="switch" aria-checked={!!it.on} aria-label={`Use the ${title} ${what}`} onClick={() => update(() => { it.on = !it.on; })} />
                        <button className="yot-drop" aria-label={`Remove ${title}`} title="Remove" onClick={() => remove(kind, it)}><X /></button>
                      </li>
                    );
                  })}
                </ul>
                <button className="yot-slot" onClick={openForm}>
                  <span className="yot-tile"><Plus /></span>
                  <span className="yot-text"><strong>Add your own</strong><span>Paste an MCP’s URL, or write a skill.</span></span>
                </button>
              </div>
            </section>

            <div className="yot-tools">
              <h3>Add more</h3>
              <label className="yot-search">
                <Search />
                <input ref={search} value={q} aria-label="Search MCPs and skills" placeholder={tab === "mcp" ? "Search for a tool, like Notion or Figma" : "Search for a skill, like brand voice"}
                  onChange={(e) => type(e.target.value)} />
                {q && <button type="button" className="yot-x" aria-label="Clear search" onClick={() => { type(""); search.current?.focus(); }}><X /></button>}
              </label>
              <div className="yot-seg" role="group" aria-label="Show">
                {(["mcp", "skill"] as const).map((k) => (
                  <button key={k} aria-pressed={tab === k} onClick={() => goTab(k)}>{k === "mcp" ? "MCPs" : "Skills"}<small>{toAdd(k).length}</small></button>
                ))}
              </div>
              <div className="yot-cats" role="group" aria-label="Category">
                {["all", ...CATS[tab]].map((c) => (
                  <button key={c} className="yot-cat" aria-pressed={cat === c} onClick={() => goCat(c)}>{c === "all" ? "All" : c}</button>
                ))}
              </div>
            </div>

            <div className="yot-scroll" key={`${tab}-${cat}`}>
              {items.length === 0 ? (
                <div className="yot-empty">
                  <strong>{owned.length ? `You already have ${owned.slice(0, 2).map((it) => titleOf(tab, it)).join(" and ")}` : query ? `No ${plural(tab)} match “${q.trim()}”` : `You’ve added all of these ${plural(tab)}`}</strong>
                  <p>{owned.length ? "Look in “Your AI can use”, above." : query ? "You can still add it yourself." : "Pick another category, or add your own."}</p>
                  <div>
                    <button className="yot-btn yot-primary" onClick={openForm}><Plus />Add your own</button>
                    {query && toAdd(other).length > 0 && <button className="yot-btn" onClick={() => goTab(other)}>See matching {plural(other)}</button>}
                  </div>
                </div>
              ) : (
                <ul className="yot-grid">
                  {items.map((it) => {
                    const added = has(it), title = titleOf(tab, it);
                    return (
                      <li key={it.name} className={`yot-item${added ? " yot-gone" : ""}`}>
                        <span className="yot-tile" aria-hidden="true"><Mark kind={tab} it={it} /></span>
                        <div className="yot-text"><strong>{title}</strong><span>{it.desc}</span></div>
                        <button className="yot-add" aria-disabled={added} aria-label={added ? `${title} is added` : `Add ${title}`}
                          onClick={(e) => add(tab, it, e.currentTarget.parentElement?.firstElementChild?.getBoundingClientRect())}>
                          {added ? <><Check />Added</> : <><Plus />Add</>}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
