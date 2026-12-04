// The numbers on the Analytics page, top to bottom:
//   1  visitors · page views · bounce rate: tabs that pick what the line shows, over a line chart you pick a day from
//   2  that day: how it compares with a usual one, and its visitors by hour
//   3  where they are (VisitorMap), top pages, sources, technology: the whole range
import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, Compass, FileText, Globe, Maximize2, Monitor, Search } from 'lucide-react';
import VisitorMap from './VisitorMap.jsx';
import { DAYS, DIMS, METRICS, h12, list, long, num, pct, short, standoutSource, total, usualOf, weekday, when, windowOf } from './traffic.js';
import './traffic.css';

const scale = max => { const mag = 10 ** Math.floor(Math.log10(max / 4)), step = Math.max(1, [1, 2, 2.5, 5, 10].map(k => k * mag).find(x => x * 4 >= max)); return [step, step * Math.ceil(max / step)]; };   // [line every, top line], at most 4 round steps
const points = n => (Math.round(Math.abs(n)) === 1 ? ' pt' : ' pts');
const dayName = d => (d.ago ? short(d.date) : 'Today');

function Plot({ step, top, x, fmt = num, children }) {   // the frame both charts share: dashed lines, the scale on the right, labels below
  const lines = Array.from({ length: Math.round(top / step) + 1 }, (_, k) => k * step), at = v => ({ bottom: `${(v / top) * 100}%` });
  return <div className="tf-plot"><div className="tf-area">{lines.map(v => <i key={v} className="ln" style={at(v)} />)}{children}</div><div className="tf-y">{lines.map(v => <span key={v} style={at(v)}>{fmt(v)}</span>)}</div>{x}</div>;
}

// Hover reads a day; click, or ← →, picks it. inRange: under a week picked, the line shows two quieter weeks around it
function DayLine({ days, metric, values, usual, cur, go, inRange }) {
  const [hot, setHot] = useState(null), n = days.length, H = 260, [step, top] = scale(Math.max(...values, ...usual)), { fmt } = METRICS[metric];   // H: the plot's height in traffic.css
  const pos = k => `${(k / (n - 1)) * 100}%`, sx = k => (k / (n - 1)) * 1000, y = v => H - (v / top) * H;
  const path = (vs, a = 0, b = n) => `M${vs.slice(a, b).map((v, i) => `${sx(i + a).toFixed(1)},${y(v).toFixed(1)}`).join(' L')}`;
  const a = days.findIndex(inRange), b = n - [...days].reverse().findIndex(inRange), whole = b - a === n, live = !days[n - 1].ago, end = live ? n - 1 : n, quiet = whole ? '' : ' quiet';
  const every = Math.max(1, Math.round(n / 7)), shown = hot ?? cur, d = hot != null ? days[hot] : null, other = d && hot !== cur, side = k => (k === 0 ? 'first' : k === n - 1 ? 'last' : undefined);
  const at = e => { const r = e.currentTarget.getBoundingClientRect(); return Math.max(0, Math.min(n - 1, Math.round(((e.clientX - r.left) / r.width) * (n - 1)))); };
  const key = e => { const s = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (s) { e.preventDefault(); setHot(null); go(cur + s); } };
  const x = (
    <div className="tf-x dates">
      {days.map((q, k) => (n - 1 - k) % every === 0 && Math.abs(k - shown) > Math.max(1, every * .5) && <span key={q.i} style={{ left: pos(k) }} className={`${side(k) || ''}${Math.abs(k - shown) < every ? ' near' : ''}`}>{dayName(q)}</span>)}
      <span className={`pick ${side(shown) || ''}`} style={{ left: pos(shown) }}>{dayName(days[shown])}</span>
    </div>
  );
  return (
    <Plot step={step} top={top} x={x} fmt={fmt}>
      <div className="tf-line" tabIndex={0} role="slider" aria-label="Pick a day" aria-valuemin={1} aria-valuemax={n} aria-valuenow={cur + 1} aria-valuetext={`${long(days[cur].date)}: ${fmt(values[cur])} ${metric.toLowerCase()}`}
        onPointerMove={e => setHot(at(e))} onPointerLeave={() => setHot(null)} onClick={e => { go(at(e)); setHot(null); }} onKeyDown={key}>
        <svg viewBox={`0 0 1000 ${H}`} preserveAspectRatio="none" aria-hidden="true">
          <defs><linearGradient id="tf-wash" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--viz-1)" stopOpacity=".2" /><stop offset=".45" stopColor="var(--viz-1)" stopOpacity=".07" /><stop offset="1" stopColor="var(--viz-1)" stopOpacity="0" /></linearGradient></defs>
          <path d={`${path(values)} L1000,${H} L0,${H} Z`} fill="url(#tf-wash)" opacity={whole ? 1 : .4} />
          <path d={path(usual)} className="usual" />
          <path d={path(values, 0, end)} className={`now${quiet}`} />{live && <path d={path(values, n - 2)} className={`now part${quiet}`} />}   {/* today is still counting: dashed */}
          {!whole && b - a > 1 && <path d={path(values, a, Math.min(b, end))} className="now" />}
          <line x1={sx(cur)} x2={sx(cur)} y1="0" y2={H} className={`guide${other ? ' rest' : ''}`} />
          {other && <line x1={sx(hot)} x2={sx(hot)} y1="0" y2={H} className="guide" />}
        </svg>
        <span className="dot" style={{ left: pos(cur), top: y(values[cur]) }} />
        {other && <span className="dot" style={{ left: pos(hot), top: y(values[hot]) }} />}
        {d && <div className={`tf-tip${hot > n * .68 ? ' left' : ''}`} style={{ left: pos(hot), top: Math.max(58, y(values[hot])) }}><b>{long(d.date)}</b>
          <span><i />{metric}<em>{fmt(values[hot])}</em></span><span className="us"><i />Usual {weekday(d.date)}<em>{fmt(usual[hot])}</em></span></div>}
      </div>
    </Plot>
  );
}

