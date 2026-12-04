// <AttachMenu attached onAdd /> — the prompt's "+" button and its menu: upload files, import from GitHub / Figma,
// and pick skills or plugins for THIS message. Renders inside the prompt's .bar; menus are positioned against .prompt.
// <AttachChips attached onRemove /> — chips for what's attached, rendered by the prompt above its .bar.
// On/off toggles live on the full Plugins & skills page (sidebar). on('attach:skills') opens the menu at Skills.
import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, ChevronRight, File, Paperclip, Plug, Search, Shapes, Upload, X } from 'lucide-react';
import { on } from '../../lib/bus.js';
import { PLUGINS, SKILLS, manage, useExt } from '../PluginsSkills/store.js';
import BrandMark from '../PluginsSkills/BrandMark.jsx';
import useDismiss from '../Prompt/useDismiss.js';
import './AttachMenu.css';

const GH = () => <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.5a9.5 9.5 0 0 0-3 18.52c.48.09.65-.2.65-.46v-1.6c-2.64.57-3.2-1.27-3.2-1.27-.43-1.1-1.06-1.39-1.06-1.39-.86-.59.07-.58.07-.58.95.07 1.45.98 1.45.98.85 1.45 2.22 1.03 2.76.79.09-.61.33-1.03.6-1.27-2.11-.24-4.33-1.05-4.33-4.69 0-1.04.37-1.89.98-2.55-.1-.24-.42-1.21.09-2.52 0 0 .8-.26 2.61.97a9.1 9.1 0 0 1 4.76 0c1.81-1.23 2.61-.97 2.61-.97.51 1.31.19 2.28.09 2.52.61.66.98 1.51.98 2.55 0 3.65-2.23 4.45-4.35 4.68.34.3.65.88.65 1.78v2.64c0 .26.17.56.66.46A9.5 9.5 0 0 0 12 2.5z" /></svg>;
const FIGMA = () => <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M15.852 8.981h-4.588V0h4.588c2.476 0 4.49 2.014 4.49 4.49s-2.014 4.491-4.49 4.491zM12.735 7.51h3.117c1.665 0 3.019-1.355 3.019-3.019s-1.355-3.019-3.019-3.019h-3.117V7.51zm0 1.471H8.148c-2.476 0-4.49-2.014-4.49-4.49S5.672 0 8.148 0h4.588v8.981zm-4.587-7.51c-1.665 0-3.019 1.355-3.019 3.019s1.354 3.02 3.019 3.02h3.117V1.471H8.148zm4.587 15.019H8.148c-2.476 0-4.49-2.014-4.49-4.49s2.014-4.49 4.49-4.49h4.588v8.98zM8.148 8.981c-1.665 0-3.019 1.355-3.019 3.019s1.355 3.019 3.019 3.019h3.117V8.981H8.148zM8.172 24c-2.489 0-4.515-2.014-4.515-4.49s2.014-4.49 4.49-4.49h4.588v4.441c0 2.503-2.047 4.539-4.563 4.539zm-.024-7.51a3.023 3.023 0 0 0-3.019 3.019c0 1.665 1.365 3.019 3.044 3.019 1.705 0 3.093-1.376 3.093-3.068v-2.97H8.148zm7.704 0h-.098c-2.476 0-4.49-2.014-4.49-4.49s2.014-4.49 4.49-4.49h.098c2.476 0 4.49 2.014 4.49 4.49s-2.014 4.49-4.49 4.49zm-.097-7.509c-1.665 0-3.019 1.355-3.019 3.019s1.355 3.019 3.019 3.019h.098c1.665 0 3.019-1.355 3.019-3.019s-1.355-3.019-3.019-3.019h-.098z" /></svg>;
const ICON = { file: File, github: GH, figma: FIGMA, skill: Shapes, plugin: Plug };
const okUrl = (kind, v) => (kind === 'github' ? /^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/?$/ : /^https:\/\/(www\.)?figma\.com\/(design|file|proto)\/\w+/).test(v.trim());

