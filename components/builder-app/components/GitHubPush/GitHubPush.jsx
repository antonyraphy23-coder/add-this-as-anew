// GitHub button for the draft top bar (before Export) and its popover: connect → name + visibility → pushing steps → pushed → changes → push changes.
// "Disconnect GitHub" (quiet grey text under the main button) swaps the popover for a confirm. <GitHubPush name="site-slug" />
// Pull: when GitHub has commits OriginKit doesn't (devs, agents), the linked view offers Pull — or "Pull, then push" when both sides changed.
// Review: ?gh=connect | form | taken | pushing | pushed | changes | behind | both | confirm opens it in that state.
// ponytail: simulated — no OAuth or API; "taken" names are a sample list, the upload is a timer.
import { useEffect, useRef, useState } from 'react';
import { Lock, Globe, X, Check, LogOut, CircleAlert, ArrowUpRight, ArrowLeft, Ban, RotateCcw, CornerDownLeft, ChevronDown, GitBranch, Copy, ArrowDown, ArrowUp } from 'lucide-react';
import { GitHubMark } from '../GitHubImport/GitHubImport.jsx';
import './GitHubPush.css';

const USER = 'antonyraphy23-coder', FILES = 48, TAKEN = ['portfolio', 'website', 'originkit-builder'];
const STATES = ['connect', 'form', 'taken', 'pushing', 'pushed', 'changes', 'behind', 'both', 'confirm'];
// ponytail: sample edits made after the last push; the real list comes from the site's change history
const CHANGES = [['Edited', 'Home', 'New hero heading'], ['Added', 'About', 'Team section'], ['Edited', 'Contact', 'Form fields']];
// ponytail: sample commits made on GitHub since the last sync (a dev, an agent); the real list comes from the repo
const INCOMING = [['Fix footer links', 'maya', '1h'], ['Add pricing page', 'claude', '40m']];

