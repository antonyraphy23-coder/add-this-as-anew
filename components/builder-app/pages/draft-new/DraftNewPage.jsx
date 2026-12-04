// /draft/new — the blank draft. ?t=Name names the tab, ?ask=… prefills the composer, ?new = new user.
import { useEffect, useRef, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import { Upload } from 'lucide-react';
import TabBar from '../../components/TabBar/TabBar.jsx';
import { SettingsHost } from '../../components/Settings/Settings.jsx';
import { EditorRail, CanvasBar, ChatPanel } from '../../components/Editor/Editor.jsx';
import StatusBar from '../../components/StatusBar/StatusBar.jsx';
import GitHubPush from '../../components/GitHubPush/GitHubPush.jsx';
import SharePopover from '../../components/SharePopover/SharePopover.jsx';
import Assets from '../../components/Assets/Assets.jsx';
import LayersPanel from '../../components/Layers/Layers.jsx';
import BlankArt from './BlankArt.jsx';
import './DraftNewPage.css';

export default function DraftNewPage() {
  const { pathname, search } = useLocation();
  const [params] = useSearchParams();
  const name = params.get('t') || 'Untitled draft';
  const ask = params.get('ask') || '';
  const [layers, setLayers] = useState(false);   // rail → Pages opens the layers panel (a blank draft: one Home page, no sections)
  const [assets, setAssets] = useState(params.has('assets') ? 'auto' : null);   // rail → Assets: the button the popover opens beside ('auto' = ?assets review)
  const firstSearch = useRef(search).current;   // a new draft opened while on this page fades in fresh

  useEffect(() => { document.title = `${name} — OriginKit`; }, [name]);

  return (
    <div className="page page-draft-new has-tabs">
      <TabBar
        current={{ name, href: pathname + search, edited: 'Edited just now' }}
        actions={
          <div className="tb-actions">
            <GitHubPush name={name} />
            <button className="btn btn-outline"><Upload />Export</button>
            <SharePopover />
            <button className="btn primary" disabled title="Build something first">Publish</button>
          </div>
        }
      />

      <EditorRail pagesOpen={layers} onPages={() => setLayers(o => !o)} onAssets={btn => setAssets(a => (a ? null : btn))} assetsOpen={!!assets} />

      {/* keyed on the address so a new draft gets a fresh canvas and an empty composer */}
      <main className={`workspace${layers ? ' with-outline' : ''}`} key={search}>
        {layers && <LayersPanel blank site="untitled-draft.originkit.site" onClose={() => setLayers(false)} />}
        <section className="canvas">
          <CanvasBar site="untitled-draft.originkit.site" />
          <div className={search !== firstSearch ? 'preview blank is-new' : 'preview blank'}>
            <div className="empty">
              <BlankArt variant={params.get('art') || 'c'} />   {/* ripples is the chosen look; ?art=a|b|d shows the other options */}
              <b>Paste an image to use as a reference</b>
              <span>Or describe what you want in chat</span>
            </div>
          </div>
        </section>

        <ChatPanel tab="New chat" blank placeholder="Describe what you want to design…" label="Describe what to design"
          defaultValue={ask} autoFocus={!!ask}>   {/* focus only when prefilled; otherwise the box rests on its normal border */}
          Your conversation shows up here.
        </ChatPanel>
      </main>

      <StatusBar draft />

      <Assets anchor={assets} onClose={() => setAssets(null)} />
      <SettingsHost />
    </div>
  );
}
