// Settings window (Account · Usage) + agent usage:
//   <SettingsHost />  render once per page; opens on emit('settings:open', 'account'|'usage') or ?settings=usage|account
//   <HelpButton />    the ? icon button with the Help & feedback menu (sits in the account row .me-row)
//   <UsageChip />     near-limit chip above the prompt when a session is ≥ WARN % used (?usage=85 forces it)
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { X, User, Gauge, ArrowUpRight, CircleHelp, BookOpenText, Sparkles, Keyboard, Bug, MessageCircle } from 'lucide-react';
import { on, emit } from '../../lib/bus.js';
import { withTheme } from '../../lib/theme.js';
import { AGENTS, WARN } from '../../data/agents.js';
import { LOGOS } from '../../data/logos.js';
import './Settings.css';

const Mark = ({ id }) => LOGOS[id]
  ? <svg className={`su-mark ${id}`} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d={LOGOS[id]} /></svg> : null;
const Bar = ({ pct }) => (
  <span className={`su-bar${pct >= WARN ? ' warn' : ''}`} role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow={pct}><span style={{ width: `${pct}%` }} /></span>
);
const SECTIONS = [['account', User, 'Account'], ['usage', Gauge, 'Usage']];

const SHADES = ['var(--text-1)', 'var(--text-3)', 'var(--bg-6)'];   // per-model segments, brightest first

// Usage: one agent at a time (segmented switch), session + week meters, this week's split by model as one stacked bar
function Usage() {
  const [id, setId] = useState(AGENTS[0].id);
  const a = AGENTS.find(x => x.id === id);
  return <>
    <div className="su-seg" role="tablist" aria-label="Agent">
      {AGENTS.map(x => <button key={x.id} role="tab" aria-selected={x.id === id} onClick={() => setId(x.id)}><Mark id={x.id} />{x.name}<span className="su-plan">{x.plan}</span></button>)}
    </div>
    <p className="su-status">{a.session.used >= WARN ? `Close to your session limit. It resets at ${a.session.resets}.` : 'On track. You should reach the next reset with room to spare.'}</p>
    {[['Current session', a.session], ['This week', a.week]].map(([t, v]) => (
      <div className="su-meter" key={t}><div><b>{t}</b><span>Resets {v.resets}</span></div><Bar pct={v.used} /><em>{v.used}%</em></div>
    ))}
    <div className="su-k">This week by model</div>
    <div className="su-stack" aria-hidden="true">{a.models.map(([m, pct], i) => <span key={m} style={{ width: `${pct}%`, background: SHADES[i] }} />)}</div>
    <ul className="su-legend">{a.models.map(([m, pct], i) => <li key={m}><i style={{ background: SHADES[i] }} />{m}<em>{pct}%</em></li>)}</ul>
    <a className="su-link su-manage" href={a.manage} target="_blank" rel="noopener">Manage {a.name} plan<ArrowUpRight /></a>
  </>;
}

function Body({ section }) {
  if (section === 'usage') return <Usage />;
  return <>
    <div className="su-row"><img className="su-av" src="/assets/avatar.png" alt="" /><div><b>My account</b><span>Signed in</span></div><Link className="su-btn" to={withTheme('/login')}>Log out</Link></div>
    <div className="su-k">Connected agents</div>
    {/* ponytail: disconnect is visual only */}
    {AGENTS.map(a => <div className="su-row" key={a.id}><Mark id={a.id} /><div><b>{a.name}</b><span>{a.plan} plan · connected</span></div><button className="su-btn" type="button">Disconnect</button></div>)}
  </>;
}

// Settings window: icon rail (model-picker style) + one section at a time.
export function SettingsHost() {
  // null = closed; ?settings=usage|account opens it on load (canvas review)
  const [section, setSection] = useState(() => { const q = new URLSearchParams(location.search).get('settings'); return SECTIONS.some(x => x[0] === q) ? q : null; });
  const lastFocus = useRef(null), navRef = useRef(null);
  useEffect(() => on('settings:open', which => {
    if (!navRef.current) lastFocus.current = document.activeElement;
    setSection(SECTIONS.some(s => s[0] === which) ? which : 'account');   // the gear opens on Account; links like the picker's Usage pass a section
  }), []);
  const open = !!section;
  useEffect(() => { if (open) navRef.current?.querySelector('[aria-current]')?.focus(); }, [open]);
  const close = () => {
    setSection(null); lastFocus.current?.focus?.(); emit('settings:closed');
    const u = new URL(location.href);   // drop ?settings so a refresh doesn't reopen it
    if (u.searchParams.has('settings')) { u.searchParams.delete('settings'); history.replaceState(history.state, '', u.pathname + u.search + u.hash); }
  };
  if (!open) return null;
  return createPortal(<>
    <div className="su-scrim" onClick={close} />
    <div className="su" role="dialog" aria-modal="true" aria-label="Settings" onKeyDown={e => e.key === 'Escape' && close()}>
      <nav className="su-rail" ref={navRef} aria-label="Settings sections">
        {SECTIONS.map(([k, Icon, t]) => <button key={k} title={t} aria-label={t} aria-current={k === section ? 'page' : undefined} onClick={() => setSection(k)}><Icon /></button>)}
      </nav>
      <div className="su-main">
        <header className="su-head"><b>{SECTIONS.find(s => s[0] === section)[2]}</b><button className="su-x" onClick={close} aria-label="Close"><X /></button></header>
        <div className="su-body"><Body section={section} /></div>
      </div>
    </div>
  </>, document.body);
}

export function HelpButton() {
  const [open, setOpen] = useState(false);
  const btn = useRef(null), menu = useRef(null);
  useEffect(() => {
    if (!open) return;
    menu.current?.querySelector('a')?.focus();
    const out = e => { if (!menu.current?.contains(e.target)) setOpen(false); };
    document.addEventListener('click', out);
    return () => document.removeEventListener('click', out);
  }, [open]);
  return <>
    {/* menu sits before the button so `.icon-btn + .icon-btn` (Help → Settings gear) still matches; it's absolutely positioned */}
    {open && (
      // ponytail: placeholder links until docs / changelog / support exist
      <div className="su-help" role="menu" ref={menu} onKeyDown={e => { if (e.key === 'Escape') { setOpen(false); btn.current?.focus(); } }}>
        <a role="menuitem" href="#"><BookOpenText />Documentation</a><a role="menuitem" href="#"><Sparkles />What’s new</a>
        <a role="menuitem" href="#"><Keyboard />Keyboard shortcuts</a><hr /><a role="menuitem" href="#"><Bug />Report a bug</a><a role="menuitem" href="#"><MessageCircle />Contact support</a>
      </div>
    )}
    <button ref={btn} className="icon-btn" aria-label="Help & feedback" title="Help & feedback" data-help="" aria-haspopup="menu" aria-expanded={open}
      onClick={e => { e.stopPropagation(); setOpen(v => !v); }}><CircleHelp /></button>
  </>;
}

export function UsageChip() {
  const [gone, setGone] = useState(false);
  const hot = AGENTS.find(a => a.session.used >= WARN);
  if (!hot || gone) return null;
  return (
    <div className="su-chip" role="status">
      <Gauge /><span><b>{hot.name} session {hot.session.used}% used</b> · resets {hot.session.resets}</span>
      <button type="button" onClick={() => emit('settings:open', 'usage')}>Details</button>
      <button type="button" className="su-chipx" aria-label="Dismiss" onClick={() => setGone(true)}><X /></button>
    </div>
  );
}
