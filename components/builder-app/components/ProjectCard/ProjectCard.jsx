// The .card-p tile: preview well, name, "Edited …" time and status. Put it in a `.cards-open` grid for open cards.
// Extra props (className, children rendered after the preview, any DOM attrs) are for the Project switcher.
import { ArrowUpRight } from 'lucide-react';
import { projectSite } from '../../data/projects.js';
import './ProjectCard.css';

export default function ProjectCard({ project: p, onOpen, selected, className = '', children, ...rest }) {
  const pub = p.status === 'Published', site = projectSite(p);
  return (
    <article className={`card-p${selected ? ' is-sel' : ''}${className ? ' ' + className : ''}`} tabIndex={0} onClick={onOpen}
      onKeyDown={e => { if (e.key === 'Enter' && e.target === e.currentTarget) onOpen?.(e); }} {...rest}>
      <div className={`thumb${p.thumb ? '' : ' empty'}`} style={p.thumb ? { backgroundImage: `url("${p.thumb}")` } : undefined}>{p.thumb ? null : p.name[0]?.toUpperCase()}</div>
      {children}
      <div className="card-foot">
        <div className="card-title">{p.name}</div>
        <div className="card-meta"><span>{p.edited}</span><span className={`status status-${pub ? 'published' : 'draft'}`}>{pub ? 'Published' : 'Draft'}</span>
          {site && <a className="card-site" href={`https://${site}`} target="_blank" rel="noopener" onClick={e => e.stopPropagation()}>{site}<ArrowUpRight /></a>}</div>
      </div>
    </article>
  );
}
