// "Write a skill" and "Install from link" (inline layout), shown in place of the list on the Plugins & skills page.
// Ported from components/skill-forms.js. <SkillForm kind="write"|"install" row={it => …} onCancel onAdd={skill => …} />
import { useState } from 'react';
import { ArrowLeft, Check, CircleAlert, Shapes, X } from 'lucide-react';

const NAME_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const EXAMPLES = ['benjitaylor/skills', 'https://github.com/anthropics/skills', 'npx skills add iart-ai/webgl-animation-skills'];

// npx skills add X · owner/repo · github URL · any https URL
export function parse(s) {
  s = s.trim().replace(/^npx\s+skills\s+add\s+/, '');
  let m = s.match(/^(?:https?:\/\/github\.com\/)?([\w.-]+)\/([\w.-]+)(?:\/tree\/[^/]+\/(?:skills\/)?([\w.-]+))?\/?$/);
  if (m) return { kind: 'GitHub', repo: `${m[1]}/${m[2]}`, name: (m[3] || m[2]).toLowerCase(), src: `github.com/${m[1]}/${m[2]}` };
  m = s.match(/^https?:\/\/([^/]+)(\/.*)?$/);
  if (m) { const seg = (m[2] || '').split('/').filter(Boolean).pop() || m[1].split('.')[0]; return { kind: 'Website', name: seg.replace(/\.md$/i, '').toLowerCase(), src: m[1] }; }
  return null;
}

const Field = ({ label, hint, k, err, children }) => (
  <label className={`sf-field${k ? ` sf-f-${k}` : ''}${err ? ' err' : ''}`}><span className="sf-label">{label}</span>{children}{hint && <span className="sf-hint">{hint}</span>}</label>
);

export default function SkillForm({ kind, row, onCancel, onAdd }) {
  const [d, setD] = useState({ name: '', desc: '', body: '' });
  const [src, setSrc] = useState('');
  const set = k => e => setD({ ...d, [k]: e.target.value });
  const valid = { name: NAME_RE.test(d.name), desc: d.desc.trim().length >= 10 && d.desc.length <= 200, body: d.body.trim().length >= 20 };
  const p = parse(src);
  const write = kind === 'write', can = write ? valid.name && valid.desc && valid.body : !!p;
  const save = () => { if (!can) return; onAdd(write ? { name: d.name, desc: d.desc, meta: 'Written by you' } : { name: p.name, desc: `Installed from ${p.src}`, meta: p.src }); };
  const [title, sub] = write
    ? ['Write a skill', 'One instruction file the AI follows when a request calls for it.']
    : ['Install a skill', 'Add a skill someone else wrote. Paste where it lives and we’ll find it.'];

  return (
    <>
      <div className="sf-head">
        <button className="sf-back" onClick={onCancel}><ArrowLeft />Skills</button>
        <button className="ext-x" onClick={onCancel} aria-label="Close"><X /></button>
        <h3>{title}</h3><p>{sub}</p>
      </div>
      {write ? (
        <div className="sf-body">
          <Field label="Name" hint="Lowercase words joined by hyphens, like brand-voice." k="name" err={d.name && !valid.name}>
            <input className="sf-input mono" value={d.name} onChange={set('name')} placeholder="brand-voice" spellCheck="false" autoFocus />
          </Field>
          <Field label="When to use it" k="desc" hint={<><span>The AI reads only this line to decide when to use the skill.</span><span className="sf-count">{d.desc.length}/200</span></>}>
            <textarea className="sf-input" rows="2" maxLength="200" value={d.desc} onChange={set('desc')} placeholder="What it's for and when to use it, in one line." />
          </Field>
          <Field label="Instructions" k="body" hint="Markdown. What the AI should do once it uses the skill.">
            <textarea rows="6" className="sf-input mono" value={d.body} onChange={set('body')} placeholder={'# Skill name\n\n- What to do…'} />
          </Field>
          <div className="sf-preview"><span className="sf-label">Preview in your list</span>{row({ name: d.name || 'skill-name', desc: d.desc || 'What it does and when to use it', on: true })}</div>
        </div>
      ) : (
        <div className="sf-body">
          <Field label="Source">
            <input className="sf-input mono" value={src} onChange={e => setSrc(e.target.value)} placeholder="owner/repo, a GitHub link, npx skills add … or a site link" spellCheck="false" autoFocus />
          </Field>
          <div className="sf-detect-slot">
            {src && (p ? (
              <div className="sf-detect"><span className="ext-tile"><Shapes /></span>
                <div className="ext-txt"><div className="ext-name">{p.name}</div><div className="ext-desc">From {p.kind} · {p.src}</div></div>
                <span className="sf-found"><Check />Found</span></div>
            ) : <div className="sf-detect bad"><CircleAlert />Paste a GitHub link, owner/repo, an npx command or a site link.</div>)}
          </div>
          <div className="sf-formats"><span className="sf-label">Works with</span>
            {EXAMPLES.map(x => <button key={x} className="sf-chip mono" onClick={() => setSrc(x)}>{x}</button>)}</div>
        </div>
      )}
      <div className="ext-foot">
        <button className="ext-btn ghost" onClick={onCancel}>Cancel</button>
        <button className="ext-btn primary" disabled={!can} onClick={save}>{write ? 'Save skill' : 'Install skill'}</button>
      </div>
    </>
  );
}
