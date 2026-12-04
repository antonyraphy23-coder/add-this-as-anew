// Version preview: the window Preview and Changes open from Version history (the owner's design, 3 Dec 2026). Left, Version history itself as its
// versions panel (press a version to show it). Right, the version: its dot, title and, on a second line, when · who · what it changed; a
// Preview / Changes switch (Changes lays it over the current version with a handle to drag); Restore, which asks what to bring back: the whole
// page, or only one section it changed. Under the picture the ask line: Ask in chat / Send put the words in the chat box.
// Opens on Preview; on Changes only from the Changes button. Review: /draft?vp (&vp-mode=changes).
// ponytail: one sample picture, tinted per version (versions.js) to stand in for how each one looked.
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, RotateCcw, ArrowUp, MessageSquareText, ChevronsLeftRight, Eye, FileDiff, Loader2, Hash } from 'lucide-react';
import VersionHistory from '../VersionHistory/VersionHistory.jsx';
import { useVersions, all, lookOf, restore } from '../VersionHistory/versions.js';
import './VersionPreview.css';

const PIC = 'https://cdn.originkit.dev/components/glimmer-vale-poster.jpg';
const kind = (v, CURRENT) => (v.id === CURRENT ? ' cur' : '') + (v.who === 'Claude' ? ' ai' : /^Synced/.test(v.who) ? ' sync' : '');
const changed = v => (v.did || '').split(/, | · /).map(s => [s.replace(/^(Changed|Added) /, ''), /^Added/.test(s) ? 'Added' : 'Changed']);
const lower = w => w.charAt(0).toLowerCase() + w.slice(1);

function Compare({ v, look, now }) {   // this version under the current one, cut at a handle you drag (or ← →)
  const [cut, setCut] = useState(50), stage = useRef(null);
  const drag = e => { const r = stage.current.getBoundingClientRect(), move = ev => setCut(Math.max(5, Math.min(95, ((ev.clientX - r.left) / r.width) * 100))); move(e); const up = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); }; addEventListener('pointermove', move); addEventListener('pointerup', up); };
  return (
    <div className="vp-pic vp-compare" ref={stage} onPointerDown={drag} style={{ '--cut': `${cut}%` }}>
      <img src={PIC} alt="" style={look} /><img className="now" src={PIC} alt="" style={now} />
      <span className="lab l">{v.when}</span><span className="lab r">Current</span>
      <span className="handle" role="slider" tabIndex={0} aria-label="Compare with the current version" aria-valuenow={Math.round(cut)} aria-valuemin={5} aria-valuemax={95}
        onKeyDown={e => { const s = { ArrowLeft: -5, ArrowRight: 5 }[e.key]; if (s) setCut(c => Math.max(5, Math.min(95, c + s))); }}><ChevronsLeftRight /></span>
    </div>
  );
}
function Ask({ tags, setTags, onAsk }) {   // the ask line: sections as tags, then words, Ask in chat and Send
  const [text, setText] = useState('');
  return (
    <form className="vp-ask" onSubmit={e => { e.preventDefault(); onAsk(text); }}>
      {tags.map(t => <button key={t} type="button" className="vp-tag" onClick={() => setTags(l => l.filter(x => x !== t))}><Hash />{t}</button>)}
      <input value={text} onChange={e => setText(e.target.value)} placeholder={tags.length ? 'Use this, or say anything about it' : 'Ask about this version'} aria-label="Ask about this version" />
      <button type="button" className="vp-sec" onClick={() => onAsk(text)}><MessageSquareText />Ask in chat</button>
      <button type="submit" className="vp-send" aria-label="Send" disabled={!text.trim() && !tags.length}><ArrowUp /></button>
    </form>
  );
}

