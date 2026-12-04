// Shared editor pieces for /draft and /draft/new: left rail, canvas bar, chat panel.
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Layers, Images, Frame, Database, ChartNoAxesCombined, Settings, File, ChevronDown, Monitor, Tablet, Smartphone,
  PenLine, Play, Pause, RotateCw, Plus, Check, History, Paperclip, LayoutGrid, Mic, ArrowUp, SquareDashed, Eraser, AlignLeft, AlignCenter, AlignRight, Clock, Blend, MousePointer2, MessageSquareDashed, MessageSquarePlus, Type, Link2, Image, RectangleHorizontal,
  Grid2x2Plus,
  SquareDashedMousePointer, X,
  CodeXml, Eye, Crosshair,
  Ellipsis, ChevronRight,
  SquareArrowOutUpRight, Maximize2,
} from 'lucide-react';
import { emit, on } from '../../lib/bus.js';
import ModelPicker from '../ModelPicker/ModelPicker.jsx';
import CodeView from '../CodeView/CodeView.jsx';
import { AddPage } from '../Layers/Layers.jsx';
import { LOGOS } from '../../data/logos.js';

const ClaudeMark = () => <svg className="claude-mark" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d={LOGOS.claude} /></svg>;
import { withTheme } from '../../lib/theme.js';
import { isNewUser } from '../../data/projects.js';
import VersionHistory from '../VersionHistory/VersionHistory.jsx';
import VersionPreview from '../VersionPreview/VersionPreview.jsx';
import RestoreToast from '../VersionHistory/RestoreToast.jsx';
import './Editor.css';

// Optional: pagesOpen / onPages toggle a layers panel from the Pages button (shown "on" only while it's open); onAssets adds an Assets button that opens the assets window.
// view="analytics" | "data": that button shows as on, and Pages / Assets take you back to the editor for the same project.
export function EditorRail({ pagesOpen = false, onPages, onAssets, assetsOpen = false, view = 'editor' }) {
  const { search } = useLocation(), navigate = useNavigate();
  const proj = new URLSearchParams(search).get('p');
  const to = path => withTheme(proj ? `${path}?p=${encodeURIComponent(proj)}` : path);
  const analytics = view === 'analytics', data = view === 'data', board = view === 'canvas', away = analytics || data || board;
  if (away) {   // no layers / assets here: both take you back to the editor, Assets with its window open
    onPages = () => navigate(to('/draft'));
    onAssets = () => navigate(withTheme(proj ? `/draft?p=${encodeURIComponent(proj)}&assets` : '/draft?assets'));
  }
  return (
    <nav className="rail" aria-label="Editor tools">
      <Link to={withTheme(isNewUser() ? '/?new' : '/')} aria-label="Home"><img className="logo" src="/assets/logo.svg" alt="OriginKit" /></Link>
      <hr className="rail-sep" />
      <button className={`icon-btn${pagesOpen && !away ? ' on' : ''}`} data-tip={away ? 'Back to editor' : 'Layers'} data-tip-side="right" aria-label="Pages" aria-pressed={onPages ? pagesOpen : undefined} onClick={onPages}><Layers /></button>
      <Link to={to('/draft/canvas')} className={`icon-btn${board ? ' on' : ''}`} aria-label="Canvas" aria-current={board ? 'page' : undefined} data-tip="Canvas" data-tip-side="right"><Frame /></Link>
      {onAssets && <button className={`icon-btn${assetsOpen ? ' on' : ''}`} aria-expanded={assetsOpen} aria-label="Assets" data-tip="Assets" data-tip-side="right" aria-haspopup="dialog" onClick={e => onAssets(e.currentTarget)}><Images /></button>}
      <Link to={to('/draft/data')} className={`icon-btn${data ? ' on' : ''}`} aria-label="Data" aria-current={data ? 'page' : undefined} data-tip="Data" data-tip-side="right"><Database /></Link>
      <Link to={to('/draft/analytics')} className={`icon-btn${analytics ? ' on' : ''}`} aria-label="Analytics" aria-current={analytics ? 'page' : undefined} data-tip="Analytics" data-tip-side="right"><ChartNoAxesCombined /></Link>
      <hr className="rail-sep" />
      <button className="icon-btn" aria-label="Settings" data-tip="Settings" data-tip-side="right" onClick={() => emit('settings:open')}><Settings /></button>
    </nav>
  );
}

const DEVICES = [['Desktop', Monitor], ['Tablet', Tablet], ['Mobile', Smartphone]];