function Hours({ hours }) {   // 24 bars; the busiest, or the one under the pointer, is lit and labelled
  const [hot, setHot] = useState(null), on = hot ?? hours.indexOf(Math.max(...hours)), [step, top] = scale(Math.max(...hours, 4));
  return (
    <div className="tf-hours"><span>Visitors by hour</span>
      <Plot step={step} top={top} x={<div className="tf-x">{[0, 4, 8, 12, 16, 20].map(h => <span key={h} style={h ? { left: `${((h + .5) / 24) * 100}%` } : undefined} className={h ? undefined : 'first'}>{h12(h)}</span>)}</div>}>
        <div className="tf-bars" onPointerLeave={() => setHot(null)}>{hours.map((v, h) => (
          <div key={h} className={h === on ? 'on' : undefined} onPointerEnter={() => setHot(h)}>{h === on && <em style={{ bottom: `${(v / top) * 100}%` }}>{h12(h)} · {num(v)}</em>}<i style={{ height: `${(v / top) * 100}%` }} /></div>))}</div>
      </Plot>
    </div>
  );
}

const Card = ({ icon: Icon, title, className = '', onExpand, children }) => (
  <section className={`tf-card ${className}`}>
    <header><b>{title}</b><Icon aria-hidden="true" /></header>
    {children}
    {onExpand && <button type="button" className="tf-expand" onClick={onExpand} aria-label={`Expand ${title}`} data-tip="Expand"><Maximize2 /></button>}
  </section>
);

