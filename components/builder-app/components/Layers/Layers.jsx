// Layers panel (Figma / Framer style). Opens from the rail's Pages button.
//   Layers tab: the site's pages, then the open page's layer tree (type icons, indent guides, hover eye / lock).
//   Images live in the Assets window (rail → Assets), not here.
// ponytail: sample tree; the real one comes from the project's page structure.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { on, emit } from '../../lib/bus.js';
import './Layers.css';
import {
  Plus, PanelLeft, ChevronRight, File, Hash, Rows3, Type, Image as ImageIcon, Component, Link2, Eye, EyeOff, Lock, LockOpen, Check,
} from 'lucide-react';

const PAGES = ['Home', 'Work', 'About', 'Contact'];
const ICONS = { frame: Hash, stack: Rows3, text: Type, image: ImageIcon, component: Component, link: Link2 };
const TREE = [
  { id: 'work', name: 'Work Section', type: 'frame', children: [
    { id: 'head', name: 'Header', type: 'stack', children: [
      { id: 'kicker', name: 'Selected work [03]', type: 'text' },
      { id: 'title', name: 'From blue dusk to golden hour.', type: 'text' },
      { id: 'all', name: 'All projects', type: 'link' },
    ] },
    { id: 'land', name: 'Landscape', type: 'image' },
    { id: 'card', name: 'Card', type: 'frame', children: [{ id: 'cardimg', name: 'Card image', type: 'image' }] },
    { id: 'noct', name: 'Nocturne', type: 'text' },
    { id: 'desc', name: 'Description', type: 'text' },
    { id: 'prog', name: 'Progress', type: 'component' },
  ] },
  { id: 'after', name: 'After', type: 'frame', children: [
    { id: 'after-h', name: 'Heading', type: 'text' }, { id: 'after-g', name: 'Gallery', type: 'stack', children: [] },
  ] },
  { id: 'footer', name: 'Footer', type: 'component' },
];
const SUGGEST = ['About', 'Pricing', 'Contact', 'Blog', 'FAQ'];
const slugify = t => t.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

// blank: a new draft — one Home page, no sections yet.
export default function Layers({ site = 'your-site.originkit.site', addOpen = false, blank = false, shown = true, onClose }) {   // onClose: the header's minimise button hides the panel   // shown: the panel stays mounted; false = slid shut
  const [pages, setPages] = useState(blank ? ['Home'] : PAGES);
  const [page, setPage] = useState('Home');
  const [adding, setAdding] = useState(addOpen ? 'auto' : null);   // the + button the Add page popover opens beside
  const [open, setOpen] = useState({ work: true, head: true, card: false, after: false });
  const [sel, setSel] = useState('work');
  const [hidden, setHidden] = useState({});
  const [locked, setLocked] = useState({});
  useEffect(() => on('pages:added', name => { setPages(l => (l.includes(name) ? l : [...l, name])); setPage(name); }), []);   // a page added from the address bar shows up here too
  const openAdd = e => { const b = e.currentTarget; setAdding(a => (a ? null : b)); };   // either + opens Add a page under itself
  const flip = (set, id) => set(s => ({ ...s, [id]: !s[id] }));

  const rows = (nodes, depth = 0, dim = false) => nodes.map(n => {
    const Icon = ICONS[n.type], kids = n.children?.length, isOpen = !!open[n.id], off = dim || hidden[n.id];
    return (
      <li key={n.id} role="treeitem" aria-expanded={kids ? isOpen : undefined} aria-selected={sel === n.id}>
        <div className={`ly-row t-${n.type}${sel === n.id ? ' sel' : ''}${off ? ' off' : ''}`} style={{ '--depth': depth }} onClick={() => setSel(n.id)}>
          {Array.from({ length: depth }, (_, i) => <span key={i} className="ly-guide" style={{ '--i': i }} />)}
          <button className={`ly-caret${kids ? '' : ' none'}`} aria-label={isOpen ? 'Collapse' : 'Expand'} tabIndex={kids ? 0 : -1}
            onClick={e => { e.stopPropagation(); if (kids) flip(setOpen, n.id); }}><ChevronRight className={isOpen ? 'open' : ''} /></button>
          <Icon className="ly-icon" />
          <span className="ly-name">{n.name}</span>
          <span className="ly-acts">
            <button className={locked[n.id] ? 'on' : ''} aria-label={locked[n.id] ? 'Unlock' : 'Lock'} onClick={e => { e.stopPropagation(); flip(setLocked, n.id); }}>{locked[n.id] ? <Lock /> : <LockOpen />}</button>
            <button className={hidden[n.id] ? 'on' : ''} aria-label={hidden[n.id] ? 'Show' : 'Hide'} onClick={e => { e.stopPropagation(); flip(setHidden, n.id); }}>{hidden[n.id] ? <EyeOff /> : <Eye />}</button>
          </span>
        </div>
        {kids && isOpen ? <ul role="group">{rows(n.children, depth + 1, off)}</ul> : null}
      </li>
    );
  });

  return (
    <aside className="layers-panel" aria-label="Layers" inert={!shown} aria-hidden={!shown || undefined}>   {/* not "outline": that is a Tailwind utility (draws a ring) */}
      <header className="ol-head">
        <b className="ol-title">Layers</b>
        {onClose && <button className="icon-btn" aria-label="Hide layers" data-tip="Hide layers" onClick={onClose}><PanelLeft /></button>}
      </header>

      <div className="ol-body">
        <div className="ly-sec"><span>Pages</span><button className="icon-btn" aria-label="Add page" aria-expanded={!!adding} onClick={openAdd}><Plus /></button></div>
        <ul className="ly-pages" role="listbox" aria-label="Pages">
          {pages.map(p => (
            <li key={p}><button role="option" aria-selected={page === p} className={`ly-page${page === p ? ' sel' : ''}`} onClick={() => setPage(p)}><File />{p}</button></li>
          ))}
        </ul>
        <div className="ly-sec"><span>{page}</span></div>
        {page === 'Home' && !blank
          ? <ul className="ly-tree" role="tree" aria-label="Home layers">{rows(TREE)}</ul>
          : <p className="ly-empty">{page} has no sections yet.{blank ? ' Describe one in chat to start.' : ''}</p>}
      </div>
      {adding && shown && <AddPage anchor={adding} site={site} taken={pages} onClose={() => setAdding(null)}
        onAdd={name => { setPages(l => [...l, name]); setPage(name); setAdding(null); emit('pages:added', name); }} />}
    </aside>
  );
}

