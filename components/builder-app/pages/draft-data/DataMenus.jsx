// Toolbar menus for /draft/data: Filters · Sort · Color · Group · Height · Fields.
// Each opens as an overlay card under its button (one at a time); Esc or a click outside closes it.
// ponytail: "Add condition group" is visual only; conditions are AND-ed.
import { useEffect, useRef, useState } from 'react';
import { ChevronDown, GripVertical, Trash2, Plus, Check, Type, Mail, AlignLeft, File, CalendarClock, Rows4, Rows3, Rows2, WrapText } from 'lucide-react';

export const OPS = [['contains', 'contains'], ['is', 'is'], ['not', 'is not'], ['empty', 'is empty'], ['filled', 'is not empty']];
export const HEIGHTS = [['Short', Rows4], ['Medium', Rows3], ['Tall', Rows2], ['Fit content', WrapText]];
export const fieldIcon = f => (/email/i.test(f) ? Mail : /message|prompt/i.test(f) ? AlignLeft : /sent from/i.test(f) ? File : /submitted/i.test(f) ? CalendarClock : Type);

// overlay card anchored under its button; closes on Esc / outside click
export function Menu({ open, onClose, title, action, className = '', children }) {
  const box = useRef(null);
  const close = useRef(onClose); close.current = onClose;
  useEffect(() => {
    if (!open) return;
    const esc = e => e.key === 'Escape' && close.current();
    const away = e => { if (!box.current?.contains(e.target) && !e.target.closest?.('.dt-menu-btn.on, .dt-sel-list')) close.current(); };
    addEventListener('keydown', esc); addEventListener('pointerdown', away);
    return () => { removeEventListener('keydown', esc); removeEventListener('pointerdown', away); };
  }, [open]);
  if (!open) return null;
  return (
    <div className={`dt-menu ${className}`} ref={box} role="dialog" aria-label={title} data-surface="overlay">
      {title && <header><span>{title}</span>{action}</header>}
      {children}
    </div>
  );
}

// small select: a button that drops a list (our styling instead of the native one)
export function Select({ value, options, onChange, placeholder = 'Choose a field', label, className = '' }) {
  const [open, setOpen] = useState(false);
  const wrap = useRef(null);
  useEffect(() => {
    if (!open) return;
    const away = e => { if (!wrap.current?.contains(e.target)) setOpen(false); };
    const esc = e => { if (e.key === 'Escape') { e.stopPropagation(); setOpen(false); } };
    addEventListener('pointerdown', away, true); addEventListener('keydown', esc, true);
    return () => { removeEventListener('pointerdown', away, true); removeEventListener('keydown', esc, true); };
  }, [open]);
  const opt = o => (Array.isArray(o) ? o : [o, o]);   // options: 'Name' or ['key', 'Label']
  const cur = options.map(opt).find(([k]) => k === value);
  return (
    <div className={`dt-sel ${className}`} ref={wrap}>
      <button type="button" className={`dt-sel-btn${cur ? '' : ' empty'}`} aria-haspopup="listbox" aria-expanded={open} aria-label={label} onClick={() => setOpen(v => !v)}>
        <span>{cur ? cur[1] : placeholder}</span><ChevronDown />
      </button>
      {open && (
        <ul className="dt-sel-list" role="listbox">
          {options.map(opt).map(([k, t]) => { return (
            <li key={k} role="option" aria-selected={k === value} onClick={() => { onChange(k); setOpen(false); }}>{t}{k === value && <Check />}</li>
          ); })}
        </ul>
      )}
    </div>
  );
}

