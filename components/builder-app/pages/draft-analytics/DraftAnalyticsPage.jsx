// /draft/analytics — analytics for the site being built (rail → Analytics). ?p=<project name> like /draft.
// ?empty: published, nobody has visited yet. The numbers are in Traffic.jsx; its sample data is traffic.js.
import { useEffect, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import { Upload, ExternalLink, ChartNoAxesCombined, Send, Link2, Sparkles } from 'lucide-react';
import DateRangePicker, { LAST30 } from '../../components/DateRangePicker/DateRangePicker.jsx';
import EmptyState from '../../components/EmptyState/EmptyState.jsx';
import TabBar from '../../components/TabBar/TabBar.jsx';
import { SettingsHost } from '../../components/Settings/Settings.jsx';
import { EditorRail, ChatPanel } from '../../components/Editor/Editor.jsx';
import StatusBar from '../../components/StatusBar/StatusBar.jsx';
import GitHubPush from '../../components/GitHubPush/GitHubPush.jsx';
import SharePopover from '../../components/SharePopover/SharePopover.jsx';
import PublishPopover from '../../components/PublishPopover/PublishPopover.jsx';
import { PROJECTS } from '../../data/projects.js';
import Traffic from './Traffic.jsx';
import { short } from './traffic.js';
import '../draft/DraftPage.css';
import './DraftAnalyticsPage.css';

// Suggested questions while the chat is empty. Clicking one puts it in the chat box, ready to send.
function Suggestions({ day }) {
  const ask = q => { const t = document.querySelector('.chat .composer textarea'); if (!t) return; t.value = q; t.dispatchEvent(new Event('input', { bubbles: true })); t.focus(); t.setSelectionRange(q.length, q.length); };
  const qs = day ? [`What happened on ${short(day.date)}?`, 'How do I get another day like my best one?'] : ['What happened on my busiest day?', 'Which weekday should I post on?'];
  return <div className="an-suggest"><span className="an-sk"><Sparkles />Ask about your traffic</span>{qs.map(q => <button key={q} type="button" className="an-q" onClick={() => ask(q)}>{q}</button>)}</div>;
}

export default function DraftAnalyticsPage() {
  const { pathname, search } = useLocation();
  const [params] = useSearchParams();
  const p = PROJECTS.find(x => x.name === params.get('p')) || PROJECTS[0];
  const site = `${p.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.originkit.site`;
  const none = params.has('empty'), [range, setRange] = useState(LAST30), [day, setDay] = useState(null);   // range: the top-bar dates · day: the one picked on the chart
  useEffect(() => { document.title = `Analytics · ${p.name} — OriginKit`; }, [p.name]);

  return (
    <div className="page page-draft has-tabs is-analytics">
      <TabBar
        current={{ name: p.name, href: pathname + search, thumb: p.thumb, edited: `Edited ${p.edited}` }}
        actions={
          <div className="tb-actions">
            <GitHubPush name={p.name} />
            <button className="btn btn-outline"><Upload />Export</button>
            <SharePopover />
            <PublishPopover name={p.name} published={!none || p.status === 'Published'} />
          </div>
        }
      />
      <EditorRail view="analytics" />

      <main className="workspace an">
        <section className="an-pane">
          <header className="an-head">
            <h1>Analytics</h1>
            <a className="an-site" href={`https://${site}`} target="_blank" rel="noopener" data-tip="Open the live site">{site}<ExternalLink /></a>
            {!none && <><span className="an-online live"><span className="dot" />4 online</span><DateRangePicker value={range} onChange={r => { setRange(r); setDay(null); }} /></>}   {/* no visits yet: nothing to filter */}
          </header>
          {none ? (
            <div className="an-none">
              <EmptyState icon={ChartNoAxesCombined} title="No visitors yet"
                text="Analytics starts counting once your site is published and someone opens it. Share your link to get the first visits."
                actions={[{ icon: Send, label: 'Publish', primary: true, onClick: () => document.querySelector('.pb-trigger')?.click() }, { icon: Link2, label: 'Copy link', onClick: () => navigator.clipboard?.writeText(`https://${site}`) }]} />
            </div>
          ) : <div className="an-scroll"><Traffic range={range} day={day} setDay={setDay} /></div>}
        </section>
        {none ? <ChatPanel tab="create this footer" placeholder="Describe a change to the page" label="Describe a change" />
          : <ChatPanel tab="New chat" placeholder="Ask about your traffic, or describe a change" label="Ask about your traffic"><Suggestions day={day} /></ChatPanel>}
      </main>

      <StatusBar draft published={site} />
      <SettingsHost />
    </div>
  );
}