// Canvas mode toolbar: floats at the bottom centre of the canvas (Inflight-style). Select (V) · Ask (C) · Edit (T);
// the active mode is the white circle. Keys switch modes unless you're typing.
export const MODES = [['select', MousePointer2, 'Select', 'V'], ['ask', MessageSquareDashed, 'Ask', 'C'], ['edit', PenLine, 'Edit', 'T']];
// Keyboard: V / C / T switch canvas modes (same key again turns it off), unless you're typing.
function ModeKeys({ setMode }) {
  useEffect(() => {
    const key = e => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.target.closest?.('input, textarea, [contenteditable="true"]')) return;
      const m = MODES.find(x => x[3] === e.key.toUpperCase());
      if (m) setMode(cur => (cur === m[0] ? null : m[0]));
    };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}


const slug = p => (p === 'Home' ? '/' : '/' + p.toLowerCase().replace(/[^a-z0-9]+/g, '-'));

// Page picker (canvas bar, left): the open page; its menu lists the site's pages (address + check on the current one)
// and "Add page", which opens the Add page popover right under the address bar (no panel; Layers hears 'pages:added').
function PagePicker({ pages, onReload, site }) {   // canvas bar centre: an address field — page path ▾ (page menu) | reload
  const [list, setList] = useState(pages);
  const [page, setPage] = useState(pages[0]);
  const [open, setOpen] = useState(false);
  const [adding, setAdding] = useState(false);
  const box = useRef(null), btn = useRef(null), addr = useRef(null);
  useEffect(() => on('pages:added', name => { setList(l => (l.includes(name) ? l : [...l, name])); setPage(name); }), []);
  useEffect(() => {
    if (!open) return;
    box.current?.querySelector('[aria-checked="true"]')?.focus();
    const away = e => { if (!box.current?.contains(e.target) && !btn.current?.contains(e.target)) setOpen(false); };
    const esc = e => { if (e.key === 'Escape') { setOpen(false); btn.current?.focus(); } };
    addEventListener('pointerdown', away); addEventListener('keydown', esc);
    return () => { removeEventListener('pointerdown', away); removeEventListener('keydown', esc); };
  }, [open]);
  return (
    <div className="pp cb-addr" ref={addr}>
      <button ref={btn} className="pp-btn cb-addr-btn" data-page={page} aria-label={`Page: ${page}`} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(o => !o)}>
        <span className="cb-path">{slug(page)}</span><ChevronDown />
      </button>
      <span className="cb-sep" aria-hidden="true" />
      <button className="cb-reload" aria-label="Reload preview" data-tip="Reload preview" onClick={onReload}><RotateCw /></button>
      {open && (
        <div className="pp-menu" role="menu" ref={box} data-surface="overlay">
          {list.map(p => (
            <button key={p} role="menuitemradio" aria-checked={p === page} className="pp-item" onClick={() => { setPage(p); setOpen(false); }}>
              <span>{p}</span><em>{slug(p)}</em>{p === page ? <Check /> : <i />}
            </button>
          ))}
          <hr />
          <button role="menuitem" className="pp-item pp-add" onClick={() => { setOpen(false); setAdding(true); }}><Plus /><span>Add page</span></button>
        </div>
      )}
      {adding && <AddPage center anchor={addr.current} site={site} taken={list} onClose={() => setAdding(false)}
        onAdd={name => { setAdding(false); emit('pages:added', name); }} />}
    </div>
  );
}

// Where a point on the canvas sits: the page section under it (a named [data-section], or a section / header / footer /
// nav landmark inside the preview), else the open page's name from the page picker.
const cap = t => t.charAt(0).toUpperCase() + t.slice(1);
function sectionAt(x, y) {
  const el = document.elementsFromPoint(x, y).find(n => n.closest('.preview') && !n.closest('.ask-layer'));
  const sec = el?.closest('.preview [data-section], .preview section, .preview header, .preview footer, .preview nav');
  if (sec) return sec.dataset.section || sec.getAttribute('aria-label') || cap(sec.tagName.toLowerCase());
  return document.querySelector('.pp-btn')?.dataset.page || 'Page';
}

