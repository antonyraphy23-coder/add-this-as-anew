// Tiny app-wide events so any component can open a shared dialog without prop drilling.
//   emit('settings:open', 'usage') · emit('github:open', 'repos') · emit('projects:open')
export const emit = (name, detail) => window.dispatchEvent(new CustomEvent(`ok:${name}`, { detail }));
export function on(name, fn) {
  const h = e => fn(e.detail);
  window.addEventListener(`ok:${name}`, h);
  return () => window.removeEventListener(`ok:${name}`, h);
}