function FullList({ title, rows, onClose }) {   // everything in a list, searchable. Esc, the backdrop or Close dismiss it
  const [q, setQ] = useState(''), shown = rows.filter(r => r.name.toLowerCase().includes(q.trim().toLowerCase())), top = rows[0].v || 1;
  useEffect(() => { const esc = e => e.key === 'Escape' && onClose(); document.addEventListener('keydown', esc, true); return () => document.removeEventListener('keydown', esc, true); }, [onClose]);
  return createPortal(
    <div className="tf-scrim" onPointerDown={e => e.target === e.currentTarget && onClose()}>
      <div className="tf-window" role="dialog" aria-modal="true" aria-label={title}>
        <header><b>{title}</b><span>Share</span><span>Visitors</span></header>
        <label className="tf-search"><Search /><input autoFocus value={q} onChange={e => setQ(e.target.value)} placeholder="Search" aria-label={`Search ${title.toLowerCase()}`} /></label>
        <ul className="tf-rows">{shown.map(r => <li key={r.name}><i style={{ width: `${Math.max(2, (r.v / top) * 100)}%` }} /><span>{r.name}</span><em>{pct(r.share)}</em><b>{num(r.v)}</b></li>)}{!shown.length && <li className="none">No matches</li>}</ul>
        <footer><button type="button" onClick={onClose}>Close</button></footer>
      </div>
    </div>, document.body);
}

function ListCard({ icon, title, label, tabs, days, share }) {   // share: show % instead of counts
  const [dim, setDim] = useState(tabs[0]), [open, setOpen] = useState(false), rows = list(days, dim), top = rows[0].v || 1;
  const more = tabs.some(t => Object.keys(DIMS[t]).length > 6);   // six rows fit: only a longer list fades out and opens in full
  return (
    <Card icon={icon} title={title} className={`tf-list${more ? ' more' : ''}`} onExpand={more ? () => setOpen(true) : undefined}>
      <div className="tf-body">
        <div className="tf-head">
          {tabs.length > 1 ? <div className="seg tf-seg" role="group" aria-label={title}>{tabs.map(t => <button key={t} type="button" aria-pressed={t === dim} className={t === dim ? 'on' : undefined} onClick={() => setDim(t)}>{t}</button>)}</div> : <span>{label}</span>}
          <span>{share ? 'Share' : 'Visitors'}</span>
        </div>
        <ul className="tf-rows">{rows.map(r => <li key={r.name}><i style={{ width: `${Math.max(4, (r.v / top) * 100)}%` }} /><span>{r.name}</span><b>{share ? pct(r.share) : num(r.v)}</b></li>)}</ul>
      </div>
      {open && <FullList title={title} rows={rows} onClose={() => setOpen(false)} />}
    </Card>
  );
}