// The inline prompt that opens on the canvas (Ask: under a dragged area · Select: under the picked element).
// stacked (Ask): a two-row card — chip + field on top; attach on the left, comment · model · send on the right below.
export function InlinePrompt({ style, icon: Icon, thumb, label, where, text, setText, onSend, field, children, stacked = false }) {   // thumb: a tiny crop of the dragged area for the chip
  const ready = !!text.trim();
  if (stacked) return (
    <div className="ask-pop" style={style}>
      <form className="ask-prompt ask-card" onSubmit={onSend} data-surface="overlay">
        <div className="ac-top">
          <span className="ask-chip">{thumb ? <i className="ask-thumb" style={thumb} /> : <Icon />}{label}{where && <em> · {where}</em>}</span>
          <input ref={field} value={text} onChange={e => setText(e.target.value)} placeholder="What should change?" aria-label={`What should change in this ${label.toLowerCase()}?`} />
        </div>
        <div className="ac-row">
          <button type="button" className="ask-ico" aria-label="Attach" data-tip="Attach a file or image" data-tip-side="top"><Plus /></button>
          <span className="st-fill" />
          <button type="button" className="ask-ico" aria-label="Leave as a comment" data-tip="Leave as a comment" data-tip-side="top"><MessageSquarePlus /></button>
          <span className="ask-model"><ClaudeMark />Opus 5.5<ChevronDown /></span>
          <button type={ready ? 'submit' : 'button'} className="ask-send" aria-label={ready ? 'Send' : 'Voice'} data-tip={ready ? 'Send · Enter' : 'Dictate'} data-tip-side="top">{ready ? <ArrowUp /> : <Mic />}</button>
        </div>
      </form>
    </div>
  );
  return (
    <div className="ask-pop" style={style}>
      <form className="ask-prompt" onSubmit={onSend} data-surface="overlay">
        <button type="button" className="ask-ico" aria-label="Attach" data-tip="Attach a file or image" data-tip-side="top"><Plus /></button>
        <span className="ask-chip"><Icon />{label}{where && <em> · {where}</em>}</span>
        <input ref={field} value={text} onChange={e => setText(e.target.value)} placeholder="What should change?" aria-label={`What should change in this ${label.toLowerCase()}?`} />
        <span className="ask-model"><ClaudeMark />Opus 5.5<ChevronDown /></span>
        <button type={ready ? 'submit' : 'button'} className="ask-send" aria-label={ready ? 'Send' : 'Voice'} data-tip={ready ? 'Send · Enter' : 'Dictate'} data-tip-side="top">{ready ? <ArrowUp /> : <Mic />}</button>
      </form>
      {children}
    </div>
  );
}

// Quick format tools under the Select prompt. ponytail: visual states only; the edits go through the agent later.
export function FormatBar() {
  const [align, setAlign] = useState('left');
  const [size, setSize] = useState(null);
  return (
    <div className="sel-tools" role="toolbar" aria-label="Format">
      <button className="st-btn" aria-label="Clear style" data-tip="Clear style" data-tip-side="top"><Eraser /></button>
      <span className="st-sep" />
      <button className={`st-btn st-a sm${size === 'sm' ? ' on' : ''}`} aria-label="Smaller text" data-tip="Smaller text" data-tip-side="top" onClick={() => setSize(s => (s === 'sm' ? null : 'sm'))}>A</button>
      <button className={`st-btn st-a lg${size === 'lg' ? ' on' : ''}`} aria-label="Bigger text" data-tip="Bigger text" data-tip-side="top" onClick={() => setSize(s => (s === 'lg' ? null : 'lg'))}>A</button>
      <span className="st-sep" />
      <button className="st-btn st-wide" aria-label="Weight" data-tip="Font weight" data-tip-side="top">Regular<ChevronDown /></button>
      <span className="st-sep" />
      {[['left', AlignLeft], ['center', AlignCenter], ['right', AlignRight]].map(([id, I]) => (
        <button key={id} className={`st-btn${align === id ? ' on' : ''}`} aria-pressed={align === id} aria-label={`Align ${id}`} data-tip={`Align ${id}`} data-tip-side="top" onClick={() => setAlign(id)}><I /></button>
      ))}
      <span className="st-sep" />
      <button className="st-btn st-wide" aria-label="Colour" data-tip="Text colour" data-tip-side="top"><span className="st-dot" /><ChevronDown /></button>
      <span className="st-fill" />
      <button className="st-btn st-wide" aria-label="Motion" data-tip="Add motion" data-tip-side="top"><Clock />Motion</button>
      <button className="st-btn st-wide" aria-label="Design" data-tip="Design options" data-tip-side="top"><Blend />Design</button>
    </div>
  );
}

