// Tab bar: Back / Forward, Home, open tabs (close ×, rename on double-click / F2, hover preview), the "+" menu
// (Reopen last project ⇧⌘T · New blank draft ⌘T · Open a project… ⌘O) and the page's actions on the right.
// <TabBar current={{ name, href, thumb?, edited? }} actions={…} /> — current is omitted on the homes.
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, House, Plus, X, History, SquarePen, FolderOpen } from 'lucide-react';
import { tabs, useOpenTabs } from '../../lib/tabs.js';
import { withTheme } from '../../lib/theme.js';
import { emit } from '../../lib/bus.js';
import { PROJECTS, isNewUser } from '../../data/projects.js';
import ProjectSwitcher from '../ProjectSwitcher/ProjectSwitcher.jsx';
import './TabBar.css';

const mac = /Mac|iPhone|iPad/.test(navigator.platform), mod = mac ? '⌘' : 'Ctrl+', shift = mac ? '⇧' : 'Shift+';
const tidy = q => q.toString().replace(/=(&|$)/g, '$1');   // "?new=" → "?new"
// One spelling per address (no theme, URLSearchParams encoding) so saved tabs compare equal
function normalize(path) {
  const u = new URL(path, location.origin); u.searchParams.delete('theme');
  const s = tidy(u.searchParams); return u.pathname + (s ? '?' + s : '');
}
const cssThumb = t => !t ? '' : t.startsWith('url(') ? t : `url("${t}")`;
const editedText = e => !e ? 'Edited just now' : /^Edited/.test(e) ? e : `Edited ${e}`;