// "Add a page" popover, opened from the Layers header +. Sits just under the button.
// center: open centred under the anchor (the canvas address bar) instead of under a + button.
export function AddPage({ anchor, site, taken, onAdd, onClose, center = false }) {
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState(null);   // null = follow the title
  const [editing, setEditing] = useState(false);   // footer becomes a field for the page part
  const [pos, setPos] = useState(null);
  const box = useRef(null), field = useRef(null);
  const close = useRef(onClose); close.current = onClose;
  const btn = () => (anchor instanceof Element ? anchor : document.querySelector('.ly-sec .icon-btn'));   // 'auto' = opened for review

  useLayoutEffect(() => {   // placed under its anchor (Layers +, or centred under the address bar), relative to its offset parent
    const r = btn().getBoundingClientRect(), o = box.current.offsetParent, p = o.getBoundingClientRect();
    const left = center ? r.left + r.width / 2 - box.current.offsetWidth / 2 : r.left - 10;
    setPos({ top: r.bottom - p.top - o.clientTop + 6, left: left - p.left - o.clientLeft });
  }, [anchor]);   // eslint-disable-line react-hooks/exhaustive-deps
  const placed = !!pos;
  useEffect(() => { if (placed) field.current?.focus(); }, [placed]);   // focus once it's visible (hidden while it measures)
  useEffect(() => {
    const esc = e => { if (e.key === 'Escape') close.current(); };
    const away = e => { if (!box.current?.contains(e.target) && !btn()?.contains(e.target)) close.current(); };
    addEventListener('keydown', esc); addEventListener('pointerdown', away);
    return () => { removeEventListener('keydown', esc); removeEventListener('pointerdown', away); btn()?.focus(); };
  }, [anchor]);   // eslint-disable-line react-hooks/exhaustive-deps

  const name = title.trim(), path = slug ?? slugify(name);
  const dupe = taken.some(t => t.toLowerCase() === name.toLowerCase());
  const ok = name && path && !dupe;
  const done = () => { setEditing(false); setSlug(s => (s ? s.replace(/-+$/, '') || null : null)); };   // empty = follow the title again
  const submit = e => { e.preventDefault(); if (ok) onAdd(name); };
  const free = SUGGEST.filter(s => !taken.includes(s));
  const err = dupe && <p className="ap-err">There’s already a page called {name}.</p>;
  const shell = (cls, label, kids) => (
    <form className={`ap${cls}${center ? ' from-center' : ''}`} ref={box} style={pos || { visibility: 'hidden' }} role="dialog" aria-label={label} data-surface="overlay" onSubmit={submit}>{kids}</form>
  );

  return shell('', 'Add a page', <>
    <div className="ap-hdr"><span>New page</span></div>
    <input ref={field} className="ap-input" placeholder="Page title" aria-label="Page title" value={title} onChange={e => setTitle(e.target.value)} />
    {free.length > 0 && (
      <ul className="ap-list" role="listbox" aria-label="Suggested pages">
        {free.map(s => {
          const on = name.toLowerCase() === s.toLowerCase();
          return (
            <li key={s} role="option" aria-selected={on} className={`ap-row${on ? ' sel' : ''}`} onClick={() => { setTitle(s); setSlug(null); field.current.focus(); }}>
              <File /><span>{s}</span><span className="ap-row-path">/{slugify(s)}</span><span className="ap-radio" />
            </li>
          );
        })}
      </ul>
    )}
    {err}
    <div className="ap-foot">
      {editing ? (
        <label className="ap-addr editing" title={`${site}/${path}`}>
          <span className="ap-addr-pre">/</span>
          <input className="ap-slug-in" autoFocus aria-label={`Page address on ${site}`} placeholder={slugify(name) || 'page'} value={slug ?? ''}
            onChange={e => setSlug(slugify(e.target.value) + (e.target.value.endsWith('-') ? '-' : ''))}
            onBlur={done} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); done(); } }} />
          <button type="button" className="ap-done" aria-label="Done" onMouseDown={e => e.preventDefault()} onClick={done}><Check /></button>
        </label>
      ) : (
        <div className="ap-addr" title={`${site}/${path}`}>
          <span className="ap-addr-v">{site}/</span>
          <span className={`ap-addr-v ap-slug${path ? '' : ' empty'}`}>{path || 'page'}</span>
          <button type="button" className="ap-edit" onClick={() => { setSlug(path); setEditing(true); }}>Edit</button>
        </div>
      )}
      <button type="submit" className="ap-add" disabled={!ok}>Add page</button>
    </div>
  </>);
}
