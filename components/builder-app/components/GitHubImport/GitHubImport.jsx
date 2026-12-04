// Import from GitHub modal: connect (or paste a public link) → pick a repository → importing → (failed).
// <GitHubImportHost /> once per home page. Opens on emit('github:open', 'connect' | 'repos') and on
// ?ghs=connect | repos | importing | error (for canvas frames; 'importing' holds on the install step,
// 'error' shows a failed install, neither persists its tab). acme-studio/launch-page always fails, to demo it.
// <GitHubMark className /> is the GitHub logo used by the New project menu, quick buttons and Getting started.
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { X, Link, Search, Lock, ArrowUpRight, Check, LoaderCircle, TriangleAlert, Sparkles, RotateCcw } from 'lucide-react';
import { on } from '../../lib/bus.js';
import { tabs } from '../../lib/tabs.js';
import { withTheme } from '../../lib/theme.js';
import './GitHubImport.css';

export const GitHubMark = ({ className }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.5a9.5 9.5 0 0 0-3 18.52c.48.09.65-.2.65-.46v-1.6c-2.64.57-3.2-1.27-3.2-1.27-.43-1.1-1.06-1.39-1.06-1.39-.86-.59.07-.58.07-.58.95.07 1.45.98 1.45.98.85 1.45 2.22 1.03 2.76.79.09-.61.33-1.03.6-1.27-2.11-.24-4.33-1.05-4.33-4.69 0-1.04.37-1.89.98-2.55-.1-.24-.42-1.21.09-2.52 0 0 .8-.26 2.61.97a9.1 9.1 0 0 1 4.76 0c1.81-1.23 2.61-.97 2.61-.97.51 1.31.19 2.28.09 2.52.61.66.98 1.51.98 2.55 0 3.65-2.23 4.45-4.35 4.68.34.3.65.88.65 1.78v2.64c0 .26.17.56.66.46A9.5 9.5 0 0 0 12 2.5z" /></svg>
);
const GH = () => <GitHubMark className="gh-mark" />;

