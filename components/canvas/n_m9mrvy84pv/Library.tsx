"use client";

// What you have in a sidebar, the library as shelves beside it, a page for each tool, and a small dialog for adding your own.
// It works on the app's own lists, so the sidebar count and the prompt's + menu follow along.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowRight, Check, ChevronDown, ChevronLeft, ChevronRight, Link2, Loader2, PenLine, Plug, Plus, Search, Shapes, Terminal, X } from "lucide-react";
// @ts-ignore: the builder app is plain JS
import { PLUGINS, SKILLS, update, useExt } from "@/components/builder-app/components/PluginsSkills/store.js";
import AddDialog, { looksLikeLink, type Way } from "./AddDialog";
import { MCP_CATS, MORE_MCPS, MORE_SKILLS, SKILL_CATS, type Item, type Kind } from "./catalog";
import { Tile, catOf, titleOf } from "./parts";

const STORE: Record<Kind, Item[]> = { mcp: PLUGINS, skill: SKILLS };
const CATS: Record<Kind, string[]> = { mcp: MCP_CATS, skill: SKILL_CATS };
const POPULAR: Record<Kind, string[]> = {
  mcp: ["Notion", "Figma", "Google Drive", "GitHub", "Slack", "Stripe"],
  skill: ["brand-voice", "landing-page-copy", "colour-palette", "scroll-animations", "seo-basics", "mobile-polish"],
};
const SHELF = 4;
const COPY = {
  mcp: { title: "MCPs", about: "Connect your tools so the AI can work with them", mine: "Connected", none: "Nothing yet. Press + on a tool to connect it.",
    find: "Search MCPs", own: "Add your own MCP", ownNone: "MCPs you add with a web address or a command show up here." },
  skill: { title: "Skills", about: "Teach the AI how you like things done", mine: "Your skills", none: "Nothing yet. Press + on a skill to add it.",
    find: "Search skills", own: "Add your own skill", ownNone: "Skills you write or bring in with a link show up here." },
};
const WAYS: Record<Kind, [Way, typeof Link2, string, string][]> = {
  mcp: [["url", Link2, "Web address", "Paste a link to any MCP"], ["command", Terminal, "Command", "For ones that run on this computer"]],
  skill: [["write", PenLine, "Write it", "In plain words, like a note"], ["link", Link2, "Paste a link", "Use one someone else made"]],
};
const unique = (items: Item[]) => items.filter((it, i) => items.findIndex((x) => x.name === it.name) === i);

// Sample state, so every kind of row can be seen: Figma is connected, GitHub's sign-in has run out
const SAMPLE = [MORE_MCPS.find((x) => x.name === "Figma"), PLUGINS.find((x: Item) => x.name === "GitHub")].filter(Boolean) as Item[];

type View = { cat?: string; item?: Item };