export function FiltersMenu({ open, onClose, fields, filters, setFilters }) {
  const set = (i, patch) => setFilters(fs => fs.map((f, j) => (j === i ? { ...f, ...patch } : f)));
  const add = () => setFilters(fs => [...fs, { f: fields[0], op: 'contains', v: '' }]);
  useEffect(() => { if (open && !filters.length) add(); }, [open]);   // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Menu open={open} onClose={onClose} title="Filters" className="dt-m-filters">
      <div className="dt-conds">
        {filters.map((c, i) => (
          <div className="dt-cond" key={i}>
            <span className="dt-grip" aria-hidden="true"><GripVertical /></span>
            <span className="dt-where">{i ? 'and' : 'where'}</span>
            <Select value={c.f} options={fields} onChange={f => set(i, { f })} label="Field" />
            <Select value={c.op} options={OPS} onChange={op => set(i, { op })} label="Condition" />
            {c.op === 'empty' || c.op === 'filled'
              ? <span className="dt-cval none" />
              : <input className="dt-cval" placeholder="Value" value={c.v} onChange={e => set(i, { v: e.target.value })} aria-label="Value" />}
            <button type="button" className="dt-cdel" aria-label="Remove condition" onClick={() => setFilters(fs => fs.filter((_, j) => j !== i))}><Trash2 /></button>
          </div>
        ))}
        {!filters.length && <p className="dt-mempty">No filters. Every entry is shown.</p>}
      </div>
      <footer>
        <button type="button" className="dt-mlink" onClick={add}><Plus />Add condition</button>
        <button type="button" className="dt-mlink"><Plus />Add condition group</button>
      </footer>
    </Menu>
  );
}

export function SortMenu({ open, onClose, fields, sorts, setSorts }) {
  const set = (i, patch) => setSorts(ss => ss.map((s, j) => (j === i ? { ...s, ...patch } : s)));
  const free = fields.filter(f => !sorts.some(s => s.f === f));
  return (
    <Menu open={open} onClose={onClose} title="Sort" className="dt-m-sort">
      {sorts.length > 0 && (
        <div className="dt-conds">
          {sorts.map((s, i) => (
            <div className="dt-srow" key={i}>
              <Select value={s.f} options={[s.f, ...free]} onChange={f => set(i, { f })} label="Sort field" />
              <Select value={s.dir} options={[['asc', 'A → Z'], ['desc', 'Z → A']]} onChange={dir => set(i, { dir })} label="Direction" />
              <button type="button" className="dt-sdel" aria-label="Remove sort" onClick={() => setSorts(ss => ss.filter((_, j) => j !== i))}><Trash2 /></button>
            </div>
          ))}
        </div>
      )}
      <footer className={sorts.length ? undefined : 'solo'}>
        <button type="button" className="dt-mlink" disabled={!free.length} onClick={() => setSorts(ss => [...ss, { f: free[0], dir: 'asc' }])}><Plus />New sort</button>
      </footer>
    </Menu>
  );
}

// Color by / Group by: one field picker (+ clear)
export function FieldMenu({ open, onClose, title, fields, value, onChange }) {
  return (
    <Menu open={open} onClose={onClose} title={title} className="dt-m-field"
      action={value ? <button type="button" className="dt-mlink sm" onClick={() => onChange(null)}>Clear</button> : null}>
      <div className="dt-mbody"><Select value={value} options={fields} onChange={onChange} label={title} /></div>
    </Menu>
  );
}

export function HeightMenu({ open, onClose, value, onChange }) {
  return (
    <Menu open={open} onClose={onClose} className="dt-m-height">
      <ul className="dt-mlist" role="listbox" aria-label="Row height">
        {HEIGHTS.map(([h, Icon]) => (
          <li key={h} role="option" aria-selected={h === value} tabIndex={0} onClick={() => { onChange(h); onClose(); }}
            onKeyDown={e => e.key === 'Enter' && (onChange(h), onClose())}><Icon />{h}{h === value && <Check className="dt-tick" />}</li>
        ))}
      </ul>
    </Menu>
  );
}

export function FieldsMenu({ open, onClose, fields, hidden, setHidden }) {
  const allHidden = hidden.size === fields.length;
  return (
    <Menu open={open} onClose={onClose} title="Show / hide fields" className="dt-m-fields"
      action={<button type="button" className="dt-mlink sm" onClick={() => setHidden(allHidden ? new Set() : new Set(fields))}>{allHidden ? 'Show all' : 'Hide all'}</button>}>
      <ul className="dt-mlist">
        {fields.map(f => { const Icon = fieldIcon(f), on = !hidden.has(f); return (
          <li key={f} onClick={() => setHidden(h => { const n = new Set(h); on ? n.add(f) : n.delete(f); return n; })}>
            <Icon />{f}<span className="dt-switch" role="switch" aria-checked={on} aria-label={`Show ${f}`} tabIndex={0}
              onKeyDown={e => (e.key === ' ' || e.key === 'Enter') && (e.preventDefault(), e.currentTarget.click())} />
          </li>
        ); })}
      </ul>
    </Menu>
  );
}
