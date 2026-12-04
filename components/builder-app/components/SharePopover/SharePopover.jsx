// Share button for the draft top bar and its popover (final design, 2026-12-02 — "A · Raised card"):
// title + description · invite (email field with a role select inside, Invite beside it) · people with access (role select per person,
// Remove access in it) · "How you work together" in its own raised card (Live / Sync) · darker footer: link access + Copy link.
// Review: ?share opens it; ?share=solo · inviting · menu · copied for a state. state (lab): 'default' · 'solo' · 'inviting' · 'menu' · 'copied' pins one state. ponytail: sample people, nothing is sent; the real list comes from the project's members.
import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Link2, X, ArrowLeftRight, Check } from 'lucide-react';
import './SharePopover.css';

const ME = { id: 'me', name: 'Antony', role: 'Owner · you', email: 'antony@originkit.app', access: 'Owner' };
const TEAM = [
  { id: 'maya', name: 'Maya Chen', role: 'Designer', email: 'maya@originkit.app', access: 'Editor' },
  { id: 'jonas', name: 'Jonas Weber', role: 'Developer', email: 'jonas@originkit.app', access: 'Viewer' },
  { id: 'leo', name: 'Leo Park', role: 'Product', email: 'leo@originkit.app', access: 'Viewer' },
];
const ROLES = [['Editor', 'Editor', 'Can edit and share'], ['Viewer', 'Viewer', 'Can view only']];
const PERSON_OPTS = [...ROLES, ['remove', 'Remove access', null, true]];
const LINK = [['invited', 'Only those invited', 'Only people you add can open it'], ['view', 'Anyone with the link', 'Can view'], ['edit', 'Anyone with the link can edit', 'Can view and edit']];
const isEmail = s => /^[^\s@,]+@[^\s@,]+\.[^\s@,]+$/.test(s.trim());

// design-system select: a raised trigger that opens the popover's own list (not the browser's menu).
// The list is drawn at popover level (so the scrolling people list can't clip it); see <Menu>.
function Select({ id, value, options, onOpen, openId, label, cls = 'sp-select' }) {
  const shown = (options.find(o => o[0] === value) || [value, value])[1];
  const isOpen = openId === id;
  return (
    <button type="button" className={`${cls}${isOpen ? ' is-open' : ''}`} aria-haspopup="listbox" aria-expanded={isOpen} aria-label={`${label}: ${shown}`}
      onClick={e => onOpen(isOpen ? null : { id, el: e.currentTarget })}
      onKeyDown={e => { if (e.key === 'ArrowDown') { e.preventDefault(); onOpen({ id, el: e.currentTarget }); } }}>
      <span>{shown}</span><ChevronDown />
    </button>
  );
}

// options: [value, label, description?, danger?]. Arrow keys move, Enter picks, Esc closes.
function Menu({ menu, host, options, value, onPick, onClose }) {
  const ref = useRef(null);
  const [pos, setPos] = useState(null);
  useEffect(() => {
    const a = menu.el.getBoundingClientRect(), h = host.getBoundingClientRect();
    const below = a.bottom - h.top + 4;
    const tall = ref.current?.offsetHeight || 0;
    const up = h.top + below + tall > innerHeight - 8;   // no room below: open upward
    setPos({ top: up ? a.top - h.top - 4 - tall : below, right: h.right - a.right });
    ref.current?.querySelector('[aria-selected="true"], [role="option"]')?.focus({ preventScroll: true });
  }, [menu, host]);
  const move = (e, d) => { const items = [...ref.current.querySelectorAll('[role="option"]')]; const i = items.indexOf(document.activeElement); items[(i + d + items.length) % items.length]?.focus(); e.preventDefault(); };
  return (
    <div ref={ref} className="sp-menu" role="listbox" style={pos ? { top: pos.top, right: pos.right } : { visibility: 'hidden' }}
      onKeyDown={e => { if (e.key === 'ArrowDown') move(e, 1); if (e.key === 'ArrowUp') move(e, -1); if (e.key === 'Escape') { e.stopPropagation(); onClose(true); } }}>
      {options.map(([v, t, d, danger]) => (
        <div key={v}>
          {danger && <div className="sp-msep" />}
          <button type="button" role="option" aria-selected={v === value} className={`sp-mi${danger ? ' danger' : ''}`} onClick={() => { onPick(v); onClose(true); }}>
            <span className="ck">{v === value && <Check />}</span><span><b>{t}</b>{d && <em>{d}</em>}</span>
          </button>
        </div>
      ))}
    </div>
  );
}

