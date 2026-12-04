// Assets popover: opens beside the rail's Assets button (anchor). Add images (drop or upload) and browse the project's images.
// ponytail: images are the sample project posters plus anything uploaded this session (object URLs, not saved).
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { X, Search, ImagePlus, Images } from 'lucide-react';
import EmptyState from '../EmptyState/EmptyState.jsx';
import { PROJECTS } from '../../data/projects.js';
import './Assets.css';

const SAMPLE = PROJECTS.filter(p => p.thumb).map(p => ({ name: p.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '.jpg', src: p.thumb, used: true }));

export default function Assets({ anchor, onClose }) {
  const open = !!anchor;
  const [images, setImages] = useState(() => (new URLSearchParams(location.search).has('empty') ? [] : SAMPLE));   // ?empty: a site with no assets yet
  const [q, setQ] = useState('');
  const [over, setOver] = useState(false);
  const input = useRef(null), box = useRef(null), last = useRef(null);

  const close = useRef(onClose); close.current = onClose;   // latest onClose without re-running the effect
  useEffect(() => {
    if (!open) return;
    last.current = document.activeElement; box.current?.querySelector('input[type=search]')?.focus();
    const esc = e => { if (e.key === 'Escape') close.current(); };
    // outside click closes (the Assets button toggles itself, so ignore clicks on it)
    const away = e => { if (!box.current?.contains(e.target) && !(anchor instanceof Element && anchor.contains(e.target))) close.current(); };
    addEventListener('keydown', esc); addEventListener('pointerdown', away);
    return () => { removeEventListener('keydown', esc); removeEventListener('pointerdown', away); last.current?.focus?.(); };
  }, [open, anchor]);
  // sit just right of the rail, top level with the button; measured after layout (?assets review opens before the click)
  const [pos, setPos] = useState(null);
  useLayoutEffect(() => {
    if (!open) return setPos(null);
    const btn = anchor instanceof Element ? anchor : document.querySelector('.rail [aria-label="Assets"]');
    const place = () => { const r = btn.getBoundingClientRect(), top = Math.max(8, r.top - 6); setPos({ left: r.right + 10, top, maxHeight: `calc(100vh - ${top + 12}px)` }); };
    place();
    const id = requestAnimationFrame(place);   // again once the editor layout has settled
    return () => cancelAnimationFrame(id);
  }, [open, anchor]);
  if (!open || !pos) return null;

  const add = files => {
    const imgs = [...files].filter(f => f.type.startsWith('image/')).map(f => ({ name: f.name, src: URL.createObjectURL(f), fresh: true }));
    if (imgs.length) setImages(list => [...imgs, ...list]);
  };
  const shown = images.filter(i => i.name.includes(q.toLowerCase()));

  return (
    <>
      <div className="as" ref={box} style={pos} role="dialog" aria-label="Assets" data-surface="overlay"
        onDragOver={e => { e.preventDefault(); setOver(true); }} onDragLeave={e => { if (!box.current.contains(e.relatedTarget)) setOver(false); }}
        onDrop={e => { e.preventDefault(); setOver(false); add(e.dataTransfer.files); }}>
        <header className="as-head">
          <b>Assets</b><span className="as-count">{images.length} images</span>
          <button className="as-x" aria-label="Close" onClick={onClose}><X /></button>
          <input ref={input} type="file" accept="image/*" multiple hidden onChange={e => { add(e.target.files); e.target.value = ''; }} />
        </header>

        <div className="as-tools"><label className="as-search"><Search /><input type="search" placeholder="Search images" value={q} onChange={e => setQ(e.target.value)} aria-label="Search images" /></label></div>
        <div className="as-body">
          {shown.length ? (
            <ul className="as-grid">
              {shown.map((img, i) => (
                <li key={img.src + i} className="as-item" tabIndex={0} title={img.name}>
                  <div className="as-thumb" style={{ backgroundImage: `url("${img.src}")` }}>{img.fresh && <span className="as-new">New</span>}</div>
                  <span className="as-name">{img.name}</span>
                </li>
              ))}
            </ul>
          ) : q.trim() ? <p className="as-empty">No images match “{q}”.</p>
            : <div className="as-none"><EmptyState compact icon={Images} title="No assets yet" text="Pictures the page shows appear here. Images you attach in the chat show up once the agent puts them on the page." /></div>}
        </div>
        <footer className="as-foot">   {/* drop zone pinned under the scrolling list */}
          <button className={`as-drop${over ? ' over' : ''}`} onClick={() => input.current.click()}>
            <ImagePlus /><span><b>Drop images</b> or click to upload</span>
          </button>
        </footer>
      </div>
    </>
  );
}
