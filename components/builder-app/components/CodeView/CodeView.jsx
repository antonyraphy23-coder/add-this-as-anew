// Code view: the site's files over the canvas (canvas bar → Code). File tree with search on the left; open files as tabs
// on the right with line numbers and light syntax colours. Read only for now: Copy and Download per file.
// ponytail: sample files (./files.js) and a regex highlighter; swap for the real repo + a proper editor when agents write code.
import { useMemo, useState } from 'react';
import { Search, ChevronRight, Folder, FolderOpen, FileCode, FileJson, FileText, Image as ImageIcon, Braces, X, Copy, Check, Download, ChevronsDownUp } from 'lucide-react';
import { FILES } from './files.js';
import './CodeView.css';

const ext = p => p.split('.').pop();
const iconFor = p => ({ jsx: FileCode, js: FileCode, html: FileCode, css: Braces, json: FileJson, svg: ImageIcon, md: FileText }[ext(p)] || FileText);

// { name, path, children? } tree from the flat path list (folders first, then files, each A→Z)
function buildTree(paths) {
  const root = { children: {} };
  paths.forEach(p => p.split('/').reduce((node, part, i, a) => {
    node.children[part] ??= i === a.length - 1 ? { name: part, path: p } : { name: part, path: a.slice(0, i + 1).join('/'), children: {} };
    return node.children[part];
  }, root));
  const sort = n => Object.values(n.children).sort((a, b) => (!!b.children - !!a.children) || a.name.localeCompare(b.name)).map(c => (c.children ? { ...c, children: sort(c) } : c));
  return sort(root);
}