// ponytail: sample data; the real list comes from the GitHub App installation (repos the user granted), newest push first
const ACCOUNT = 'your-account';
const REPOS = [
  ['your-account', 'originkit-site', 'Static HTML', '16h ago', 1], ['your-account', 'component-library', 'Vite', '2d ago', 1], ['acme-studio', 'marketing-site', 'Next.js', '3d ago', 1],
  ['your-account', 'portfolio', 'Astro', '4d ago', 0], ['acme-studio', 'docs', 'Next.js', '1w ago', 0], ['your-account', 'motion-sections', 'Next.js', '3w ago', 1],
  ['acme-studio', 'launch-page', 'Vite', '1mo ago', 0],
].map(([owner, name, fw, ago, priv]) => ({ owner, name, fw, ago, priv }));
const isLink = v => /^(https:\/\/)?github\.com\/[\w.-]+\/[\w.-]+\/?$/.test(v.trim());
const slug = v => v.trim().replace(/^(https:\/\/)?github\.com\//, '').replace(/\/$/, '');

const STAGES = ['Cloning repository', 'Installing dependencies', 'Starting preview'];
const FAILED = ['Couldn’t clone the repository', 'Couldn’t install dependencies', 'Preview didn’t start'];
// ponytail: canned failure for the demo repo; the real log tail comes from the import job
const FAILS = { 'acme-studio/launch-page': { at: 1, log: ['npm ERR! code ERESOLVE', 'npm ERR! Could not resolve dependency:', 'npm ERR! peer react@"^18" from @acme/ui@2.4.1', 'npm ERR! Found: react@19.1.0'], why: 'A package needs React 18, but the project uses React 19.' } };

const ghs = new URLSearchParams(location.search).get('ghs');

function Row({ r, meta, onImport }) {
  return (
    <div className="gh-row">
      <div>
        <span className="gh-name"><span><span className="own">{r.owner}/</span>{r.name}</span>{r.priv ? <Lock className="gh-lock" aria-label="Private" /> : null}</span>
        <div className="gh-meta">{meta}</div>
      </div>
      <button className="gh-btn" onClick={() => onImport(`${r.owner}/${r.name}`)}>Import</button>
    </div>
  );
}

export function GitHubImportHost() {
  const navigate = useNavigate();
  const [shown, setShown] = useState(false);
  const [step, setStep] = useState('connect');
  const [filter, setFilter] = useState('');
  const [url, setUrl] = useState('');
  const [job, setJob] = useState(null);   // { name, href, at, back, fail? } while importing / failed
  const jobRef = useRef(null), shownRef = useRef(false), timer = useRef(0), lastFocus = useRef(null), box = useRef(null);
  const connected = useRef(/^(repos|importing|error)$/.test(ghs) || sessionStorage.getItem('ok-gh') === '1');   // ponytail: stand-in for a real OAuth / GitHub App install
  const setJ = j => { jobRef.current = j; setJob(j); };
  const show = v => { shownRef.current = v; setShown(v); };

  function open(at) {
    lastFocus.current = document.activeElement;
    setStep(at || (connected.current ? 'repos' : 'connect')); setFilter(''); setUrl(''); show(true);
  }
  function close() { clearTimeout(timer.current); setJ(null); show(false); lastFocus.current?.focus?.(); }
  function background() { show(false); lastFocus.current?.focus?.(); }   // keeps the job running; the tab shows progress
  const dismiss = () => (step === 'importing' ? background() : close());

  // failed: tab stops spinning, the card comes back (even from the background) on the error
  function fail(j, f) {
    tabs.setBusy(j.href, false);
    if (!shownRef.current) { lastFocus.current = document.activeElement; show(true); }
    setJ({ ...j, fail: f, at: f.at }); setStep('error');
  }
  // ponytail: no import API yet; timed stages. The project tab appears (busy) as soon as Import is pressed.
  // Card open at the end → go to the project. Sent to the background → the tab stops spinning and waits for a click.
  function importRepo(name, hold, back = step) {
    const short = name.split('/').pop(), href = withTheme(`/draft/new?t=${encodeURIComponent(short)}`);
    tabs.add({ name: short, href }, { persist: !hold }); tabs.setBusy(href, true);
    const j = { name, href, at: hold ? 1 : 0, back };
    setJ(j); setStep('importing');
    if (hold === 'error') return fail(j, FAILS['acme-studio/launch-page']);
    if (hold) return;
    const tick = () => {
      const cur = jobRef.current; if (!cur || cur.href !== href) return;
      if (!tabs.list().some(t => t.href === href)) return close();   // its tab was closed with × → import cancelled
      const next = { ...cur, at: cur.at + 1 };
      const f = FAILS[name]; if (f && next.at === f.at) return fail(next, f);
      setJ(next);
      if (next.at < STAGES.length) { timer.current = setTimeout(tick, 1100); return; }
      setJ(null);
      if (shownRef.current) setTimeout(() => navigate(href), 500);
      else tabs.setBusy(href, false);   // ready: spinner off, click the tab to open it
    };
    timer.current = setTimeout(tick, 1100);
  }
  function stop() { clearTimeout(timer.current); const j = jobRef.current; if (j) tabs.remove(j.href); setStep(j?.back || 'repos'); setJ(null); }   // back to where Import was pressed

  useEffect(() => on('github:open', at => open(typeof at === 'string' ? at : undefined)), []);
  useEffect(() => {
    if (ghs === 'importing') { open('repos'); importRepo('your-account/originkit-site', true, 'repos'); }
    else if (ghs === 'error') { open('repos'); importRepo('acme-studio/launch-page', 'error', 'repos'); }
    else if (ghs) open(ghs === 'repos' ? 'repos' : 'connect');
    return () => clearTimeout(timer.current);
  }, []);
  // focus the step's main control when it appears
  useEffect(() => {
    if (!shown) return;
    box.current?.querySelector(step === 'error' ? '[data-gh="fix"]' : step === 'importing' ? '[data-gh="bg"]' : '[data-gh="q"], [data-gh="connect"]')?.focus();
  }, [shown, step]);

  if (!shown) return null;
  const closeX = <button className="gh-x" onClick={dismiss} aria-label="Close"><X /></button>;
  const doImport = n => importRepo(n);
  let view;
  if (step === 'error' && job?.fail) {
    const { name, at, fail: f } = job;
    view = (
      <div className="gh-connect gh-prog gh-fail">
        <div className="gh-logo"><TriangleAlert /></div><h2>Import failed</h2><p className="gh-repo">{name}</p>
        <ol className="gh-stages">{STAGES.map((t, i) => (
          <li key={t} className={i < at ? 'done' : i === at ? 'bad' : ''}><span className="gh-st" aria-hidden="true">{i < at ? <Check /> : i === at ? <X /> : null}</span>{i === at ? FAILED[i] : t}</li>
        ))}</ol>
        <p className="gh-why">{f.why}</p>
        <pre className="gh-log" aria-label="Error log">{f.log.join('\n')}</pre>
        <div className="gh-pact">
          <button className="gh-btn" data-gh="fix" onClick={() => {
            const u = new URL(job.href, location.href);
            u.searchParams.set('ask', `Importing ${name} failed while installing dependencies:\n${f.log.join('\n')}\nPlease fix it.`);
            navigate(u.pathname + u.search);
          }}><Sparkles />Ask the agent to fix</button>
          <div className="gh-two">
            <button className="gh-btn ghost" onClick={() => { const { name: n, href, back } = job; tabs.remove(href); setStep(back); importRepo(n, false, back); }}><RotateCcw />Retry</button>{/* ponytail: the demo repo fails again */}
            <button className="gh-btn ghost" onClick={stop}>Cancel</button>
          </div>
        </div>
      </div>
    );
  } else if (step === 'importing' && job) {
    const { name, at } = job, pct = Math.round(Math.min(at + .5, STAGES.length) / STAGES.length * 100);
    view = (
      <div className="gh-connect gh-prog">
        <div className="gh-logo"><GH /></div><h2>Importing</h2><p className="gh-repo">{name}</p>
        <div className="gh-pbar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow={pct} aria-label="Import progress"><span style={{ width: `${pct}%` }} /></div>
        <ol className="gh-stages">{STAGES.map((t, i) => (
          <li key={t} className={i < at ? 'done' : i === at ? 'now' : ''}><span className="gh-st" aria-hidden="true">{i < at ? <Check /> : i === at ? <LoaderCircle /> : null}</span>{t}</li>
        ))}</ol>
        <div className="gh-pact"><button className="gh-btn" data-gh="bg" onClick={background}>Continue in background</button><button className="gh-btn ghost" onClick={stop}>Cancel import</button></div>
        <p className="gh-tip">The project tab is already open. It stops spinning when it’s ready.</p>
      </div>
    );
  } else if (step === 'repos') {
    const list = REPOS.filter(r => `${r.owner}/${r.name}`.toLowerCase().includes(filter.toLowerCase()));
    const l = isLink(filter) && slug(filter);
    view = (<>
      <div className="gh-head"><div><h2><GH />Import from GitHub</h2><p>Pick a repository or paste a link. Any web framework works.</p></div>{closeX}</div>
      <div className="gh-body">
        <label className="gh-field"><Search /><input data-gh="q" placeholder="Search repositories, or paste a link" aria-label="Search repositories" value={filter} onChange={e => setFilter(e.target.value)} /></label>
        <div className="gh-list">
          {l ? <Row r={{ owner: l.split('/')[0], name: l.split('/')[1] }} meta="From link" onImport={doImport} /> : null}
          {list.map(r => <Row key={r.owner + r.name} r={r} meta={`${r.fw} · ${r.ago}`} onImport={doImport} />)}
          {!list.length && !l ? <div className="gh-empty">No repositories match.</div> : null}
        </div>
      </div>
      <div className="gh-foot"><span>Signed in as <b>{ACCOUNT}</b> · <a href="#" onClick={e => e.preventDefault() /* ponytail: opens the GitHub App settings page */}>Missing a repo?<ArrowUpRight /></a></span><button className="gh-btn ghost" onClick={close}>Cancel</button></div>
    </>);
  } else {
    view = (
      <div className="gh-connect">{closeX}
        <div className="gh-logo"><GH /></div><h2>Import from GitHub</h2>
        <p>Connect your account to pick a repository. OriginKit only sees the repos you choose.</p>
        <button className="gh-btn big" data-gh="connect" onClick={() => { connected.current = true; sessionStorage.setItem('ok-gh', '1'); setStep('repos'); }}><GH />Connect GitHub</button>
        <div className="gh-or">or paste a public repository link</div>
        <form onSubmit={e => { e.preventDefault(); if (isLink(url)) importRepo(slug(url)); }}>
          <label className="gh-field"><Link /><input name="url" placeholder="https://github.com/owner/repo" aria-label="GitHub repository link" value={url} onChange={e => setUrl(e.target.value)} /></label>
          <button className="gh-btn" disabled={!isLink(url)}>Import</button>
        </form>
      </div>
    );
  }
  return (<>
    <div className="gh-scrim" onClick={dismiss} />
    <div className="gh" ref={box} role="dialog" aria-modal="true" aria-label="Import from GitHub" data-surface="overlay"
      onKeyDown={e => { if (e.key === 'Escape') { e.preventDefault(); dismiss(); } }}>{view}</div>
  </>);
}