export default function SharePopover({ state: pinned, freeze = false }) {
  const state = pinned || new URLSearchParams(location.search).get('share') || undefined;   // ?share=solo | inviting | menu | copied
  const [open, setOpen] = useState(() => !!state || new URLSearchParams(location.search).has('share'));
  const [people, setPeople] = useState(state === 'solo' ? [] : TEAM);
  const [email, setEmail] = useState(state === 'inviting' ? 'kai@studio.com, rae@studio.com' : '');
  const [role, setRole] = useState('Editor');
  const [mode, setMode] = useState('Sync');
  const [link, setLink] = useState('invited');
  const [copied, setCopied] = useState(state === 'copied');
  const [menu, setMenu] = useState(null);   // { id, el } — which select's list is open
  const [more, setMore] = useState(false);   // people list scrolls: fade its bottom edge
  const list2 = useRef(null);
  const btn = useRef(null), box = useRef(null);

  useEffect(() => {
    if (!open || freeze) return;
    const esc = e => { if (e.key === 'Escape') { setOpen(false); btn.current?.focus(); } };
    const away = e => { if (!box.current?.contains(e.target) && !btn.current?.contains(e.target)) setOpen(false); else if (!e.target.closest('.sp-menu, .sp-select, .sp-ghost')) setMenu(null); };
    addEventListener('keydown', esc); addEventListener('pointerdown', away);
    return () => { removeEventListener('keydown', esc); removeEventListener('pointerdown', away); };
  }, [open, freeze]);

  useEffect(() => {   // lab 'menu' state: open Jonas's list once the popover has rendered
    if (state !== 'menu' || !open) return;
    const el = box.current?.querySelector('[data-person="jonas"] .sp-select');
    if (el) setMenu({ id: 'jonas', el });
  }, [state, open]);
  // fade the list's bottom edge while there is more below
  const fade = () => { const l = list2.current; if (l) setMore(l.scrollHeight - l.scrollTop - l.clientHeight > 2); };
  useEffect(fade);

  const list = email.split(/[,\s]+/).filter(Boolean);
  const valid = list.length > 0 && list.every(isEmail);
  const invite = e => {
    e.preventDefault(); if (!valid) return;
    setPeople(p => [...p, ...list.map(x => ({ id: x, name: x.split('@')[0], role: 'Invited', email: x, access: role }))]);
    setEmail('');
  };
  const setAccess = (id, v) => setPeople(p => (v === 'remove' ? p.filter(x => x.id !== id) : p.map(x => (x.id === id ? { ...x, access: v } : x))));
  const copy = () => { navigator.clipboard?.writeText(`${location.origin}/s/glimmer-vale`); setCopied(true); setTimeout(() => setCopied(false), 1600); };
  const close = () => { setOpen(false); btn.current?.focus(); };
  const closeMenu = refocus => { const el = menu?.el; setMenu(null); if (refocus) el?.focus(); };
  const menuProps = { onOpen: setMenu, openId: menu?.id };

  return (
    <>
      <button ref={btn} className={`btn btn-outline sp-trigger${open ? ' is-open' : ''}`} aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(o => !o)}>
        <img className="av" src="/assets/avatar.png" alt="" />Share
      </button>
      {open && (
        <div ref={box} className="sp" role="dialog" aria-label="Share project">
          <header className="sp-head">
            <div><h3>Share project</h3></div>
            <button type="button" className="sp-x" aria-label="Close" onClick={close}><X /></button>
          </header>

          <form className="sp-invite" onSubmit={invite}>
            <span className="sp-field">
              <input value={email} onChange={e => setEmail(e.target.value)} placeholder="Add people by email" aria-label="Email addresses" spellCheck={false} />
              <Select id="invite" value={role} options={ROLES} label="Role for new people" {...menuProps} />
            </span>
            <button className="sp-go" disabled={!valid}>Invite</button>
          </form>

          <ul ref={list2} className={`sp-people${more ? ' more' : ''}`} onScroll={fade}>
            {[ME, ...people].map(p => (
              <li key={p.id} data-person={p.id}>
                <span className="sp-av" aria-hidden="true">{p.name[0].toUpperCase()}</span>
                <div><b>{p.name}{p.id === 'me' && <i className="you"> (you)</i>}</b><span>{p.email}</span></div>
                {p.access === 'Owner' ? <span className="sp-owner">Owner</span>
                  : <Select id={p.id} value={p.access} options={PERSON_OPTS} label={`${p.name}'s access`} {...menuProps} />}
              </li>
            ))}
          </ul>

          <section className="sp-mode">
            <span className="sp-tile"><ArrowLeftRight /></span>
            <div><b>How you work together</b><span>{mode === 'Live' ? 'One shared copy, live.' : 'Own copies, then sync.'}</span></div>
            <div className="sp-seg" role="group" aria-label="How you work together">
              {['Live', 'Sync'].map(m => <button type="button" key={m} aria-pressed={mode === m} onClick={() => setMode(m)}>{m}</button>)}
            </div>
          </section>

          <footer className="sp-foot">
            <Select id="link" value={link} options={LINK} label="Who can open the link" cls="sp-ghost" {...menuProps} />
            <button type="button" className="sp-link" onClick={copy}>{copied ? <><Check className="ok" />Copied</> : <><Link2 />Copy link</>}</button>
          </footer>

          {menu && (() => {
            const who = people.find(x => x.id === menu.id);
            const [opts, val, pick] = menu.id === 'invite' ? [ROLES, role, setRole]
              : menu.id === 'link' ? [LINK, link, setLink]
              : [PERSON_OPTS, who?.access, v => setAccess(menu.id, v)];
            return <Menu key={menu.id} menu={menu} host={box.current} options={opts} value={val} onPick={pick} onClose={closeMenu} />;
          })()}
        </div>
      )}
    </>
  );
}
