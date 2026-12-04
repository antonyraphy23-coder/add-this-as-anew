// Date range picker, one field in two parts: [calendar icon | Last 30 days ⌄]. The label opens a list of ranges (a pick applies
// at once); the icon opens two months (Mon-first) for any other range. In the months: click a start day, then an end day;
// the range shows as one band per week row. Future days are dimmed and can't be picked. Apply commits and closes.
// <DateRangePicker value={[from, to]} onChange={([from, to]) => …} /> — uncontrolled if value is left out (starts at Last 30 days).
import { useEffect, useRef, useState } from 'react';
import { Calendar, Check, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import './DateRangePicker.css';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const day0 = d => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const add = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const same = (a, b) => a && b && a.getTime() === b.getTime();
const short = d => `${MONTHS[d.getMonth()].slice(0, 3)} ${d.getDate()}`;
export const rangeLabel = ([a, b]) => (same(a, b) ? short(a) : `${short(a)} – ${short(b)}`);

const TODAY = day0(new Date());
export const LAST30 = [add(TODAY, -29), TODAY];   // 30 days counting today; also where the picker starts
const PRESETS = [
  ['Today', () => [TODAY, TODAY]],
  ['Yesterday', () => [add(TODAY, -1), add(TODAY, -1)]],
  ['Last 7 days', () => [add(TODAY, -6), TODAY]],
  ['Last 30 days', () => LAST30],
  ['Last 90 days', () => [add(TODAY, -89), TODAY]],
  ['Month to date', () => [new Date(TODAY.getFullYear(), TODAY.getMonth(), 1), TODAY]],
];

function Month({ year, month, from, to, hover, onPick, onHover, prev, next }) {
  const first = new Date(year, month, 1), lead = (first.getDay() + 6) % 7, count = new Date(year, month + 1, 0).getDate();
  const end = to || (from && hover && hover >= from ? hover : null);   // preview the band while choosing the end
  const cells = [...Array(lead).fill(null), ...Array.from({ length: count }, (_, i) => new Date(year, month, i + 1))];
  return (
    <div className="dr-month">
      <header>
        <button className="dr-nav" aria-label="Previous month" onClick={prev} disabled={!prev}><ChevronLeft /></button>
        <b>{MONTHS[month]} {year}</b>
        <button className="dr-nav" aria-label="Next month" onClick={next} disabled={!next}><ChevronRight /></button>
      </header>
      <div className="dr-grid" role="grid" onPointerLeave={() => onHover(null)}>
        {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => <span key={i} className="dr-dow">{d}</span>)}
        {cells.map((d, i) => {
          if (!d) return <span key={'e' + i} />;
          const col = i % 7, future = d > TODAY;
          const inR = from && end && d >= from && d <= end, isFrom = same(d, from), isTo = same(d, end) || (!end && isFrom);
          const cls = ['dr-day', inR && 'in', (isFrom || (inR && (col === 0 || d.getDate() === 1))) && 'rs', (isTo || (inR && (col === 6 || d.getDate() === count))) && 're',
            (isFrom || isTo) && 'edge', same(d, TODAY) && 'today', future && 'future'].filter(Boolean).join(' ');
          return <button key={i} className={cls} disabled={future} onClick={() => onPick(d)} onPointerEnter={() => onHover(d)} aria-pressed={inR || isFrom}>{d.getDate()}</button>;
        })}
      </div>
    </div>
  );
}

