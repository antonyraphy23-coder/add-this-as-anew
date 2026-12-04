// /draft/data — the site's form entries (rail → Data). ?p=<project> like /draft; ?form=<id> opens a form; ?row=<n> opens an entry.
// Left: the site's forms. Right: a table of entries with a toolbar (Filters · Sort · Color · Group · Height · Fields · Search ·
// Add notification · Import · entry panel).
// Rows: the number turns into a checkbox on hover (or while anything is selected); the expand button in the first cell
// (or a double-click) opens the entry in the Entry details panel: answers, empty ones folded away, then the submission info,
// with Edit / Delete / Close; ↑ ↓ step through entries while it's open.
// ponytail: sample forms and entries kept in page state; Filters / Sort / Color / Group / Fields / Add notification / Import are visual only.
import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import { Upload, ListFilter, ArrowDownUp, Palette, Group, EyeOff, Search, Bell, PanelRight, Table2, RotateCw, FolderCode, X, ChevronDown, Maximize2, Pencil, Trash2, Database } from 'lucide-react';
import EmptyState from '../../components/EmptyState/EmptyState.jsx';
import TabBar from '../../components/TabBar/TabBar.jsx';
import { SettingsHost } from '../../components/Settings/Settings.jsx';
import { EditorRail } from '../../components/Editor/Editor.jsx';
import StatusBar from '../../components/StatusBar/StatusBar.jsx';
import GitHubPush from '../../components/GitHubPush/GitHubPush.jsx';
import SharePopover from '../../components/SharePopover/SharePopover.jsx';
import PublishPopover from '../../components/PublishPopover/PublishPopover.jsx';
import { PROJECTS } from '../../data/projects.js';
import '../draft/DraftPage.css';
import { FiltersMenu, SortMenu, FieldMenu, HeightMenu, FieldsMenu, HEIGHTS } from './DataMenus.jsx';
import './DraftDataPage.css';

// every form ends with the two submission fields; `at` = time of day per entry (the table shows the date only)
const FORMS = [
  { id: 'contact', name: 'Contact', fields: ['Name', 'Email', 'Company', 'Message', 'Sent from', 'Submitted at'], rows: [
    ['Maya Fernandes', 'maya@northfield.studio', 'Northfield Studio', 'Loved the Nocturne series. Do you take commissions for album covers? We have a release in March.', 'Home', 'Nov 29, 2026'],
    ['Daniel Okafor', 'dan.okafor@gmail.com', '', 'Is the Landscape print available in a larger size?', '/work', 'Nov 28, 2026'],
    ['Priya Raman', 'priya@lumen.co', 'Lumen & Co', 'We would like to feature your work in our winter journal. Could we set up a short call next week?', 'Home', 'Nov 27, 2026'],
    ['Leo Brandt', 'leo.brandt@posteo.de', '', 'Sent without JavaScript', '/contact', 'Nov 26, 2026'],
    ['Sara Lindqvist', 'sara@fjordmail.se', 'Fjord Collective', 'Hello! Testing the contact form from the preview.', 'Home', 'Nov 26, 2026'],
  ], at: ['12:07:11 PM', '9:42:03 AM', '4:18:55 PM', '11:02:37 AM', '10:15:20 AM'] },
  { id: 'newsletter', name: 'Newsletter', fields: ['Email', 'Sent from', 'Submitted at'], rows: [
    ['hello@arcadia.design', 'Home', 'Nov 29, 2026'], ['tom.k@fastmail.com', '/work', 'Nov 27, 2026'], ['j.moreau@orange.fr', 'Home', 'Nov 26, 2026'],
  ], at: ['8:30:12 AM', '6:11:48 PM', '2:04:09 PM'] },
  { id: 'launch', name: 'Launch prompts', fields: ['Prompt', 'Model', 'Sent from', 'Submitted at'], rows: [], at: [] },
];
const SUBMISSION = ['Submitted at', 'Sent from'];
const HUES = ['#7C9CF0', '#5CC98A', '#E8B04A', '#F0716B', '#B48CF0', '#5EC4D6'];   // Color by: one soft hue per value (edge of the row)
const MONTHS = { Jan: 'January', Feb: 'February', Mar: 'March', Apr: 'April', May: 'May', Jun: 'June', Jul: 'July', Aug: 'August', Sep: 'September', Oct: 'October', Nov: 'November', Dec: 'December' };
const longDate = (d, t) => `${d.replace(/^\w{3}/, m => MONTHS[m] || m)}${t ? ` at ${t}` : ''}`;
const wide = f => /message|prompt/i.test(f);

