// <ModelPicker /> — the prompt's model button (#model-btn) and its picker (option H "minimal"): provider rail,
// quick search across all models, inline effort chip with a pop-up slider, and the usage footer.
// Renders inside the prompt's .bar; the picker is positioned against .prompt (position: relative).
import { useLayoutEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronRight, Layers, Search } from 'lucide-react';
import { LOGOS } from '../../data/logos.js';
import { AGENTS, WARN } from '../../data/agents.js';
import { emit } from '../../lib/bus.js';
import useDismiss from '../Prompt/useDismiss.js';
import './ModelPicker.css';

const MODELS = [
  { id: 'opus55', name: 'Opus 5.5', prov: 'claude', efforts: ['Low', 'Medium', 'High', 'Extra high', 'Max'], def: 2 },
  { id: 'fable52', name: 'Fable 5.2', prov: 'claude', efforts: ['Low', 'Medium', 'High', 'Max', 'Ultra'], def: 2 },
  { id: 'sonnet55', name: 'Sonnet 5.5', prov: 'claude', efforts: ['Low', 'Medium', 'High'], def: 1 },
  { id: 'haiku55', name: 'Haiku 5.5', prov: 'claude', efforts: [], def: 0 },
  { id: 'fable51', name: 'Fable 5.1', prov: 'claude', efforts: ['Low', 'Medium', 'High'], def: 1 },
  { id: 'haiku45', name: 'Haiku 4.5', prov: 'claude', efforts: [], def: 0 },
  { id: 'gpt6luna', name: 'GPT-6-Luna', prov: 'openai', efforts: ['Low', 'Medium', 'High', 'Max'], def: 1 },
  { id: 'gpt56terra', name: 'GPT-5.6-Terra', prov: 'openai', efforts: ['Low', 'Medium', 'High'], def: 1 },
  { id: 'gpt56luna', name: 'GPT-5.6-Luna', prov: 'openai', efforts: [], def: 0 },
];
const PROV = { claude: 'Anthropic', openai: 'OpenAI' };
const HINT = { Max: 'Max uses more of your limit.', Ultra: 'Ultra uses your limit fastest.' };
const Mark = ({ prov, className, ...rest }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...rest}><path d={LOGOS[prov]} /></svg>
);
const UsageBar = ({ pct }) => (
  <span className={`su-bar${pct >= WARN ? ' warn' : ''}`} role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow={pct}><span style={{ width: `${pct}%` }} /></span>
);