// state / freeze: the states lab opens one copy per state and holds it there (no upload timer, no outside-click close)
export default function GitHubPush({ name: initial = 'my-site', state, freeze = false }) {
  const review = state || new URLSearchParams(location.search).get('gh');
  const start = STATES.includes(review) ? review : null;
  const [open, setOpen] = useState(!!start);
  const [connected, setConnected] = useState(() => start ? start !== 'connect' : sessionStorage.getItem('ok-gh') === '1');
  const [step, setStep] = useState(['behind', 'both'].includes(start) ? 'changes' : ['pushing', 'pushed', 'changes', 'confirm'].includes(start) ? start : 'form');   // form · pushing · pushed · changes · confirm
  const [update, setUpdate] = useState(false);   // this push sends changes to a linked repo (not the first upload)
  const [local, setLocal] = useState(start !== 'behind');                       // OriginKit has changes to push
  const [incoming, setIncoming] = useState(start === 'behind' || start === 'both');   // GitHub has commits to pull
  const [mode, setMode] = useState('push');   // what the progress view is doing: push · pull
  const [chain, setChain] = useState(false);  // "Pull, then push": push right after the pull
  const [synced, setSynced] = useState(false);   // the done card after a pull-only sync
  const total = mode === 'pull' ? INCOMING.length : update ? CHANGES.length : FILES;
  const [back, setBack] = useState('form');   // where Cancel on the confirm returns to
  const [name, setName] = useState(start === 'taken' ? 'portfolio' : initial.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''));   // "Glimmer Vale" → glimmer-vale
  const [priv, setPriv] = useState(true);
  const [sent, setSent] = useState(start === 'pushing' ? 32 : 0);
  const btn = useRef(null), box = useRef(null);

  const repo = name.trim().toLowerCase().replace(/[^a-z0-9._-]+/g, '-');
  const [checked, setChecked] = useState(repo);   // the name as of the last typing pause
  useEffect(() => { const t = setTimeout(() => setChecked(repo), 400); return () => clearTimeout(t); }, [repo]);
  const taken = TAKEN.includes(checked) && checked === repo;

  // Esc / outside click close; focus moves into the popover and back to the button
  useEffect(() => {
    if (!open || freeze) return;
    box.current?.querySelector('[data-autofocus], input, button.ghp-go:not(:disabled)')?.focus({ preventScroll: true });
    const esc = e => { if (e.key === 'Escape') { setOpen(false); btn.current?.focus(); } };
    const away = e => { if (!box.current?.contains(e.target) && !btn.current?.contains(e.target)) setOpen(false); };
    addEventListener('keydown', esc); addEventListener('pointerdown', away);
    return () => { removeEventListener('keydown', esc); removeEventListener('pointerdown', away); };
  }, [open, step, connected]);

  // the upload keeps going with the popover closed
  useEffect(() => {
    if (step !== 'pushing' || freeze) return;
    if (sent >= total) {
      const t = setTimeout(() => {
        if (mode === 'pull') {
          setIncoming(false);
          if (chain) { setChain(false); setMode('push'); setUpdate(true); setSent(0); return; }   // pulled; now push on top
          setSynced(true); setStep('pushed'); return;
        }
        setLocal(false); setSynced(false); setStep('pushed');
      }, 400);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => setSent(n => Math.min(total, n + (mode === 'pull' || update ? 1 : 4))), mode === 'pull' || update ? 350 : 120);
    return () => clearTimeout(t);
  }, [step, sent, total, update, mode, chain]);

  // ponytail: stands in for editing the site after a push — closing the Pushed popover brings back "changes to push"
  useEffect(() => { if (!open && step === 'pushed') { setLocal(true); setStep('changes'); } }, [open]);   // eslint-disable-line react-hooks/exhaustive-deps

  const [copied, setCopied] = useState(false);
  const copyUrl = () => { navigator.clipboard?.writeText(`https://github.com/${USER}/${repo}`); setCopied(true); setTimeout(() => setCopied(false), 1500); };
  const connect = () => { sessionStorage.setItem('ok-gh', '1'); setConnected(true); setStep('form'); };
  const push = (asUpdate = false) => { setMode('push'); setUpdate(asUpdate); setSent(0); setStep('pushing'); };
  const pull = (then = false) => { setMode('pull'); setChain(then); setSent(0); setStep('pushing'); };
  const disconnect = () => { sessionStorage.removeItem('ok-gh'); setConnected(false); setStep('form'); };
  const askDisconnect = () => { setBack(step); setStep('confirm'); };

  const close = () => { setOpen(false); btn.current?.focus(); };

  // title row: logo, title, ×
  // Share-style header: title + one-line description, close on the right
  const Title = ({ children, sub }) => (
    <header className="ghp-head"><div><h3>{children}</h3>{sub && <p>{sub}</p>}</div>
      <button type="button" className="ghp-x" aria-label="Close" onClick={close}><X /></button></header>
  );
  // footer band, stacked: full-width main action, then a quiet centred Disconnect GitHub
  const Leave = ({ children }) => <footer className="ghp-band">{children}<button type="button" className="ghp-leave" onClick={askDisconnect} title={`Signed in as ${USER}`}>Disconnect GitHub</button></footer>;

  let body;
  if (!connected) body = (
    <>
      <Title sub="Keep this site's code in a repository you own.">Push to GitHub</Title>
      <button className="ghp-btn ghp-go wide" onClick={connect}><GitHubMark className="ghp-mark" />Connect GitHub</button>
    </>
  );
  else if (step === 'confirm') body = (
    <>
      <header className="ghp-head"><button className="ghp-x back" aria-label="Back" onClick={() => setStep(back)}><ArrowLeft /></button><div><h3>Disconnect GitHub?</h3><p>Here is what changes.</p></div></header>
      <ul className="ghp-facts">
        <li><Check className="ok" /><span><b>Your repositories stay on GitHub.</b> Nothing is deleted.</span></li>
        <li><Ban /><span>OriginKit stops pushing changes from this site.</span></li>
        <li><RotateCcw /><span>You can reconnect any time.</span></li>
      </ul>
      <div className="ghp-foot"><button className="ghp-btn" data-autofocus onClick={() => setStep(back)}>Cancel</button><button className="ghp-btn danger" onClick={disconnect}><LogOut />Disconnect</button></div>
    </>
  );
  else if (step === 'pushing') body = (
    <>
      <Title sub="You can close this. We'll keep going.">{mode === 'pull' ? 'Pulling from GitHub' : 'Pushing to GitHub'}</Title>
      <div className="ghp-progress">
        <div className="row"><span>{mode === 'pull' ? <>Pulling commits into <b>{repo}</b></> : <>Uploading {update ? 'changes' : 'files'} to <b>{repo}</b></>}</span><span className="count">{sent} / {total}</span></div>
        <span className="ghp-bar" role="progressbar" aria-valuenow={sent} aria-valuemin={0} aria-valuemax={total} aria-label={mode === 'pull' ? 'Pull progress' : 'Upload progress'}><i style={{ width: `${(sent / total) * 100}%` }} /></span>
      </div>
    </>
  );
  else if (step === 'pushed') body = (
    // the result as a small repo card: status in the title, what now exists on GitHub, its address to copy
    <>
      <Title sub={synced ? 'Pulled the latest from GitHub.' : 'Your code is in this repository.'}>{synced ? `${repo} is up to date` : update ? `${CHANGES.length} changes pushed` : `${repo} is on GitHub`}</Title>
      <div className="ghp-card">
        <div className="top"><span className="path"><span className="owner">{USER}</span><i className="sl">/</i><b>{repo}</b></span>
          <span className="ghp-badge">{priv ? <Lock /> : <Globe />}{priv ? 'Private' : 'Public'}</span></div>
        <div className="meta"><GitBranch />main<span>·</span>{synced ? `pulled ${INCOMING.length} commits` : update ? `${CHANGES.length} changes` : `${FILES} files`}<span>·</span>just now</div>
        <button type="button" className="ghp-copy" onClick={copyUrl} aria-label="Copy repository address">
          <span>github.com/{USER}/{repo}</span>{copied ? <Check className="ok" /> : <Copy />}</button>
      </div>
      <a className="ghp-btn ghp-go wide" href={`https://github.com/${USER}/${repo}`} target="_blank" rel="noreferrer">Open on GitHub<ArrowUpRight /></a>
    </>
  );
  else if (step === 'changes') body = (
    <>
      <Title sub="Linked to your repository.">GitHub</Title>
      <div className="ghp-repo">
        <div className="top">
          <a href={`https://github.com/${USER}/${repo}`} target="_blank" rel="noreferrer"><span className="owner">{USER}</span><i className="sl">/</i><b className="name">{repo}</b><ArrowUpRight /></a>
          <span>2h ago</span>
        </div>
        {incoming && <details className="ghp-changes in">
          <summary><ArrowDown className="dir" />{INCOMING.length} new commits on GitHub<ChevronDown /></summary>
          <ul>{INCOMING.map(([msg, who, when]) => (
            <li key={msg}><b>{msg}</b><span>{who} · {when} ago</span></li>
          ))}</ul>
        </details>}
        {local && <details className="ghp-changes">
          <summary><ArrowUp className="dir" />{CHANGES.length} changes to push<ChevronDown /></summary>
          <ul>{CHANGES.map(([kind, page, what]) => (
            <li key={page}><b>{page}</b><span>{kind.toLowerCase()} · {what.toLowerCase()}</span></li>
          ))}</ul>
        </details>}
      </div>
      {incoming && local && <p className="ghp-sub" style={{ margin: 0 }}>Pull first, so your changes go on top of theirs.</p>}
      <Leave>{incoming && local ? <button className="ghp-btn ghp-go" onClick={() => pull(true)}>Pull, then push</button>
        : incoming ? <button className="ghp-btn ghp-go" onClick={() => pull(false)}>Pull {INCOMING.length} commits</button>
        : <button className="ghp-btn ghp-go" onClick={() => push(true)}>Push {CHANGES.length} changes</button>}</Leave>
    </>
  );
  else body = (
    // 2a: labelled name (green owner + Disconnect inside the field), labelled visibility toggle, full-width push
    <form className="ghp-form" onSubmit={e => { e.preventDefault(); if (repo && !taken) push(); }}>
      <Title sub="Create a repository with this site's code.">Push to GitHub</Title>
      <div className="ghp-label"><label htmlFor="ghp-name">Repository name</label>
        <span className={`ghp-field ghp-own${taken ? ' err' : ''}`}>
          <span className="owner" title={`Pushing as ${USER}`}>{USER}<i>/</i></span>
          <input id="ghp-name" value={name} onChange={e => setName(e.target.value)} spellCheck={false}
            aria-invalid={taken} aria-describedby={taken ? 'ghp-err' : undefined} />
        </span>
      </div>
      {taken && <div className="ghp-msg danger" role="alert" id="ghp-err"><CircleAlert /><div><b>This name is already taken.</b>
        <span className="try">Try instead <button type="button" className="ghp-suggest" onClick={() => setName(`${repo}-site`)}>{repo}-site<CornerDownLeft /></button></span></div></div>}
      <div className="ghp-label"><span id="ghp-vis">Who can see it</span>
        <div className="ghp-seg ghp-seg-ds" role="group" aria-labelledby="ghp-vis">
          <button type="button" aria-pressed={priv} onClick={() => setPriv(true)} title="Only you, and people you invite on GitHub"><Lock />Private</button>
          <button type="button" aria-pressed={!priv} onClick={() => setPriv(false)} title="Anyone on the internet can see the code"><Globe />Public</button>
        </div>
      </div>
      <Leave><button className="ghp-btn ghp-go" disabled={!repo || taken}>Create and push</button></Leave>
    </form>
  );

  return (
    <>
      <button ref={btn} className={`icon-btn ghp-trigger${open ? ' is-open' : ''}`} aria-label={step === 'changes' ? (incoming ? `GitHub, ${INCOMING.length} commits to pull` : `GitHub, ${CHANGES.length} changes to push`) : step === 'pushing' ? 'GitHub, pushing' : 'GitHub'} title="GitHub" aria-haspopup="dialog" aria-expanded={open}
        onClick={() => setOpen(o => !o)}>
        <GitHubMark className="ghp-mark" />{!open && (step === 'pushing' || step === 'changes') && <span className={`ghp-busy${step === 'changes' ? ' waiting' : ''}`} aria-hidden="true" />}
      </button>
      {open && <div ref={box} className="ghp-pop ghp-git" role="dialog" aria-label="GitHub">{body}</div>}
    </>
  );
}
