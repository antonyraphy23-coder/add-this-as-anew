// Project switcher — "Open a project…". Opens on #projects, ⌘O (TabBar emits it) and emit('projects:open').
// Search + filters over a grid of open Project cards; a new user gets a compact pop-up with one "New blank draft" card.
// <ProjectSwitcher projects={[]} onOpenInTab={p => …} onNewDraft={() => …} /> — rendered by TabBar.
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { Search, Plus, ArrowUpRight, X } from 'lucide-react';
import { on } from '../../lib/bus.js';
import { withTheme } from '../../lib/theme.js';
import { projectSite } from '../../data/projects.js';
import ProjectCard from '../ProjectCard/ProjectCard.jsx';
import './ProjectSwitcher.css';

const mac = /Mac|iPhone|iPad/.test(navigator.platform);

export default function ProjectSwitcher({ projects = [], onOpenInTab, onNewDraft }) {
  const [open, setOpen] = useState(false);
  const lastFocus = useRef(null);
  const show = () => { if (!open) lastFocus.current = document.activeElement; setOpen(true); };
  useEffect(() => on('projects:open', show));
  useEffect(() => { if (location.hash === '#projects') { const t = setTimeout(show, 200); return () => clearTimeout(t); } }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  const close = () => { setOpen(false); lastFocus.current?.focus?.({ preventScroll: true }); };
  return open ? createPortal(<Switcher projects={projects} close={close} onOpenInTab={onOpenInTab} onNewDraft={onNewDraft} />, document.body) : null;
}

function Switcher({ projects, close, onOpenInTab, onNewDraft }) {
  const navigate = useNavigate();
  const [q, setQ] = useState(''), [filter, setFilter] = useState('all'), [sel, setSel] = useState(0);
  const inputRef = useRef(null), draftRef = useRef(null), gridRef = useRef(null);
  const pub = projects.filter(p => projectSite(p)).length;
  const needle = q.trim().toLowerCase();
  const rows = projects.filter(p => (!needle || p.name.toLowerCase().includes(needle)) && (filter === 'all' || (filter === 'pub') === !!projectSite(p)));
  useEffect(() => { (inputRef.current || draftRef.current)?.focus(); }, []);
  useEffect(() => { gridRef.current?.querySelector('.pm-row.is-sel')?.scrollIntoView({ block: 'nearest' }); }, [sel]);

  const go = (how, p) => {
    if (!p) return; close();
    if (how === 'tab') onOpenInTab?.(p); else navigate(withTheme('/draft?p=' + encodeURIComponent(p.name)));
  };
  const newDraft = () => { close(); onNewDraft?.(); };
  const onKey = e => {
    if (e.key === 'Escape') { e.preventDefault(); return close(); }
    if (!projects.length) { if (e.key === 'Enter') { e.preventDefault(); newDraft(); } return; }
    const n = rows.length; if (!n) return;
    const cols = getComputedStyle(gridRef.current).gridTemplateColumns.split(' ').length;
    const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: cols, ArrowUp: -cols }[e.key];
    if (step && !(Math.abs(step) === 1 && q)) { e.preventDefault(); setSel(s => Math.min(n - 1, Math.max(0, s + step))); }
    if (e.key === 'Enter') { e.preventDefault(); go((mac ? e.metaKey : e.ctrlKey) ? 'tab' : 'here', rows[sel]); }
  };
  const kbd = k => <kbd>{k}</kbd>;

  return (
    <>
      <div className="pm-scrim" onClick={close} />
      <div className={`pm pm--a${projects.length ? '' : ' pm--empty'}`} role="dialog" aria-modal="true" aria-label={projects.length ? 'Open a project' : 'Start something new'} onKeyDown={onKey}>
        {projects.length ? <>
          <div className="pm-search"><Search />
            <input ref={inputRef} value={q} onChange={e => { setQ(e.target.value); setSel(0); }} placeholder="Search projects" aria-label="Search projects" role="combobox"
              aria-expanded="true" aria-controls="pm-list" aria-activedescendant={rows[sel] ? `pm-opt-${projects.indexOf(rows[sel])}` : undefined} autoComplete="off" spellCheck={false} />
            <button className="pm-new" onClick={newDraft}><Plus />New draft</button>
          </div>
          <div className="pm-bar">
            <div className="pm-filters" role="tablist" aria-label="Filter projects">
              {[['all', 'All', projects.length], ['pub', 'Published', pub], ['draft', 'Drafts', projects.length - pub]].map(([f, label, n]) => (
                <button key={f} role="tab" aria-selected={filter === f} onClick={() => { setFilter(f); setSel(0); inputRef.current?.focus(); }}>{label} <span>{n}</span></button>
              ))}
            </div>
            <span className="pm-sort">Last edited</span>
          </div>
          <div ref={gridRef} className="pm-list pm-grid cards-open" id="pm-list" role="listbox">
            {rows.map((p, i) => (
              <ProjectCard key={p.name} project={p} selected={i === sel} className="pm-row" role="option" id={`pm-opt-${projects.indexOf(p)}`} tabIndex={undefined}
                aria-selected={i === sel} title={projectSite(p) || undefined} onMouseMove={() => i !== sel && setSel(i)}
                onOpen={e => go(e.target.closest('.pm-ctab') || e.metaKey || e.ctrlKey ? 'tab' : 'here', p)}>
                <button className="pm-ctab" tabIndex={-1} aria-label="Open in new tab" title="Open in new tab"><ArrowUpRight /></button>
              </ProjectCard>
            ))}
            {!rows.length && <div className="pm-none">{q.trim() ? `No projects match “${q.trim()}”` : 'Nothing here yet'}</div>}
          </div>
          <div className="pm-foot"><span>{kbd('←')}{kbd('→')}Move</span><span>{kbd('↵')}Open</span><span>{kbd(mac ? '⌘' : 'Ctrl')}{kbd('↵')}New tab</span><span>{kbd('Esc')}Close</span></div>
        </> : <>
          <button className="pm-close" onClick={close} aria-label="Close"><X /></button>
          <div className="pm-ahead"><h2>Your projects</h2><p>Nothing here yet. Start a blank draft and it shows up here, ready to reopen.</p></div>
          <div className="pm-start">
            <button ref={draftRef} className="card-p pm-newcard" onClick={newDraft}>
              <div className="thumb"><span className="pm-plus"><Plus /></span></div>
              <div className="card-foot"><div className="card-title">New blank draft</div><div className="card-meta"><span>Start from scratch</span>{kbd('↵')}</div></div>
            </button>
          </div>
        </>}
      </div>
    </>
  );
}
