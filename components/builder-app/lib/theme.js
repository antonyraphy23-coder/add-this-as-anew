// Dark is the default; ?theme=light gives the light theme (set on <html data-theme> in index.html before paint).
export const isLight = () => new URLSearchParams(location.search).get('theme') === 'light';

// Internal links keep the light theme: withTheme('/draft/new?t=Landing')
export function withTheme(path) {
  if (!isLight()) return path;
  const u = new URL(path, location.origin); u.searchParams.set('theme', 'light');
  return u.pathname + u.search + u.hash;
}
