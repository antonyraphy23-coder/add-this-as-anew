// Sidebar split button: New project (onPrompt) + chevron menu:
// Start with a prompt · Upload a folder · Import from GitHub (modal, emit('github:open')) · Join with an invite code.
// Quick-start buttons elsewhere call startWith('folder' | 'github' | 'code') to run the same actions.
import { useEffect, useRef, useState } from 'react';
import { CirclePlus, ChevronDown, MessageCircle, FolderUp, KeyRound } from 'lucide-react';
import { emit, on } from '../../lib/bus.js';
import { GitHubMark } from '../GitHubImport/GitHubImport.jsx';
import './NewProjectMenu.css';

export const startWith = act => (act === 'github' ? emit('github:open') : emit('newmenu:start', act));
const okCode = v => /^[A-Za-z0-9-]{6,}$/.test(v.trim());   // ponytail: format check only, no join API yet

export default function NewProjectMenu({ onPrompt }) {
  const [open, setOpen] = useState(false);
  const [codeOpen, setCodeOpen] = useState(false);
  const [code, setCode] = useState('');
  const [status, setStatus] = useState('');
  const split = useRef(null), more = useRef(null), menu = useRef(null), picker = useRef(null), codeIn = useRef(null);
  const items = () => [...(menu.current?.querySelectorAll('.nm-item') || [])];

  function toggle(v) {
    setOpen(v);
    if (v) { setCodeOpen(false); setStatus(''); } else more.current?.focus({ preventScroll: true });
  }
  function act(a) {
    if (a === 'chat') { toggle(false); onPrompt?.(); }
    if (a === 'folder') picker.current?.click();
    if (a === 'github') { setOpen(false); emit('github:open'); }
    if (a === 'code') { setCodeOpen(true); setStatus(''); }
  }

  useEffect(() => { if (open) items()[0]?.focus(); }, [open]);
  useEffect(() => { if (codeOpen) codeIn.current?.focus(); }, [codeOpen]);
  useEffect(() => {
    if (!open) return;
    const h = e => { if (!split.current?.contains(e.target)) toggle(false); };
    document.addEventListener('click', h);
    return () => document.removeEventListener('click', h);
  }, [open]);
  useEffect(() => on('newmenu:start', a => { setOpen(true); setCodeOpen(false); setStatus(''); act(a); }), []);

  return (
    <div className="split" ref={split}>
      <button className="main-act" id="new-project" title="New project" onClick={onPrompt}><CirclePlus />New project</button>
      <button className="more" ref={more} aria-label="More ways to start" aria-haspopup="menu" aria-controls="new-menu" aria-expanded={open}
        onClick={e => { e.stopPropagation(); toggle(!open); }}><ChevronDown /></button>
      <div className="new-menu" id="new-menu" role="menu" ref={menu} hidden={!open}
        onKeyDown={e => {
          const list = items(), i = list.indexOf(document.activeElement);
          if (e.key === 'Escape') { e.preventDefault(); toggle(false); }
          else if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && i > -1) { e.preventDefault(); list[(i + (e.key === 'ArrowDown' ? 1 : list.length - 1)) % list.length].focus(); }
        }}>
        <button className="nm-item" role="menuitem" onClick={() => act('chat')}><MessageCircle />Start with a prompt</button>
        <div className="nm-sep" role="separator" />
        <div className="nm-label">Bring your existing code</div>
        <button className="nm-item" role="menuitem" onClick={() => act('folder')}><FolderUp />Upload a folder</button>
        <button className="nm-item" role="menuitem" onClick={() => act('github')}><GitHubMark />Import from GitHub</button>
        <div className="nm-sep" role="separator" />
        <button className="nm-item" role="menuitem" data-act="code" onClick={() => act('code')}><KeyRound />Join with an invite code</button>
        <form className="nm-repo nm-code" hidden={!codeOpen}
          onSubmit={e => { e.preventDefault(); if (!okCode(code)) return; setStatus(`Joining ${code.trim().toUpperCase()}…`); setCodeOpen(false); }}>
          <input ref={codeIn} placeholder="Invite code" aria-label="Invite code" autoComplete="off" spellCheck="false" required value={code} onChange={e => setCode(e.target.value)} />
          <div className="nm-row">
            <button type="button" className="nm-btn ghost" onClick={() => { setCodeOpen(false); menu.current?.querySelector('[data-act="code"]')?.focus(); }}>Cancel</button>
            <button type="submit" className="nm-btn primary" disabled={!okCode(code)}>Join</button>
          </div>
        </form>
        <div className="nm-status" role="status" hidden={!status}>{status}</div>
        <input type="file" webkitdirectory="" hidden aria-hidden="true" tabIndex={-1} ref={picker}
          onChange={() => {
            const f = picker.current.files; if (!f[0]) return;
            setStatus(`Uploading “${f[0].webkitRelativePath.split('/')[0]}” · ${f.length} files`);   // ponytail: no upload yet, wire to import API later
          }} />
      </div>
    </div>
  );
}