// Select / Edit on the canvas: hover outlines the element under the pointer in the preview; click selects it.
// Edit also opens the prompt (chip names what it is) with the format tools, and edges the canvas in the select colour.
// Esc clears the selection. A preview that's one image selects as "Page".
const KIND = el => (el.closest('a') ? 'Link' : el.closest('svg') || el.tagName === 'IMG' ? 'Image' : el.closest('button') ? 'Button'
  : /^(P|H[1-6]|SPAN|B|STRONG|EM|LI|LABEL)$/.test(el.tagName) ? 'Text' : 'Frame');
const KIND_ICON = { Link: Link2, Image, Text: Type, Button: RectangleHorizontal, Frame, Page: File };
function SelectLayer({ edit = false }) {
  const [hover, setHover] = useState(null);   // {x,y,w,h}
  const [sel, setSel] = useState(null);       // {x,y,w,h,kind}
  const [text, setText] = useState('');
  const layer = useRef(null), field = useRef(null);
  useEffect(() => {
    const esc = e => { if (e.key === 'Escape' && sel) { setSel(null); setText(''); } };
    addEventListener('keydown', esc); return () => removeEventListener('keydown', esc);
  }, [sel]);
  useEffect(() => { setSel(null); setText(''); }, [edit]);   // switching Select ↔ Edit starts fresh
  // the element under the pointer inside the preview (the layer sits on top, so look underneath it)
  const pick = e => {
    const stack = document.elementsFromPoint(e.clientX, e.clientY).filter(n => n.closest('.preview') && !n.closest('.ask-layer'));
    const el = stack.find(n => !n.classList.contains('preview') && !n.classList.contains('empty')) || stack.find(n => n.classList.contains('preview'));
    if (!el) return null;
    const target = el.closest('svg') || el, r = target.getBoundingClientRect(), L = layer.current.getBoundingClientRect();
    return { x: r.left - L.left, y: r.top - L.top, w: r.width, h: r.height, kind: el.classList.contains('preview') ? 'Page' : KIND(el) };
  };
  const move = e => { if (!e.target.closest('.ask-pop')) setHover(pick(e)); };
  const click = e => { if (e.target.closest('.ask-pop')) return; const p = pick(e); setSel(p && { ...p, where: sectionAt(e.clientX, e.clientY) }); setText(''); };
  const send = e => { e.preventDefault(); if (!text.trim()) return; emit('chat:ask', { kind: sel.kind, where: sel.kind === 'Page' ? null : sel.where, text: text.trim() }); setSel(null); setText(''); };
  useEffect(() => { if (sel) field.current?.focus(); }, [sel]);
  // the prompt sits under what you clicked (above it when there's no room), inside the canvas
  let pos = null;
  if (sel && layer.current) {
    const W = layer.current.clientWidth, H = layer.current.clientHeight, PW = Math.min(edit ? 600 : 560, W - 24), PH = edit ? 110 : 104;
    const below = sel.y + sel.h + 10, top = below + PH > H ? Math.max(12, Math.min(sel.y - PH - 10, H - PH - 12)) : below;
    pos = { top, left: Math.max(12, Math.min(sel.x, W - PW - 12)), width: PW };
  }
  return (
    <div className={`ask-layer sel-layer${edit ? ' is-edit' : ''}`} ref={layer} onPointerMove={move} onPointerLeave={() => setHover(null)} onClick={click}>
      {hover && (!sel || hover.x !== sel.x || hover.y !== sel.y) && <div className="sel-hover" style={{ left: hover.x, top: hover.y, width: hover.w, height: hover.h }} />}
      {sel && <div className="sel-box" style={{ left: sel.x, top: sel.y, width: sel.w, height: sel.h }} />}
      {pos && (edit
        ? <InlinePrompt style={pos} icon={KIND_ICON[sel.kind]} label={sel.kind} where={sel.kind === 'Page' ? null : sel.where} text={text} setText={setText} onSend={send} field={field}><FormatBar /></InlinePrompt>
        : <InlinePrompt stacked style={pos} icon={KIND_ICON[sel.kind]} label={sel.kind} where={sel.kind === 'Page' ? null : sel.where} text={text} setText={setText} onSend={send} field={field} />)}
    </div>
  );
}

