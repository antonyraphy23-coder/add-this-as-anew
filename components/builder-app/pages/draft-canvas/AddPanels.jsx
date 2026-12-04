// Panels pinned above the canvas toolbar's + (one per Add option; Media uses the system file picker instead).
//   code  · Paste: code, an `npx shadcn add …` command / registry link, a picture or video link, or a site's address.
//           What you paste is read first; the matching hint lights up. Nothing is added until "Add to canvas".
//   web   · Add a browser: a live https page on the board.     note · a short note.     group · a named group.
// onAdd(frame) gets the new frame's fields ({ name, Icon, code? | url? | img? | note? }).
import { useEffect, useRef, useState } from 'react';
import { X, Code, LayoutGrid, Image as ImageIcon, Globe, NotepadText, Group, Search, ClipboardPaste, Upload, Shapes, Crop, CornerDownLeft, Sparkles } from 'lucide-react';

// Paste panel options for review: ?paste=a (tabs) · b (smart detect) · c (command bar); default = the original hint grid.
const PASTE = new URLSearchParams(location.search).get('paste');

const isUrl = s => /^(https?:\/\/)?[\w-]+(\.[\w-]+)+(\/\S*)?$/i.test(s);
const withHttps = s => (/^https?:\/\//i.test(s) ? s.replace(/^http:/i, 'https:') : `https://${s}`);
// what a paste looks like → which hint lights up
function kindOf(text) {
  const t = text.trim();
  if (!t) return null;
  if (/^(npx|pnpm dlx|bunx)\s+shadcn/i.test(t) || /\/r\/[\w-]+\.json$/i.test(t) || /ui\.shadcn\.com/i.test(t)) return 'shadcn';
  if (isUrl(t) && /\.(png|jpe?g|gif|webp|avif|svg|mp4|webm|mov)(\?.*)?$/i.test(t)) return 'media';
  if (isUrl(t)) return 'site';
  return 'code';
}
const HINTS = [['code', Code, "A component's code"], ['shadcn', LayoutGrid, 'A shadcn command or registry link'], ['media', ImageIcon, 'A picture or video link'], ['site', Globe, "A site's address"]];

function Shell({ title, sub, wide, onClose, children, foot, canAdd, onAdd }) {
  return (
    <div className={`bd-panel-pop${wide ? ' wide' : ''}`} role="dialog" aria-label={title} onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && canAdd) onAdd(); }}>
      <header><div><b>{title}</b><span>{sub}</span></div><button className="bd-px" aria-label="Close" onClick={onClose}><X /></button></header>
      {children}
      <footer>{foot && <span className="bd-pnote">{foot}</span>}<button className="bd-pcancel" onClick={onClose}>Cancel</button><button className="bd-padd" disabled={!canAdd} onClick={onAdd}>Add to canvas</button></footer>
    </div>
  );
}

// turn a paste into the frame it should become
function frameFor(t, k = kindOf(t)) {
  if (k === 'media') return { name: t.split('/').pop().split('?')[0], Icon: ImageIcon, img: withHttps(t) };
  if (k === 'site') return { name: new URL(withHttps(t)).host, Icon: Globe, url: withHttps(t) };
  if (k === 'shadcn') return { name: (t.match(/add\s+(@?[\w/-]+)/) || t.match(/\/r\/([\w-]+)\.json/) || [, 'shadcn component'])[1], Icon: LayoutGrid, code: t };
  return { name: (t.match(/(?:function|const|class)\s+([A-Z]\w*)/) || [, 'Component'])[1], Icon: Code, code: t };
}
const WHAT = {   // detected kind → card copy (B)
  code: [Code, 'Component code', f => `Adds ${f.name} to the board as a live component`],
  shadcn: [LayoutGrid, 'shadcn component', f => `Installs ${f.name} and adds it to the board`],
  media: [ImageIcon, 'Picture or video', f => `Adds ${f.name} to the board`],
  site: [Globe, 'Website', f => `Opens ${f.name} live on the board`],
};

