// The home sidebar (.side), shared by both homes.
// <Sidebar onNewProject={fn} newUser />                                    new-user home
// <Sidebar onNewProject={fn} onSearch={fn} onViewAll={fn} viewAllActive />  home with projects: adds Search ⌘K and the Projects group
// <PromptTray newUser /> — the prompt in its frosted tray with the quick-start buttons, for the home hero.
// Also brings the shared home shell CSS (page grid, main panel, prompt) — see Sidebar.css.
import { Link } from 'react-router-dom';
import { SquarePen, BookOpen, Search, Settings, FolderUp } from 'lucide-react';
import { emit } from '../../lib/bus.js';
import { withTheme } from '../../lib/theme.js';
import NewProjectMenu, { startWith } from '../NewProjectMenu/NewProjectMenu.jsx';
import { GitHubMark } from '../GitHubImport/GitHubImport.jsx';
import Prompt from '../Prompt/Prompt.jsx';
import GettingStarted from '../GettingStarted/GettingStarted.jsx';
import PluginsSkillsNav from '../PluginsSkills/PluginsSkillsNav.jsx';
import { HelpButton } from '../Settings/Settings.jsx';
import './Sidebar.css';

export const isMac = /Mac|iPhone|iPad/.test(navigator.platform);
// ponytail: the sidebar's recent projects; the real list comes from the projects API
const RECENT = ['Single Glass Keyboard', 'Crumb & Co', 'Glimmer Vale', 'Foil Balloons', 'Liquid Glass Carousel', 'Hero section'];

export default function Sidebar({ onNewProject, onSearch, onViewAll, viewAllActive = false, newUser = false }) {
  const projects = !!onSearch;
  return (
    <aside className="side">
      <div className="top-row">
        <img src="/assets/logo.svg" alt="" />
        <span className="word">OriginKit</span>
        <span className="beta">Beta</span>
      </div>

      <NewProjectMenu onPrompt={onNewProject} />
      <Link className="nav" id="new-draft" to={withTheme(newUser ? '/draft/new?new' : '/draft/new')}><SquarePen />Blank draft</Link>

      <div className="group">
        {projects ? <button className="nav" id="search-projects" type="button" onClick={onSearch}><Search />Search<kbd>{isMac ? '⌘K' : 'Ctrl K'}</kbd></button> : null}
        <a className="nav"><BookOpen />Components</a>
        <PluginsSkillsNav />
      </div>

      {projects ? (
        <div className="group">
          <div className="label">Projects<a className={`label-link${viewAllActive ? ' active' : ''}`} id="recent-projects" href="#projects" onClick={e => { e.preventDefault(); onViewAll?.(); }}>View all</a></div>
          {RECENT.map(name => <a className="nav" key={name}><span className="tile">{name[0]}</span>{name}</a>)}
        </div>
      ) : null}

      <GettingStarted done={projects ? 2 : 0} open={!projects} newUser={newUser} />
      <div className="me-row"><img className="av" src="/assets/avatar.png" alt="" />My account
        <HelpButton />
        <button className="icon-btn" aria-label="Settings" onClick={() => emit('settings:open')}><Settings /></button>
      </div>
      <div className="version">Version 0.2.22</div>
    </aside>
  );
}

export function PromptTray({ newUser = false }) {
  const start = act => e => { e.stopPropagation(); startWith(act); };   // same actions as the New project menu
  return (
    <div className="prompt-tray">
      <Prompt />
      <div className="quick" role="group" aria-label="Other ways to start">
        <button className="quick-btn" data-start="github" onClick={start('github')}><GitHubMark />Import from GitHub</button>
        <button className="quick-btn" data-start="folder" onClick={start('folder')}><FolderUp />Upload a folder</button>
        <Link className="quick-btn" to={withTheme(newUser ? '/draft/new?new' : '/draft/new')}><SquarePen />Blank draft</Link>
      </div>
    </div>
  );
}

// "New project": put the cursor in the prompt with a short glow.
// ponytail: reaches into the Prompt component by its ids (#prompt / #prompt-input), as the reference did.
export function callPrompt() {
  const prompt = document.getElementById('prompt'), input = document.getElementById('prompt-input');
  input?.focus({ preventScroll: true });
  if (!prompt) return;
  prompt.classList.remove('called');
  void prompt.offsetWidth; // restart the glow if clicked again
  prompt.classList.add('called');
}
