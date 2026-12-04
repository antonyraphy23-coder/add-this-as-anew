// /draft/canvas — the site's design canvas (rail → Canvas): a board where screens sit as frames, Figma-style.
// ?p=<project> like /draft · ?boards opens the side panel (Boards + the board's layers).
// Bar: panel toggle + board name; right: Zoom to fit selected (⇧1, only with a frame selected) · Zoom to fit all (⇧2).
// Top-right of the bar: [Add frame] (F, toggle) · [Import ▾] (Code · Media · Web page B · Note · Group) · [Tidy with Claude · fit] (Code · Media · Web page B · Note · Group; menu / panels drop down) | fit selected · fit all.
// Select is the resting state. ⌘/Ctrl + scroll zooms.
// ⌘Z / ⇧⌘Z undo / redo (keys only).
// Board: plain; drag empty space to pan, ⌘/Ctrl + scroll to zoom. Frame tool: click the board to add a frame.
// ponytail: Code / Web page / Note / Group add placeholders; one sample board, frames live in page state (undo covers adding frames).
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import { Upload, PanelLeft, Plus, Crop, Download, SquareDashed, BrushCleaning, LayoutDashboard, Focus, ImagePlus, Code, Globe, NotepadText, LayoutGrid, ChevronRight, Group, Monitor, Component, Image as ImageIcon } from 'lucide-react';
import TabBar from '../../components/TabBar/TabBar.jsx';
import { SettingsHost } from '../../components/Settings/Settings.jsx';
import { EditorRail, ChatPanel, InlinePrompt, FormatBar } from '../../components/Editor/Editor.jsx';
import StatusBar from '../../components/StatusBar/StatusBar.jsx';
import GitHubPush from '../../components/GitHubPush/GitHubPush.jsx';
import SharePopover from '../../components/SharePopover/SharePopover.jsx';
import PublishPopover from '../../components/PublishPopover/PublishPopover.jsx';
import { PROJECTS } from '../../data/projects.js';
import AddPanel from './AddPanels.jsx';
import EmptyState from '../../components/EmptyState/EmptyState.jsx';
import { emit, on } from '../../lib/bus.js';
import '../draft/DraftPage.css';
import './DraftCanvasPage.css';

const BOARDS = [['canvas', 'Canvas', 3], ['board-2', 'Board 2', 0]];
const START = [{ id: 'desktop', name: 'Canvas · Desktop', Icon: Monitor }, { id: 'data', name: 'Draft Data', Icon: Component }];
const TOOLS = [['frame', Crop, 'Add frame', 'F']];   // Crop, not Frame: the rail's Canvas icon is the Frame (#) glyph   // Select is the resting state (no button); V / Esc return to it
// Import menu: what can be brought onto the board (Media opens a file picker; the rest add a placeholder frame of that kind)
const IMPORTS = [['code', Code, 'Code'], ['media', ImagePlus, 'Media'], ['web', Globe, 'Web page', 'B'], null, ['note', NotepadText, 'Note'], ['group', Group, 'Group']];