// Ask mode on the canvas: drag a box over an area, then an inline prompt opens under it ("Area · What should change?").
// Enter sends (clears), Esc clears the box, Esc again leaves Ask. ponytail: sending only clears for now; the agent wires in later.
function AskLayer({ onExit }) {
  const [box, setBox] = useState(null);      // {x, y, w, h} in layer px
  const [done, setDone] = useState(false);   // drag finished → prompt shows
  const [text, setText] = useState('');
  const layer = useRef(null), start = useRef(null), field = useRef(null);
  useEffect(() => {
    const esc = e => { if (e.key !== 'Escape') return; if (box) { setBox(null); setDone(false); setText(''); } else onExit(); };
    addEventListener('keydown', esc); return () => removeEventListener('keydown', esc);
  }, [box, onExit]);
  useEffect(() => { if (done) field.current?.focus(); }, [done]);
  const pt = e => { const r = layer.current.getBoundingClientRect(); return [Math.max(0, Math.min(e.clientX - r.left, r.width)), Math.max(0, Math.min(e.clientY - r.top, r.height))]; };
  const down = e => {
    if (e.button !== 0 || e.target.closest('.ask-pop')) return;
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch {} start.current = pt(e); setDone(false); setText(''); setBox({ x: start.current[0], y: start.current[1], w: 0, h: 0 });
  };
  const move = e => { if (!start.current) return; const [x, y] = pt(e), [sx, sy] = start.current; setBox({ x: Math.min(x, sx), y: Math.min(y, sy), w: Math.abs(x - sx), h: Math.abs(y - sy) }); };
  const [where, setWhere] = useState(null);
  const up = () => {
    if (!start.current) return; start.current = null;
    setBox(b => {
      if (!(b && b.w > 8 && b.h > 8)) return null;
      const L = layer.current.getBoundingClientRect(); setWhere(sectionAt(L.left + b.x + b.w / 2, L.top + b.y + b.h / 2));
      return b;
    });
    setDone(true);
  };
  const send = e => { e.preventDefault(); if (!text.trim()) return; emit('chat:ask', { kind: 'Area', where, text: text.trim() }); setBox(null); setDone(false); setText(''); };
  // the chip's thumbnail: the preview's image, scaled and offset so the 18px square shows just the dragged area
  let thumb = null;
  if (box && done && layer.current) {
    const prev = layer.current.closest('.canvas')?.querySelector('.preview'), img = prev && getComputedStyle(prev).backgroundImage;
    if (img && img !== 'none') {
      const P = prev.getBoundingClientRect(), L = layer.current.getBoundingClientRect(), k = 18 / Math.max(box.w, box.h);
      thumb = { backgroundImage: img, backgroundSize: `${P.width * k}px ${P.height * k}px`, backgroundPosition: `${-(box.x + L.left - P.left) * k}px ${-(box.y + L.top - P.top) * k}px` };
    }
  }
  // prompt sits under the box (or above it when there's no room), kept inside the canvas
  let pos = null;
  if (box && done && layer.current) {
    const W = layer.current.clientWidth, H = layer.current.clientHeight, PW = Math.min(560, W - 24);
    const below = box.y + box.h + 12, top = below + 104 > H ? Math.max(12, box.y - 112) : below;
    pos = { top, left: Math.max(12, Math.min(box.x, W - PW - 12)), width: PW };
  }
  return (
    <div className="ask-layer" ref={layer} onPointerDown={down} onPointerMove={move} onPointerUp={up}>
      {box && <div className={`ask-box${done ? ' set' : ''}`} style={{ left: box.x, top: box.y, width: box.w, height: box.h }} />}
      {pos && (
        <InlinePrompt stacked style={pos} icon={SquareDashed} thumb={thumb} label="Area" where={where} text={text} setText={setText} onSend={send} field={field} />
      )}
      {!done && <div className="ask-hint">Drag over an area to ask Claude about it · <kbd>Esc</kbd> to finish</div>}
    </div>
  );
}

// Device: one button; each click steps Desktop → Tablet → Mobile → Desktop, and the icon shows the current one.
function DeviceMenu({ device, setDevice }) {
  const i = DEVICES.findIndex(d => d[0] === device), Icon = DEVICES[i][1], next = DEVICES[(i + 1) % DEVICES.length][0];
  return (
    <button className="icon-btn cb-dev" aria-label={`Viewport: ${device}. Switch to ${next}`} data-tip={`${device} · click for ${next}`}
      onClick={() => setDevice(next)}><Icon key={device} className="cb-dev-swap" /></button>
  );
}

