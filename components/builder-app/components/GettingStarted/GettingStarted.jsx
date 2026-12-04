// Sidebar "Getting started": a slim row with a progress ring that opens into a checklist.
// <GettingStarted done={0} open newUser /> — done = steps already done (for demos) · open = start expanded ·
// newUser = "Build your first page" keeps ?new (the new-user home has no projects yet).
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronRight, ChevronDown, Ellipsis, EyeOff, Shapes } from 'lucide-react';
import { emit } from '../../lib/bus.js';
import { withTheme } from '../../lib/theme.js';
import { LOGOS } from '../../data/logos.js';
import { GitHubMark } from '../GitHubImport/GitHubImport.jsx';
import './GettingStarted.css';

const R = 7, C = 2 * Math.PI * R;
const Tick = () => <svg className="gs-tick" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5.5 12.5l4.2 4.2L18.5 7.8" /></svg>;

export default function GettingStarted({ done: done0 = 0, open: open0 = false, newUser = false }) {
  const navigate = useNavigate();
  const STEPS = [
    { label: 'Connect your agent', mark: <svg className="mark-claude" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d={LOGOS.claude} /></svg>, run() {} },   // ponytail: no agent connection flow yet, the click just completes the step
    { label: 'Build your first page', run: () => navigate(withTheme(newUser ? '/draft/new?new' : '/draft/new')) },   // same page as Blank draft
    { label: 'Add a skill', mark: <Shapes />, run: () => setTimeout(() => emit('attach:skills'), 50) },
    { label: 'Import from GitHub', mark: <GitHubMark className="mark-gh" />, run: () => setTimeout(() => emit('github:open'), 50) },
  ];
  const [done, setDone] = useState(() => new Set([...Array(Math.min(STEPS.length, done0)).keys()]));
  const [open, setOpen] = useState(open0);
  const [menu, setMenu] = useState(false);
  const [hidden, setHidden] = useState(false);   // ponytail: hidden until reload; persist the choice per account later
  const box = useRef(null);

  // close the ⋯ menu on any outside click or Esc
  useEffect(() => {
    if (!menu) return;
    const click = e => { if (!e.target.closest('.gs-menu, [data-gs="more"]')) setMenu(false); };
    const key = e => { if (e.key === 'Escape') setMenu(false); };
    document.addEventListener('click', click); document.addEventListener('keydown', key);
    return () => { document.removeEventListener('click', click); document.removeEventListener('keydown', key); };
  }, [menu]);

  const n = done.size, all = n === STEPS.length;
  const ring = (
    <svg className="gs-ring" viewBox="0 0 18 18" aria-hidden="true"><circle className="track" cx="9" cy="9" r={R} />
      <circle className="done" cx="9" cy="9" r={R} strokeDasharray={C} strokeDashoffset={C * (1 - n / STEPS.length)} /></svg>
  );
  const run = i => { if (done.has(i)) return; setDone(new Set(done).add(i)); STEPS[i].run(); };

  return (
    <div className={`gs${open ? ' open' : ''}`} role="region" aria-label={`Getting started, ${n} of ${STEPS.length} done`} hidden={hidden} ref={box}>
      {!open ? (
        <button className="gs-row" aria-expanded="false" onClick={() => setOpen(true)}>{ring}<span>{all ? 'You’re all set' : 'Getting started'}</span>
          <span className="gs-count">{n} of {STEPS.length}</span><span className="gs-go" aria-hidden="true"><ChevronRight /></span></button>
      ) : (<>
        <div className="gs-head"><span>Getting started</span>
          <button className="gs-icon" data-gs="more" aria-label="More options" aria-haspopup="menu" aria-expanded={menu} onClick={() => setMenu(!menu)}><Ellipsis /></button>
          <div className="gs-menu" role="menu" hidden={!menu}><button role="menuitem" onClick={() => setHidden(true)}><EyeOff />Hide setup</button></div>
          <button className="gs-icon" aria-expanded="true" aria-label="Collapse" onClick={() => { setOpen(false); setMenu(false); }}><ChevronDown /></button></div>
        <div className="gs-bar" role="progressbar" aria-valuemin="0" aria-valuemax={STEPS.length} aria-valuenow={n}><span style={{ width: `${n / STEPS.length * 100}%` }} /></div>
        <ul className="gs-list">{[...STEPS.keys()].sort((a, b) => done.has(a) - done.has(b)).map(i => {   // open steps first, finished ones sink to the bottom
          const s = STEPS[i], d = done.has(i);
          return (
            <li key={s.label}><button className={`gs-step${d ? ' is-done' : ''}`} aria-disabled={d || undefined} onClick={() => run(i)}>
              <span className="gs-check" aria-hidden="true">{d ? <Tick /> : null}</span><span className="gs-label">{s.label}</span>{s.mark ? <span className="gs-mark">{s.mark}</span> : null}</button></li>
          );
        })}</ul>
      </>)}
    </div>
  );
}
