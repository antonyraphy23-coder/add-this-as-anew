// Version history: the preview bar's ⋯ sub-menu (the owner's design, 3 Dec 2026), and the versions panel of the version preview window.
// A timeline, newest first, grouped by day: a dot per version by who made it (amber Claude, a ring for a synced copy from a teammate or another
// Mac, filled grey you, white the current one), its title saying what changed, when · who, and the sections it touched. Press a version to pick
// it: it rises as a card with Preview · Changes · Restore in one joined row; Restore asks in the row ("Restoring…", then it lands).
// Small changes between two versions fold into one row. More below: a fade with "4 older ⌄", which scrolls to them.
// Review: /draft?vh opens it; &vh-state=loading|empty shows those.
// panel: drawn as the window's versions panel (its own header, no Back, no action row: the window's header has them). shown / onPick: the
// window's version. onPreview / onChanges(version) open the window; onRestored closes the menu after a restore.
import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, ChevronDown, Loader2, Eye, FileDiff, RotateCcw } from 'lucide-react';
import { useVersions, all, restore } from './versions.js';
import './VersionHistory.css';

const who = v => (v.who === 'Claude' ? ' ai' : /^Synced/.test(v.who) ? ' sync' : '');
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export default function VersionHistory({ state = 'list', onBack, onPreview, onChanges, onRestored, panel = false, shown, onPick }) {
  const { V, CURRENT } = useVersions();
  const [picked, setPicked] = useState(CURRENT), [asking, setAsking] = useState(null), [busy, setBusy] = useState(false), [open, setOpen] = useState(false);
  const sel = shown ?? picked, cur = v => v.id === CURRENT;
  const go = id => { setBusy(true); setTimeout(() => { setBusy(false); setAsking(null); restore(id); onRestored?.(); }, 700); };   // busy keeps the button's look

  // scrolled: a rule under the header · below: how many versions sit under the fold, for "N older"
  const root = useRef(null), [below, setBelow] = useState(0), [scrolled, setScrolled] = useState(false);
  const list = () => root.current?.querySelector('.vh-list');
  const edges = () => {
    const l = list(); if (!l) return;
    const bottom = l.getBoundingClientRect().bottom - 8, rows = [...l.querySelectorAll('.vh-row, .vh-stack > button')];
    setScrolled(l.scrollTop > 2);
    setBelow(l.scrollTop + l.clientHeight < l.scrollHeight - 2 ? Math.max(1, rows.filter(r => r.getBoundingClientRect().top > bottom - 20).length) : 0);
  };
  useEffect(() => { edges(); const l = list(); if (!l) return; const ro = new ResizeObserver(edges); ro.observe(l); [...l.children].forEach(c => ro.observe(c)); return () => ro.disconnect(); });
  useEffect(() => {   // the picked version, or its Restore question, scrolls fully into view inside the list
    const l = list(), r = l?.querySelector('.vh-row:has(.vh-ask)') || (asking == null && l?.querySelector('.vh-row.sel'));
    if (!l || !r) return;
    const lb = l.getBoundingClientRect(), rb = r.getBoundingClientRect(), pad = 8;
    const d = rb.bottom > lb.bottom - pad ? Math.min(rb.bottom - lb.bottom + pad, rb.top - lb.top - pad) : rb.top < lb.top + pad ? rb.top - lb.top - pad : 0;
    if (d) l.scrollBy({ top: d, behavior: reduced() ? 'auto' : 'smooth' });
  }, [asking, picked]);   // eslint-disable-line react-hooks/exhaustive-deps
  const more = () => { const l = list(); l.scrollBy({ top: l.clientHeight - 64, behavior: reduced() ? 'auto' : 'smooth' }); };

  const row = v => {
    const on = sel === v.id;
    return (
      <li key={v.id} className={`vh-row${cur(v) ? ' cur' : ''}${on ? ' sel' : ''}${who(v)}`} tabIndex={0} onClick={() => { setPicked(v.id); setAsking(null); onPick?.(v); }}>
        <span className="vh-dot" aria-hidden="true" />
        <div className="vh-words">
          <b>{v.title}</b>
          <span className="vh-meta"><span>{v.when}</span><i>·</i><span className="vh-by">{v.who === 'Claude' && <i className="vh-claude" aria-hidden="true" />}{v.who}</span></span>
          <span className="vh-did">{v.did}</span>
          {(cur(v) || v.published) && <span className="vh-tags">{cur(v) && <span className="vh-curpill">Current</span>}{v.published && <span className="vh-pub" data-tip={v.published}>Published</span>}</span>}
          {on && asking !== v.id && !panel && (
            <div className="vh-bar">
              <button type="button" onClick={e => { e.stopPropagation(); onPreview?.(v); }}><Eye />Preview</button>
              <button type="button" onClick={e => { e.stopPropagation(); onChanges?.(v); }}><FileDiff />Changes</button>
              {!cur(v) && <button type="button" onClick={e => { e.stopPropagation(); setAsking(v.id); }}><RotateCcw />Restore</button>}
            </div>)}
          {asking === v.id && (
            <div className="vh-ask" role="group" aria-label="Restore this version">
              <p>Restore this version? Your current version stays in the list.</p>
              <div><button type="button" className="vh-quiet" disabled={busy} onClick={e => { e.stopPropagation(); setAsking(null); }}>Cancel</button>
                <button type="button" className="vh-go" aria-busy={busy} onClick={e => { e.stopPropagation(); if (!busy) go(v.id); }}>{busy ? <><Loader2 className="vh-spin" />Restoring…</> : 'Restore'}</button></div>
            </div>)}
        </div>
      </li>
    );
  };
  const fold = s => (
    <li key={s.id} className={`vh-stack${open ? ' open' : ''}`}>
      <button type="button" aria-expanded={open} onClick={() => setOpen(o => !o)}><ChevronRight className="chev" /><span><b>{s.count} small changes</b><em>{s.did}</em></span></button>
      {open && <ul>{s.items.map(row)}</ul>}
    </li>
  );

  const days = [...new Set(V.map(v => v.day || 'Today'))];
  const body = state === 'loading' ? <ul className="vh-list">{[0, 1, 2].map(i => <li key={i} className="vh-skel"><i /><span><i /><i /></span></li>)}</ul>
    : state === 'empty' ? <p className="vh-none">No versions yet. Each change you or Claude make shows here.</p>
    : <div className="vh-list">{days.map(d => <section key={d}><h4><span>{d}</span></h4><ul>{V.filter(v => (v.day || 'Today') === d).map(v => (v.stack ? fold(v) : row(v)))}</ul></section>)}</div>;

  return (
    <div ref={root} onScrollCapture={edges} className={`vh${panel ? ' panel' : ''}${scrolled ? ' scrolled' : ''}`} role="dialog" aria-label="Version history" data-surface="overlay">
      <header>{!panel && <button type="button" className="vh-back" aria-label="Back" onClick={onBack}><ChevronLeft /></button>}<b>{panel ? 'Versions' : 'Version history'}</b>
        {state === 'list' && <span className="n">{all(V).length}</span>}</header>
      {body}
      {state === 'list' && below > 0 && asking == null && <div className="vh-more"><button type="button" onClick={more}>{below} older<ChevronDown /></button></div>}
    </div>
  );
}
