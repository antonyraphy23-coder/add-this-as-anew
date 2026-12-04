// Home with projects (port of home-projects/): the hero stays pinned while the projects sheet scrolls up over it
// and parks 16px from the top; cards scroll inside the sheet only once it's parked.
// ?scroll=flow: heading + prompt scroll with the page, only the fire stays put.
import StatusBar from '../../components/StatusBar/StatusBar.jsx';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, ArrowDownUp, ChevronDown, LayoutGrid, List } from 'lucide-react';
import TabBar from '../../components/TabBar/TabBar.jsx';
import Sidebar, { PromptTray, callPrompt, isMac } from '../../components/Sidebar/Sidebar.jsx';
import FlameBackground from '../../components/FlameBackground/FlameBackground.jsx';
import ProjectCard from '../../components/ProjectCard/ProjectCard.jsx';
import { SettingsHost, UsageChip } from '../../components/Settings/Settings.jsx';
import { GitHubImportHost } from '../../components/GitHubImport/GitHubImport.jsx';
import { PROJECTS } from '../../data/projects.js';
import { tabs } from '../../lib/tabs.js';
import { withTheme } from '../../lib/theme.js';
import './HomeProjectsPage.css';

const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const flow = new URLSearchParams(location.search).get('scroll') === 'flow';

export default function HomeProjectsPage() {
  const navigate = useNavigate();
  const main = useRef(null), hero = useRef(null), grid = useRef(null), search = useRef(null);
  const [parked, setParked] = useState(false);
  const [shared, setShared] = useState(false);
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState('edited');
  const [view, setView] = useState('grid');

  // The sheet's height (viewport − 16px, in CSS) makes the page's own max scroll the parking spot.
  const parkAt = () => Math.max(1, main.current.scrollHeight - main.current.clientHeight);

  // Dim + recede the hero as the projects sheet covers it
  useEffect(() => {
    const m = main.current; let ticking = false;
    const update = () => {
      ticking = false;
      const range = parkAt(), p = Math.min(1, Math.max(0, m.scrollTop / range));
      hero.current.style.setProperty('--p', p.toFixed(3));
      if (flow) hero.current.style.setProperty('--y', m.scrollTop);
      const at = m.scrollTop >= range - 1;
      if (!at && grid.current.scrollTop) grid.current.scrollTop = 0;   // sheet left its spot: show cards from the top
      setParked(at);
    };
    const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
    m.addEventListener('scroll', onScroll, { passive: true });
    update();
    return () => m.removeEventListener('scroll', onScroll);
  }, []);

  // New project: slide the projects sheet away, then jump into the prompt
  function newProject() {
    const m = main.current;
    grid.current.scrollTop = 0;
    if (m.scrollTop < 2) return callPrompt();
    if (reduceMotion.matches) { m.scrollTop = 0; return callPrompt(); }
    m.scrollTo({ top: 0, behavior: 'smooth' });
    // focus once the sheet has settled (scrollend where supported, timeout as fallback)
    let done = false;
    const finish = () => { if (!done) { done = true; callPrompt(); } };
    m.addEventListener('scrollend', finish, { once: true });
    setTimeout(finish, 700);
  }
  // Search: slide the sheet all the way up, then put the cursor in its "Search projects" box
  function goToSearch() {
    const m = main.current, smooth = !reduceMotion.matches && Math.abs(m.scrollTop - parkAt()) > 2;
    m.scrollTo({ top: parkAt(), behavior: smooth ? 'smooth' : 'auto' });
    setTimeout(() => { search.current.focus({ preventScroll: true }); search.current.select(); }, smooth ? 450 : 0);
  }
  // View all (on the Projects label): slide the sheet all the way up (opposite of New project)
  const viewAll = () => main.current.scrollTo({ top: parkAt(), behavior: reduceMotion.matches ? 'auto' : 'smooth' });

  // ⌘K / Ctrl+K from anywhere opens Search; capture phase so other key handlers can't swallow it first
  useEffect(() => {
    const h = e => { if ((isMac ? e.metaKey : e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); goToSearch(); } };
    window.addEventListener('keydown', h, true);
    return () => window.removeEventListener('keydown', h, true);
  }, []);

  const list = useMemo(() => {
    const q = query.trim().toLowerCase(), name = p => p.name.toLowerCase();
    const l = (shared ? [] : PROJECTS).filter(p => name(p).includes(q));   // ponytail: nothing shared yet
    if (sort === 'name') l.sort((a, b) => name(a).localeCompare(name(b)));
    if (sort === 'status') l.sort((a, b) => b.status.localeCompare(a.status) || name(a).localeCompare(name(b)));   // Published first
    return l;
  }, [query, sort, shared]);

  // ponytail: opens the project as a tab on the draft page; loading its workspace comes with real projects
  const open = p => {
    const href = withTheme(`/draft?p=${encodeURIComponent(p.name)}`);
    tabs.add({ name: p.name, href, thumb: p.thumb ? `url("${p.thumb}")` : '', edited: `Edited ${p.edited}` });
    navigate(href);
  };

  return (
    <div className="page page-home-projects has-tabs" data-ext-variant="page" data-scroll={flow ? 'flow' : undefined}>
      <TabBar />
      <Sidebar onNewProject={newProject} onSearch={goToSearch} onViewAll={viewAll} viewAllActive={parked} />
      <main className="main" ref={main}>
        <section className="hero" ref={hero}>
          <FlameBackground />
          <h1>What are you launching today?</h1>
          <UsageChip />
          <PromptTray />
        </section>
        <section className={`projects${parked ? ' parked' : ''}`} id="projects" aria-label="Your projects">
          <div className={`proj-bar${parked ? ' stuck' : ''}`}>
            <label className="proj-search"><Search /><input ref={search} placeholder="Search projects" value={query} onChange={e => setQuery(e.target.value)} /></label>
            <div className="proj-tabs" role="tablist">
              <button className={shared ? '' : 'on'} role="tab" aria-selected={!shared} onClick={() => setShared(false)}>My projects <span>14</span></button>
              <button className={shared ? 'on' : ''} role="tab" aria-selected={shared} onClick={() => setShared(true)}>Shared with me <span>0</span></button>
            </div>
            <span className="spacer" />
            <label className="proj-sort"><ArrowDownUp />
              <select aria-label="Sort projects" value={sort} onChange={e => setSort(e.target.value)}>
                <option value="edited">Last edited</option>
                <option value="name">Name</option>
                <option value="status">Status</option>
              </select><ChevronDown /></label>
            <div className="proj-view" role="group" aria-label="View">
              <button aria-pressed={view === 'grid'} aria-label="Grid view" title="Grid" onClick={() => setView('grid')}><LayoutGrid /></button>
              <button aria-pressed={view === 'list'} aria-label="List view" title="List" onClick={() => setView('list')}><List /></button>
            </div>
          </div>
          <div className={`proj-grid cards-open${view === 'list' ? ' list' : ''}`} ref={grid}>
            {list.map(p => <ProjectCard key={p.name} project={p} onOpen={() => open(p)} />)}
          </div>
        </section>
      </main>
      <StatusBar />
      <SettingsHost />
      <GitHubImportHost />
    </div>
  );
}