// tiny highlighter: comments, strings, JSX/HTML tags, keywords, numbers → spans with token classes
const KW = /\b(import|from|export|default|const|let|function|return|if|else|true|false|null)\b/;
const RULES = {
  js: [[/\/\/.*$/, 'cm'], [/'[^']*'|"[^"]*"|`[^`]*`/, 'st'], [/<\/?[A-Za-z][\w.]*/, 'tg'], [KW, 'kw'], [/\b\d+(\.\d+)?\b/, 'nu']],
  css: [[/\/\*.*?\*\//, 'cm'], [/--[\w-]+/, 'kw'], [/#[0-9a-fA-F]{3,8}\b/, 'nu'], [/'[^']*'|"[^"]*"/, 'st'], [/\b\d+(\.\d+)?(px|vh|vw|em|fr)?\b/, 'nu']],
  json: [[/"[^"]*"(?=\s*:)/, 'kw'], [/"[^"]*"/, 'st'], [/\b(true|false|null|\d+)\b/, 'nu']],
  html: [[/<!--.*?-->/, 'cm'], [/<\/?[\w!-]+/, 'tg'], [/"[^"]*"/, 'st']],
};
function highlight(line, lang) {
  const rules = RULES[lang] || [];
  const out = []; let rest = line, k = 0;
  while (rest) {
    let best = null;
    for (const [re, cls] of rules) { const m = re.exec(rest); if (m && (!best || m.index < best.m.index)) best = { m, cls }; }
    if (!best) { out.push(rest); break; }
    if (best.m.index) out.push(rest.slice(0, best.m.index));
    out.push(<span key={k++} className={`tk-${best.cls}`}>{best.m[0]}</span>);
    rest = rest.slice(best.m.index + best.m[0].length || 1);
  }
  return out;
}
const langOf = p => ({ jsx: 'js', js: 'js', css: 'css', json: 'json', html: 'html', svg: 'html' }[ext(p)]);

export default function CodeView({ onClose }) {
  const tree = useMemo(() => buildTree(Object.keys(FILES)), []);
  const [q, setQ] = useState('');
  const [openDirs, setOpenDirs] = useState(() => new Set(['src', 'src/pages', 'src/components']));
  const [tabs, setTabs] = useState(['src/pages/Home.jsx']);
  const [cur, setCur] = useState('src/pages/Home.jsx');
  const [copied, setCopied] = useState(false);
  const open = p => { setTabs(t => (t.includes(p) ? t : [...t, p])); setCur(p); };
  const closeTab = p => setTabs(t => { const n = t.filter(x => x !== p); if (cur === p) setCur(n[n.length - 1] || null); return n; });
  const toggle = p => setOpenDirs(s => { const n = new Set(s); n.has(p) ? n.delete(p) : n.add(p); return n; });
  const matches = q.trim() ? Object.keys(FILES).filter(p => p.toLowerCase().includes(q.trim().toLowerCase())) : null;
  const text = cur ? FILES[cur] : '';
  const copy = () => { navigator.clipboard?.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 1200); };
  const download = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' })); a.download = cur.split('/').pop(); a.click(); URL.revokeObjectURL(a.href); };

  const rows = (nodes, depth = 0) => nodes.map(n => {
    const Icon = n.children ? (openDirs.has(n.path) ? FolderOpen : Folder) : iconFor(n.path);
    return (
      <li key={n.path}>
        <button className={`cv-row${cur === n.path ? ' on' : ''}`} style={{ '--d': depth }} onClick={() => (n.children ? toggle(n.path) : open(n.path))}
          aria-expanded={n.children ? openDirs.has(n.path) : undefined}>
          {n.children ? <ChevronRight className={`cv-chev${openDirs.has(n.path) ? ' open' : ''}`} /> : <span className="cv-chev" />}
          <Icon className="cv-ic" /><span>{n.name}</span>
        </button>
        {n.children && openDirs.has(n.path) && <ul>{rows(n.children, depth + 1)}</ul>}
      </li>
    );
  });

  return (
    <div className="cv" role="region" aria-label="Code">
      <aside className="cv-side">
        <div className="cv-search">
          <label className="cv-field"><Search /><input placeholder="Search files" value={q} onChange={e => setQ(e.target.value)} aria-label="Search files" /></label>
          <button className="cv-ib" aria-label="Collapse folders" data-tip="Collapse folders" data-tip-side="right" onClick={() => setOpenDirs(new Set())}><ChevronsDownUp /></button>
        </div>
        <ul className="cv-tree">
          {matches
            ? (matches.length ? matches.map(p => { const Icon = iconFor(p); return (
                <li key={p}><button className={`cv-row${cur === p ? ' on' : ''}`} style={{ '--d': 0 }} onClick={() => open(p)}><span className="cv-chev" /><Icon className="cv-ic" /><span>{p.split('/').pop()}</span><em>{p.split('/').slice(0, -1).join('/')}</em></button></li>
              ); }) : <li className="cv-none">No files match “{q}”.</li>)
            : rows(tree)}
        </ul>
      </aside>

      <section className="cv-main">
        <header className="cv-tabs">
          {tabs.map(p => (
            <div key={p} className={`cv-tab${cur === p ? ' on' : ''}`} onClick={() => setCur(p)} role="tab" aria-selected={cur === p} tabIndex={0} onKeyDown={e => e.key === 'Enter' && setCur(p)}>
              <span>{p.split('/').pop()}</span>
              <button aria-label={`Close ${p}`} onClick={e => { e.stopPropagation(); closeTab(p); }}><X /></button>
            </div>
          ))}
          <span className="cv-fill" />
          {cur && <>
            <span className="cv-ro">Read only</span>
            <button className="cv-ib" aria-label="Copy file" data-tip={copied ? 'Copied' : 'Copy file'} onClick={copy}>{copied ? <Check /> : <Copy />}</button>
            <button className="cv-btn" onClick={download}><Download />Download</button>
          </>}
          <button className="cv-ib" aria-label="Close code" data-tip="Back to preview" onClick={onClose}><X /></button>
        </header>
        {cur ? (
          <>
            <div className="cv-path">{cur.split('/').map((s, i, a) => <span key={i}>{s}{i < a.length - 1 && <i>/</i>}</span>)}</div>
            <pre className="cv-code" tabIndex={0} aria-label={`${cur}, read only`}>
              {text.replace(/\n$/, '').split('\n').map((l, i) => <div key={i} className="cv-line"><span className="cv-n">{i + 1}</span><code>{highlight(l, langOf(cur))}{'\n'}</code></div>)}
            </pre>
          </>
        ) : <p className="cv-empty">Open a file from the list.</p>}
      </section>
    </div>
  );
}