// range: [from, to] from the date picker · day: the picked day (null: the one that stood out most) · setDay
export default function Traffic({ range: picked, day, setDay }) {
  const { days: range, prev } = useMemo(() => windowOf(picked), [picked]);
  const [metric, setMetric] = useState('Visitors'), M = METRICS[metric];
  const first = range[0].i, last = range[range.length - 1].i, inRange = q => q.i >= first && q.i <= last;
  const days = useMemo(() => { if (last - first >= 6) return range; const end = Math.min(DAYS.length, last + 8); return DAYS.slice(Math.max(0, end - 14), end); }, [range, first, last]), n = days.length;
  const values = days.map(M.of), usual = useMemo(() => days.map(q => usualOf(q, metric)), [days, metric]), visitors = useMemo(() => days.map(q => usualOf(q, 'Visitors')), [days]);
  const off = i => (M.sum ? ((values[i] - usual[i]) / (usual[i] || 1)) * 100 : Math.round(values[i]) - Math.round(usual[i])), unit = k => (M.sum ? '%' : points(k));   // a rate's points are counted from the rounded numbers on screen
  const ranked = (far, min) => days.map((_, i) => i).filter(i => days[i].ago && inRange(days[i]) && Math.abs(far(i)) > min).sort((a, b) => Math.abs(far(b)) - Math.abs(far(a)));
  const odd = ranked(off, M.sum ? 25 : 5).slice(0, 3);
  const start = range.length < 7 ? days.findIndex(q => q.i === last) : ranked(i => (visitors[i] ? (days[i].v - visitors[i]) / visitors[i] : 0), .25)[0] ?? n - 1;   // by visitors, so switching the metric keeps the day
  const found = day ? days.findIndex(q => q.i === day.i) : -1, cur = found < 0 ? start : found, d = days[cur], gap = off(cur), size = Math.round(Math.abs(gap));
  const go = i => setDay(days[Math.max(0, Math.min(n - 1, i))]);
  const vs = range.length === 1 ? 'vs day before' : `vs ${range.length} days before`;

  return (
    <div className="tf">
      <section className="tf-card" aria-label={`${metric} by day`}>
        <div className="tf-tabs" role="group" aria-label="Show on the chart">{Object.entries(METRICS).map(([k, m]) => {
          const a = total(range, k), b = total(prev, k), x = Math.round(m.sum ? ((a - b) / (b || 1)) * 100 : Math.round(a) - Math.round(b)), good = x > 0 !== !!m.lowIsGood;
          return <button key={k} type="button" aria-pressed={k === metric} className={k === metric ? 'on' : undefined} onClick={() => setMetric(k)}>
            <span>{k}</span><strong>{m.fmt(a)}</strong><em className={x ? (good ? 'good' : 'bad') : undefined} data-tip={vs}>{x > 0 ? '+' : x < 0 ? '−' : ''}{Math.abs(x)}{m.sum ? '%' : points(x)}<span className="tf-sr"> {vs}</span></em></button>;
        })}</div>
        <div className="tf-chart">
          {odd.length > 0 && <div className="tf-odd"><span>Stood out</span>{odd.map(i => <button key={i} type="button" aria-pressed={i === cur} className={i === cur ? 'on' : undefined} onClick={() => go(i)}>{short(days[i].date)}<b>{off(i) > 0 ? '+' : '−'}{Math.round(Math.abs(off(i)))}{unit(off(i))}</b></button>)}</div>}
          <DayLine key={first} days={days} metric={metric} values={values} usual={usual} cur={cur} go={go} inRange={inRange} />
        </div>
      </section>

      <section className="tf-card" aria-live="polite">
        <header><b>{long(d.date)}</b><span>{when(d.ago)}</span><div className="tf-nav">
          <button type="button" aria-label="Day before" disabled={!cur} onClick={() => go(cur - 1)}><ChevronLeft /></button><button type="button" aria-label="Day after" disabled={cur === n - 1} onClick={() => go(cur + 1)}><ChevronRight /></button></div></header>
        <div className="tf-day">
          <div className="tf-about">
            <span>{metric}</span><strong>{M.fmt(values[cur])}</strong>
            <p>{size < (M.sum ? 8 : 2) ? <>A normal {weekday(d.date)}{d.ago ? '' : ' so far'}.</> : <><b className={gap > 0 !== !!M.lowIsGood ? 'good' : 'bad'}>{size}{unit(gap)} {M.sum ? (gap > 0 ? 'more' : 'fewer') : gap > 0 ? 'higher' : 'lower'}</b> than usual.</>} {M.sum && size >= 25 && gap > 0 && <>Most came from <b>{standoutSource(d)}</b>.</>}</p>
            <dl><div><dt>{d.ago || !M.sum ? `Usual ${weekday(d.date)}` : 'Usual by this time'}</dt><dd>{M.fmt(usual[cur])}</dd></div>{Object.entries(METRICS).filter(([k]) => k !== metric).map(([k, o]) => <div key={k}><dt>{k}</dt><dd>{o.fmt(o.of(d))}</dd></div>)}</dl>
          </div>
          <Hours key={d.i} hours={d.hours} />
        </div>
      </section>

      <Card icon={Globe} title="Where they are"><VisitorMap total={total(range, 'Visitors')} /></Card>
      <div className="tf-three">
        <ListCard icon={FileText} title="Top pages" label="Page" tabs={['Pages']} days={range} />
        <ListCard icon={Compass} title="Sources" label="Came from" tabs={['Sources']} days={range} />
        <ListCard icon={Monitor} title="Technology" tabs={['Browsers', 'Systems', 'Devices']} days={range} share />
      </div>
    </div>
  );
}
