// The MCPs & skills palette over Home: one field to search or paste, then your own, popular picks and what's added.
// It takes over the sidebar row (and the prompt menu's "Manage") from outside, so the shared builder-app code stays as it is.
import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Check, ChevronDown, ChevronRight, CornerDownLeft, PenLine, Plug, Plus, Search, Shapes, Trash2, X } from 'lucide-react';
import { update, useExt } from '../../builder-app/components/PluginsSkills/store.js';
import BrandMark from '../../builder-app/components/PluginsSkills/BrandMark.jsx';
import { POPULAR, allItems, detect, isBuiltIn, keyOf, listOf, nameFor, slug } from './catalog.js';
import './palette.css';

const KIND = { mcp: 'MCP', skill: 'Skill' };
const EXAMPLES = [
  ['Server URL', 'https://mcp.linear.app/mcp'],
  ['GitHub link', 'https://github.com/anthropics/skills/tree/main/skills/frontend-design'],
  ['npx command', 'npx skills add benjitaylor/skills'],
];
const STARTERS = [
  ['Brand voice', 'When writing any words for my site', 'Write short, friendly sentences.\nSay “you”, not “users”.\nAvoid jargon and exclamation marks.'],
  ['Button style', 'When adding or changing a button', 'Start every label with a verb.\nUse three words or fewer.\nShow only one main button per section.'],
  ['Launch check', 'When I say a page is ready to publish', 'Check every link works.\nCheck the page on a phone.\nList anything missing before I publish.'],
];
const MARKS = {
  Figma: 'M15.852 8.981h-4.588V0h4.588c2.476 0 4.49 2.014 4.49 4.49s-2.014 4.491-4.49 4.491zM12.735 7.51h3.117c1.665 0 3.019-1.355 3.019-3.019s-1.355-3.019-3.019-3.019h-3.117V7.51zm0 1.471H8.148c-2.476 0-4.49-2.014-4.49-4.49S5.672 0 8.148 0h4.588v8.981zm-4.587-7.51c-1.665 0-3.019 1.355-3.019 3.019s1.354 3.02 3.019 3.02h3.117V1.471H8.148zm4.587 15.019H8.148c-2.476 0-4.49-2.014-4.49-4.49s2.014-4.49 4.49-4.49h4.588v8.98zM8.148 8.981c-1.665 0-3.019 1.355-3.019 3.019s1.355 3.019 3.019 3.019h3.117V8.981H8.148zM8.172 24c-2.489 0-4.515-2.014-4.515-4.49s2.014-4.49 4.49-4.49h4.588v4.441c0 2.503-2.047 4.539-4.563 4.539zm-.024-7.51a3.023 3.023 0 0 0-3.019 3.019c0 1.665 1.365 3.019 3.044 3.019 1.705 0 3.093-1.376 3.093-3.068v-2.97H8.148zm7.704 0h-.098c-2.476 0-4.49-2.014-4.49-4.49s2.014-4.49 4.49-4.49h.098c2.476 0 4.49 2.014 4.49 4.49s-2.014 4.49-4.49 4.49zm-.097-7.509c-1.665 0-3.019 1.355-3.019 3.019s1.355 3.019 3.019 3.019h.098c1.665 0 3.019-1.355 3.019-3.019s-1.355-3.019-3.019-3.019h-.098z',
  Stripe: 'M13.976 9.15c-2.172-.806-3.356-1.426-3.356-2.409 0-.831.683-1.305 1.901-1.305 2.227 0 4.515.858 6.09 1.631l.89-5.494C18.252.975 15.697 0 12.165 0 9.667 0 7.589.654 6.104 1.872 4.56 3.147 3.757 4.992 3.757 7.218c0 4.039 2.467 5.76 6.476 7.219 2.585.92 3.445 1.574 3.445 2.583 0 .98-.84 1.545-2.354 1.545-1.875 0-4.965-.921-6.99-2.109l-.9 5.555C5.175 22.99 8.385 24 11.714 24c2.641 0 4.843-.624 6.328-1.813 1.664-1.305 2.525-3.236 2.525-5.732 0-4.128-2.524-5.851-6.594-7.305h.003z',
  Supabase: 'M11.9 1.036c-.015-.986-1.26-1.41-1.874-.637L.764 12.05C-.33 13.427.65 15.455 2.409 15.455h9.579l.113 7.51c.014.985 1.259 1.408 1.873.636l9.262-11.653c1.093-1.375.113-3.403-1.645-3.403h-9.642z',
  Vercel: 'm12 1.608 12 20.784H0Z',
};