// Up/Down move focus between the menu's items
const arrows = e => {
  if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
  e.preventDefault();
  const items = [...e.currentTarget.querySelectorAll('[role="menuitem"]')], i = items.indexOf(document.activeElement);
  items[(i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length]?.focus();
};

export function AttachChips({ attached, onRemove }) {
  return (
    <div className="am-chips" aria-label="Attached to this message">
      {attached.map((a, i) => { const I = ICON[a.kind]; return (
        <span className="am-chip" key={a.kind + a.label}><I />{a.label}<button aria-label={`Remove ${a.label}`} onClick={() => onRemove(i)}><X /></button></span>
      ); })}
    </div>
  );
}

export default function AttachMenu({ attached, onAdd }) {
  useExt();
  const [open, setOpen] = useState(false);
  const [sub, setSub] = useState('');          // '' | 'skills' | 'plugins'
  const [q, setQ] = useState('');
  const [urlKind, setUrlKind] = useState('');  // '' | 'github' | 'figma'
  const [url, setUrl] = useState('');
  const plus = useRef(null), menu = useRef(null), subEl = useRef(null), file = useRef(null);

  const show = (v, at = '') => { setOpen(v); setSub(at); setQ(''); setUrlKind(''); };
  const openSub = k => { setSub(k); setQ(''); };
  useDismiss(open, [plus, menu, subEl], () => show(false), () => { show(false); plus.current?.focus(); });
  useEffect(() => { if (open) menu.current?.focus({ preventScroll: true }); }, [open]);
  // Getting started › "Add a skill"; deferred so the click that sent it doesn't count as an outside click
  useEffect(() => on('attach:skills', () => setTimeout(() => show(true, 'skills'))), []);

  const add = (kind, label) => { if (!attached.some(a => a.kind === kind && a.label === label)) onAdd({ kind, label }); };
  const focusPrompt = () => plus.current?.closest('.prompt')?.querySelector('textarea')?.focus();
  const pick = (skills, it) => {
    if (!skills && !it.on) { show(false); manage('plugins', it.cat || 'all'); return; }   // not connected: set it up first
    add(skills ? 'skill' : 'plugin', it.name); show(false); focusPrompt();
  };
  const submit = e => {
    e.preventDefault(); if (!okUrl(urlKind, url)) return;
    const v = url.trim();
    add(urlKind, urlKind === 'github' ? v.replace('https://github.com/', '').replace(/\/$/, '') : 'Figma design');
    show(false);
  };   // ponytail: attaches the link only; fetching the repo / Figma file comes with the agent connection

  const skills = sub === 'skills', all = skills ? SKILLS : PLUGINS;
  const src = all.filter(it => !q || (it.name + it.desc).toLowerCase().includes(q));
  const has = it => attached.some(a => a.kind === (skills ? 'skill' : 'plugin') && a.label === it.name);
  const L = skills ? ['Active', 'Off'] : ['Connected', 'Not connected'];
  const opt = it => (
    <button key={it.name} className={`am-opt${has(it) ? ' added' : ''}${it.on ? '' : ' off'}`} role="menuitem" onClick={() => pick(skills, it)}>
      <span className="am-tile">{skills ? <Shapes /> : <BrandMark it={it} />}</span>
      <span className="am-txt"><div className="am-name">{it.name}</div><div className="am-desc">{it.desc}</div></span>
      {!skills && !it.on && <span className="am-connect">Connect</span>}
    </button>
  );
  const group = (label, list) => list.length > 0 && <><div className="am-label">{label}</div>{list.map(opt)}</>;
  const subItem = (k, Icon, label) => (
    <button className="am-item" role="menuitem" aria-haspopup="menu" aria-expanded={sub === k}
      onClick={() => (sub === k ? setSub('') : openSub(k))} onMouseOver={() => sub !== k && openSub(k)}><Icon />{label}<ChevronRight className="am-chev" /></button>
  );
  const urlItem = (k, Icon, label) => (
    <button className="am-item" role="menuitem" onClick={() => { setSub(''); setUrlKind(k); setUrl(''); }}><Icon />{label}</button>
  );

  return (
    <>
      <button ref={plus} className="btn icon" aria-label="Attach" title="Add files, skills and plugins" aria-haspopup="menu" aria-expanded={open}
        onClick={() => show(!open)}><Paperclip /></button>
      {open && (
        <div ref={menu} className="am" role="menu" aria-label="Add to message" tabIndex={-1} onKeyDown={arrows}>
          <div className="am-group">Attach</div>
          <button className="am-item" role="menuitem" onClick={() => { setSub(''); file.current.click(); }}><Upload />Upload files or images</button>
          {urlItem('github', GH, 'Import from GitHub')}
          {urlItem('figma', FIGMA, 'Import from Figma')}
          {urlKind && (
            <form className="am-url" onSubmit={submit}>
              <input key={urlKind} autoFocus aria-label="Link" autoComplete="off" spellCheck="false" value={url} onChange={e => setUrl(e.target.value)}
                placeholder={urlKind === 'github' ? 'https://github.com/owner/repo' : 'https://www.figma.com/design/…'} />
              <div className="am-row">
                <button type="button" className="am-btn" onClick={() => setUrlKind('')}>Cancel</button>
                <button type="submit" className="am-btn primary" disabled={!okUrl(urlKind, url)}>Attach</button>
              </div>
            </form>
          )}
          <div className="am-sep" role="separator" />
          <div className="am-group">Use in this message</div>
          {subItem('skills', Shapes, 'Skills')}
          {subItem('plugins', Plug, 'Plugins')}
          <input ref={file} type="file" multiple hidden aria-hidden="true" tabIndex={-1}
            onChange={e => { [...e.target.files].forEach(f => add('file', f.name)); e.target.value = ''; show(false); }} />
        </div>
      )}
      {open && sub && (
        <div ref={subEl} className="am-sub" role="menu" aria-label={skills ? 'Skills' : 'Plugins'} onKeyDown={arrows}>
          <div className="am-head">
            <label className="am-search"><Search /><input placeholder={`Search ${sub}`} aria-label={`Search ${sub}`} value={q} onChange={e => setQ(e.target.value.toLowerCase())} /></label>
          </div>
          <div className="am-list">
            {!all.length && skills ? <div className="am-empty">No skills yet · <button onClick={() => { show(false); manage('skills'); }}>Browse or write one</button></div>
              : !src.length ? <div className="am-empty">No {sub} match “{q}”</div>
              : <>{group(L[0], src.filter(it => it.on))}{group(L[1], src.filter(it => !it.on))}</>}
          </div>
          <button className="am-foot" onClick={() => { show(false); manage(sub); }}>
            <span>Manage {sub}</span><small>{skills ? 'Turn on, write or install skills' : 'Connect and turn on plugins'}</small><ArrowUpRight />
          </button>
        </div>
      )}
    </>
  );
}
