// <ThemeSwitch /> — Light / Dark segmented switch for the log-in screens (fixed, top-right).
// Dark is the default; light is ?theme=light. Switching reloads so <html data-theme> and the fire repaint.
import { isLight } from '../../lib/theme.js';
import './ThemeSwitch.css';

const Sun = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>
);
const Moon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" /></svg>
);

export default function ThemeSwitch() {
  const light = isLight();
  const pick = toLight => {
    if (toLight === light) return;
    const u = new URL(location.href);
    toLight ? u.searchParams.set('theme', 'light') : u.searchParams.delete('theme');
    location.assign(u.pathname + u.search + u.hash);
  };
  return (
    <div className="theme-switch" role="group" aria-label="Theme">
      <button type="button" aria-label="Light" aria-pressed={light} onClick={() => pick(true)}><Sun /></button>
      <button type="button" aria-label="Dark" aria-pressed={!light} onClick={() => pick(false)}><Moon /></button>
    </div>
  );
}
