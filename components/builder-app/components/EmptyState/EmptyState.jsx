// Empty state, one pattern everywhere (from Data's "No data yet"): icon tile · title · one line on what lands here ·
// the next step(s) · a few ideas. <EmptyState icon={Database} title="No data yet" text="…" actions={[...]} ideas={[...]} />
//   actions: [{ icon, label, onClick?, to?, primary? }]   ideas: [[Icon, 'text'], …] (optional)
import { Link } from 'react-router-dom';
import './EmptyState.css';

export default function EmptyState({ icon: Icon, title, text, actions = [], ideas = [], compact = false }) {
  return (
    <div className={`es${compact ? ' compact' : ''}`}>
      <span className="es-icon"><Icon /></span>
      <b>{title}</b>
      <p>{text}</p>
      {actions.length > 0 && (
        <div className="es-acts">{actions.map(({ icon: A, label, onClick, to, primary }) => to
          ? <Link key={label} className={`es-btn${primary ? ' primary' : ''}`} to={to}>{A && <A />}{label}</Link>
          : <button key={label} className={`es-btn${primary ? ' primary' : ''}`} onClick={onClick}>{A && <A />}{label}</button>)}</div>
      )}
      {ideas.length > 0 && <ul className="es-ideas" aria-label="Ideas">{ideas.map(([I, t]) => <li key={t}><I />{t}</li>)}</ul>}
    </div>
  );
}
