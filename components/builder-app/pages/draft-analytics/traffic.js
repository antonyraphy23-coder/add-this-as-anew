// Sample traffic for the Analytics page: four years of days ending today, from one seed, so every number on screen (totals,
// changes, "usual", lists) is worked out from the same data and always agrees. Swap this file for the published site's analytics.
const now = new Date(), DAY = 864e5, TODAY = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()), N = 1461;   // same "today" as the date picker
const curve = h => Math.exp(-((h - 15) ** 2) / 34) + 0.35 * Math.exp(-((h - 21) ** 2) / 6) + 0.05;   // how visits spread over a day
const sum = a => a.reduce((x, y) => x + y, 0);
const NOW_H = 13, day24 = Array.from({ length: 24 }, (_, h) => curve(h)), SO_FAR = sum(day24.slice(0, NOW_H)) / sum(day24);   // today is still running (sample: 1pm)
const noise = (a, b = 0) => { const x = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return (x - Math.floor(x)) * 2 - 1; };
const WEEK = [0.72, 1, 1.07, 1.1, 1.05, 0.94, 0.74];   // Sunday first

export const DIMS = {
  Pages: { '/': 42, '/work': 19, '/about': 11, '/work/nocturne': 9, '/contact': 7, '/work/halcyon': 5, '/work/ember': 4, '/journal': 3 },
  Sources: { 'Direct': 34, 'google.com': 27, 'instagram.com': 13, 'x.com': 9, 'linkedin.com': 7, 'behance.net': 5, 'news.ycombinator.com': 3, 'bing.com': 2 },
  Devices: { Desktop: 61, Mobile: 35, Tablet: 4 },
  Browsers: { Chrome: 56, Safari: 28, Firefox: 8, Edge: 6, Arc: 2 },
  Systems: { macOS: 38, Windows: 27, iOS: 21, Android: 11, Linux: 3 },
};
// days something happened, by days ago: how many extra people, and where most of them came from and went
const EVENTS = {
  3: { add: 560, Sources: 'x.com', Pages: '/work/nocturne', hour: 16 },
  16: { add: 240, Sources: 'behance.net', Pages: '/work/halcyon', hour: 10 },
  27: { add: 430, Sources: 'news.ycombinator.com', Pages: '/journal', hour: 15 },
  52: { add: 310, Sources: 'instagram.com', Pages: '/work', hour: 19 },
};

// split a whole number by weight so the parts always add up to it
function split(total, weights) {
  const all = sum(weights) || 1, raw = weights.map(w => (total * w) / all), out = raw.map(Math.floor);
  raw.map((r, i) => [r - out[i], i]).sort((a, b) => b[0] - a[0]).slice(0, total - sum(out)).forEach(([, i]) => { out[i]++; });
  return out;
}

// a day: { i, ago, date, v: visitors, views, bounce: %, hours: [24], by: { Pages: [...], … } in DIMS order }
export const DAYS = Array.from({ length: N }, (_, at) => {
  const ago = N - 1 - at, i = 179 - ago, date = new Date(TODAY - ago * DAY), ev = EVENTS[ago];
  const base = Math.round(Math.max(60, 250 + i * 0.45) * WEEK[date.getUTCDay()] * (1 + noise(i) * 0.09) * (ago ? 1 : SO_FAR)), v = base + (ev?.add || 0);
  const by = {};
  for (const [dim, items] of Object.entries(DIMS)) {
    const names = Object.keys(items), w = names.map((n, k) => items[n] * (1 + noise(i, k + dim.length * 7) * 0.16)), all = sum(w);
    by[dim] = split(v, w.map((x, k) => (base * x) / all + (ev ? ev.add * ((ev[dim] === names[k] ? 0.8 : 0) + ((ev[dim] ? 0.2 : 1) * x) / all) : 0)));
  }
  const hours = split(v, Array.from({ length: 24 }, (_, h) => (!ago && h >= NOW_H ? 0 : base * curve(h) / 11 * (1 + noise(i, h + 99) * 0.2) + (ev ? ev.add * Math.exp(-((h - ev.hour - 1) ** 2) / 5) / 4 : 0))));
  return { i: at, ago, date, v, by, hours, views: Math.round(v * (2.25 + noise(i, 5) * 0.2)), bounce: 49 + noise(i, 9) * 4 + (ev ? 9 : 0), event: !!ev };
});

const f = o => { const x = new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', ...o }); return d => x.format(d); };
export const short = f({ month: 'short', day: 'numeric' }), long = f({ weekday: 'long', month: 'short', day: 'numeric' }), weekday = f({ weekday: 'long' });
export const when = ago => (ago === 0 ? 'Today' : ago === 1 ? 'Yesterday' : `${ago} days ago`);
export const h12 = h => `${h % 12 || 12}${h % 24 < 12 ? 'am' : 'pm'}`;
export const num = n => Math.round(n).toLocaleString('en-US');
export const pct = x => (x > 0 && x < 0.005 ? '<1%' : `${Math.round(x * 100)}%`);

// sum: added up over days. A rate is averaged by visitors instead, and differs in points, not percent
export const METRICS = {
  Visitors: { of: d => d.v, sum: true, fmt: num },
  'Page views': { of: d => d.views, sum: true, fmt: num },
  'Bounce rate': { of: d => d.bounce, fmt: x => `${Math.round(x)}%`, lowIsGood: true },
};
export const total = (days, m) => (METRICS[m].sum ? sum(days.map(METRICS[m].of)) : sum(days.map(d => METRICS[m].of(d) * d.v)) / (sum(days.map(d => d.v)) || 1));
// a list over some days, biggest first
export function list(days, dim) {
  const v = Object.keys(DIMS[dim]).map((name, k) => ({ name, v: sum(days.map(d => d.by[dim][k])) })), all = sum(v.map(r => r.v)) || 1;
  return v.map(r => ({ ...r, share: r.v / all })).sort((a, b) => b.v - a.v);
}

// the part of a day up to now, so a range that ends today is compared with the same hours before it
const cut = d => { const v = sum(d.hours.slice(0, NOW_H)); return { ...d, v, views: Math.round((d.views * v) / d.v) }; };
// [from, to] from the date picker (local dates) → its days, and the same number of days before
export function windowOf([from, to]) {
  const at = d => Math.max(0, Math.min(N - 1, N - 1 - Math.round((TODAY - Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())) / DAY)));
  const a = at(from), b = at(to), days = DAYS.slice(a, b + 1), prev = DAYS.slice(Math.max(0, a - days.length), a);
  if (!days[days.length - 1].ago && prev.length) prev[prev.length - 1] = cut(prev[prev.length - 1]);
  return { days, prev };
}

// "usual" for a day: the average of the same weekday over the 12 weeks before it, leaving out days something happened
const likeIt = d => Array.from({ length: 12 }, (_, w) => DAYS[d.i - 7 * (w + 1)]).filter(x => x && !x.event);
const mean = a => sum(a) / (a.length || 1);
export const usualOf = (d, m) => mean(likeIt(d).map(METRICS[m].of)) * (METRICS[m].sum && !d.ago ? SO_FAR : 1);   // a rate isn't cut short by a half-finished day
// the source furthest from its usual number that day
export function standoutSource(d) {
  const same = likeIt(d), k = d.ago ? 1 : SO_FAR;
  return Object.keys(DIMS.Sources).map((name, j) => [name, Math.abs(Math.round(d.by.Sources[j] - mean(same.map(x => x.by.Sources[j])) * k))]).sort((a, b) => b[1] - a[1])[0][0];
}
