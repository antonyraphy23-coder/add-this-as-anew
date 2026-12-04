// After a restore: one line at the bottom centre with Undo (DESIGN.md: say what happened with a toast). Goes by itself after 6s.
import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Check } from 'lucide-react';
import { useVersions, undo, dismiss } from './versions.js';

export default function RestoreToast() {
  const { last } = useVersions();
  useEffect(() => { if (!last) return; const t = setTimeout(dismiss, 6000); return () => clearTimeout(t); }, [last]);
  if (!last) return null;
  return createPortal(
    <div className="vh-toast" role="status"><Check /><span>{last.words}</span><button type="button" onClick={undo}>Undo</button></div>, document.body);
}
