// Open tabs in the tab bar. They persist across pages until closed with ×.
// ponytail: sessionStorage stands in for per-account app state.
// ?tabs=N fills in N demo drafts in memory only (for review), nothing is saved.
import { useSyncExternalStore } from 'react';

const KEY = 'ok-open-tabs';
const demoN = +new URLSearchParams(location.search).get('tabs') || 0;
let mem = demoN ? Array.from({ length: demoN }, (_, i) => ({ name: i ? `Untitled draft ${i + 1}` : 'Untitled draft', href: `/draft/new?t=${encodeURIComponent(i ? `Untitled draft ${i + 1}` : 'Untitled draft')}` })) : null;
let busy = new Set();   // hrefs with a spinner (e.g. a GitHub import in progress)
const subs = new Set();

const read = () => mem || (() => { try { return JSON.parse(sessionStorage.getItem(KEY)) || []; } catch { return []; } })();
let snapshot = read();
function write(list, persist = true) {
  if (mem) mem = list; else if (persist) sessionStorage.setItem(KEY, JSON.stringify(list));
  snapshot = list.map(t => ({ ...t, busy: busy.has(t.href) }));
  subs.forEach(f => f());
}
snapshot = snapshot.map(t => ({ ...t, busy: false }));

export const tabs = {
  list: () => snapshot,
  // add or update a tab ({ name, href, thumb?, edited? }); persist=false keeps it for this page view only
  add(tab, { persist = true } = {}) {
    const list = snapshot.map(({ busy: _, ...t }) => t);
    const i = list.findIndex(t => t.href === tab.href || t.name === tab.name);
    i >= 0 ? (list[i] = { ...list[i], ...tab }) : list.push(tab);
    write(list, persist);
  },
  remove(href) { busy.delete(href); write(snapshot.filter(t => t.href !== href).map(({ busy: _, ...t }) => t)); },
  rename(href, name) { write(snapshot.map(({ busy: _, ...t }) => (t.href === href ? { ...t, name } : t))); },
  setBusy(href, on) { on ? busy.add(href) : busy.delete(href); write(snapshot.map(({ busy: _, ...t }) => t), false); },
  // "Untitled draft", then "Untitled draft 2", 3… skipping names already open
  nextDraftName() {
    const taken = new Set(snapshot.map(t => t.name));
    if (!taken.has('Untitled draft')) return 'Untitled draft';
    let n = 2; while (taken.has(`Untitled draft ${n}`)) n++;
    return `Untitled draft ${n}`;
  },
};

export function useOpenTabs() {
  return useSyncExternalStore(f => { subs.add(f); return () => subs.delete(f); }, () => snapshot);
}
