// Bottom status bar.
//   Draft pages (<StatusBar draft published=… />): preview, problems, sync · connected services, Plugins, published site, update.
//   Homes (<StatusBar />): connected services and update only. Plugins lives in the home sidebar.
// ponytail: static sample state; real values come from the preview server, the agent connections and the updater.
import { CircleX, TriangleAlert, Check, LoaderCircle } from 'lucide-react';
import './StatusBar.css';

const SERVICES = [['OriginKit'], ['Claude Code', 'Max'], ['Figma'], ['ChatGPT'], ['GitHub']];

export default function StatusBar({ draft = false, published }) {
  return (
    <footer className="statusbar">
      {draft && <>
        <span className="on"><span className="dot"></span>Preview live</span>
        <span title="0 errors, 0 warnings"><CircleX />0 <TriangleAlert />0</span>
        <span className="ok"><Check />Synced</span>
      </>}
      <span className="spacer"></span>
      {SERVICES.map(([name, plan]) => (
        <span key={name} className="on"><span className="dot"></span>{name}{plan && <span className="plan">{plan}</span>}</span>
      ))}
      {draft && <span className="on">Plugins</span>}
      {draft && published && <span className="on"><span className="dot"></span>Published <span className="url">{published}</span></span>}
      <span className="updating"><LoaderCircle />Updating v0.2.25</span>
    </footer>
  );
}