// Canvas bar "⋯": play / pause the page's animations, and version history (a second view inside the same menu).
// ponytail: sample versions; Restore is visual only until versions are saved for real.
const VHQ = new URLSearchParams(location.search);   // ?vh opens Version history; ?vp opens the version preview window (&vp-mode=changes)
function MoreMenu({ paused, onPause, code, onCode }) {   // ⋯ : View code / Back to preview · Pause animations · Version history (beside the menu)
  const [open, setOpen] = useState(VHQ.has('vh')), [view, setView] = useState(VHQ.has('vh') ? 'versions' : 'menu');
  const [preview, setPreview] = useState(VHQ.has('vp') ? { id: 2, mode: VHQ.get('vp-mode') === 'changes' ? 'changes' : 'view' } : null);   // the version preview window
  const wrap = useRef(null);
  useEffect(() => {
    if (!open) { setView('menu'); return; }
    const away = e => { if (!wrap.current?.contains(e.target)) setOpen(false); };
    const esc = e => e.key === 'Escape' && setOpen(false);
    addEventListener('pointerdown', away); addEventListener('keydown', esc);
    return () => { removeEventListener('pointerdown', away); removeEventListener('keydown', esc); };
  }, [open]);
  return (
    <div className="pp cb-more" ref={wrap}>
      <button className={`icon-btn${open ? ' on' : ''}`} aria-label="More" aria-haspopup="menu" aria-expanded={open} data-tip={open ? undefined : 'More'} onClick={() => setOpen(v => !v)}><Ellipsis /></button>
      {open && (
        <div className="pp-menu cb-more-menu" role="menu" data-surface="overlay">
          <button role="menuitemcheckbox" aria-checked={code} className="pp-item" onClick={() => { onCode(!code); setOpen(false); }}>
            {code ? <Eye /> : <CodeXml />}<span>{code ? 'Back to preview' : 'View code'}</span>{code ? <em className="cb-badge">Code</em> : <i />}
          </button>
          <button role="menuitemcheckbox" aria-checked={paused} className="pp-item" onClick={e => { onPause(!paused, e.currentTarget); setOpen(false); }}>
            {paused ? <Play /> : <Pause />}<span>{paused ? 'Play animations' : 'Pause animations'}</span>{paused ? <em className="cb-badge">Paused</em> : <i />}
          </button>
          <button role="menuitem" aria-expanded={view === 'versions'} className={`pp-item${view === 'versions' ? ' on' : ''}`} onClick={() => setView(v => (v === 'versions' ? 'menu' : 'versions'))} onPointerEnter={() => setView('versions')}><History /><span>Version history</span><ChevronRight className="cb-go" /></button>
        </div>
      )}
      {open && view === 'versions' && (   // beside the menu, as its sub-menu
        <div className="cb-vh"><VersionHistory state={VHQ.get('vh') === 'loading' || VHQ.get('vh') === 'empty' ? VHQ.get('vh') : 'list'} onBack={() => setView('menu')}
          onPreview={v => { setOpen(false); setPreview({ id: v.id, mode: 'view' }); }} onChanges={v => { setOpen(false); setPreview({ id: v.id, mode: 'changes' }); }} onRestored={() => setOpen(false)} /></div>
      )}
      <RestoreToast />
      {preview && <VersionPreview start={preview.id} mode={preview.mode} onClose={() => setPreview(null)} />}
    </div>
  );
}

