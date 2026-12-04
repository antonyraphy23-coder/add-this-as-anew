// <PluginsSkillsNav /> — the sidebar "Plugins & skills" row (badge = connected plugins) and the full page it opens:
// nav (Plugins / Skills, filters, actions) + list filling the app under the tab bar, like a settings screen.
// Also opens on emit('ext:manage', { tab, filter }) — the prompt's + menu uses that.
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, Blocks, Link, PenLine, Plug, Plus, Search, Shapes } from 'lucide-react';
import { on } from '../../lib/bus.js';
import { PLUGINS, SKILLS, update, useExt } from './store.js';
import BrandMark from './BrandMark.jsx';
import SkillForm from './SkillForm.jsx';
import './PluginsSkills.css';

const INTRO = { plugins: ['Plugins', 'Give the AI access to your tools and content.'], skills: ['Skills', 'Teach the AI your way of doing things. Skills run when a request calls for them.'] };

export default function PluginsSkillsNav() {
  useExt();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState('plugins');
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('all');
  const [form, setForm] = useState(null);          // null | 'write' | 'install'
  const [justAdded, setJustAdded] = useState('');
  const trigger = useRef(null), box = useRef(null);

  const show = v => {
    setOpen(v); setForm(null);
    if (!v) { setFilter('all'); trigger.current?.focus({ preventScroll: true }); }
  };
  const goTab = (t, f = 'all') => { setTab(t); setQ(''); setFilter(f); setForm(null); };
  useEffect(() => on('ext:manage', ({ tab: t, filter: f } = {}) => { goTab(t || 'plugins', f || 'all'); setOpen(true); }), []);
  useEffect(() => { if (open) box.current?.querySelector('input')?.focus({ preventScroll: true }); }, [open]);
  useEffect(() => {
    if (!open) return;
    const key = e => { if (e.key === 'Escape') show(false); };
    document.addEventListener('keydown', key);
    return () => document.removeEventListener('keydown', key);
  }, [open]);

  const n = PLUGINS.filter(p => p.on).length;
  const plugins = tab === 'plugins', src = plugins ? PLUGINS : SKILLS;
  const L = plugins ? ['Connected', 'Available'] : ['Active', 'Inactive'];
  const count = fn => src.filter(fn).length;
  const FILTERS = [['all', 'All', src.length], ['on', L[0], count(x => x.on)],
    ...(plugins ? ['Design', 'Content', 'Code', 'Project'].map(c => [c, c, count(x => x.cat === c)]) : [['off', 'Inactive', count(x => !x.on)]])];

  const toggle = (it, connect) => update(() => {
    if (connect) { it.on = true; it.meta = 'connected just now'; }   // ponytail: fake connect, no OAuth yet
    else { it.on = !it.on; if (plugins && !it.on) it.meta = undefined; }
  });
  const row = (it, asSkill = !plugins) => (
    <div key={it.name} className={`ext-row${it.name === justAdded ? ' ext-new' : ''}`} title={it.meta}>
      <span className="ext-tile">{asSkill ? <Shapes /> : <BrandMark it={it} />}</span>
      <div className="ext-txt"><div className="ext-name">{it.name}</div><div className="ext-desc">{it.desc}</div></div>
      {!asSkill && it.on && <span className="ext-status">Connected</span>}
      {asSkill || it.on
        ? <button className="ext-tog" role="switch" aria-checked={!!it.on} aria-label={`Use ${it.name}`} onClick={() => toggle(it)} />
        : <button className="ext-connect" onClick={() => toggle(it, true)}>Connect</button>}
    </div>
  );
  const items = src.filter(s => (!q || (s.name + s.desc).toLowerCase().includes(q.toLowerCase()))
    && (filter === 'all' || (filter === 'on' ? s.on : filter === 'off' ? !s.on : s.cat === filter)));
  const sec = (label, list) => list.length > 0 && <><div className="ext-sec"><span>{label}</span><span>{list.length}</span></div>{list.map(it => row(it))}</>;
  const startForm = kind => { goTab('skills'); setJustAdded(''); setForm(kind); };
  const done = name => { setForm(null); setJustAdded(name || ''); setTab('skills'); setFilter('all'); };

  const page = (
    <div ref={box} className="ext window-filter ext-page" role="dialog" aria-label="Plugins and skills">
      <nav className="ext-nav">
        <button className="ext-back" onClick={() => show(false)}><ArrowLeft />Back to app</button>
        <div className="ext-navlabel">Plugins &amp; skills</div>
        <button data-tab="plugins" className={plugins ? 'on' : ''} onClick={() => goTab('plugins')}><Plug />Plugins<span className="n">{PLUGINS.length}</span></button>
        <button data-tab="skills" className={plugins ? '' : 'on'} onClick={() => goTab('skills')}><Shapes />Skills<span className="n">{SKILLS.length}</span></button>
        <div className="ext-navlabel">Filter</div>
        {FILTERS.map(([k, l, c]) => <button key={k} className={`ext-filter${filter === k ? ' on' : ''}`} onClick={() => { setFilter(k); setForm(null); }}>{l}<span className="n">{c}</span></button>)}
        <div className="ext-navgrow" />
        <div className="ext-navactions">
          {plugins
            ? <button className="ext-btn primary"><Plus />Add plugin</button>   /* ponytail: no plugin directory yet */
            : <><button className="ext-btn primary" onClick={() => startForm('write')}><PenLine />Write a skill</button>
                <button className="ext-btn ghost" onClick={() => startForm('install')}><Link />Install from link</button></>}
        </div>
      </nav>
      {form ? (
        <div className="ext-main sf-main">
          <SkillForm key={form} kind={form} row={it => row(it, true)} onCancel={() => done()}
            onAdd={skill => { update(() => SKILLS.push({ ...skill, on: true })); done(skill.name); }} />
        </div>
      ) : (
        <div className="ext-main">
          <div className="ext-head ext-head-main">
            <div className="ext-intro"><h3>{INTRO[tab][0]}</h3><p>{INTRO[tab][1]}</p></div>
            <label className="ext-search"><Search /><input placeholder={`Search ${tab}`} value={q} aria-label={`Search ${tab}`} onChange={e => setQ(e.target.value)} /></label>
          </div>
          <div className="ext-body">
            {items.length ? <>{sec(L[0], items.filter(it => it.on))}{sec(L[1], items.filter(it => !it.on))}</>
              : <div className="ext-empty">No {tab} match “{q}”</div>}
          </div>
        </div>
      )}
    </div>
  );

  return (
    <>
      <a ref={trigger} className="nav ext-trigger" role="button" tabIndex={0} aria-haspopup="dialog" aria-expanded={open}
        aria-label={`Plugins & skills, ${n} plugin${n === 1 ? '' : 's'} connected`}
        onClick={() => show(!open)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); show(!open); } }}>
        <Blocks />Plugins &amp; skills<span className="ext-count" hidden={!n}>{n}</span>
      </a>
      {open && createPortal(page, document.body)}
    </>
  );
}