const Tile = ({ it }) => (
  <span className="pta-tile" aria-hidden="true">
    {it.kind === 'skill' ? <Shapes /> : MARKS[it.name] ? <svg viewBox="0 0 24 24" fill="currentColor"><path d={MARKS[it.name]} /></svg> : <BrandMark it={it} />}
  </span>
);

// The app's shared sidebar and prompt menu still say "plugin"; here they say MCP.
const toMcp = s => s.replace(/plugin(s?)/gi, 'MCP$1');
function relabel(host) {
  host.querySelectorAll('.side, .prompt').forEach(box => {
    const walk = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) {
      const n = walk.currentNode;
      if (/plugin/i.test(n.nodeValue) && n.parentElement?.tagName !== 'TEXTAREA') n.nodeValue = toMcp(n.nodeValue);
    }
    ['aria-label', 'title', 'placeholder'].forEach(a => box.querySelectorAll(`[${a}*="plugin" i]`).forEach(el => el.setAttribute(a, toMcp(el.getAttribute(a)))));
  });
}

export default function Palette() {
  useExt();
  const [open, setOpen] = useState(true);
  const [view, setView] = useState('home');        // home | connect | write
  const [q, setQ] = useState('');
  const [swap, setSwap] = useState(false);         // the pasted link is the other kind
  const [showAll, setShowAll] = useState(false);
  const [note, setNote] = useState(null);          // { text, undo }
  const [added, setAdded] = useState(() => new Set(allItems().filter(it => it.on || (it.kind === 'skill' && listOf('skill').some(s => s.name === it.name))).map(keyOf)));
  const [picks, setPicks] = useState(() => new Set(allItems().map(keyOf).filter(k => !added.has(k))));   // kept while open, so rows don't jump
  const [mcp, setMcp] = useState({ name: '', url: '', key: '' });
  const [skill, setSkill] = useState({ name: '', when: '', how: '' });
  const [tried, setTried] = useState(false);
  const root = useRef(null), input = useRef(null), list = useRef(null), addedAt = useRef(null), wasOpen = useRef(false);
  const addedNow = useRef(added);
  addedNow.current = added;

  const show = () => {
    setView('home'); setQ(''); setSwap(false); setShowAll(false); setNote(null); setTried(false);
    setPicks(new Set(allItems().map(keyOf).filter(k => !addedNow.current.has(k))));
    setOpen(true);
  };

  useEffect(() => {
    const host = root.current.parentElement;
    const take = e => {
      if (!e.target.closest?.('.ext-trigger') || (e.type === 'keydown' && e.key !== 'Enter' && e.key !== ' ')) return;
      e.preventDefault(); e.stopPropagation(); show();
    };
    const manage = e => { e.stopImmediatePropagation(); show(); };
    host.addEventListener('click', take, true);
    host.addEventListener('keydown', take, true);
    window.addEventListener('ok:ext:manage', manage, true);
    relabel(host);
    const seen = new MutationObserver(() => relabel(host));
    seen.observe(host, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['aria-label', 'title', 'placeholder'] });
    return () => {
      host.removeEventListener('click', take, true);
      host.removeEventListener('keydown', take, true);
      window.removeEventListener('ok:ext:manage', manage, true);
      seen.disconnect();
    };
  }, []);

  // Home can't be reached while the palette is open; closing gives the focus back to the row
  useEffect(() => {
    const host = root.current.parentElement, home = host.querySelector('.builder-screen');
    if (home) home.inert = open;
    if (!open) {
      if (wasOpen.current) host.querySelector('.ext-trigger')?.focus({ preventScroll: true });
      wasOpen.current = false;
      return;
    }
    wasOpen.current = true;
    const esc = e => { if (e.key === 'Escape') { e.preventDefault(); setOpen(false); } };
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('keydown', esc); if (home) home.inert = false; };
  }, [open]);
  useEffect(() => {
    if (open && document.hasFocus()) root.current.querySelector('[data-start]')?.focus({ preventScroll: true });
  }, [open, view]);

  const type = v => { setQ(v); setSwap(false); if (list.current) list.current.scrollTop = 0; };
  const fill = v => { type(v); input.current?.focus(); };

  const put = it => {
    update(() => {
      const L = listOf(it.kind), have = L.find(x => x.name === it.name);
      if (have) have.on = true;
      else L.push({ name: it.name, desc: it.desc, meta: it.meta, on: true });
    });
    setAdded(s => new Set(s).add(keyOf(it)));
  };
  const drop = it => {
    update(() => {
      const L = listOf(it.kind), at = L.findIndex(x => x.name === it.name);
      if (at < 0) return;
      L[at].on = false;
      if (!isBuiltIn(it)) L.splice(at, 1);
    });
    setAdded(s => { const n = new Set(s); n.delete(keyOf(it)); return n; });
  };
  const add = it => { put(it); setNote({ text: `${it.name} added`, undo: () => drop(it) }); };
  const remove = it => { drop(it); setNote({ text: `${it.name} removed`, undo: () => put(it) }); input.current?.focus(); };
  const flip = it => update(() => { const x = listOf(it.kind).find(y => y.name === it.name); if (x) x.on = !x.on; });
  const has = it => added.has(keyOf(it));

  const items = allItems(), mine = items.filter(has);
  const words = q.trim().toLowerCase(), seen = detect(q);
  const findNamed = (kind, name) => items.find(i => i.kind === kind && i.name.toLowerCase() === name.toLowerCase());

  let found = null;
  if (seen && !seen.partial) {
    const kind = swap ? (seen.kind === 'mcp' ? 'skill' : 'mcp') : seen.kind, name = nameFor(kind, seen.raw) || KIND[kind];
    found = findNamed(kind, name) || { kind, name, desc: `From ${seen.src}`, meta: seen.src };
  }
  const score = it => { const n = it.name.toLowerCase(); return n.startsWith(words) ? 0 : n.includes(words) ? 1 : 2; };
  const hits = words && !seen ? items.filter(it => `${it.name} ${it.desc} ${KIND[it.kind]}s`.toLowerCase().includes(words)).sort((a, b) => score(a) - score(b)) : [];
  const fresh = items.filter(it => picks.has(keyOf(it)));
  const popular = POPULAR.map(k => fresh.find(it => keyOf(it) === k)).filter(Boolean);
  const shown = showAll ? [...popular, ...fresh.filter(it => !popular.includes(it))] : popular;

  const go = (v, name = '') => {
    setTried(false); setNote(null);
    if (name && v === 'connect') setMcp(m => ({ ...m, name }));
    if (name && v === 'write') setSkill(s => ({ ...s, name }));
    setView(v);
  };

  // Arrows move through the rows, Enter presses one; from the field Enter takes the first result
  const keys = e => {
    const rows = [...(list.current?.querySelectorAll('[data-item]') || [])], at = document.activeElement;
    const i = rows.findIndex(r => r === at || r.parentElement.contains(at));
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (e.key === 'ArrowDown') rows[Math.min(i < 0 ? (words && rows.length > 1 ? 1 : 0) : i + 1, rows.length - 1)]?.focus();
      else if (i > 0) rows[i - 1].focus();
      else input.current?.focus();
    } else if (e.key === 'Enter' && at === input.current && words && !e.nativeEvent.isComposing) {
      e.preventDefault(); rows[0]?.click();
    } else if (at !== input.current && !e.metaKey && !e.ctrlKey && !e.altKey && ((e.key.length === 1 && e.key !== ' ') || e.key === 'Backspace')) {
      input.current?.focus();
    }
  };

  // mode "pick": Add, then Added · otherwise a switch once it's added
  const row = (it, mode, first) => {
    const on = has(it), sw = on && mode !== 'pick';
    return (
      <div key={keyOf(it)} className={`pta-row${first ? ' is-first' : ''}`}>
        <button type="button" data-item className="pta-main" role={sw ? 'switch' : undefined} aria-checked={sw ? it.on : undefined} aria-disabled={on && !sw ? true : undefined}
          aria-label={`${sw ? 'Use' : on ? 'Added:' : 'Add'} ${it.name}, ${KIND[it.kind]}. ${it.desc}`} onClick={() => (sw ? flip(it) : on ? null : add(it))}>
          <Tile it={it} />
          <span className="pta-text">
            <span className="pta-name"><span>{it.name}</span><span className="pta-kind">{KIND[it.kind]}</span></span>
            <span className="pta-desc">{it.desc}</span>
          </span>
          {sw ? <span className="pta-switch" /> : on ? <span className="pta-done"><Check />Added</span> : <span className="pta-add"><Plus />Add</span>}
        </button>
        {sw && mode === 'mine' && <button type="button" className="pta-icon" aria-label={`Remove ${it.name}`} title="Remove" onClick={() => remove(it)}><Trash2 /></button>}
      </div>
    );
  };
  const own = (v, Icon, name, desc, pre) => (
    <div className="pta-row">
      <button type="button" data-item className="pta-main" onClick={() => go(v, pre)}>
        <span className="pta-tile" aria-hidden="true"><Icon /></span>
        <span className="pta-text"><span className="pta-name"><span>{name}</span></span><span className="pta-desc">{desc}</span></span>
        <ChevronRight className="pta-go" />
      </button>
    </div>
  );
  const ownRows = pre => (
    <>
      {own('connect', Plug, 'Connect any MCP', 'All you need is its server URL', pre)}
      {own('write', PenLine, 'Write a skill', 'Tell the AI how you like things done', pre)}
    </>
  );
  const seeAdded = () => { setQ(''); requestAnimationFrame(() => { if (list.current && addedAt.current) list.current.scrollTop = addedAt.current.offsetTop; }); };
  const close = <button type="button" className="pta-icon" aria-label="Close" onClick={() => setOpen(false)}><X /></button>;

  const home = (
    <div style={{ display: 'contents' }} onKeyDown={keys}>
      <header className="pta-head">
        <div><h2 id="pta-title">MCPs &amp; skills</h2><p>MCPs connect your tools. Skills teach the AI how you work.</p></div>
        {close}
      </header>
      <label className="pta-field">
        <Search aria-hidden="true" />
        <input ref={input} data-start value={q} onChange={e => type(e.target.value)} placeholder="Search, or paste any link" aria-label="Search, or paste any link"
          autoComplete="off" autoCapitalize="off" spellCheck="false" enterKeyHint="go" />
        {q && <button type="button" className="pta-icon" aria-label="Clear" onClick={() => fill('')}><X /></button>}
      </label>
      <div className="pta-try"><span>Try pasting a</span>
        {EXAMPLES.map(([label, v]) => <button type="button" key={label} title={v} onClick={() => fill(v)}>{label}</button>)}
      </div>

      <div className="pta-list" ref={list}>
        {found ? (
          <div className="pta-found" aria-live="polite">
            <div className="pta-found-top">
              <Tile it={found} />
              <span className="pta-text">
                <span className="pta-name"><span>{found.name}</span><span className="pta-kind">{KIND[found.kind]}</span></span>
                <span className="pta-desc">{seen.via} · {seen.src}</span>
              </span>
              {has(found) ? <span className="pta-done"><Check />Already added</span>
                : <button type="button" data-item className="pta-primary" onClick={() => { add(found); fill(''); }}>Add {KIND[found.kind] === 'MCP' ? 'MCP' : 'skill'}<CornerDownLeft /></button>}
            </div>
            <p>{found.kind === 'mcp' ? 'This looks like an MCP. It lets the AI use this tool.' : 'This looks like a skill. The AI will follow it when it fits.'}
              <button type="button" className="pta-swap" onClick={() => setSwap(!swap)}>{found.kind === 'mcp' ? 'It’s a skill' : 'It’s an MCP'}</button></p>
          </div>
        ) : seen ? (
          <p className="pta-none" role="status">Keep going. Paste the whole link or command and we’ll work out what it is.</p>
        ) : words ? (
          <>
            {hits.length ? <><h3><span>Results</span><span>{hits.length}</span></h3>{hits.map((it, i) => row(it, 'find', i === 0))}</>
              : <p className="pta-none" role="status">“{q.trim()}” isn’t in our list, but you can still add it.</p>}
            <h3>Add your own</h3>
            {ownRows(hits.length ? '' : q.trim())}
          </>
        ) : (
          <>
            <h3>Add your own</h3>
            {ownRows('')}
            {shown.length > 0 && <h3>{showAll ? 'Everything you can add' : 'Popular'}</h3>}
            {shown.map(it => row(it, 'pick'))}
            {!showAll && fresh.length > popular.length && (
              <div><button type="button" data-item className="pta-more" onClick={() => { setShowAll(true); input.current?.focus({ preventScroll: true }); }}><ChevronDown /><span>Show {fresh.length - popular.length} more</span></button></div>
            )}
            <h3 ref={addedAt}><span>Added</span><span>{mine.length}</span></h3>
            {mine.length ? mine.map(it => row(it, 'mine')) : <p className="pta-none">Nothing yet. What you add shows up here.</p>}
          </>
        )}
      </div>

      <footer className="pta-foot">
        <div className="pta-status" role="status">
          {note ? <><span>{note.text}</span><button type="button" onClick={() => { note.undo(); setNote(null); input.current?.focus(); }}>Undo</button></>
            : <button type="button" onClick={seeAdded}>See {mine.length} added</button>}
        </div>
        <div className="pta-keys" aria-hidden="true"><span><kbd>↑</kbd><kbd>↓</kbd>Move</span><span><kbd>↵</kbd>Select</span><span><kbd>Esc</kbd>Close</span></div>
      </footer>
    </div>
  );

  const writing = view === 'write';
  const url = detect(/^https?:\/\//i.test(mcp.url.trim()) ? mcp.url : `https://${mcp.url.trim()}`);
  const taken = writing ? mine.some(i => i.kind === 'skill' && i.name === slug(skill.name)) : mine.some(i => i.kind === 'mcp' && i.name.toLowerCase() === mcp.name.trim().toLowerCase());
  const bad = writing
    ? { name: !slug(skill.name) ? 'Give it a name.' : taken && 'You already have a skill with this name.', when: !skill.when.trim() && 'Say when the AI should use it.', how: !skill.how.trim() && 'Write at least one instruction.' }
    : { name: !mcp.name.trim() ? 'Give it a name.' : taken && 'You already have an MCP with this name.', url: (!mcp.url.trim() || !url || url.partial) && 'Enter the full server URL, like https://mcp.example.com.' };
  const submit = e => {
    e.preventDefault(); setTried(true);
    const wrong = Object.keys(bad).find(k => bad[k]);
    if (wrong) { e.currentTarget.elements.namedItem(wrong)?.focus(); return; }
    if (writing) { add({ kind: 'skill', name: slug(skill.name), desc: skill.when.trim(), meta: 'Written by you' }); setSkill({ name: '', when: '', how: '' }); }
    else { add({ kind: 'mcp', name: mcp.name.trim(), desc: `From ${url.src}`, meta: url.src }); setMcp({ name: '', url: '', key: '' }); }   // ponytail: the key goes to the server once connecting is real
    setQ(''); setTried(false); setView('home');
  };
  const field = (data, set, k, label, hint, props = {}) => {
    const { rows, ...rest } = props, Tag = rows ? 'textarea' : 'input', err = tried && bad[k];
    return (
      <label className="pta-label">{label}
        <Tag className="pta-input" name={k} rows={rows} value={data[k]} onChange={e => set({ ...data, [k]: e.target.value })} aria-invalid={err ? true : undefined} autoComplete="off" {...rest} />
        {(err || hint) && <small className={err ? 'is-bad' : ''}>{err || hint}</small>}
      </label>
    );
  };
  const form = (
    <form className="pta-form" onSubmit={submit} noValidate>
      <header className="pta-head">
        <button type="button" className="pta-back" onClick={() => { setTried(false); setView('home'); }}><ArrowLeft />Back</button>
        <div><h2 id="pta-title">{writing ? 'Write a skill' : 'Connect any MCP'}</h2>
          <p>{writing ? 'Explain it like you would to a new teammate.' : 'Find the server URL in your tool’s help pages.'}</p></div>
        {close}
      </header>
      <div className="pta-body" key={view}>
        {writing ? (
          <>
            <div className="pta-try"><span>Start from</span>
              {STARTERS.map(([name, when, how]) => <button type="button" key={name} onClick={() => setSkill({ name, when, how })}>{name}</button>)}</div>
            {field(skill, setSkill, 'name', 'Name', '', { placeholder: 'Brand voice', 'data-start': true })}
            {field(skill, setSkill, 'when', 'When should the AI use it?', '', { placeholder: 'When writing any words for my site' })}
            {field(skill, setSkill, 'how', 'What should it do?', '', { rows: 5, placeholder: 'Write short, friendly sentences.' })}
          </>
        ) : (
          <>
            {field(mcp, setMcp, 'url', 'Server URL', '', { placeholder: 'https://mcp.example.com', inputMode: 'url', spellCheck: false, autoCapitalize: 'off', 'data-start': true })}
            {field(mcp, setMcp, 'name', 'Name', 'What you want to call it.', { placeholder: 'Company docs' })}
            {field(mcp, setMcp, 'key', 'Access key (optional)', 'Only if your tool gave you one.', { type: 'password', autoComplete: 'new-password' })}
          </>
        )}
      </div>
      <footer className="pta-foot"><button type="submit" className="pta-primary">{writing ? 'Add skill' : 'Add MCP'}</button></footer>
    </form>
  );

  return (
    <div ref={root}>
      {open && (
        <div className="pta-scrim" onMouseDown={e => { if (e.target === e.currentTarget) { e.preventDefault(); setOpen(false); } }}>
          <div className="pta" role="dialog" aria-modal="true" aria-labelledby="pta-title" data-surface="overlay">{view === 'home' ? home : form}</div>
        </div>
      )}
    </div>
  );
}
