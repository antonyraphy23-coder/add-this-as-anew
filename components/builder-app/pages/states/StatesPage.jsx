// /states — the handoff for developers: every state of the pieces that have more than one look.
// /states lists them all; /states/github · share · publish are boards. A board renders the REAL component once per state
// (state + freeze props), so it can't drift from the app. "Open in app" goes to the same state on the live page.
// Adding one: give the component a `state` prop and a ?param, then add a row here.
import { Link, useParams } from 'react-router-dom';
import { Upload, ArrowUpRight } from 'lucide-react';
import GitHubPush from '../../components/GitHubPush/GitHubPush.jsx';
import SharePopover from '../../components/SharePopover/SharePopover.jsx';
import PublishPopover from '../../components/PublishPopover/PublishPopover.jsx';
import '../draft/DraftPage.css';
import './states.css';

const P = 'p=Glimmer%20Vale';

// board: [state, name, what to know]. `param` is the review parameter on /draft.
const BOARDS = {
  github: { title: 'GitHub popover', file: 'src/components/GitHubPush/', param: 'gh', states: [
    ['connect', 'Not connected', 'First click. One job: connect.'],
    ['form', 'New repository', 'Name and visibility, then push. Disconnect stays quiet under the button.'],
    ['taken', 'Name taken', 'Red field edge, a one-click fix, and push waits.'],
    ['pushing', 'Pushing', 'Keeps going when the popover is closed. In the app it runs, then shows Pushed.'],
    ['pushed', 'Pushed', 'The repository, its address to copy, and Open on GitHub.'],
    ['changes', 'Changes to push', 'Linked repository. The row opens the list of edits.'],
    ['behind', 'New commits on GitHub', 'Someone else pushed. Pull them in.'],
    ['both', 'Pull, then push', 'Both sides changed. Pull goes first.'],
    ['confirm', 'Disconnect?', 'Says what stays and what stops. Cancel goes back.'],
  ] },
  share: { title: 'Share popover', file: 'src/components/SharePopover/', param: 'share', states: [
    ['default', 'Default', 'Three people show; more scroll under a fade.'],
    ['solo', 'Just you', 'Nobody invited yet.'],
    ['inviting', 'Inviting', 'Invite turns on once every email is valid.'],
    ['menu', 'Role menu open', 'Our own list, not the browser menu. Remove access is red.'],
    ['copied', 'Link copied', 'Confirms in place, then goes back.'],
  ] },
  publish: { title: 'Publish popover', file: 'src/components/PublishPopover/', param: 'publish', states: [
    ['first', 'First publish', 'Pick the address.'],
    ['publishing', 'Publishing', 'Keeps going when closed; the top-bar button shows it. In the app it runs, then shows Live.'],
    ['live', 'Live', 'Address to copy and Visit site.'],
    ['changes', 'Changes to publish', 'Update site.'],
    ['confirm', 'Unpublish?', 'Says what goes offline and what stays.'],
  ] },
};

// whole-page states: no board needed, the page itself is the state
const PAGES = [
  ['Draft, blank', 'Grey flame with soft rings', '/draft/new'],
  ['Assets, empty', 'No images on the site yet', `/draft?${P}&assets&empty`],
  ['Data, no forms', 'The site has no form yet', `/draft/data?${P}&empty`],
  ['Analytics, no visitors', 'Published, nobody has visited', `/draft/analytics?${P}&empty`],
];
const OPTIONS = [   // alternatives kept for review, not the chosen look
  ['Blank draft: windows', '/draft/new?art=a'], ['Blank draft: dot grid', '/draft/new?art=b'], ['Blank draft: windows + logo', '/draft/new?art=d'],
];
const url = (b, s) => `/draft?${P}&${b.param}=${s}`;

function Index() {
  return (
    <div className="page page-draft st st-index">
      <h1>States</h1>
      <p>Every state of the pieces that have more than one. Boards use the real components.</p>
      <h2>Boards</h2>
      <ul>{Object.entries(BOARDS).map(([k, b]) => <li key={k}><Link to={`/states/${k}`}><b>{b.title}</b><span>{b.states.length} states</span><code>/states/{k}</code></Link></li>)}</ul>
      <h2>Pages</h2>
      <ul>{PAGES.map(([name, note, to]) => <li key={to}><Link to={to}><b>{name}</b><span>{note}</span><code>{to.replace(`${P}&`, '')}</code></Link></li>)}</ul>
      <h2>Options, not chosen</h2>
      <ul>{OPTIONS.map(([name, to]) => <li key={to}><Link to={to}><b>{name}</b><span>For review only. Don’t build.</span><code>{to}</code></Link></li>)}</ul>
    </div>
  );
}

export default function StatesPage() {
  const { board } = useParams(), b = BOARDS[board];
  if (!b) return <Index />;
  const pin = (k, s) => (k === board ? { state: s, freeze: true } : {});
  return (
    <div className={`page page-draft st st-${board}`}>
      <Link className="st-back" to="/states">All states</Link>
      <h1>{b.title}</h1>
      <p><code>{b.file}</code></p>
      <div className="st-grid">
        {b.states.map(([s, name, note]) => (
          <section key={s} aria-label={name}>
            <div className="st-stage"><div className="tabbar"><div className="tb-actions">
              <GitHubPush name="Glimmer Vale" {...pin('github', s)} />
              <button className="btn btn-outline"><Upload />Export</button>
              <SharePopover {...pin('share', s)} />
              <PublishPopover name="Glimmer Vale" {...pin('publish', s)} />
            </div></div></div>
            <b>{name}</b><span>{note}</span>
            <Link to={url(b, s)}>Open in app<ArrowUpRight /></Link>
          </section>
        ))}
      </div>
    </div>
  );
}