// A · tabs: say what it is first; the field suits the tab
const TABS = [['code', Code, 'Code'], ['shadcn', LayoutGrid, 'shadcn'], ['media', ImageIcon, 'Media link'], ['site', Globe, 'Website']];
function PasteTabs({ onClose, onAdd }) {
  const [tab, setTab] = useState('code'), [text, setText] = useState(''), field = useRef(null);
  useEffect(() => { field.current?.focus(); }, [tab]);
  const t = text.trim(), ok = tab === 'code' ? !!t : tab === 'shadcn' ? !!t : isUrl(t);
  const ph = { shadcn: 'npx shadcn add button  ·  or a registry link', media: 'https://…/photo.jpg  ·  .png .webp .mp4', site: 'example.com' }[tab];
  return (
    <Shell title="Add to canvas" sub="Pick what you're bringing in. Nothing is installed until you add it." wide onClose={onClose} canAdd={ok} onAdd={() => onAdd(frameFor(t, tab))}>
      <div className="bd-ptabs" role="tablist">{TABS.map(([id, Icon, label]) => <button key={id} role="tab" aria-selected={tab === id} onClick={() => { setTab(id); setText(''); }}><Icon />{label}</button>)}</div>
      {tab === 'code' ? (
        <div className="bd-codebox"><div className="bd-lines" aria-hidden="true">{Array.from({ length: Math.max(1, text.split('\n').length) }, (_, i) => <span key={i}>{i + 1}</span>)}</div>
          <textarea ref={field} value={text} onChange={e => setText(e.target.value)} spellCheck={false} placeholder="Paste a component's code" aria-label="Component code" /></div>
      ) : (
        <label className="bd-pfield">{(() => { const I = TABS.find(x => x[0] === tab)[1]; return <I />; })()}<input ref={field} value={text} onChange={e => setText(e.target.value)} placeholder={ph} aria-label={ph} onKeyDown={e => e.key === 'Enter' && ok && onAdd(frameFor(t, tab))} /></label>
      )}
      {tab === 'media' && <p className="bd-pmeta">Got the file on your computer? <button className="bd-plink">Upload it instead</button></p>}
    </Shell>
  );
}

// B · smart detect: one field; a card says what was found and what Add will do
function PasteSmart({ onClose, onAdd }) {
  const [text, setText] = useState(''), field = useRef(null);
  useEffect(() => { field.current?.focus(); }, []);
  const t = text.trim(), k = kindOf(text), f = k && frameFor(t, k), W = k && WHAT[k];
  const grow = e => { const el = e.currentTarget; el.style.height = 'auto'; el.style.height = `${Math.min(el.scrollHeight, 220)}px`; };
  return (
    <Shell title="Paste anything" sub="Code, a shadcn command, a picture link or a site. We'll work out what it is." wide onClose={onClose} canAdd={!!t} onAdd={() => onAdd(f)}>
      <textarea ref={field} className={`bd-smart${k === 'code' || k === 'shadcn' ? ' mono' : ''}`} rows={1} value={text} onInput={grow} onChange={e => setText(e.target.value)} spellCheck={false} placeholder="Paste here…" aria-label="Paste" />
      {W ? (
        <div className="bd-detect" aria-live="polite">
          <span className="bd-dicon">{(() => { const I = W[0]; return <I />; })()}</span>
          <div><span className="bd-dtag"><Sparkles />Detected</span><b>{W[1]} · {f.name}</b><em>{W[2](f)}</em></div>
        </div>
      ) : (
        <ul className="bd-chips">{HINTS.map(([id, Icon, label]) => <li key={id}><Icon />{label.replace(/^A |^An /, '')}</li>)}</ul>
      )}
    </Shell>
  );
}

// C · command bar: compact field; actions underneath; a paste becomes the top result, Enter adds it
function PasteCommand({ onClose, onAdd, onMedia }) {
  const [text, setText] = useState(''), [hi, setHi] = useState(0), field = useRef(null);
  useEffect(() => { field.current?.focus(); }, []);
  const t = text.trim(), k = kindOf(text), f = k && frameFor(t, k);
  const actions = [
    ...(f ? [['result', WHAT[k][0], `Add ${WHAT[k][1].toLowerCase()} · ${f.name}`, '↵', () => onAdd(f)]] : []),
    ['clip', ClipboardPaste, 'Paste from clipboard', '⌘V', async () => { try { setText(await navigator.clipboard.readText()); } catch { field.current?.focus(); } }],
    ['upload', Upload, 'Upload a file', '', onMedia],
    ['browse', Shapes, 'Browse components', '', () => onClose()],
    ['blank', Crop, 'Blank frame', 'F', () => onAdd({ name: 'Frame', Icon: Crop })],
  ].filter(a => !t || a[0] === 'result' || a[2].toLowerCase().includes(t.toLowerCase()));
  const run = i => actions[i]?.[4]();
  return (
    <div className="bd-panel-pop bd-cmd" role="dialog" aria-label="Add to canvas">
      <label className="bd-cmdfield"><Search /><input ref={field} value={text} onChange={e => { setText(e.target.value); setHi(0); }} placeholder="Paste code, a command or a link…" aria-label="Paste or search"
        onKeyDown={e => { if (e.key === 'ArrowDown') { e.preventDefault(); setHi(h => Math.min(h + 1, actions.length - 1)); } if (e.key === 'ArrowUp') { e.preventDefault(); setHi(h => Math.max(h - 1, 0)); } if (e.key === 'Enter') { e.preventDefault(); run(hi); } }} />
        <kbd>esc</kbd></label>
      <ul className="bd-cmdlist" role="listbox">
        {actions.map(([id, Icon, label, k2], i) => (
          <li key={id}><button role="option" aria-selected={i === hi} className={`${i === hi ? 'on' : ''}${id === 'result' ? ' result' : ''}`} onPointerEnter={() => setHi(i)} onClick={() => run(i)}><Icon />{label}{k2 && <kbd>{k2}</kbd>}</button></li>
        ))}
      </ul>
      <footer className="bd-cmdfoot"><span><kbd>↑</kbd><kbd>↓</kbd> move</span><span><kbd>↵</kbd> add</span><span className="bd-pnote">Nothing is installed until you add it.</span></footer>
    </div>
  );
}

