import { useEffect } from 'react';

// Close a popover on a click outside `refs` or on Escape. composedPath() keeps working when the click
// target was re-rendered away (e.g. a button swapped for an input) before this listener runs.
export default function useDismiss(open, refs, onClose, onEscape = onClose) {
  useEffect(() => {
    if (!open) return;
    const click = e => { const p = e.composedPath(); if (!refs.some(r => r.current && p.includes(r.current))) onClose(); };
    const key = e => { if (e.key === 'Escape') onEscape(); };
    document.addEventListener('click', click);
    document.addEventListener('keydown', key);
    return () => { document.removeEventListener('click', click); document.removeEventListener('keydown', key); };
  });
}