export const presetName = r => PRESETS.find(([, f]) => { const [a, b] = f(); return same(a, r[0]) && same(b, r[1]); })?.[0];
// renderTrigger(label) + triggerClass: a host draws its own single trigger (e.g. a card's "Last 30 days ▾" pill); it opens
// the months with the ranges beside them.
export default function DateRangePicker({ value, onChange, align = 'right', triggerClass, renderTrigger }) {
  const [own, setOwn] = useState(LAST30);
  const applied = value || own;
  const [open, setOpen] = useState(null), [draft, setDraft] = useState(applied), [hover, setHover] = useState(null);
  const [view, setView] = useState(() => new Date(applied[1].getFullYear(), applied[1].getMonth() - 1, 1));   // left month
  const wrap = useRef(null), from0 = useRef(null), list = useRef(null);   // from0: the button that opened it, focus goes back there
  const toggle = what => e => { from0.current = e.currentTarget; setOpen(o => (o === what ? null : what)); };
  const close = () => { setOpen(null); from0.current?.focus(); };
  useEffect(() => { if (open === 'list') (list.current.querySelector('[aria-checked="true"]') || list.current.querySelector('button')).focus({ preventScroll: true }); if (open) { setDraft(applied); setView(new Date(applied[1].getFullYear(), applied[1].getMonth() - 1, 1)); } }, [open]);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!open) return;
    const away = e => !wrap.current?.contains(e.target) && setOpen(null), esc = e => e.key === 'Escape' && close();
    document.addEventListener('pointerdown', away); addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', away); removeEventListener('keydown', esc); };
  }, [open]);
  const [from, to] = draft;
  const pick = d => (from && !to && d >= from ? setDraft([from, d]) : setDraft([d, null]));
  const changed = to && !(same(from, applied[0]) && same(to, applied[1]));
  const commit = r => { if (!value) setOwn(r); onChange?.(r); close(); };
  const step = e => { const d = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault(); const b = [...list.current.querySelectorAll('button')]; b[(b.indexOf(document.activeElement) + d + b.length) % b.length].focus(); };
  const right = new Date(view.getFullYear(), view.getMonth() + 1, 1), canNext = new Date(right.getFullYear(), right.getMonth() + 1, 1) <= new Date(TODAY.getFullYear(), TODAY.getMonth() + 1, 1);
  const label = presetName(applied) || rangeLabel(applied);
  const preset = PRESETS.find(([, f]) => { const [a, b] = f(); return same(a, from) && same(b, to); })?.[0];
  return (
    <div className="dr" ref={wrap}>
      {renderTrigger ? <button type="button" className={`${triggerClass}${open ? ' on' : ''}`} aria-haspopup="dialog" aria-expanded={!!open} onClick={toggle('months')}>{renderTrigger(label)}</button> : (
        <div className="dr-field" role="group" aria-label="Date range">
          <button type="button" className={open === 'months' ? 'on' : undefined} aria-label="Pick dates" data-tip="Pick dates" aria-haspopup="dialog" aria-expanded={open === 'months'} onClick={toggle('months')}><Calendar /></button>
          <button type="button" className={`dr-label${open === 'list' ? ' on' : ''}`} aria-haspopup="menu" aria-expanded={open === 'list'} onClick={toggle('list')}>{label}<ChevronDown /></button>
        </div>
      )}
      {open === 'list' && (
        <div ref={list} className={`dr-list ${align}`} role="menu" aria-label="Date range" onKeyDown={step}>
          {PRESETS.map(([name, f]) => <button key={name} type="button" role="menuitemradio" aria-checked={name === label} onClick={() => commit(f())}>{name}{name === label && <Check />}</button>)}
        </div>
      )}
      {open === 'months' && (
        <div className={`dr-pop ${align}`} role="dialog" aria-label="Date range">
          <div className={`dr-body${renderTrigger ? '' : ' plain'}`}>
            {renderTrigger && <ul className="dr-presets">{PRESETS.map(([label, f]) => (
              <li key={label}><button aria-pressed={preset === label} onClick={() => { const r = f(); setDraft(r); setView(new Date(r[1].getFullYear(), r[1].getMonth() - 1, 1)); }}>{label}</button></li>
            ))}</ul>}
            <Month year={view.getFullYear()} month={view.getMonth()} from={from} to={to} hover={hover} onPick={pick} onHover={setHover}
              prev={() => setView(new Date(view.getFullYear(), view.getMonth() - 1, 1))} />
            <Month year={right.getFullYear()} month={right.getMonth()} from={from} to={to} hover={hover} onPick={pick} onHover={setHover}
              next={canNext ? () => setView(new Date(view.getFullYear(), view.getMonth() + 1, 1)) : null} />
          </div>
          <footer>
            <span className="dr-sum">{to ? rangeLabel([from, to]) : from ? `${short(from)} – pick an end day` : 'Pick a start day'}</span>
            <button className="dr-apply" disabled={!changed} onClick={() => commit([from, to])}>Apply</button>
          </footer>
        </div>
      )}
    </div>
  );
}