export default function AddPanel({ kind, onClose, onAdd, onMedia }) {
  const [text, setText] = useState('');
  const field = useRef(null);
  useEffect(() => { field.current?.focus(); }, [kind]);
  const t = text.trim();

  if (kind === 'code' && PASTE === 'a') return <PasteTabs onClose={onClose} onAdd={onAdd} />;
  if (kind === 'code' && PASTE === 'b') return <PasteSmart onClose={onClose} onAdd={onAdd} />;
  if (kind === 'code' && PASTE === 'c') return <PasteCommand onClose={onClose} onAdd={onAdd} onMedia={onMedia} />;
  if (kind === 'code') {
    const k = kindOf(text), lines = Math.max(1, text.split('\n').length);
    const add = () => {
      if (k === 'media') return onAdd({ name: t.split('/').pop().split('?')[0], Icon: ImageIcon, img: withHttps(t) });
      if (k === 'site') return onAdd({ name: new URL(withHttps(t)).host, Icon: Globe, url: withHttps(t) });
      if (k === 'shadcn') return onAdd({ name: (t.match(/add\s+(@?[\w/-]+)/) || t.match(/\/r\/([\w-]+)\.json/) || [, 'shadcn component'])[1], Icon: LayoutGrid, code: t });
      return onAdd({ name: (t.match(/(?:function|const|class)\s+([A-Z]\w*)/) || [, 'Component'])[1], Icon: Code, code: t });
    };
    return (
      <Shell title="Paste" sub="It's read first: nothing is installed or added until you say." wide onClose={onClose} canAdd={!!t} onAdd={add}>
        <div className="bd-codebox">
          <div className="bd-lines" aria-hidden="true">{Array.from({ length: lines }, (_, i) => <span key={i}>{i + 1}</span>)}</div>
          <textarea ref={field} value={text} onChange={e => setText(e.target.value)} spellCheck={false} aria-label="Paste code, a command or a link"
            placeholder="Paste code, npx shadcn add …, or a link" />
        </div>
        <ul className="bd-hints">{HINTS.map(([id, Icon, label]) => <li key={id} className={k === id ? 'on' : k ? 'dim' : undefined}><Icon />{label}</li>)}</ul>
      </Shell>
    );
  }
  if (kind === 'web') {
    const ok = isUrl(t);
    return (
      <Shell title="Add a browser" sub="A live web page on the canvas, to look at beside your own. https only." onClose={onClose} canAdd={ok}
        foot={t && !ok ? 'That doesn’t look like an address yet.' : 'https:// is added when you leave it off.'}
        onAdd={() => onAdd({ name: new URL(withHttps(t)).host, Icon: Globe, url: withHttps(t) })}>
        <label className="bd-pfield"><Globe /><input ref={field} value={text} onChange={e => setText(e.target.value)} placeholder="example.com" aria-label="Address"
          onKeyDown={e => e.key === 'Enter' && ok && onAdd({ name: new URL(withHttps(t)).host, Icon: Globe, url: withHttps(t) })} /></label>
      </Shell>
    );
  }
  if (kind === 'note') return (
    <Shell title="Add a note" sub="A sticky note on the board, for you and anyone you share it with." onClose={onClose} canAdd={!!t} foot="⌘↩ to add"
      onAdd={() => onAdd({ name: 'Note', Icon: NotepadText, note: t })}>
      <textarea ref={field} className="bd-pnote-area" value={text} onChange={e => setText(e.target.value)} placeholder="Write a note…" aria-label="Note" />
    </Shell>
  );
  if (kind === 'group') return (
    <Shell title="New group" sub="A labelled area to keep related frames together." onClose={onClose} canAdd={!!t}
      onAdd={() => onAdd({ name: t, Icon: Group })}>
      <label className="bd-pfield"><Group /><input ref={field} value={text} onChange={e => setText(e.target.value)} placeholder="Group name, e.g. Mobile screens" aria-label="Group name"
        onKeyDown={e => e.key === 'Enter' && t && onAdd({ name: t, Icon: Group })} /></label>
    </Shell>
  );
  return null;
}
