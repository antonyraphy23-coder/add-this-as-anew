// Splash screen — shown while OriginKit opens or installs an update. Just the fire and the logo.
// Route: /splash (?theme=light for light).
// Opening the app: the entrance plays, holds a moment, then cross-fades into Log in (click to skip).
// ?hold keeps it on screen (canvas review); there a click replays the entrance instead.
// ?update adds "Updating to v…" and a progress bar under the logo; the app continues once it's full.
import { Fragment, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import FlameBackground from '../../components/FlameBackground/FlameBackground.jsx';
import { withTheme } from '../../lib/theme.js';
import './splash.css';

const SHOW_MS = 2600;   // entrance (~1.9s) + a short hold
const UPDATE_MS = 5200; // ponytail: stand-in for a real download/install; the updater reports progress
const VERSION = 'v0.2.25';
const TAGLINE = ['If you can imagine it,', 'you can build it.'];
const TAGLINE_MS = 2200; // ?tagline: the line plays first, then hands over to the logo

export default function SplashPage() {
  const [run, setRun] = useState(0);   // bump to remount = replay the animation
  const [params] = useSearchParams();
  const hold = params.has('hold'), update = params.has('update'), tagline = params.has('tagline');
  const navigate = useNavigate();
  // ponytail: fixed time; in the app this waits for startup / the update to finish, then continues
  const next = () => navigate(withTheme('/login'), { replace: true, viewTransition: true });

  useEffect(() => {
    if (hold) return;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const t = setTimeout(next, update ? UPDATE_MS : reduced ? 1200 : SHOW_MS + (tagline ? TAGLINE_MS : 0));
    return () => clearTimeout(t);
  }, [hold, update, tagline]);   // eslint-disable-line react-hooks/exhaustive-deps

  const withTagline = tagline && !update;
  return (
    <div className={`page page-splash${withTagline ? ' with-tagline' : ''}`} role="status" aria-label={update ? `Updating OriginKit to ${VERSION}` : "OriginKit is starting"} onClick={() => (hold ? setRun(n => n + 1) : next())}>
      <div className="splash-fire" key={`f${run}`}><FlameBackground /></div>
      <div className="splash-brand" key={`b${run}`}>
        <img src="/assets/logo.svg" alt="" />
        <span className="splash-word">OriginKit</span>
      </div>
      {withTagline && (
        <p className="splash-tagline" key={`t${run}`}>{TAGLINE.map((line, l) => (
          <span key={l} className={`splash-tl-${l + 1}`}>
            {line.split(' ').map((w, i) => (
              <Fragment key={i}>{i ? ' ' : ''}<span className="splash-tw" style={{ '--w': l * 5 + i }}>{w}</span></Fragment>
            ))}
            {l === 0 ? ' ' : ''}
          </span>
        ))}</p>
      )}
      {update && (
        <div className={`splash-update${hold ? ' held' : ''}`} key={`u${run}`}>
          <span>Updating to {VERSION}</span>
          <span className="splash-bar" role="progressbar" aria-label={`Updating to ${VERSION}`}><span /></span>
        </div>
      )}
    </div>
  );
}
