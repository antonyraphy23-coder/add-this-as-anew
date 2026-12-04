// What the palette can add: the app's own lists (store.js) in plainer words, more entries, and the paste detector.
import { PLUGINS, SKILLS } from '../../builder-app/components/PluginsSkills/store.js';

const PLAIN = {
  Refero: 'Look up real designs for ideas',
  Notion: 'Use your notes, briefs and copy',
  GitHub: 'Read your code, issues and pull requests',
  Canva: 'Use your logos, brand kit and designs',
  Linear: 'Read your issues and create new ones',
  Webflow: 'Bring in pages and content from Webflow',
  Framer: 'Bring in pages and copy from Framer',
  'Jira and Confluence': 'Read your Jira issues and Confluence pages',
  Mobbin: 'Browse screens from real apps. Needs a Mobbin plan',
  'design-taste-frontend': 'Design better-looking pages from start to finish',
  stageshow: 'Make product mockups and app screens',
  anatomy: 'Draw 3D-style “how it works” pictures',
  'shader-glsl': 'Make moving backgrounds',
  'threejs-fundamentals': 'Make realistic 3D product images',
  'svg-animations': 'Animate icons and small drawings',
  'premium-ui-pass': 'Polish the small details on every page',
};

const MORE = {
  mcp: [
    ['Figma', 'Use your Figma files and styles'],
    ['Stripe', 'Read your products, prices and payments'],
    ['Supabase', 'Work with your database'],
    ['Vercel', 'Check your deployments and logs'],
    ['Slack', 'Read and send messages'],
    ['Google Drive', 'Use your docs, sheets and files'],
    ['Airtable', 'Read and update your tables'],
    ['Shopify', 'Read your products and collections'],
    ['HubSpot', 'Read your contacts and deals'],
    ['Sentry', 'Look into errors on your site'],
    ['PostHog', 'See how people use your site'],
    ['Sanity', 'Read and edit your site content'],
    ['Intercom', 'Learn from customer conversations'],
    ['Asana', 'Read and create tasks'],
    ['Playwright', 'Open your site in a browser and test it'],
  ],
  skill: [
    ['landing-copy', 'Write clear headlines and page copy'],
    ['seo-check', 'Help people find your pages on Google'],
    ['accessibility-check', 'Make pages easy for everyone to use'],
    ['brand-voice', 'Write the way your brand talks'],
    ['pricing-page', 'Lay out plans people can compare'],
    ['form-design', 'Make forms that are quick to fill in'],
    ['mobile-polish', 'Make every page feel right on a phone'],
    ['release-notes', 'Turn changes into a short update'],
    ['email-writer', 'Write launch and welcome emails'],
  ],
};

export const POPULAR = ['mcp:Notion', 'mcp:Figma', 'skill:landing-copy', 'mcp:GitHub', 'skill:seo-check', 'mcp:Stripe'];
export const listOf = kind => (kind === 'mcp' ? PLUGINS : SKILLS);
export const keyOf = it => `${it.kind}:${it.name}`;
export const isBuiltIn = it => it.name in PLAIN || MORE[it.kind].some(([n]) => n === it.name);

export function allItems() {
  return ['mcp', 'skill'].flatMap(kind => {
    const list = listOf(kind);
    const extra = MORE[kind].filter(([n]) => !list.some(x => x.name === n)).map(([name, desc]) => ({ name, desc }));
    return [...list, ...extra].map(x => ({ kind, name: x.name, on: !!x.on, meta: x.meta, desc: PLAIN[x.name] || x.desc }));
  });
}

export const slug = s => s.toLowerCase().replace(/\.(md|git)$/, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const title = s => { const t = s.replace(/[-_.]+/g, ' ').trim(); return t.charAt(0).toUpperCase() + t.slice(1); };
export const nameFor = (kind, raw) => (kind === 'skill' ? slug(raw) : title(raw));

function fromUrl(text) {
  let u;
  try { u = new URL(text); } catch { return null; }
  const host = u.hostname;
  if (!/^https?:$/.test(u.protocol) || (!host.includes('.') && host !== 'localhost') || host.endsWith('.')) return null;
  const path = u.pathname.split('/').filter(Boolean);
  if (/\.md$/i.test(u.pathname) || host === 'skills.sh') {
    const last = path.pop() || host;
    return { kind: 'skill', raw: /^skill\.md$/i.test(last) ? path.pop() || host : last, via: 'Link', src: host };
  }
  const parts = host.split('.');
  const raw = /^[\d.]+$/.test(host) || parts.length < 2 ? host
    : parts.slice(0, -1).filter(p => !['www', 'mcp', 'api'].includes(p)).pop() || parts[0];
  return { kind: 'mcp', raw, via: 'Server URL', src: u.host + (u.pathname === '/' ? '' : u.pathname) };
}

function fromRepo(owner, repo, path = '', via) {
  const bits = path.split('/').filter(p => p && !/^skill\.md$/i.test(p));
  const name = (bits.pop() || repo).replace(/\.git$/, '');
  const kind = /mcp/i.test(`${repo}/${path}`) ? 'mcp' : 'skill';
  return { kind, raw: /^(skills?|mcp)$/i.test(name) ? (kind === 'mcp' ? owner : `${owner}-${name}`) : name, via, src: `${owner}/${repo}` };
}

// null: plain search words · { partial: true }: a link still being typed · { kind, raw, via, src }: what it is
export function detect(input) {
  const s = input.trim();
  const cmd = s.match(/^(?:npx|bunx|pnpx|pnpm\s+dlx)(?:\s+(.*))?$/i);
  if (cmd) {
    const words = (cmd[1] || '').split(/\s+/).filter(Boolean), args = words.filter(w => !w.startsWith('-'));
    if (args[0] === 'skills') {
      if (args[1] !== 'add' || !args[2]) return { partial: true };
      const at = words.findIndex(w => w === '--skill' || w === '-s');
      const repo = args[2].replace(/^https?:\/\/github\.com\//, '').match(/^([\w.-]+)\/([\w.-]+)/);
      if (!repo) return { partial: true };
      return { ...fromRepo(repo[1], repo[2], at > 0 ? words[at + 1] : '', 'npx command'), kind: 'skill' };
    }
    if (!args[0]) return { partial: true };
    const pkg = args[0].replace(/(.)@[^/]*$/, '$1'), [scope, base] = pkg.startsWith('@') ? pkg.slice(1).split('/') : ['', pkg];
    const raw = (base || '').split('-').filter(w => !['mcp', 'server'].includes(w)).join('-') || scope || pkg;
    return { kind: 'mcp', raw, via: 'npx command', src: pkg };
  }
  if (/\s/.test(s) || !s) return null;
  const gh = s.match(/^(?:https?:\/\/)?(?:www\.)?github\.com\/([\w.-]+)\/([\w.-]+)(?:\/(?:tree|blob)\/[^/]+\/(.+?))?\/?$/i);
  if (gh) return fromRepo(gh[1], gh[2], gh[3], 'GitHub link');
  if (/^(https?:\/\/)?(www\.)?github\.com/i.test(s)) return { partial: true };
  if (/^https?:/i.test(s)) return fromUrl(s) || { partial: true };
  if (/^(mcp\.[\w-]+\.\w{2,}|[\w-]+(\.[\w-]+)+\/)\S*$/i.test(s)) return fromUrl(`https://${s}`);
  const short = s.match(/^([\w-]+)\/([\w.-]+)$/);
  return short ? fromRepo(short[1], short[2], '', 'GitHub') : null;
}