export function CanvasBar({ pages = ['Home'], site = 'your-site.originkit.site' }) {
  const [mode, setMode] = useState(() => { const m = new URLSearchParams(location.search).get('mode'); return MODES.some(x => x[0] === m) ? m : null; });   // null = default: no mode on, the preview behaves like the live page. ?mode=select|ask|edit opens in one (canvas review)
  useEffect(() => on('canvas:mode', m => setMode(m)), []);   // e.g. the chat's + → Select from canvas, or its mode picker
  useEffect(() => { canvasMode = mode; emit('canvas:mode-now', mode); }, [mode]);   // keeps the chat's mode picker in step
  const [paused, setPaused] = useState(false);
  const [device, setDevice] = useState('Desktop');
  const [code, setCode] = useState(() => new URLSearchParams(location.search).has('code'));   // ?code opens the Code view (canvas review)
  return (
    <div className="canvas-bar">
      <div className="left" />
      {/* centre: device · address (page ▾ | reload) · open in new tab — like a browser bar */}
      <div className="cb-center">
        <DeviceMenu device={device} setDevice={setDevice} />
        <PagePicker pages={pages} site={site} onReload={e => { const c = e.currentTarget.closest('.canvas')?.querySelector('.preview'); c?.animate?.([{ opacity: .4 }, { opacity: 1 }], { duration: 300 }); }} />
        {/* open the live site · full screen: one joined pair apart from the address, with distinct icons */}
        <div className="cb-pair" role="group" aria-label="Preview">
          <button className="icon-btn" aria-label="Open live site in a new tab" data-tip="Open live site  ⌘↵"><SquareArrowOutUpRight /></button>
          <span className="cb-pair-sep" aria-hidden="true" />
          <button className="icon-btn" aria-label="Full screen preview" data-tip="Full screen  F"><Maximize2 /></button>
        </div>
      </div>
      {mode === 'ask' && <AskLayer onExit={() => setMode(null)} />}
      {(mode === 'select' || mode === 'edit') && <SelectLayer edit={mode === 'edit'} />}
      <ModeKeys setMode={setMode} />   {/* the floating mode toolbar is gone (the chat's mode picker covers it); V / C / T still switch modes */}
      {code && <CodeView onClose={() => setCode(false)} />}
      <div className="right">
        <MoreMenu code={code} onCode={setCode} paused={paused} onPause={(v, el) => { setPaused(v); el.closest('.canvas')?.classList.toggle('anim-paused', v); }} />
      </div>
    </div>
  );
}

// children = thread contents; blank = the empty-thread state
// Chat composer "+": a small menu above it — Add files (picker; chosen files show as chips) and Select from canvas (turns on Select mode).
function AddMenu({ onFiles }) {
  const [open, setOpen] = useState(false);
  const wrap = useRef(null), input = useRef(null);
  useEffect(() => {
    if (!open) return;
    const away = e => { if (!wrap.current?.contains(e.target)) setOpen(false); };
    const esc = e => e.key === 'Escape' && setOpen(false);
    addEventListener('pointerdown', away); addEventListener('keydown', esc);
    return () => { removeEventListener('pointerdown', away); removeEventListener('keydown', esc); };
  }, [open]);
  return (
    <div className="cm-add" ref={wrap}>
      <button className={`icon-btn${open ? ' on' : ''}`} aria-label="Add" aria-haspopup="menu" aria-expanded={open} data-tip={open ? undefined : 'Add'} data-tip-side="top" onClick={() => setOpen(v => !v)}><Plus /></button>
      {open && (
        <div className="cm-menu" role="menu" data-surface="overlay">
          <button role="menuitem" onClick={() => { input.current.click(); setOpen(false); }}><Paperclip />Add files</button>
          <button role="menuitem" onClick={() => { emit('canvas:mode', 'select'); setOpen(false); }}><SquareDashedMousePointer />Select from canvas</button>
        </div>
      )}
      <input ref={input} type="file" multiple hidden onChange={e => { onFiles([...e.target.files].map(f => f.name)); e.target.value = ''; }} />
    </div>
  );
}

