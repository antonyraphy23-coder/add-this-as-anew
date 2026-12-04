// The project's versions, shared by Version history, the version preview window and the draft's preview, so all three always agree.
// restore(id, section?) adds a new version at the top and makes it current; undo() puts the previous current back. useVersions() reads it.
// ponytail: sample history kept in memory; the real one comes from the project's history and its restore endpoint.
import { useSyncExternalStore } from 'react';

const SEED = [
  { id: 1, title: 'Magnetic letters on the Wall', when: '4 min ago', who: 'Synced from Maya', did: 'Changed Inbox Hero, Wall', day: 'Today', time: '2:41 PM' },
  { id: 2, title: 'Inbox Hero: tighter spacing, softer glow', when: '5 min ago', who: 'Claude', did: 'Changed Inbox Hero', day: 'Today', time: '2:40 PM', published: 'Published to glimmer-vale.originkit.site · 5 min ago' },
  { stack: true, id: 's', count: 3, did: 'Nav, Footer, Pricing', items: [
    { id: 21, title: 'Footer links in one row', when: '32 min ago', who: 'Claude', did: 'Changed Footer', day: 'Today', time: '2:13 PM' },
    { id: 22, title: 'Pricing: annual by default', when: '40 min ago', who: 'You', did: 'Changed Pricing', day: 'Today', time: '2:05 PM' },
    { id: 23, title: 'Nav: Blog link', when: '44 min ago', who: 'Claude', did: 'Changed Nav', day: 'Today', time: '2:01 PM' }] },
  { id: 3, title: 'Added the Wall section', when: '1 hr ago', who: 'Synced from your Mac', did: 'Added Wall', day: 'Today', time: '1:38 PM' },
  { id: 4, title: 'Triangle Halftone Dark as the hero pattern', when: 'Yesterday, 9:02 PM', who: 'Claude', did: 'Changed Hero', day: 'Yesterday', time: '9:02 PM' },
  { id: 5, title: 'Hero copy and button', when: 'Yesterday, 6:14 PM', who: 'Claude', did: 'Changed Hero', day: 'Yesterday', time: '6:14 PM' },
  { id: 6, title: 'First draft', when: 'Nov 26, 11:02 AM', who: 'You', did: 'Added Hero, Work, Footer', day: 'Nov 26', time: '11:02 AM' },
];
// how each version looked: a stable step per version (the sample picture is tinted by it), kept by a restored copy
let k = 0; SEED.forEach(v => (v.stack ? v.items : [v]).forEach(x => { x.look = k++; }));

let state = { V: SEED, CURRENT: 1, last: null };   // last: what the most recent restore did, for its toast and Undo
const subs = new Set(), set = s => { state = { ...state, ...s }; subs.forEach(f => f()); };
const subscribe = f => { subs.add(f); return () => subs.delete(f); };
export const useVersions = () => useSyncExternalStore(subscribe, () => state);
export const all = V => V.flatMap(v => (v.stack ? v.items : [v]));   // every version, the small changes unfolded
export const lookOf = look => ({ filter: `hue-rotate(${(look * 23) % 120}deg) saturate(${1 - look * .06})` });
let next = 100;

const lower = w => w.charAt(0).toLowerCase() + w.slice(1);   // "Yesterday, 9:02 PM" → "yesterday, 9:02 PM"
export function restore(id, section) {
  const { V, CURRENT } = state, from = all(V).find(v => v.id === id), now = all(V).find(v => v.id === CURRENT);
  if (!from) return;
  const v = section
    ? { id: next++, title: `Brought back ${section}`, when: 'Just now', who: 'You', did: `Changed ${section}`, day: 'Today', time: 'Now', look: now.look, from: from.title }
    : { id: next++, title: `Restored “${from.title}”`, when: 'Just now', who: 'You', did: from.did, day: 'Today', time: 'Now', look: from.look, from: from.title };
  set({ V: [v, ...V], CURRENT: v.id, last: { added: v.id, was: CURRENT, words: section ? `Brought back ${section} from ${lower(from.when)}` : `Restored the version from ${lower(from.when)}` } });
}
export function undo() {
  const { V, last } = state; if (!last) return;
  set({ V: V.filter(v => v.id !== last.added), CURRENT: last.was, last: null });
}
export const dismiss = () => set({ last: null });