export default function VersionPreview({ start, mode: mode0 = 'view', onClose }) {
  const { V, CURRENT } = useVersions(), ALL = all(V), look = id => lookOf(ALL.find(x => x.id === id)?.look ?? 0);
  const [shown, setShown] = useState(start ?? CURRENT), [mode, setMode] = useState(mode0), [tags, setTags] = useState([]);
  const [asking, setAsking] = useState(false), [what, setWhat] = useState('all'), [busy, setBusy] = useState(false);   // Restore: asking, and what to bring back
  const v = ALL.find(x => x.id === shown) || ALL[0], now = v.id === CURRENT, diff = mode === 'changes' && !now;
  useEffect(() => { const esc = e => e.key === 'Escape' && onClose(); addEventListener('keydown', esc); return () => removeEventListener('keydown', esc); }, [onClose]);
  useEffect(() => { setAsking(false); setWhat('all'); }, [shown]);

  const land = (id, section) => { setBusy(true); setTimeout(() => { restore(id, section); onClose(); }, 700); };   // Restoring… first, then it lands
  const ask = words => {   // to the chat box, not sent; the window closes and the caret waits after the words
    const about = tags.length ? `${tags.join(', ')} in “${v.title}” (${lower(v.when)})` : `the version “${v.title}” (${lower(v.when)})`;
    const q = `About ${about}: ${words.trim()}`;
    onClose();
    requestAnimationFrame(() => { const t = document.querySelector('.chat .composer textarea'); if (!t) return; t.value = q; t.dispatchEvent(new Event('input', { bubbles: true })); t.focus(); t.setSelectionRange(q.length, q.length); });
  };
  const did = !now && changed(v).map(([s, how]) => `${how} ${s}`).join(' · ');

  return createPortal(
    <div className="vp-scrim" onPointerDown={e => e.target === e.currentTarget && onClose()}>
      <div className="vp" role="dialog" aria-modal="true" aria-label="Version preview">
        <aside className="vp-panel">
          <VersionHistory panel shown={shown} onPick={x => setShown(x.id)} />
        </aside>
        <div className="vp-mid">
          <header className="vp-head">
            <span className={`vp-hdot${kind(v, CURRENT)}`} aria-hidden="true" />
            <div><b>{v.title}</b><span>{v.when} · <span className="vh-by">{v.who === 'Claude' && <i className="vh-claude" aria-hidden="true" />}{v.who}</span>{did && <> · {did}</>}</span></div>
            <div className="vp-head-r">
              <div className="vp-seg" role="group" aria-label="Show">{[['view', Eye, 'Preview'], ['changes', FileDiff, 'Changes']].map(([m, I, w]) => (
                <button key={m} type="button" aria-pressed={mode === m} disabled={m === 'changes' && now} title={m === 'changes' && now ? 'This is the current version' : undefined} onClick={() => setMode(m)}><I />{w}</button>))}</div>
              {!now && (
                <span className="vp-restore">
                  <button type="button" className="vp-primary" aria-expanded={asking} onClick={() => setAsking(a => !a)}><RotateCcw />Restore</button>
                  {asking && (
                    <span className="vp-confirm" role="dialog" aria-label="Restore this version">
                      <b>Bring back from this version</b>
                      <span className="vp-opts" role="radiogroup" aria-label="What to bring back">{[['all', 'The whole page', 'As it was here'], ...changed(v).map(([s]) => [s, `Only ${s}`, 'The rest of the page stays as it is now'])].map(([k, t, l]) => (
                        <button key={k} type="button" role="radio" aria-checked={what === k} className={what === k ? 'on' : undefined} onClick={() => setWhat(k)}><i /><span><b>{t}</b><em>{l}</em></span></button>))}</span>
                      <span className="note">Your current version stays in the list, so you can come back to it.</span>
                      <span className="row"><button type="button" className="vp-quiet" disabled={busy} onClick={() => setAsking(false)}>Cancel</button>
                        <button type="button" className="vp-primary sm" aria-busy={busy} onClick={() => { if (!busy) land(v.id, what === 'all' ? undefined : what); }}>
                          {busy ? <><Loader2 className="vp-spin" />{what === 'all' ? 'Restoring…' : 'Bringing back…'}</> : what === 'all' ? 'Restore' : `Bring back ${what}`}</button></span>
                    </span>)}
                </span>)}
            </div>
            <button type="button" className="vp-x" aria-label="Close" onClick={onClose}><X /></button>
          </header>
          {diff ? <Compare key={v.id} v={v} look={look(v.id)} now={look(CURRENT)} /> : <div className="vp-pic"><img src={PIC} alt={`How the page looked: ${v.title}`} style={look(v.id)} /></div>}
          <Ask tags={tags} setTags={setTags} onAsk={ask} />
        </div>
      </div>
    </div>, document.body);
}