// Chat composer mode picker: the canvas modes (Select V · Ask C · Edit T) from the chat; mirrors the canvas toolbar both ways.
let canvasMode = null;   // last mode the canvas reported (the chat picker may mount after the canvas announced it)
function ModeMenu({ only }) {   // only: mode ids to offer; with a single one the button just toggles it (no menu)
  const [mode, setMode] = useState(() => canvasMode), [open, setOpen] = useState(false);
  const wrap = useRef(null);
  useEffect(() => { setMode(canvasMode); return on('canvas:mode-now', setMode); }, []);
  useEffect(() => {
    if (!open) return;
    const away = e => { if (!wrap.current?.contains(e.target)) setOpen(false); };
    const esc = e => e.key === 'Escape' && setOpen(false);
    addEventListener('pointerdown', away); addEventListener('keydown', esc);
    return () => { removeEventListener('pointerdown', away); removeEventListener('keydown', esc); };
  }, [open]);
  const list = only ? MODES.filter(m => only.includes(m[0])) : MODES, single = list.length === 1 ? list[0] : null;
  const cur = list.find(m => m[0] === mode), Icon = cur ? cur[1] : single ? single[1] : MousePointer2;
  return (
    <div className="cm-add cm-mode" ref={wrap}>
      {/* off: the pointer arrow opens the modes · on: a pill with the mode's icon and × (× turns it off, back to the arrow) */}
      {cur ? (
        <span className="cm-mode-pill" data-tip={`${cur[2]} mode · ${cur[3]}`} data-tip-side="top">
          <Icon aria-hidden="true" /><span className="sr-only">{cur[2]} mode on</span>
          <button aria-label={`Turn off ${cur[2]} mode`} onClick={() => emit('canvas:mode', null)}><X /></button>
        </span>
      ) : (
        <button className={`cm-mode-btn${open ? ' on' : ''}`} aria-haspopup={single ? undefined : 'menu'} aria-expanded={single ? undefined : open}
          aria-label={single ? `${single[2]} mode` : 'Canvas mode'} data-tip={open ? undefined : single ? `${single[2]} · ${single[3]}` : 'Canvas mode'} data-tip-side="top"
          onClick={() => (single ? emit('canvas:mode', single[0]) : setOpen(v => !v))}>
          <Icon />
        </button>
      )}
      {open && (
        <div className="cm-menu" role="menu" data-surface="overlay">
          {list.map(([id, MIcon, label, k]) => (
            <button key={id} role="menuitemradio" aria-checked={mode === id} className={mode === id ? 'on' : undefined}
              onClick={() => { emit('canvas:mode', mode === id ? null : id); setOpen(false); }}>
              <MIcon />{label}<kbd>{k}</kbd>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function ChatPanel({ tab, blank, children, placeholder, label, defaultValue, autoFocus, modes = true }) {   // modes: true = Select / Ask / Edit · ['ask'] = just those · false = none
  const [files, setFiles] = useState([]);   // ponytail: names only; uploading comes with the agent connection
  const [asks, setAsks] = useState([]);   // messages sent from the canvas (Select / Ask / Edit prompts) — ponytail: the agent's reply wires in later
  useEffect(() => on('chat:ask', a => setAsks(l => [...l, a])), []);
  // Same composer as the home prompt: 52px writing area that grows (→ ~8 lines), empty = round Voice, typing = Voice + round Send.
  // Uncontrolled on purpose: chat suggestions (Analytics) write into the box directly, then focus it.
  const [typing, setTyping] = useState(!!defaultValue?.trim());
  const sync = e => {
    const t = e.currentTarget; setTyping(!!t.value.trim());
    t.style.height = 'auto'; t.style.height = `${Math.min(Math.max(t.scrollHeight, 52), 196)}px`;
  };
  return (
    <aside className="chat" aria-label="Chat">
      <div className="chat-bar">
        <button className="chat-tab">{tab}</button>
        <button className="icon-btn" aria-label="New chat"><Plus /></button>
        <span className="spacer"></span>
        <button className="icon-btn" aria-label="Chat history"><History /></button>
      </div>

      <div className={blank && !asks.length ? 'thread blank' : 'thread'}>
        {children}
        {asks.map((a, i) => (   // what you asked from the canvas: the element (or area) as a chip, then your message
          <div className="ask-sent" key={i}>
            <span className="ask-ref"><Crosshair />{a.where && a.kind !== 'Area' ? a.where : a.kind}{a.where && a.kind === 'Area' ? ` · ${a.where}` : ''}</span>
            <div className="bubble">{a.text}</div>
          </div>
        ))}
      </div>

      <div className="composer">
        {files.length > 0 && (
          <div className="cm-files">{files.map((n, i) => (
            <span className="cm-file" key={n + i}><Paperclip />{n}<button aria-label={`Remove ${n}`} onClick={() => setFiles(f => f.filter((_, j) => j !== i))}><X /></button></span>
          ))}</div>
        )}
        <textarea placeholder={placeholder} aria-label={label} defaultValue={defaultValue} autoFocus={autoFocus} rows={1} onInput={sync} onFocus={sync}></textarea>
        <div className="row">
          <AddMenu onFiles={names => setFiles(f => [...f, ...names])} />
          <button className="icon-btn" aria-label="Add a component" data-tip="Add a component" data-tip-side="top"><Grid2x2Plus /></button>
          {modes && <ModeMenu only={Array.isArray(modes) ? modes : undefined} />}
          <span className="spacer"></span>
          <ModelPicker />   {/* the same picker as the home prompt: real Claude / OpenAI marks, opens upward here */}
          {/* ponytail: Send and Voice are visual only until the agent connection exists */}
          {typing ? <>
            <button className="icon-btn" aria-label="Voice" data-tip="Voice" data-tip-side="top"><Mic /></button>
            <button className="send" aria-label="Send"><ArrowUp /></button>
          </> : <button className="send" aria-label="Voice"><Mic /></button>}
        </div>
      </div>
    </aside>
  );
}