export default function TabBar({ current, actions }) {
  const loc = useLocation(), navigate = useNavigate();
  const params = new URLSearchParams(loc.search);
  const newUser = isNewUser() || loc.pathname === '/';   // the new-user home, or any page opened with ?new
  const projects = newUser ? [] : PROJECTS;
  const homeHref = withTheme(projects.length ? '/home-projects' : '/');
  const lastName = projects[0]?.name || '';
  // path?k=v keeping the rest of this address (minus p / t), and ?new for a new user
  const urlWith = (path, k, v) => { const q = new URLSearchParams(loc.search); q.delete('p'); q.delete('t'); if (newUser) q.set('new', ''); q.set(k, v); return path + '?' + tidy(q); };

  const href = normalize(loc.pathname + loc.search);
  const name = current && (params.get('p') || params.get('t') || current.name);
  const list = useOpenTabs();
  const shown = current && !list.some(t => normalize(t.href) === href)
    ? [...list, { name, href, thumb: current.thumb, edited: current.edited }] : list;
  const [override, setOverride] = useState(null);   // a tab opened from the switcher / reopen shows as active
  useEffect(() => setOverride(null), [href]);
  const activeHref = override || (current ? href : null);

  // This page's tab registers itself; a fresh blank draft whose name is already open gets the next free name
  useEffect(() => {
    if (!current) return;
    if (loc.pathname === '/draft/new' && !params.get('t') && !params.get('p') && tabs.list().some(t => t.name === name && normalize(t.href) !== href)) {
      navigate(urlWith(loc.pathname, 't', tabs.nextDraftName()) + loc.hash, { replace: true }); return;
    }
    tabs.add({ name, href, thumb: current.thumb || '', edited: current.edited || '' });
    document.title = `${name} — OriginKit`;
  }, [href, name, current?.thumb, current?.edited]);   // eslint-disable-line react-hooks/exhaustive-deps

  // Back / Forward: dimmed when there is nowhere to go (Navigation API; older browsers only dim Back)
  const [nav, setNav] = useState({ back: false, fwd: false });
  useEffect(() => {
    const n = window.navigation;
    setNav(n ? { back: !n.canGoBack, fwd: !n.canGoForward } : { back: history.length < 2, fwd: false });
  }, [loc.key]);

  // ---- "+" menu ----
  const plusRef = useRef(null), menuRef = useRef(null);
  const [menuOpen, setMenuOpen] = useState(false);
  useEffect(() => {
    if (!menuOpen) return;
    hideCard(); menuRef.current?.focus({ preventScroll: true });
    const out = e => { if (!menuRef.current?.contains(e.target)) setMenuOpen(false); };
    document.addEventListener('click', out);
    return () => document.removeEventListener('click', out);
  }, [menuOpen]);

  // ---- hover preview card ----
  const [card, setCard] = useState(null);   // { href, left }
  const timer = useRef();
  function hideCard() { clearTimeout(timer.current); setCard(null); }
  useEffect(() => () => clearTimeout(timer.current), []);

  // ---- tab actions ----
  const isCurrent = t => current && normalize(t.href) === href;
  function activate(t) { setOverride(isCurrent(t) ? null : normalize(t.href)); }
  function close(t) {
    hideCard(); tabs.remove(t.href);
    if (isCurrent(t)) navigate(homeHref);   // closing this page → back home
    else if (override === normalize(t.href)) setOverride(null);
  }
  function openProject(p) {   // ponytail: opens the tab only; loading the project's workspace comes with real projects
    const ex = shown.find(t => t.name === p.name); if (ex) return activate(ex);
    const h = normalize(urlWith('/draft', 'p', p.name));
    tabs.add({ name: p.name, href: h, thumb: p.thumb || '', edited: `Edited ${p.edited || 'just now'}` });
    setOverride(h); tabs.setBusy(h, true); setTimeout(() => tabs.setBusy(h, false), 1400);
  }
  const act = {
    reopen() { if (lastName) openProject(projects.find(p => p.name === lastName)); },
    draft() { navigate(urlWith('/draft/new', 't', tabs.nextDraftName())); },
    open() { emit('projects:open'); },
  };

  // ---- rename (double-click / F2) ----
  const [editing, setEditing] = useState(null);   // href of the tab being renamed
  const labelRef = useRef(null), editRef = useRef(null);
  useEffect(() => {
    const l = labelRef.current; if (!editing || !l) return;
    l.focus(); getSelection().selectAllChildren(l);
  }, [editing]);
  function rename(t) { hideCard(); editRef.current = t; setEditing(t.href); }
  function done(save) {
    const t = editRef.current; if (!t) return; editRef.current = null;
    const next = labelRef.current?.textContent.trim().replace(/\s+/g, ' ').slice(0, 60);
    setEditing(null);
    if (!save || !next || next === t.name) return;
    tabs.rename(t.href, next);
    if (/[?&]t=/.test(t.href)) {   // blank drafts carry their name in ?t=, keep the address in step
      const h = urlWith('/draft/new', 't', next);
      if (isCurrent(t)) navigate(h + loc.hash, { replace: true }); else tabs.add({ name: next, href: normalize(h) });
    } else if (isCurrent(t)) document.title = `${next} — OriginKit`;
  }

  // ---- keyboard shortcuts ----
  useEffect(() => {
    const key = e => {
      if (e.key === 'Escape' && menuOpen) { setMenuOpen(false); plusRef.current?.focus(); return; }
      if (!(mac ? e.metaKey : e.ctrlKey)) return;
      const k = e.key.toLowerCase();
      if (k === 't') { e.preventDefault(); setMenuOpen(false); act[e.shiftKey ? 'reopen' : 'draft'](); }
      if (k === 'o') { e.preventDefault(); setMenuOpen(false); act.open(); }
    };
    window.addEventListener('keydown', key, true);
    return () => window.removeEventListener('keydown', key, true);
  });

  const onOver = e => {
    const el = e.target.closest('.tab'); if (!el || menuOpen || editing) return;
    const left = Math.max(8, el.offsetLeft), h = el.dataset.href;
    clearTimeout(timer.current); timer.current = setTimeout(() => setCard({ href: h, left }), card ? 0 : 450);
  };
  const onOut = e => { if (!e.relatedTarget?.closest?.('.tab')) hideCard(); };
  const cardTab = card && shown.find(t => t.href === card.href);

  return (
    <header className="tabbar" onMouseOver={onOver} onMouseOut={onOut}>
      <button className="tb-btn" aria-label="Back" disabled={nav.back} onClick={() => history.back()}><ChevronLeft /></button>
      <button className="tb-btn" aria-label="Forward" disabled={nav.fwd} onClick={() => history.forward()}><ChevronRight /></button>
      <Link className="tb-btn tb-home" to={homeHref} data-home="" aria-label="Home" aria-current={current ? undefined : 'page'}><House /></Link>
      {shown.map(t => {
        const active = normalize(t.href) === activeHref, ed = editing === t.href;
        return (
          <div key={t.href} className={`tab${active ? ' active' : ''}${t.busy ? ' is-busy' : ''}`} role="tab" tabIndex={0} data-href={t.href}
            aria-selected={active} aria-busy={t.busy || undefined}
            onClick={e => {
              if (e.target.closest('.tab-x')) { e.preventDefault(); return close(t); }
              if (ed || active) return;
              if (isCurrent(t)) activate(t); else navigate(withTheme(t.href));   // another page's tab
            }}
            onDoubleClick={e => { e.preventDefault(); rename(t); }}
            onKeyDown={e => {
              if (e.target.isContentEditable) return;
              if (e.key === 'F2') { e.preventDefault(); rename(t); }
              if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); close(t); }
            }}>
            <span key={ed ? 'edit' : 'view'} className="tab-label" ref={ed ? labelRef : null} contentEditable={ed ? 'plaintext-only' : undefined}
              suppressContentEditableWarning spellCheck={ed ? false : undefined}
              onKeyDown={ed ? e => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur(); } else if (e.key === 'Escape') { e.preventDefault(); done(false); } } : undefined}
              onBlur={ed ? () => done(true) : undefined}>{t.name}</span>
            <span className="tab-x" role="button" tabIndex={-1} aria-label={`Close ${t.name}`}><X /></span>
          </div>
        );
      })}
      <button ref={plusRef} className="tb-btn" aria-label="New tab" title="New tab" aria-haspopup="menu" aria-expanded={menuOpen}
        onClick={e => { e.stopPropagation(); setMenuOpen(v => !v); }}><Plus /></button>
      {actions && <><span className="tb-spacer" /><div className="tb-actions">{actions}</div></>}
      {menuOpen && (
        <div ref={menuRef} className="tab-menu" role="menu" aria-label="New tab" tabIndex={-1} style={{ left: plusRef.current?.offsetLeft }}
          onClick={e => { const b = e.target.closest('[data-tm]'); if (!b || b.disabled) return; setMenuOpen(false); act[b.dataset.tm](); }}>
          <button className="tmi" role="menuitem" data-tm="reopen" disabled={!lastName} title={lastName || 'No recent project yet'}><History />Reopen last project<kbd>{shift}{mod}T</kbd></button>
          <div className="tm-sep" role="separator" />
          <button className="tmi" role="menuitem" data-tm="draft"><SquarePen />New blank draft<kbd>{mod}T</kbd></button>
          <button className="tmi" role="menuitem" data-tm="open"><FolderOpen />Open a project…<kbd>{mod}O</kbd></button>
        </div>
      )}
      {cardTab && (
        <div className="tab-card" role="tooltip" style={{ left: card.left }}>
          {cardTab.thumb
            ? <div className="tc-thumb" style={{ backgroundImage: cssThumb(cardTab.thumb) }} />
            : <div className="tc-thumb empty"><span /><span /><span /></div>}
          <div className="tc-name">{cardTab.name}</div>
          <div className="tc-meta">{editedText(cardTab.edited)}</div>
        </div>
      )}
      <ProjectSwitcher projects={projects} onOpenInTab={openProject} onNewDraft={act.draft} />
    </header>
  );
}
