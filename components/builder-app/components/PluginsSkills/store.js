// Plugins & skills lists, shared by the sidebar page (PluginsSkillsNav) and the prompt's + menu (AttachMenu).
// Mutate through update(); components re-render via useExt().
import { useSyncExternalStore } from 'react';
import { emit } from '../../lib/bus.js';

export const PLUGINS = [
  { name: 'Refero', cat: 'Design', desc: 'Design references and UI patterns', on: true, meta: '10 tools · remote' },
  { name: 'Notion', cat: 'Content', desc: 'Pull your brief, copy and product facts from your pages' },
  { name: 'GitHub', cat: 'Code', desc: 'Read your repositories, issues and pull requests' },
  { name: 'Canva', cat: 'Design', desc: 'Your brand kit, logos and designs, to put on the page' },
  { name: 'Linear', cat: 'Project', desc: 'Read your issues and projects, and file new ones' },
  { name: 'Webflow', cat: 'Design', desc: "Your Webflow sites' pages, CMS content and copy" },
  { name: 'Framer', cat: 'Design', desc: "Your Framer sites' pages, copy and components" },
  { name: 'Jira and Confluence', cat: 'Project', desc: 'Your Jira issues and Confluence pages' },
  { name: 'Mobbin', cat: 'Design', desc: 'Screens and flows from real apps · needs a Mobbin plan' },
];
export const SKILLS = [
  { name: 'design-taste-frontend', desc: 'The lead skill: runs its whole build workflow', on: true, meta: 'leonxlnx/taste-skill' },
  { name: 'stageshow', desc: 'Product mockups: bento cards, feature showcases, app screens', on: true, meta: 'benjitaylor/skills' },
  { name: 'anatomy', desc: 'Isometric how-it-works figures, optional WebGL light, fire or water', on: true, meta: 'wheresryan22/anatomy' },
  { name: 'shader-glsl', desc: 'Canvas or WebGL animated backgrounds and surfaces', on: true, meta: 'iart-ai/webgl-animation-skills' },
  { name: 'threejs-fundamentals', desc: 'Hyper-real 3D product renders with real lighting', on: true, meta: 'cloudai-x/threejs-skills' },
  { name: 'svg-animations', desc: 'Animated icons and small animated illustrations', on: false, meta: 'supermemoryai/skills' },
  { name: 'premium-ui-pass', desc: 'Finishing layer while you write, always', on: true, meta: '@originkit/skillrouter' },
];
// A new user hasn't connected or installed anything yet (new-user home at /, or ?new).
// ponytail: decided once at first load; per-account state replaces this.
if (location.pathname === '/' || new URLSearchParams(location.search).has('new')) [...PLUGINS, ...SKILLS].forEach(x => { x.on = false; });

let version = 0;
const subs = new Set();
export function update(fn) { fn?.(); version++; subs.forEach(f => f()); }
export const useExt = () => useSyncExternalStore(f => { subs.add(f); return () => subs.delete(f); }, () => version);

// Open the full Plugins & skills page on a tab and filter (the + menu's "Manage …" and "Connect").
export const manage = (tab = 'plugins', filter = 'all') => emit('ext:manage', { tab, filter });