export default function DraftCanvasPage() {
  const { pathname, search } = useLocation();
  const [params] = useSearchParams();
  const p = PROJECTS.find(x => x.name === params.get('p')) || PROJECTS.find(x => x.name === 'Glimmer Vale') || PROJECTS[0];
  const [panel, setPanel] = useState(() => params.has('boards'));
  const [board, setBoard] = useState('canvas');
  const [groupOpen, setGroupOpen] = useState(true);
  const [sel, setSel] = useState(null);   // 'group' | frame id
  const [view, setView] = useState({ x: -380, y: -150, z: 1 });
  const [panning, setPanning] = useState(false);
  const boardRef = useRef(null), drag = useRef(null), fileRef = useRef(null);
  const [tool, setTool] = useState('select');
  const [menu, setMenu] = useState(false);
  // Tidy with Claude: posts the request to the chat, shows Claude working, then lays the frames out in a neat grid (by kind) and fits the board
  const [tidy, setTidy] = useState(false), [tidying, setTidying] = useState(false);
  const KIND_RANK = f => (f.url ? 3 : f.img ? 2 : f.code ? 1 : f.note != null ? 4 : 0);   // screens · code · media · web · notes
  const runTidy = () => {
    if (tidying) return;
    emit('chat:ask', { kind: 'Board', where: BOARDS.find(b => b[0] === board)[1], text: 'Tidy up the board' });
    setTidying(true);
    setTimeout(() => {
      commit([...frames].sort((a, b) => KIND_RANK(a) - KIND_RANK(b)));
      setTidy(true); setTidying(false);
      setTimeout(() => fitRef.current.fitAll(), 60);
    }, 900);
  };
  const [addKind, setAddKind] = useState(() => params.get('add'));   // ?add=code|web|note|group opens that panel (review)
  // the chat's mode picker drives the board, like the Draft pages:
  //   Select (V) → click a frame: outline + inline composer · Ask (C) → drag a box: composer under it · Edit (T) → click a frame: composer + format bar
  const [area, setArea] = useState(null);   // { x, y, w, h } in board-world units, the box being asked about
  const [target, setTarget] = useState(null);   // frame id the Select / Edit composer is about
  const [ask, setAsk] = useState('');
  const askField = useRef(null);
  const MODE_OF = { pick: 'select', area: 'ask', edit: 'edit' }, TOOL_OF = { select: 'pick', ask: 'area', edit: 'edit' };
  useEffect(() => on('canvas:mode', m => setTool(TOOL_OF[m] || 'select')), []);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { emit('canvas:mode-now', MODE_OF[tool] || null); setArea(null); setTarget(null); setAsk(''); }, [tool]);   // eslint-disable-line react-hooks/exhaustive-deps
  const sendAsk = e => {
    e.preventDefault(); if (!ask.trim()) return;
    const f = frames.find(x => x.id === target);
    emit('chat:ask', area ? { kind: 'Area', where: areaWhere(), text: ask.trim() } : { kind: 'Frame', where: f?.name, text: ask.trim() });
    setArea(null); setTarget(null); setAsk('');
  };
  // frames an ask box overlaps ("Draft Data", or "2 frames")
  const areaWhere = () => {
    const w = boardRef.current?.querySelector('.bd-world')?.getBoundingClientRect(); if (!w || !area) return null;
    const hits = frames.filter(f => { const r = boardRef.current.querySelector(`[data-frame="${f.id}"]`)?.getBoundingClientRect(); if (!r) return false;
      const x = (r.left - w.left) / view.z, y = (r.top - w.top) / view.z, rw = r.width / view.z, rh = r.height / view.z;
      return area.x < x + rw && area.x + area.w > x && area.y < y + rh && area.y + area.h > y; });
    return hits.length === 1 ? hits[0].name : hits.length ? `${hits.length} frames` : 'Board';
  };
  // where the composer sits: under the area / frame, in board pixels (above it when there's no room), inside the board
  const [promptPos, setPromptPos] = useState(null);
  useLayoutEffect(() => {
    const b = boardRef.current; if (!b || !((area && !area.live) || target)) return setPromptPos(null);
    const B = b.getBoundingClientRect(); let r;
    if (target) { const el = b.querySelector(`[data-frame="${target}"]`); if (!el) return setPromptPos(null); const R = el.getBoundingClientRect(); r = { x: R.left - B.left, y: R.top - B.top, w: R.width, h: R.height }; }
    else { const W = b.querySelector('.bd-world').getBoundingClientRect(); r = { x: W.left - B.left + area.x * view.z, y: W.top - B.top + area.y * view.z, w: area.w * view.z, h: area.h * view.z }; }
    const PW = Math.min(tool === 'edit' ? 600 : 560, B.width - 24), PH = tool === 'edit' ? 110 : 104;
    const below = r.y + r.h + 12, top = below + PH > B.height - 12 ? Math.max(12, r.y - PH - 12) : below;
    setPromptPos({ top, left: Math.max(12, Math.min(r.x, B.width - PW - 12)), width: PW });
  }, [area, target, view, tool]);
  useEffect(() => { if (promptPos) askField.current?.focus(); }, [!!promptPos]);   // eslint-disable-line react-hooks/exhaustive-deps   // which Add panel is open above the + ('code' | 'web' | 'note' | 'group')
  useEffect(() => { if (!menu && !addKind) return; const out = e => { if (!e.target.closest?.('.bd-imp')) { setMenu(false); setAddKind(null); } }; document.addEventListener('pointerdown', out); return () => document.removeEventListener('pointerdown', out); }, [menu, addKind]);
  const [hist, setHist] = useState(() => ({ past: [], now: params.has('empty') ? [] : START, next: [] }));   // ?empty: a board with nothing on it yet   // frames + undo / redo
  const frames = hist.now;
  const commit = list => setHist(h => ({ past: [...h.past, h.now], now: list, next: [] }));
  const undo = () => setHist(h => (h.past.length ? { past: h.past.slice(0, -1), now: h.past.at(-1), next: [h.now, ...h.next] } : h));
  const redo = () => setHist(h => (h.next.length ? { past: [...h.past, h.now], now: h.next[0], next: h.next.slice(1) } : h));
  // new frames get the Crop glyph, matching the Add frame tool (# is the rail's Canvas)
  const addFrame = (extra = {}) => { const n = frames.length + 1, id = `f${Date.now()}`; commit([...frames, { id, name: `Frame ${n}`, Icon: Crop, ...extra }]); setSel(id); setTool('select'); };
  const doImport = kind => { setMenu(false); if (kind === 'media') return fileRef.current?.click(); setAddKind(kind); };   // Media: system picker; the rest open their panel
  // keys: V / H / F tools, ⌘Z / ⇧⌘Z undo / redo (not while typing)
  useEffect(() => {
    const key = e => {
      if (e.target.closest?.('input, textarea, [contenteditable="true"], [contenteditable="plaintext-only"]')) return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); return; }
      if (e.shiftKey && e.code === 'Digit1') { e.preventDefault(); fitRef.current.fitSel(); return; }
      if (e.shiftKey && e.code === 'Digit2') { e.preventDefault(); fitRef.current.fitAll(); return; }
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === 'Escape') { setMenu(false); setAddKind(null); setTool('select'); return; }
      if (e.key.toLowerCase() === 'c') { setTool(t => (t === 'area' ? 'select' : 'area')); return; }
      if (e.key.toLowerCase() === 't') { setTool(t => (t === 'edit' ? 'select' : 'edit')); return; }
      if (e.key.toLowerCase() === 'b') { doImport('web'); return; }
      if (e.key.toLowerCase() === 'v') { setTool(t => (t === 'pick' ? 'select' : 'pick')); return; }
      if (e.key.toLowerCase() === 'f') { setTool(t => (t === 'frame' ? 'select' : 'frame')); return; }
    };
    addEventListener('keydown', key); return () => removeEventListener('keydown', key);
  }, []);
  useEffect(() => { document.title = `Canvas · ${p.name} — OriginKit`; }, [p.name]);

  // ⌘/Ctrl + scroll zooms around the pointer; plain scroll pans
  useEffect(() => {
    const el = boardRef.current;
    const wheel = e => {
      e.preventDefault();
      const r = el.getBoundingClientRect(), px = e.clientX - r.left - r.width / 2, py = e.clientY - r.top - r.height / 2;
      setView(v => {
        if (!(e.ctrlKey || e.metaKey)) return { ...v, x: v.x - e.deltaX, y: v.y - e.deltaY };
        const z = Math.min(2, Math.max(.25, v.z * Math.exp(-e.deltaY / 300)));
        return { z, x: px - ((px - v.x) * z) / v.z, y: py - ((py - v.y) * z) / v.z };
      });
    };
    el.addEventListener('wheel', wheel, { passive: false });
    return () => el.removeEventListener('wheel', wheel);
  }, []);
  // zoom so an element (the whole group, or the selected frame) fills the board with some air, centred
  const fitTo = sel => {
    const board = boardRef.current, world = board?.querySelector('.bd-world'), el = board?.querySelector(sel);
    if (!el) return;
    const b = board.getBoundingClientRect(), w = world.getBoundingClientRect(), r = el.getBoundingClientRect();
    setView(v => {
      const ox = (r.left - w.left) / v.z, oy = (r.top - w.top) / v.z, ew = r.width / v.z, eh = r.height / v.z;
      const z = Math.min(2, Math.max(.25, Math.min((b.width - 120) / ew, (b.height - 160) / eh)));
      return { z, x: -(ox + ew / 2) * z, y: -(oy + eh / 2) * z - 20 };   // a little above centre, clear of the toolbar
    });
  };
  const fitAll = () => fitTo('.bd-group'), fitSel = () => sel && fitTo(sel === 'group' ? '.bd-group' : `[data-frame="${sel}"]`);
  const fitRef = useRef({}); fitRef.current = { fitAll, fitSel };

  const frameBody = f => f.url ? <div className="bd-fbody bd-web"><iframe src={f.url} title={f.name} loading="lazy" sandbox="allow-scripts allow-same-origin" /></div>
    : f.code ? <div className="bd-fbody bd-code"><pre>{f.code.split('\n').slice(0, 14).join('\n')}</pre></div>
    : f.note != null ? <div className="bd-fbody bd-note"><p>{f.note}</p></div>
    : f.id === 'desktop' || f.img
    ? <div className="bd-fbody" style={{ backgroundImage: f.img ? `url("${f.img}")` : p.thumb ? `url("${p.thumb}")` : 'none' }} />
    : f.id === 'data' ? <div className="bd-fbody"><div className="bd-mini"><aside>{[0, 1, 2, 3].map(i => <i key={i} />)}</aside><section>{[0, 1, 2, 3, 4, 5, 6].map(i => <i key={i} />)}</section></div></div>
    : <div className="bd-fbody bd-blank" />;

  return (
    <div className="page page-draft has-tabs is-board">
      <TabBar
        current={{ name: p.name, href: pathname + search, thumb: p.thumb, edited: `Edited ${p.edited}` }}
        actions={
          <div className="tb-actions">
            <GitHubPush name={p.name} />
            <button className="btn btn-outline"><Upload />Export</button>
            <SharePopover />
            <PublishPopover name={p.name} published={p.status === 'Published'} />
          </div>
        }
      />
      <EditorRail view="canvas" />

      <main className={`workspace bd${panel ? ' with-panel' : ''}`}>
        {panel && (
          <aside className="bd-panel" aria-label="Boards and layers">
            <header className="bd-phead">
              <b>Canvas</b>
              <button className="icon-btn" aria-label="Hide panel" data-tip="Hide panel" onClick={() => setPanel(false)}><PanelLeft /></button>
              <button className="icon-btn" aria-label="New board" data-tip="New board"><Plus /></button>
            </header>
            <div className="bd-sec">
              <span className="bd-k">Boards</span>
              {BOARDS.map(([id, name, n]) => (
                <button key={id} className="bd-row" aria-current={board === id ? 'true' : undefined} onClick={() => setBoard(id)}><LayoutGrid />{name}{n ? <em>{n}</em> : null}</button>
              ))}
            </div>
            <div className="bd-sec">
              <span className="bd-k">Layers</span>
              {board === 'canvas' ? (
                <ul className="bd-tree">
                  <li>
                    <button className={`bd-row${sel === 'group' ? ' sel' : ''}`} onClick={() => setSel('group')} aria-expanded={groupOpen}>
                      <ChevronRight className={`chev${groupOpen ? ' open' : ''}`} onClick={e => { e.stopPropagation(); setGroupOpen(o => !o); }} /><Group />Product screens
                    </button>
                    {groupOpen && <ul>{frames.map(({ id, name, Icon }) => <li key={id}><button className={`bd-row${sel === id ? ' sel' : ''}`} onClick={() => setSel(id)}><Icon />{name}</button></li>)}</ul>}
                  </li>
                </ul>
              ) : <p className="bd-k" style={{ margin: '4px 8px' }}>Nothing on this board yet. Add a frame to start.</p>}
            </div>
          </aside>
        )}

        <section className="canvas bd-canvas">
          <div className="canvas-bar">
            <div className="left">
              {!panel && <button className="icon-btn" aria-label="Show panel" data-tip="Boards and layers" onClick={() => setPanel(true)}><PanelLeft /></button>}
              <b>{BOARDS.find(b => b[0] === board)[1]}</b>
            </div>
            <div />
            <div className="right">
              <div className="bd-tools bd-bar-tools bd-create" role="toolbar" aria-label="Create">
                {TOOLS.map(([id, Icon, label, k]) => (
                  <button key={id} className={`bd-lbtn${tool === id ? ' on' : ''}`} aria-pressed={tool === id} data-tip={`${label} · ${k}`} onClick={() => setTool(t => (t === id ? 'select' : id))}><Icon />{label}</button>
                ))}
                <div className="bd-imp">
                  <button className={`bd-lbtn bd-add${menu || addKind ? ' on' : ''}`} aria-haspopup="menu" aria-expanded={menu || !!addKind} data-tip={menu || addKind ? undefined : 'Code, media, a web page, a note or a group'} onClick={() => (addKind ? setAddKind(null) : setMenu(m => !m))}><Download />Import</button>
                  {addKind && <AddPanel kind={addKind} onClose={() => setAddKind(null)} onAdd={f => { setAddKind(null); addFrame(f); }} onMedia={() => { setAddKind(null); fileRef.current?.click(); }} />}
                  {menu && (
                    <div className="bd-menu" role="menu" aria-label="Import">
                      <span className="bd-mk">Import</span>
                      {IMPORTS.map((it, i) => { if (!it) return <hr key={i} />; const [id, Icon, label, k] = it;
                        return <button key={id} role="menuitem" onClick={() => doImport(id)}><Icon />{label}{k && <kbd>{k}</kbd>}</button>; })}
                    </div>
                  )}
                </div>
                <input ref={fileRef} type="file" accept="image/*,video/*" hidden onChange={e => { const f = e.target.files?.[0]; if (f) addFrame({ name: f.name, Icon: ImageIcon, img: URL.createObjectURL(f) }); e.target.value = ''; }} />
              </div>
              <div className="bd-grp" role="group" aria-label="View">
                <button className={`icon-btn bd-tidy${tidying ? ' busy' : ''}`} aria-label="Tidy with Claude" aria-busy={tidying || undefined} data-tip={tidying ? 'Tidying…' : 'Tidy with Claude'} onClick={runTidy}><BrushCleaning /></button>
                {sel && <button className="icon-btn" aria-label="Zoom to fit selected" data-tip="Zoom to fit selected (⇧1)" onClick={fitSel}><Focus /></button>}
                <button className="icon-btn" aria-label="Zoom to fit all" data-tip="Zoom to fit all (⇧2)" onClick={fitAll}><LayoutDashboard /></button>
              </div>
            </div>
          </div>

          <div ref={boardRef} className={`bd-board${panning ? ' panning' : ''} tool-${tool}`}
            onPointerDown={e => {
              if (tool === 'frame' && board === 'canvas') { addFrame(); return; }
              if (tool === 'area') {   // start an ask box (world units, so it pans / zooms with the board)
                const w = e.currentTarget.querySelector('.bd-world')?.getBoundingClientRect(); if (!w) return;
                const x = (e.clientX - w.left) / view.z, y = (e.clientY - w.top) / view.z;
                drag.current = { area: true, x, y, wl: w.left, wt: w.top }; setArea({ x, y, w: 0, h: 0, live: true }); e.currentTarget.setPointerCapture(e.pointerId); return;
              }
              if (e.target !== e.currentTarget) return; setSel(null); setTarget(null); drag.current = { x: e.clientX - view.x, y: e.clientY - view.y }; setPanning(true); e.currentTarget.setPointerCapture(e.pointerId); }}
            onPointerMove={e => {
              const d = drag.current; if (!d) return;
              if (d.area) { const x = (e.clientX - d.wl) / view.z, y = (e.clientY - d.wt) / view.z; setArea({ x: Math.min(x, d.x), y: Math.min(y, d.y), w: Math.abs(x - d.x), h: Math.abs(y - d.y), live: true }); return; }
              setView(v => ({ ...v, x: e.clientX - d.x, y: e.clientY - d.y }));
            }}
            onPointerUp={() => {
              if (drag.current?.area) setArea(a => {
                if (!(a && a.w > 8 && a.h > 8)) return null;
                return { ...a, live: false };   // the composer opens under it
              });
              drag.current = null; setPanning(false);
            }}>
            {board === 'canvas' && frames.length > 0 && (
              <div className="bd-world" style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.z})` }}>
                <div className={`bd-group${sel === 'group' ? ' sel' : ''}`}>
                  <button className="bd-gtag" onClick={() => setSel('group')}><Group />Product screens<em>{frames.length}</em></button>
                  <div className={`bd-frames${tidy ? ' tidy' : ''}`}>
                    {frames.map(f => (
                      <div key={f.id} data-frame={f.id} className={`bd-frame${sel === f.id ? ' sel' : ''}`} onPointerDown={e => { if (tool === 'pick' || tool === 'edit') { e.stopPropagation(); setSel(f.id); setTarget(f.id); setAsk(''); return; } if (tool !== 'select') return; e.stopPropagation(); setSel(f.id); }}>
                        <div className="bd-flabel"><f.Icon />{f.name}</div>
                        {frameBody(f)}
                      </div>
                    ))}
                  </div>
                </div>
                {area && (
                  <div className={`bd-area${area.live ? ' live' : ''}`} style={{ left: area.x, top: area.y, width: area.w, height: area.h }}>
                  </div>
                )}
              </div>
            )}
            {board === 'canvas' && !frames.length && (
              <div className="bd-none">
                <EmptyState icon={Crop} title="Your board is empty"
                  text="Lay screens side by side to compare versions, keep references next to your work and ask Claude about any of it."
                  actions={[{ icon: Crop, label: 'Add frame', primary: true, onClick: () => addFrame() }, { icon: Download, label: 'Import', onClick: () => setMenu(true) }]}
                  ideas={[[Monitor, 'Bring in your Home page as a frame'], [Globe, 'Paste a site you like as a reference'], [ImagePlus, 'Drop images from your computer']]} />
              </div>
            )}
            {promptPos && (() => { const f = frames.find(x => x.id === target); const props = { style: promptPos, label: area ? 'Area' : 'Frame', where: area ? areaWhere() : f?.name, icon: area ? SquareDashed : f?.Icon || Crop, text: ask, setText: setAsk, onSend: sendAsk, field: askField };
              return <div className="bd-askwrap" onPointerDown={e => e.stopPropagation()}>{tool === 'edit' ? <InlinePrompt {...props}><FormatBar /></InlinePrompt> : <InlinePrompt stacked {...props} />}</div>; })()}
            {tool === 'frame' && <span className="bd-hint">Click the board to add a frame · Esc to cancel</span>}
            {tool === 'area' && !area && <span className="bd-hint">Drag over the board to ask Claude about it · <kbd>Esc</kbd> to finish</span>}
            {tool === 'pick' && !target && <span className="bd-hint">Click a frame to ask about it · <kbd>Esc</kbd> to finish</span>}
            {tool === 'edit' && !target && <span className="bd-hint">Click a frame to edit it · <kbd>Esc</kbd> to finish</span>}
          </div>
        </section>

        <ChatPanel tab="build this screen" placeholder="Describe a change to the page" label="Describe a change" />   {/* Select / Ask / Edit drive the board, like the Draft pages (canvas:mode) */}
      </main>

      <StatusBar draft published="this-footer-section.originkit.site" />
      <SettingsHost />
    </div>
  );
}