export default function ModelPicker() {
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState(MODELS[0]);
  const [filter, setFilter] = useState('claude');
  const [searching, setSearching] = useState(false);
  const [query, setQuery] = useState('');
  const [level, setLevel] = useState({});            // chosen level per model id
  const [effort, setEffort] = useState(false);       // effort pop-up open
  const [pos, setPos] = useState({});
  const [dragging, setDragging] = useState(false);
  const btn = useRef(null), pop = useRef(null), chip = useRef(null);
  const lvOf = m => level[m.id] ?? m.efforts[m.def];

  const close = () => { setOpen(false); setEffort(false); };
  useDismiss(open, [pop, btn], close, () => (effort ? setEffort(false) : close()));

  useLayoutEffect(() => {   // place the effort pop-up under its chip
    if (!effort || !chip.current) return;
    const c = chip.current.getBoundingClientRect(), p = pop.current.getBoundingClientRect();
    setPos({ top: c.bottom - p.top + 6, left: Math.max(8, Math.min(c.right - p.left - 130, p.width - 260 - 8)) });
  }, [effort, current]);

  const q = query.trim().toLowerCase();
  const items = MODELS.filter(m => (searching ? !q || `${m.name} ${PROV[m.prov]}`.toLowerCase().includes(q) : filter === 'all' || m.prov === filter));
  const pickProv = k => { setFilter(k); setSearching(false); setQuery(''); setEffort(false); };
  const choose = m => { setCurrent(m); setEffort(false); };
  const lv = current.efforts, i = Math.max(0, lv.indexOf(lvOf(current))), name = lv[i];
  const heat = lv.length > 1 ? i / (lv.length - 1) : 1;
  const agent = AGENTS.find(a => a.id === (searching ? current.prov : filter)) || AGENTS[0];   // "All models" shows the first agent

  return (
    <>
      <button ref={btn} className="btn" id="model-btn" aria-haspopup="dialog" aria-expanded={open} onClick={() => (open ? close() : setOpen(true))}>
        {current.prov === 'claude'
          ? <Mark prov="claude" className="mark claude" role="img" aria-label="Claude" aria-hidden={undefined} />
          : <Mark prov="openai" className="mark gpt" />}
        {current.name}<ChevronDown className="sm" />
      </button>
      {open && (
        <div ref={pop} className="picker h minimal" role="dialog" aria-label="Models"
          onClick={e => { if (effort && !e.target.closest('.epop, .echip')) setEffort(false); }}>
          <div className="rail" role="tablist" aria-label="Providers">
            {[['all', <Layers key="i" />, 'All models'], ['claude', <Mark key="i" prov="claude" />, 'Anthropic'], ['openai', <Mark key="i" prov="openai" />, 'OpenAI']].map(([k, ic, label]) => (
              <button key={k} className={`prov ${k}${filter === k && !searching ? ' on' : ''}`} role="tab" aria-selected={filter === k} title={label} aria-label={label} onClick={() => pickProv(k)}>{ic}</button>
            ))}
          </div>
          <div className="main-col">
            <div className="hdr">
              {searching ? (
                <>
                  <input placeholder="Search models" aria-label="Search models" value={query} autoFocus onChange={e => setQuery(e.target.value)} />
                  <Search style={{ width: 13, height: 13, color: 'var(--text-3)' }} />
                </>
              ) : (
                <>
                  <span>{filter === 'all' ? 'All models' : PROV[filter]}</span>
                  <button className="qs" onClick={() => { setSearching(true); setEffort(false); }}>Quick Search<Search /></button>
                </>
              )}
            </div>
            <div className="hlist" role="radiogroup" aria-label="Models">
              {items.length ? items.map(m => {
                const sel = m === current;
                return (
                  <div key={m.id} className={`mrow${sel ? ' sel' : ''}`} role="radio" aria-checked={sel} tabIndex={0} onClick={() => choose(m)}
                    onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(m); } }}>
                    <span className={`logo ${m.prov === 'claude' ? 'claude' : 'gpt'}`}><Mark prov={m.prov} className="lucide" /></span>{m.name}
                    {(searching || filter === 'all') && <span className="prov-name">{PROV[m.prov]}</span>}
                    {sel && m.efforts.length > 0 && (
                      <button ref={chip} className="echip" aria-expanded={effort} aria-label={`Effort ${lvOf(m)}`}
                        onClick={e => { e.stopPropagation(); setEffort(!effort); }}>{lvOf(m)}<ChevronRight /></button>
                    )}
                    <span className="radio" />
                  </div>
                );
              }) : <div className="empty">No models match “{query}”</div>}
            </div>
            <div className="su-pfoot">
              <span><b>{agent.name}</b> · {agent.session.used}% of session · resets {agent.session.resets}</span>
              <UsageBar pct={agent.session.used} />
              <button type="button" className="su-plink" onClick={() => { close(); emit('settings:open', 'usage'); }}>Usage</button>
            </div>
          </div>
          {effort && lv.length > 0 && (
            <div className="epop" role="dialog" aria-label="Effort" style={pos}>
              <div className="t">Effort <b className="ev" key={name}>{name}</b></div>
              <div className="ends"><span>Faster</span><span>Smarter</span></div>
              <div className={`bar${name === 'Max' ? ' max' : ''}${name === 'Ultra' ? ' ultra' : ''}${dragging ? ' dragging' : ''}`} style={{ '--heat': heat.toFixed(2) }}>
                <div className="fill" style={{ width: `${lv.length > 1 ? 10 + 90 * i / (lv.length - 1) : 100}%` }} />
                <div className="steps">{lv.map((_, k) => <i key={k} className={k <= i ? 'lit' : ''} />)}</div>
                <input type="range" min="0" max={lv.length - 1} step="1" value={i} aria-label="Effort level"
                  onChange={e => setLevel({ ...level, [current.id]: lv[+e.target.value] })}
                  onPointerDown={() => setDragging(true)} onPointerUp={() => setDragging(false)} onPointerCancel={() => setDragging(false)} onBlur={() => setDragging(false)} />
              </div>
              <div className="lvls">{lv.map((l, k) => <span key={l} className={k === i ? 'on' : ''}>{l}</span>)}</div>
              <div className={`ehint${name === 'Ultra' ? ' warn' : ''}`}>{HINT[name] || ''}</div>
            </div>
          )}
        </div>
      )}
    </>
  );
}