export default function Library({ open, tab, setTab, onClose }: { open: boolean; tab: Kind; setTab: (k: Kind) => void; onClose: () => void }) {
  useExt();
  const [all] = useState<Record<Kind, Item[]>>(() => ({ mcp: unique([...PLUGINS, ...MORE_MCPS]), skill: unique([...MORE_SKILLS, ...SKILLS]) }));
  const [mine, setMine] = useState<Record<Kind, Item[]>>(() => ({ mcp: unique([...PLUGINS.filter((p: Item) => p.on), ...SAMPLE]), skill: [...SKILLS] }));
  const [expired, setExpired] = useState<string[]>(["GitHub"]); // needs signing in again
  const [busy, setBusy] = useState<string[]>([]); // signing in
  const [view, setView] = useState<View>({});
  const [own, setOwn] = useState(false); // the "Added by you" tab
  const [q, setQ] = useState("");
  const [menu, setMenu] = useState(false);
  const [dialog, setDialog] = useState<{ start: string; way?: Way } | null>(null);
  const [fresh, setFresh] = useState("");
  const [toast, setToast] = useState<{ text: string; undo?: () => void } | null>(null);
  const search = useRef<HTMLInputElement>(null), scroll = useRef<HTMLDivElement>(null), title = useRef<HTMLHeadingElement>(null);
  const addBox = useRef<HTMLDivElement>(null), addBtn = useRef<HTMLButtonElement>(null), opener = useRef<HTMLElement | null>(null);
  const wasOpen = useRef(open); // open from the start: don't take the cursor
  const at = useRef(0); // where the shelves were scrolled to
  const moved = useRef(false); // the visitor changed the view: read its heading out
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
      if (dialog) setDialog(null);
      else if (menu) { setMenu(false); addBtn.current?.focus(); }
      else if (q) setQ("");
      else onClose();
    };
    const down = (e: PointerEvent) => { if (!addBox.current?.contains(e.target as Node)) setMenu(false); };
    document.addEventListener("keydown", key);
    document.addEventListener("pointerdown", down);
    return () => { document.removeEventListener("keydown", key); document.removeEventListener("pointerdown", down); };
  }, [open, dialog, menu, q, onClose]);
  // Closing the dialog hands the cursor back
  useEffect(() => {
    if (!dialog && opener.current) { opener.current.focus({ preventScroll: true }); opener.current = null; }
  }, [dialog]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(t);
  }, [toast]);
  useLayoutEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    if (scroll.current) scroll.current.scrollTop = view.item || view.cat ? 0 : at.current;
    title.current?.focus({ preventScroll: true });
  }, [view]);

  if (!open) return null;

  const c = COPY[tab], mcp = tab === "mcp", yours = mine[tab];
  const go = (v: View) => {
    if (!view.item && !view.cat) at.current = scroll.current?.scrollTop || 0;
    moved.current = true; setMenu(false); setView(v);
  };
  const goTab = (k: Kind) => { at.current = 0; setTab(k); setOwn(false); setQ(""); setFresh(""); setMenu(false); setView({}); scroll.current?.scrollTo({ top: 0 }); };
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
  const add = (it: Item) => {
    turnOn(tab, it); setFresh(it.name);
    setMine((m) => (m[tab].includes(it) ? m : { ...m, [tab]: [it, ...m[tab]] }));
    if (mcp) signIn(it); else setToast({ text: `${titleOf(tab, it)} added. The AI can use it now.` });
  };
  const remove = (it: Item) => {
    const kind = tab, was = !!it.on, before = mine[kind];
    update(() => { it.on = false; const i = STORE[kind].indexOf(it); if (i >= 0) STORE[kind].splice(i, 1); });
    setMine((m) => ({ ...m, [kind]: m[kind].filter((x) => x !== it) }));
    setToast({ text: `${titleOf(kind, it)} removed`, undo: () => { turnOn(kind, it, was); setMine((m) => ({ ...m, [kind]: before })); setToast(null); } });
  };
  const openDialog = (start = "", way?: Way) => {
    opener.current = menu ? addBtn.current : (document.activeElement as HTMLElement);
    setMenu(false); setToast(null); setDialog({ start, way });
  };
  const addOwn = (it: Item) => { add(it); setQ(""); setDialog(null); setOwn(!all[tab].includes(it)); setView({}); };

  const query = q.trim().toLowerCase(), link = looksLikeLink(q);
  const byYou = yours.filter((it) => !all[tab].includes(it));
  const hits = (kind: Kind) => unique([...mine[kind], ...all[kind]]).filter((it) => `${titleOf(kind, it)} ${it.name} ${it.desc} ${catOf(kind, it) || ""}`.toLowerCase().includes(query));
  const other: Kind = mcp ? "skill" : "mcp";
  const popular = POPULAR[tab].map((n) => all[tab].find((it) => it.name === n)).filter(Boolean) as Item[];
  const inCat = (cat?: string) => all[tab].filter((it) => catOf(tab, it) === cat);
  const item = view.item, has = !!item && yours.includes(item);
  const signedOut = (it: Item) => expired.includes(it.name), joining = (it: Item) => busy.includes(it.name);

  const rows = (list: Item[]) => (
    <ul className="mcs-grid">
      {list.map((it) => {
        const name = titleOf(tab, it), added = yours.includes(it);
        return (
          <li key={it.name}>
            <button className="mcs-row" onClick={() => go({ ...view, item: it })}>
              <Tile kind={tab} it={it} />
              <span className="mcs-text"><strong>{name}</strong><span>{it.desc}</span></span>
            </button>
            {mcp && joining(it) ? <span className="mcs-plus" role="img" aria-label={`Connecting ${name}`}><Loader2 className="mcs-spin" /></span>
              : !added ? <button className="mcs-plus" aria-label={`Add ${name}`} data-tip="Add" onClick={() => add(it)}><Plus /></button>
              : mcp && signedOut(it) ? <button className="mcs-btn" aria-label={`Sign in to ${name} again`} onClick={() => signIn(it)}>Sign in</button>
              : <span className="mcs-plus mcs-done" role="img" aria-label="Added" data-tip="Added"><Check /></span>}
          </li>
        );
      })}
    </ul>
  );
  const shelf = (label: string, list: Item[], more?: () => void) => list.length > 0 && (
    <section className="mcs-shelf" key={label}>
      <h4>{more ? <button onClick={more} aria-label={`See all ${label}`}>{label}<ChevronRight /></button> : label}</h4>
      {rows(list)}
    </section>
  );

  const browse = link ? (
    <button className="mcs-paste" onClick={() => openDialog(q.trim())}>
      <span className="mcs-tile"><Link2 /></span>
      <span className="mcs-text"><strong>Add this {mcp ? "MCP" : "skill"}</strong><span>{q.trim()}</span></span>
      <ArrowRight />
    </button>
  ) : query ? (
    hits(tab).length > 0 ? shelf(`${hits(tab).length} ${hits(tab).length === 1 ? "result" : "results"}`, hits(tab)) : (
      <div className="mcs-empty">
        <strong>Nothing matches “{q.trim()}”</strong>
        <p>You can still add it yourself.</p>
        <div>
          <button className="mcs-btn" onClick={() => openDialog()}><Plus />{c.own}</button>
          {hits(other).length > 0 && <button className="mcs-btn" onClick={() => { const keep = q; goTab(other); setQ(keep); }}>See {hits(other).length} in {COPY[other].title}</button>}
        </div>
      </div>
    )
  ) : view.cat ? rows(inCat(view.cat))
    : own ? (byYou.length > 0 ? rows(byYou) : (
      <div className="mcs-empty">
        <strong>Nothing of your own yet</strong>
        <p>{c.ownNone}</p>
        <div><button className="mcs-btn" onClick={() => openDialog()}><Plus />{c.own}</button></div>
      </div>
    )) : (
      <>
        {shelf("Popular", popular)}
        {CATS[tab].map((cat) => {
          // What Popular already shows goes last, so each shelf opens on something new
          const list = inCat(cat), sorted = [...list.filter((it) => !popular.includes(it)), ...list.filter((it) => popular.includes(it))];
          return shelf(cat, sorted.slice(0, SHELF), list.length > SHELF ? () => go({ cat }) : undefined);
        })}
      </>
    );

  const close = <button className="mcs-x mcs-close" aria-label="Close" onClick={onClose}><X /></button>;

  return (
    <div className="mcs-scrim" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="mcs-modal" role="dialog" aria-modal="true" aria-labelledby="mcs-title" inert={!!dialog}>
        <div className="mcs-side">
          <h2 id="mcs-title">MCPs &amp; skills</h2>
          <nav aria-label="Library">
            <ul>
              {([["mcp", Plug], ["skill", Shapes]] as const).map(([k, Icon]) => (
                <li key={k}><button aria-current={tab === k && !has ? "page" : undefined} onClick={() => goTab(k)}><Icon aria-hidden="true" /><span>{COPY[k].title}</span></button></li>
              ))}
            </ul>
          </nav>
          <h3>{c.mine}</h3>
          {yours.length === 0 ? <p>{c.none}</p> : (
            <ul className="mcs-mine">
              {yours.map((it) => (
                <li key={it.name} className={`${fresh === it.name ? "mcs-fresh" : ""}${it.on ? "" : " mcs-off"}`}>
                  <button aria-current={item === it ? "page" : undefined} onClick={() => go({ item: it })}>
                    <Tile kind={tab} it={it} /><span>{titleOf(tab, it)}</span>
                    {mcp && joining(it) ? <Loader2 className="mcs-spin" aria-label="Connecting" />
                      : !it.on ? <small>Off</small>
                      : mcp && signedOut(it) && <small className="mcs-amber">Signed out</small>}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="mcs-main">
          {item ? (
            <>
              <header className="mcs-head">
                <div className="mcs-title"><button className="mcs-back" onClick={() => go({ cat: view.cat })}><ChevronLeft />{view.cat || c.title}</button></div>
                {close}
              </header>
              <div className="mcs-scroll" ref={scroll} key="item">
                <div className="mcs-one">
                  <Tile kind={tab} it={item} />
                  <div className="mcs-text mcs-title"><h3 ref={title} tabIndex={-1}>{titleOf(tab, item)}</h3><p>{item.desc}</p></div>
                  {has
                    ? <button className="mcs-btn" onClick={() => remove(item)}>Remove</button>
                    : <button className="mcs-btn mcs-primary" onClick={() => add(item)}><Plus />{mcp ? "Connect" : "Add"}</button>}
                </div>
                <dl className="mcs-facts">
                  {has && (
                    <div>
                      <dt>Let the AI use it</dt>
                      <dd><button className="mcs-switch" role="switch" aria-checked={!!item.on} aria-label={`Let the AI use ${titleOf(tab, item)}`} onClick={() => update(() => { item.on = !item.on; })} /></dd>
                    </div>
                  )}
                  {mcp && (
                    <div>
                      <dt>Sign-in</dt>
                      <dd>
                        {!has ? "Opens in your browser" : joining(item) ? <><Loader2 className="mcs-spin" />Connecting</>
                          : signedOut(item) ? <><i className="mcs-amber" />Signed out<button className="mcs-btn" onClick={() => signIn(item)}>Sign in again</button></>
                          : <><i />Connected</>}
                      </dd>
                    </div>
                  )}
                  {item.keys && <div><dt>{item.keys.length === 1 ? "Key" : "Keys"}</dt><dd>{item.keys.join(", ")}</dd></div>}
                  {catOf(tab, item) && <div><dt>Good for</dt><dd>{catOf(tab, item)}</dd></div>}
                  <div><dt>From</dt><dd>{all[tab].includes(item) ? (!mcp && item.meta) || "OriginKit library" : item.meta || "Added by you"}</dd></div>
                </dl>
                {catOf(tab, item) && shelf(`More for ${catOf(tab, item)}`, inCat(catOf(tab, item)).filter((it) => it !== item && !yours.includes(it)).slice(0, SHELF))}
              </div>
            </>
          ) : (
            <>
              <header className="mcs-head">
                <div className="mcs-title">
                  {view.cat && <button className="mcs-back" onClick={() => go({})}><ChevronLeft />{c.title}</button>}
                  <h3 ref={title} tabIndex={-1}>{view.cat || c.title}</h3>
                  {!view.cat && <p>{c.about}</p>}
                </div>
                <label className="mcs-search">
                  <Search />
                  <input ref={search} value={q} aria-label={`${c.find}, or paste a link`} placeholder={c.find} spellCheck={false} autoComplete="off"
                    onChange={(e) => { setQ(e.target.value); if (view.cat) setView({}); scroll.current?.scrollTo({ top: 0 }); }}
                    onKeyDown={(e) => { if (e.key === "Enter" && link) { e.preventDefault(); openDialog(q.trim()); } }} />
                  {q && <button type="button" className="mcs-x" aria-label="Clear search" onClick={() => { setQ(""); search.current?.focus(); }}><X /></button>}
                </label>
                <div className="mcs-add" ref={addBox}>
                  <button ref={addBtn} className="mcs-btn mcs-primary" aria-expanded={menu} aria-label={c.own} onClick={() => setMenu(!menu)}>Add<ChevronDown /></button>
                  {menu && (
                    <div className="mcs-menu">
                      {WAYS[tab].map(([way, Icon, label, hint]) => (
                        <button key={way} onClick={() => openDialog("", way)}><Icon /><span className="mcs-text"><strong>{label}</strong><span>{hint}</span></span></button>
                      ))}
                    </div>
                  )}
                </div>
                {close}
              </header>
              {!view.cat && !query && (
                <div className="mcs-tabs" role="group" aria-label="Show">
                  <button aria-pressed={!own} onClick={() => setOwn(false)}>Library</button>
                  <button aria-pressed={own} onClick={() => setOwn(true)}>Added by you</button>
                </div>
              )}
              <div className="mcs-scroll" ref={scroll} key="browse">{browse}</div>
            </>
          )}
        </div>

        <div role="status">
          {toast && (
            <div className="mcs-toast">
              {!toast.undo && <Check />}<span>{toast.text}</span>
              {toast.undo && <button onClick={toast.undo}>Undo</button>}
            </div>
          )}
        </div>
      </div>

      {dialog && (
        <AddDialog kind={tab} start={dialog.start} first={dialog.way} library={all.mcp} onCancel={() => setDialog(null)} onAdd={addOwn}
          taken={(name) => mine[tab].some((it) => it.name.toLowerCase() === name.toLowerCase())} />
      )}
    </div>
  );
}
