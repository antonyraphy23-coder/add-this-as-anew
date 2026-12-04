// Publish button for the draft top bar and its popover, on the GitHub / Share shell (GitHubPush.css):
// first publish (pick the address) → publishing → live (address to copy, Visit site) → changes to publish (Update) →
// Unpublish? confirm. Unpublish is a quiet full-width text action in the footer band.
// Review: ?publish opens it (?publish=live · changes · confirm … for a state). published: the project is already live. state / freeze pin one state for the states lab.
// ponytail: simulated — nothing is deployed; publishing is a timer.
import { useEffect, useRef, useState } from 'react';
import { Loader2, X, Check, Copy, Globe, ArrowUpRight, EyeOff, RotateCcw,  Pencil, ChartLine } from 'lucide-react';
import '../GitHubPush/GitHubPush.css';
import './PublishPopover.css';

const HOST = 'originkit.site', CHANGES = 3;
const STATES = ['first', 'publishing', 'live', 'changes', 'confirm'];

export default function PublishPopover({ name = 'my-site', published = false, state, freeze = false }) {
  const review = STATES.includes(state) ? state : new URLSearchParams(location.search).get('publish');
  const start = STATES.includes(review) ? review : null;
  const [open, setOpen] = useState(!!state || review !== null);
  const [step, setStep] = useState(start || (published ? 'live' : 'first'));
  const [slug, setSlug] = useState(name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''));
  const [sent, setSent] = useState(state === 'publishing' ? 2 : 0);
  const [update, setUpdate] = useState(false);
  const [copied, setCopied] = useState(false);
  const btn = useRef(null), box = useRef(null), slugRef = useRef(null);
  const url = `${slug}.${HOST}`, TOTAL = 12;

  useEffect(() => {
    if (!open || freeze) return;
    const esc = e => { if (e.key === 'Escape') { setOpen(false); btn.current?.focus(); } };
    const away = e => { if (!box.current?.contains(e.target) && !btn.current?.contains(e.target)) setOpen(false); };
    addEventListener('keydown', esc); addEventListener('pointerdown', away);
    return () => { removeEventListener('keydown', esc); removeEventListener('pointerdown', away); };
  }, [open, freeze]);

  useEffect(() => {   // publishing runs on with the popover closed
    if (step !== 'publishing' || freeze) return;
    if (sent >= TOTAL) { const t = setTimeout(() => setStep('live'), 400); return () => clearTimeout(t); }
    const t = setTimeout(() => setSent(n => n + 1), 150);
    return () => clearTimeout(t);
  }, [step, sent, freeze]);

  const publish = (asUpdate = false) => { setUpdate(asUpdate); setSent(0); setStep('publishing'); };
  const copy = () => { navigator.clipboard?.writeText(`https://${url}`); setCopied(true); setTimeout(() => setCopied(false), 1500); };
  const close = () => { setOpen(false); btn.current?.focus(); };
  const live = ['live', 'changes'].includes(step) || (step === 'publishing' && update);
  const busy = step === 'publishing';   // publishing: same view, the white button shows a spinner
  const Busy = ({ label }) => <><Loader2 className="pb-spin" />{label}</>;

  const Title = ({ children, sub }) => (
    <header className="ghp-head"><div><h3>{children}</h3>{sub && <p>{sub}</p>}</div>
      <button type="button" className="ghp-x" aria-label="Close" onClick={close}><X /></button></header>
  );
  const Band = ({ children, quiet }) => (
    <footer className="ghp-band">{children}{quiet && <button type="button" className="ghp-leave" onClick={quiet[1]}>{quiet[0]}</button>}</footer>
  );
  const Address = () => (
    <div className="ghp-card pb-site">
      <div className="top"><span className="path"><Globe className="pb-globe" /><b>{url}</b></span><span className="pb-live">Live</span></div>
      <div className="meta">Published {step === 'changes' ? '2 hours ago' : 'just now'}</div>
      <button type="button" className="ghp-copy" onClick={copy} aria-label="Copy site address"><span>https://{url}</span>{copied ? <Check className="ok" /> : <Copy />}</button>
    </div>
  );

  let body;
  if (step === 'confirm') body = (
    <>
      <header className="ghp-head"><div><h3>Unpublish site?</h3><p>Here is what changes.</p></div></header>
      <ul className="ghp-facts">
        <li><EyeOff /><span><b>{url} goes offline.</b> Visitors see a not-found page.</span></li>
        <li><Check className="ok" /><span>Your draft and its history stay here.</span></li>
        <li><RotateCcw /><span>Publish again any time, at the same address.</span></li>
      </ul>
      <div className="ghp-foot"><button className="ghp-btn" data-autofocus onClick={() => setStep('live')}>Cancel</button>
        <button className="ghp-btn danger" onClick={() => setStep('first')}><EyeOff />Unpublish</button></div>
    </>
  );
  else if (busy && !update) body = (
    // first publish running: centred mark, the address, a thin bar with a striped remainder, the current step
    <div className="pb-run" aria-live="polite">
      <button type="button" className="ghp-x pb-run-x" aria-label="Close" onClick={close}><X /></button>
      <img className="pb-run-logo" src="/assets/logo.svg" alt="" />
      <b>Publishing your site…</b>
      <button type="button" className="pb-run-url" onClick={copy} aria-label="Copy site address">{url}{copied ? <Check className="ok" /> : <Copy />}</button>
      <span className="pb-run-bar" role="progressbar" aria-valuenow={sent} aria-valuemin={0} aria-valuemax={TOTAL} aria-label="Publish progress"><i style={{ width: `${Math.max(6, (sent / TOTAL) * 100)}%` }} /></span>
      <span className="pb-run-step">{sent < 4 ? 'Preparing files' : sent < 9 ? 'Building the site' : 'Going live'}</span>
    </div>
  );
  else if (step === 'live' || step === 'changes' || (busy && update)) body = (
    <>
      <Title sub={step === 'live' ? 'Anyone with the address can visit.' : `${CHANGES} changes since you last published.`}>{step === 'live' ? 'Your site is live' : 'Publish changes'}</Title>
      <Address />
      <Band quiet={['Unpublish', () => setStep('confirm')]}>
        {step !== 'live'
          ? <button className="ghp-btn ghp-go" aria-busy={busy} disabled={busy} onClick={() => publish(true)}>{busy ? <Busy label="Updating…" /> : 'Update site'}</button>
          : <a className="ghp-btn ghp-go" href={`https://${url}`} target="_blank" rel="noreferrer">Visit site<ArrowUpRight /></a>}
      </Band>
    </>
  );
  else body = (
    // first publish, after the reference: label · two-row URL card · full-width Publish · Optimize row in the footer band
    <form className="ghp-form" onSubmit={e => { e.preventDefault(); if (slug && !busy) publish(); }}>
      <span className="pb-label">Website URL</span>
      <div className="pb-url">
        <label className="pb-url-top">
          <img className="pb-logo" src="/assets/logo.svg" alt="" />
          <span className="pb-slug"><input ref={slugRef} value={slug} onChange={e => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
            spellCheck={false} aria-label="Site address" size={Math.max(slug.length, 1)} /><span className="suffix">.{HOST}</span></span>
          {slug && <span className="pb-ok">Available</span>}
          <button type="button" className="pb-edit" aria-label="Edit address" onClick={() => slugRef.current?.select()}><Pencil /></button>
        </label>
        <div className="pb-url-bot"><Globe />Visible to anyone with the link</div>
      </div>
      <button className="ghp-btn ghp-go wide pb-go" aria-busy={busy} disabled={!slug || busy}>{busy ? <Busy label="Publishing…" /> : 'Publish'}</button>
      <footer className="ghp-band pb-opt-band">
        <button type="button" className="pb-opt"><ChartLine /><b>Optimize website</b><span>Speed and accessibility</span></button>
      </footer>
    </form>
  );

  return (
    <>
      <button ref={btn} className={`btn primary pb-trigger${open ? ' is-open' : ''}`} aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(o => !o)}>
        {busy ? <><Loader2 className="pb-spin" />{update ? 'Updating…' : 'Publishing…'}</> : 'Publish'}
      </button>
      {open && <div ref={box} className={`ghp-pop pb-pop${(step === 'first' || (busy && !update)) ? ' pb-v2' : ''}`} role="dialog" aria-label="Publish">{body}</div>}
    </>
  );
}