export default function DraftDataPage() {
  const { pathname, search } = useLocation();
  const [params] = useSearchParams();
  const p = PROJECTS.find(x => x.name === params.get('p')) || PROJECTS.find(x => x.name === 'Glimmer Vale') || PROJECTS[0];
  const site = `${p.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.originkit.site`;
  const [data, setData] = useState(() => (params.has('empty') ? [] : FORMS));   // entries are editable / deletable in the panel · ?empty = a site with no forms yet
  const [formId, setFormId] = useState(() => (FORMS.some(f => f.id === params.get('form')) ? params.get('form') : 'contact'));
  const form = data.find(f => f.id === formId) || { id: 'none', name: '', fields: [], rows: [], at: [] };   // placeholder when the site has no forms
  const [height, setHeight] = useState('Medium');
  const [menu, setMenu] = useState(null);   // which toolbar menu is open
  const [filters, setFilters] = useState([]);   // { f, op, v }
  const [sorts, setSorts] = useState([]);   // { f, dir }
  const [colorBy, setColorBy] = useState(null);
  const [groupBy, setGroupBy] = useState(null);
  const [hidden, setHidden] = useState(() => new Set());   // hidden columns
  const toggleMenu = m => setMenu(v => (v === m ? null : m));
  const [q, setQ] = useState(null);   // null = search closed
  const [sel, setSel] = useState(() => new Set());
  const [open, setOpen] = useState(() => (params.has('row') ? +params.get('row') : null));   // entry in the panel (index into form.rows)
  const [panel, setPanel] = useState(() => params.has('row'));
  const [edit, setEdit] = useState(null);   // draft values while editing
  const [showEmpty, setShowEmpty] = useState(false);
  useEffect(() => { document.title = `Data · ${p.name} — OriginKit`; }, [p.name]);
  const shownForm = useRef(formId);
  useEffect(() => { if (shownForm.current === formId) return; shownForm.current = formId; setSel(new Set()); setOpen(null); setEdit(null); setFilters([]); setSorts([]); setColorBy(null); setGroupBy(null); setHidden(new Set()); }, [formId]);   // switching forms clears; first load keeps ?row
  useEffect(() => { setEdit(null); setShowEmpty(false); }, [open]);

  const col = f => form.fields.indexOf(f);
  const rows = useMemo(() => {
    const test = (r, { f, op, v }) => {
      const x = (r[col(f)] || '').toLowerCase(), want = v.trim().toLowerCase();
      if (op === 'empty') return !x; if (op === 'filled') return !!x;
      if (!want) return true;
      return op === 'contains' ? x.includes(want) : op === 'is' ? x === want : x !== want;
    };
    const list = form.rows.map((r, i) => ({ i, r }))
      .filter(({ r }) => (!q || r.join(' ').toLowerCase().includes(q.toLowerCase())) && filters.every(c => test(r, c)));
    if (sorts.length) list.sort((a, b) => { for (const { f, dir } of sorts) { const d = (a.r[col(f)] || '').localeCompare(b.r[col(f)] || '', undefined, { numeric: true }); if (d) return dir === 'asc' ? d : -d; } return 0; });
    return list;
  }, [form, q, filters, sorts]);   // eslint-disable-line react-hooks/exhaustive-deps
  const cols = form.fields.map((f, k) => [f, k]).filter(([f]) => !hidden.has(f));   // visible columns
  const groups = groupBy ? Object.entries(rows.reduce((g, row) => { const k = row.r[col(groupBy)] || 'No value'; (g[k] = g[k] || []).push(row); return g; }, {})) : [[null, rows]];
  const hueOf = useMemo(() => { const vals = [...new Set(form.rows.map(r => r[form.fields.indexOf(colorBy)] || ''))]; return v => HUES[vals.indexOf(v || '') % HUES.length]; }, [form, colorBy]);
  const opName = { contains: 'contains', is: 'is', not: 'is not', empty: 'is empty', filled: 'is not empty' };
  // one chip per active setting: [menu key, label, value, clear]
  const chips = [
    ...filters.map((c, i) => [c, i]).filter(([c]) => c.op === 'empty' || c.op === 'filled' || c.v.trim()).map(([c, i]) => [`filters:${i}`, 'Filter', `${c.f} ${opName[c.op]}${c.op === 'empty' || c.op === 'filled' ? '' : ` “${c.v.trim()}”`}`, () => setFilters(fs => fs.filter((_, j) => j !== i))]),
    ...sorts.map((x, i) => [`sort:${i}`, 'Sort', `${x.f} ${x.dir === 'asc' ? 'A → Z' : 'Z → A'}`, () => setSorts(ss => ss.filter((_, j) => j !== i))]),
    ...(colorBy ? [['color', 'Color', colorBy, () => setColorBy(null)]] : []),
    ...(groupBy ? [['group', 'Group', groupBy, () => setGroupBy(null)]] : []),
    ...(hidden.size ? [['fields', 'Hidden', `${hidden.size} ${hidden.size === 1 ? 'field' : 'fields'}`, () => setHidden(new Set())]] : []),
  ];
  const active = { filters: filters.filter(c => c.op === 'empty' || c.op === 'filled' || c.v.trim()).length, sorts: sorts.length };
  const all = rows.length > 0 && rows.every(({ i }) => sel.has(i));
  const toggle = i => setSel(s => { const n = new Set(s); n.has(i) ? n.delete(i) : n.add(i); return n; });
  const openRow = i => { setOpen(i); setPanel(true); };
  const entry = open != null ? form.rows[open] : null;
  const pos = rows.findIndex(r => r.i === open);

  // ↑ ↓ move through the entries while the panel shows one (not while typing)
  useEffect(() => {
    if (!panel || open == null) return;
    const key = e => {
      if (edit || e.target.closest?.('input, textarea, select') || !['ArrowUp', 'ArrowDown'].includes(e.key)) return;
      const next = rows[pos + (e.key === 'ArrowDown' ? 1 : -1)];
      if (next) { e.preventDefault(); setOpen(next.i); }
    };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  }, [panel, open, pos, rows, edit]);

  const update = fn => setData(d => d.map(f => (f.id === formId ? fn(f) : f)));
  const save = () => { update(f => ({ ...f, rows: f.rows.map((r, i) => (i === open ? edit : r)) })); setEdit(null); };
  const remove = () => {
    update(f => ({ ...f, rows: f.rows.filter((_, i) => i !== open), at: f.at.filter((_, i) => i !== open) }));
    setSel(new Set()); setOpen(null);
  };

  const answers = form.fields.map((f, k) => [f, k]).filter(([f]) => !SUBMISSION.includes(f));
  const filled = entry ? answers.filter(([, k]) => entry[k]) : [], blank = entry ? answers.filter(([, k]) => !entry[k]) : [];
  const field = ([f, k]) => (
    <div key={f} className="dt-ans">
      <dt>{f}</dt>
      {edit
        ? (wide(f) ? <textarea rows={4} value={edit[k]} onChange={e => setEdit(v => v.map((x, j) => (j === k ? e.target.value : x)))} aria-label={f} />
          : <input value={edit[k]} onChange={e => setEdit(v => v.map((x, j) => (j === k ? e.target.value : x)))} aria-label={f} />)
        : <dd className={entry[k] ? undefined : 'empty'}>{entry[k] || 'No answer'}</dd>}
    </div>
  );

  return (
    <div className="page page-draft has-tabs is-data">
      <TabBar
        current={{ name: p.name, href: pathname + search, thumb: p.thumb, edited: `Edited ${p.edited}` }}
        actions={
          <div className="tb-actions">
            <GitHubPush name={p.name} />
            <button className="btn btn-outline"><Upload />Export</button>
            <SharePopover />
            <PublishPopover name={p.name} published={p.status === 'Published'} />
          </div>
        }
      />
      <EditorRail view="data" />

      <main className={`workspace dt${panel ? ' with-panel' : ''}${data.length ? '' : ' is-empty'}`}>
        {data.length > 0 && <aside className="dt-forms" aria-label="Forms">   {/* no forms yet: no list, the empty state takes the whole workspace */}
          <header className="dt-fhead"><b>Data</b><span>{data.length}</span></header>
          <nav className="dt-flist">
            {data.map(f => (
              <button key={f.id} className={`dt-form${f.id === formId ? ' on' : ''}`} aria-current={f.id === formId ? 'page' : undefined} onClick={() => setFormId(f.id)}>
                <Table2 /><span>{f.name}</span><em>{f.rows.length}</em>
              </button>
            ))}
          </nav>
          <footer className="dt-conn"><span className="dot" />Connected<code data-tip="Your site's data store" data-tip-side="top">site c348be78</code></footer>
        </aside>}

        {data.length ? (
        <section className={`dt-main${chips.length ? ' has-chips' : ''}`}>
          <div className="dt-tools" role="toolbar" aria-label="Table">
            {[['filters', ListFilter, 'Filters', active.filters], ['sort', ArrowDownUp, 'Sort', active.sorts], ['color', Palette, 'Color', colorBy ? 1 : 0], ['group', Group, 'Group', groupBy ? 1 : 0]].map(([m, Icon, t, n]) => (
              <span className="dt-anchor" key={m}>
                <button className={`dt-btn dt-menu-btn${menu === m ? ' on' : ''}${n ? ' set' : ''}`} aria-label={t} data-tip={t} aria-expanded={menu === m} onClick={() => toggleMenu(m)}>
                  <Icon /><span className="dt-lbl">{t}</span>
                </button>
                {m === 'filters' && <FiltersMenu open={menu === m} onClose={() => setMenu(null)} fields={form.fields} filters={filters} setFilters={setFilters} />}
                {m === 'sort' && <SortMenu open={menu === m} onClose={() => setMenu(null)} fields={form.fields} sorts={sorts} setSorts={setSorts} />}
                {m === 'color' && <FieldMenu open={menu === m} onClose={() => setMenu(null)} title="Color" fields={form.fields} value={colorBy} onChange={v => { setColorBy(v); setMenu(null); }} />}
                {m === 'group' && <FieldMenu open={menu === m} onClose={() => setMenu(null)} title="Group by" fields={form.fields} value={groupBy} onChange={v => { setGroupBy(v); setMenu(null); }} />}
              </span>
            ))}
            <span className="dt-anchor">
              <button className={`dt-btn dt-height dt-menu-btn${menu === 'height' ? ' on' : ''}`} aria-haspopup="listbox" aria-expanded={menu === 'height'} onClick={() => toggleMenu('height')}>
                <span>Height</span><b>{height}</b><ChevronDown />
              </button>
              <HeightMenu open={menu === 'height'} onClose={() => setMenu(null)} value={height} onChange={setHeight} />
            </span>
            <span className="dt-anchor">
              <button className={`dt-btn dt-menu-btn${menu === 'fields' ? ' on' : ''}${hidden.size ? ' set' : ''}`} aria-label="Fields" data-tip="Fields" aria-expanded={menu === 'fields'} onClick={() => toggleMenu('fields')}>
                <EyeOff /><span className="dt-lbl">Fields</span>
              </button>
              <FieldsMenu open={menu === 'fields'} onClose={() => setMenu(null)} fields={form.fields} hidden={hidden} setHidden={setHidden} />
            </span>
            {q == null
              ? <button className="dt-btn dt-icon" aria-label="Search entries" data-tip="Search" onClick={() => setQ('')}><Search /></button>
              : <label className="dt-search"><Search /><input autoFocus placeholder="Search entries" value={q} onChange={e => setQ(e.target.value)} onKeyDown={e => e.key === 'Escape' && setQ(null)} aria-label="Search entries" />
                  <button aria-label="Close search" onClick={() => setQ(null)}><X /></button></label>}
            <span className="dt-fill" />
            <button className="dt-btn" aria-label="Add notification" data-tip="Add notification"><Bell /><span className="dt-lbl">Add notification</span></button>
            <button className="dt-btn dt-raised">Import</button>
            {!panel && <button className="dt-btn dt-icon" aria-label="Show entry panel" data-tip="Show entry panel" onClick={() => setPanel(true)}><PanelRight /></button>}
          </div>

          {chips.length > 0 && (
            <div className="dt-chips" aria-label="Active view settings">
              {chips.map(([k, label, value, clear]) => (
                <span className="dt-chip" key={k}>
                  <button type="button" className="dt-chip-body" onClick={() => setMenu(k.split(':')[0])}><span>{label}</span>{value}</button>
                  <button type="button" className="dt-chip-x" aria-label={`Remove ${label.toLowerCase()} ${value}`} onClick={clear}><X /></button>
                </span>
              ))}
              <button type="button" className="dt-mlink sm dt-clear" onClick={() => { setFilters([]); setSorts([]); setColorBy(null); setGroupBy(null); setHidden(new Set()); }}>Clear all</button>
            </div>
          )}
          <div className={`dt-table h-${height.split(' ')[0].toLowerCase()}${sel.size ? ' selecting' : ''}`}>
            <table>
              <colgroup><col className="c-idx" />{cols.map(([f]) => <col key={f} className={wide(f) ? 'c-wide' : 'c-col'} />)}</colgroup>
              <thead>
                <tr>
                  <th className="c-idx"><input type="checkbox" aria-label="Select all" ref={el => { if (el) el.indeterminate = sel.size > 0 && !all; }} checked={all} disabled={!rows.length} onChange={() => setSel(all ? new Set() : new Set(rows.map(r => r.i)))} /></th>
                  {cols.map(([f]) => <th key={f}>{f}</th>)}
                </tr>
              </thead>
              {groups.map(([g, list]) => (
              <tbody key={g ?? 'all'}>
                {g != null && <tr className="dt-grp"><td colSpan={cols.length + 1}><span>{groupBy}</span><b>{g}</b><em>{list.length}</em></td></tr>}
                {list.map(({ i, r }) => (
                  <tr key={i} className={`${sel.has(i) ? 'sel' : ''}${open === i && panel ? ' open' : ''}${colorBy ? ' tinted' : ''}`} style={colorBy ? { '--rc': hueOf(r[col(colorBy)]) } : undefined} onDoubleClick={() => openRow(i)}>
                    <td className="c-idx">
                      <span className="dt-num">{i + 1}</span>
                      <input type="checkbox" aria-label={`Select entry ${i + 1}`} checked={sel.has(i)} onChange={() => toggle(i)} />
                    </td>
                    {cols.map(([f, k], ci) => { const v = r[k]; return (
                      <td key={k} className={`${v ? '' : 'empty'}${ci === 0 ? ' c-first' : ''}${/email/i.test(f) ? ' c-line' : ''}`} title={/email/i.test(f) ? v : undefined}>
                        <span className="dt-cell">{v || '—'}</span>
                        {ci === 0 && <button className="dt-expand" aria-label={`Open entry ${i + 1}`} data-tip="Open entry" data-tip-side="top" onClick={() => openRow(i)}><Maximize2 /></button>}
                      </td>
                    ); })}
                  </tr>
                ))}
              </tbody>
              ))}
            </table>
            {!form.rows.length && (
              <div className="dt-empty">
                <span className="dt-eicon"><FolderCode /></span>
                <b>No entries yet</b>
                <p>Entries arrive here as visitors send the form.</p>
              </div>
            )}
            {form.rows.length > 0 && !rows.length && <div className="dt-empty"><b>No entries match “{q}”</b><p>Try another word, or clear the search.</p></div>}
          </div>

          <footer className="dt-foot">
            <span>{form.rows.length} {form.rows.length === 1 ? 'entry' : 'entries'}{sel.size ? ` · ${sel.size} selected` : ''}</span>
            <button className="dt-btn dt-icon dt-ghost" aria-label="Refresh" data-tip="Refresh" data-tip-side="top"><RotateCw /></button>
          </footer>
        </section>
        ) : (
          <section className="dt-main dt-none">
            {/* a site with no forms: nothing to show yet, so explain what lands here  (actions come back once adding a form works for any site) */}
            <EmptyState icon={Database} title="No data yet" text="When your site has a form, like contact, newsletter or sign-up, every submission lands here as a row you can search, sort and export." />
          </section>
        )}

        {panel && (
          <aside className="dt-panel" aria-label="Entry details">
            <header>
              <b>Entry details</b>
              {entry && pos >= 0 && <span className="dt-pos"><i aria-hidden="true">•</i>{pos + 1} of {rows.length}</span>}
              <span className="dt-fill" />
              {entry && (edit
                ? <><button className="dt-btn dt-ghost" onClick={() => setEdit(null)}>Cancel</button><button className="dt-btn dt-raised" onClick={save}>Save</button></>
                : <><button className="dt-btn" onClick={() => setEdit([...entry])}><Pencil />Edit</button>
                    <button className="dt-btn dt-icon dt-ghost dt-danger" aria-label="Delete entry" data-tip="Delete entry" onClick={remove}><Trash2 /></button></>)}
              <button className="dt-btn dt-icon dt-ghost dt-close" aria-label="Close entry details" onClick={() => setPanel(false)}><X /></button>
            </header>
            {entry ? (
              <div className="dt-pbody">
                <section>
                  <h3>Answers</h3>
                  <dl>
                    {(edit ? answers : filled).map(field)}
                    {!edit && blank.length > 0 && (showEmpty ? blank.map(field) : null)}
                  </dl>
                  {!edit && blank.length > 0 && (
                    <button className="dt-more" aria-expanded={showEmpty} onClick={() => setShowEmpty(v => !v)}>
                      {showEmpty ? 'Hide' : 'Show'} {blank.length} empty {blank.length === 1 ? 'field' : 'fields'}<ChevronDown />
                    </button>
                  )}
                </section>
                <section>
                  <h3>Submission</h3>
                  <dl className="dt-kv">
                    <div><dt>Submitted</dt><dd>{longDate(entry[form.fields.indexOf('Submitted at')], form.at[open])}</dd></div>
                    <div><dt>Sent from</dt><dd>{entry[form.fields.indexOf('Sent from')]}</dd></div>
                  </dl>
                </section>
              </div>
            ) : <p className="dt-pempty">Open an entry with the expand button on its row, or double-click the row.</p>}
          </aside>
        )}
      </main>

      <StatusBar draft published={site} />
      <SettingsHost />
    </div>
  );
}
