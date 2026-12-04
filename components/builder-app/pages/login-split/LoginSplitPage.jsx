import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Info, Lock, ArrowUp } from 'lucide-react';
import FlameBackground, { ignite } from '../../components/FlameBackground/FlameBackground.jsx';
import ThemeSwitch from '../../components/ThemeSwitch/ThemeSwitch.jsx';
import { withTheme } from '../../lib/theme.js';
import './login-split.css';

// Example prompts typed into the demo bar, flaring the fire as each one "sends"
const PROMPTS = [
  'Ask OriginKit to build your saas startup.',
  'A landing page for a sourdough bakery.',
  'A portfolio for a motion designer.',
  'Invoicing for freelancers, warm and calm.',
];
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

function useTyping() {
  const [text, setText] = useState(() => (reduced() ? PROMPTS[0] : ''));
  useEffect(() => {
    if (reduced()) return;
    let alive = true, timer;
    const wait = ms => new Promise((r, x) => { timer = setTimeout(() => (alive ? r() : x()), ms); });
    (async () => {
      for (let i = 0; ; i = (i + 1) % PROMPTS.length) {
        const t = PROMPTS[i];
        for (let n = 1; n <= t.length; n++) { setText(t.slice(0, n)); await wait(45 + Math.random() * 45); }
        await wait(1400);
        ignite();
        await wait(900);
        for (let n = t.length; n >= 0; n--) { setText(t.slice(0, n)); await wait(18); }
        await wait(400);
      }
    })().catch(() => {}); // rejected wait = unmounted
    return () => { alive = false; clearTimeout(timer); };
  }, []);
  return text;
}

export default function LoginSplitPage() {
  const navigate = useNavigate();
  const typed = useTyping();

  // Continue and the sign-in buttons all lead to Home, with a short flare first
  const submit = e => {
    e.preventDefault();
    if (reduced()) return navigate(withTheme('/'));
    ignite();
    setTimeout(() => navigate(withTheme('/')), 380);
  };

  return (
    <div className="page page-login-split">
      <section className="form-side">
        <form className="form" onSubmit={submit}>
          <img className="logo" src="/assets/logo.svg" alt="OriginKit" />
          <h1>Log in</h1>

          <div className="note">
            <Info />
            <div><b>Log in to use the OriginKit desktop app</b>When you’re done, go back to the app.</div>
          </div>

          <div className="oauth">
            <button type="submit" className="btn secondary">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21.35 11.1H12v2.98h5.35c-.23 1.4-1.66 4.1-5.35 4.1-3.22 0-5.85-2.67-5.85-5.96S8.78 6.26 12 6.26c1.84 0 3.07.78 3.77 1.45l2.57-2.48C16.69 3.7 14.55 2.75 12 2.75 6.89 2.75 2.75 6.89 2.75 12S6.89 21.25 12 21.25c5.34 0 8.88-3.75 8.88-9.04 0-.6-.06-1.06-.14-1.51z" /></svg>
              Continue with Google
            </button>
            <button type="submit" className="btn secondary">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5a9.5 9.5 0 0 0-3 18.52c.48.09.65-.2.65-.46v-1.6c-2.64.57-3.2-1.27-3.2-1.27-.43-1.1-1.06-1.39-1.06-1.39-.86-.59.07-.58.07-.58.95.07 1.45.98 1.45.98.85 1.45 2.22 1.03 2.76.79.09-.61.33-1.03.6-1.27-2.11-.24-4.33-1.05-4.33-4.69 0-1.04.37-1.89.98-2.55-.1-.24-.42-1.21.09-2.52 0 0 .8-.26 2.61.97a9.1 9.1 0 0 1 4.76 0c1.81-1.23 2.61-.97 2.61-.97.51 1.31.19 2.28.09 2.52.61.66.98 1.51.98 2.55 0 3.65-2.23 4.45-4.35 4.68.34.3.65.88.65 1.78v2.64c0 .26.17.56.66.46A9.5 9.5 0 0 0 12 2.5z" /></svg>
              Continue with GitHub
            </button>
            <button type="submit" className="btn secondary">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16.37 12.8c-.02-2.2 1.8-3.26 1.88-3.31-1.03-1.5-2.62-1.7-3.18-1.73-1.35-.14-2.64.8-3.33.8-.69 0-1.74-.78-2.87-.76-1.47.02-2.83.86-3.59 2.17-1.54 2.66-.39 6.6 1.1 8.76.73 1.06 1.6 2.24 2.73 2.2 1.1-.05 1.51-.71 2.84-.71 1.32 0 1.7.71 2.86.69 1.18-.02 1.93-1.07 2.65-2.13.84-1.22 1.18-2.41 1.2-2.47-.03-.01-2.3-.88-2.32-3.5zM14.2 6.33c.6-.73 1.01-1.75.9-2.76-.87.04-1.92.58-2.54 1.31-.56.65-1.05 1.68-.92 2.67.97.08 1.96-.49 2.56-1.22z" /></svg>
              Continue with Apple
            </button>
          </div>

          <div className="or">OR</div>

          <label htmlFor="email">Email</label>
          <input className="input" id="email" type="email" placeholder="Email" autoComplete="email" />
          <button type="submit" className="btn primary">Continue</button>

          <p className="switch">Don’t have an account? <a href="#">Create your account</a></p>
          <p className="sso"><Lock />SSO available on <span>Business and Enterprise</span> plans</p>
        </form>
      </section>

      <section className="fire" aria-hidden="true">
        <FlameBackground />
        <div className="ls-prompt">   {/* not "prompt": that class belongs to the home prompt box */}
          <span className="typed"><span>{typed}</span><span className="caret" /></span>
          <button className="btn send" tabIndex={-1}><ArrowUp /></button>
        </div>
      </section>
      <ThemeSwitch />
    </div>
  );
}
