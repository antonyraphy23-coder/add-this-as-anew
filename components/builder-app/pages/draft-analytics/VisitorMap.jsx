// "Where they are": a dot map of the world beside the countries, biggest first. Hover either one to light the country and see its cities.
// Sample shares; the dots are Natural Earth land on a 1.5° grid (worldgrid.js), each lettered a–f when it belongs to one of PLACES.
import { useEffect, useRef, useState } from 'react';
import { WORLD_GRID } from './worldgrid.js';
import { num } from './traffic.js';

const DOTS = WORLD_GRID.flatMap((row, y) => [...row].map((ch, x) => (ch === '0' ? null : [81 - y * 1.5, -179.25 + x * 1.5, 'abcdef'.indexOf(ch)])).filter(Boolean));   // [lat, lon, PLACES index or -1]
const PLACES = [   // name, flag, lat, lon, reach in degrees (for hover), share
  ['India', '🇮🇳', 22, 79, 12, .46], ['United States', '🇺🇸', 40, -98, 20, .31], ['Germany', '🇩🇪', 51, 10, 8, .15],
  ['United Kingdom', '🇬🇧', 54, -3, 5, .04], ['Brazil', '🇧🇷', -12, -50, 12, .02], ['Australia', '🇦🇺', -25, 134, 14, .02],
].map(([name, flag, lat, lon, r, share]) => ({ name, flag, lat, lon, r, share }));
const MORE = [['Canada', '🇨🇦', .016], ['France', '🇫🇷', .013], ['Japan', '🇯🇵', .011], ['Netherlands', '🇳🇱', .008], ['Singapore', '🇸🇬', .005], ['Spain', '🇪🇸', .004]]
  .map(([name, flag, share]) => ({ name, flag, share }));   // in the list only
const CITIES = {   // name, lat, lon, share of the country
  India: [['Bengaluru', 13, 77.6, .4], ['Mumbai', 19.1, 72.9, .3], ['Delhi', 28.6, 77.2, .2], ['Kochi', 10, 76.3, .1]],
  'United States': [['San Francisco', 37.8, -122.4, .45], ['New York', 40.7, -74, .35], ['Austin', 30.3, -97.7, .2]],
  Germany: [['Berlin', 52.5, 13.4, .6], ['Munich', 48.1, 11.6, .4]],
  'United Kingdom': [['London', 51.5, -0.1, 1]], Brazil: [['São Paulo', -23.5, -46.6, 1]], Australia: [['Sydney', -33.9, 151.2, .6], ['Melbourne', -37.8, 145, .4]],
};
const mapX = lon => (lon + 180) * 2 + 5, mapY = lat => (80 - lat) * 2;   // 2 units per degree
const SHADES = ['var(--viz-6)', 'var(--viz-5)', 'var(--viz-4)', 'var(--viz-3)', 'var(--viz-2)', 'var(--viz-1)'], shade = t => SHADES[Math.max(0, Math.min(5, Math.round(t * 5)))];
const away = (p, lat, lon) => Math.hypot(lat - p.lat, (lon - p.lon) * Math.cos((p.lat * Math.PI) / 180));

export default function VisitorMap({ total }) {
  const [hot, setHot] = useState(null), box = useRef(null), [more, setMore] = useState({ up: false, down: false });
  const count = p => ({ ...p, v: Math.round(total * p.share) });
  const places = PLACES.map(count).filter(p => p.v > 0), rows = [...places, ...MORE.map(count)].filter(p => p.v > 0), top = rows[0]?.v || 1, all = rows.reduce((t, r) => t + r.v, 0) || 1;
  const on = places.find(p => p.name === hot), cities = on ? CITIES[on.name].map(([name, lat, lon, share]) => ({ name, lat, lon, v: Math.max(1, Math.round(on.v * share)) })) : [];
  const edges = () => { const el = box.current; if (el) setMore({ up: el.scrollTop > 2, down: el.scrollTop + el.clientHeight < el.scrollHeight - 2 }); };   // the list fades at whichever end has more
  useEffect(() => { edges(); const ro = new ResizeObserver(edges); ro.observe(box.current); return () => ro.disconnect(); }, [rows.length]);
  const over = e => {
    const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(e.currentTarget.getScreenCTM().inverse()), lon = (pt.x - 5) / 2 - 180, lat = 80 - pt.y / 2;
    setHot(places.map(p => [p.name, away(p, lat, lon), p.r]).filter(([, d, r]) => d <= r * 1.2).sort((a, b) => a[1] - b[1])[0]?.[0] ?? null);
  };
  return (
    <div className="tf-map">
      <div className="tf-well">
        <svg viewBox="8 0 714 280" role="img" aria-label="Visitors by country" className={hot ? 'has-hot' : undefined} onPointerMove={over} onPointerLeave={() => setHot(null)}>
          {DOTS.map(([lat, lon, o], i) => {   // a country fills by its real shape, lighter for a bigger share; the hovered one goes white
            const p = o >= 0 && places.find(x => x.name === PLACES[o].name), lit = p && hot === p.name;
            return <circle key={i} cx={mapX(lon)} cy={mapY(lat)} r={lit ? 1.75 : 1.35} style={p ? { fill: lit ? 'var(--viz-1)' : shade(.35 + (p.v / top) * .55) } : undefined} className={p ? `lit${lit ? ' on' : ''}` : undefined} />;
          })}
          {!hot && places.slice(0, 3).map(p => <circle key={p.name} cx={mapX(p.lon)} cy={mapY(p.lat)} r="7" className="tf-ping" />)}
          {cities.map(c => <circle key={c.name} cx={mapX(c.lon)} cy={mapY(c.lat)} r={3 + Math.min(4, c.v / 3)} className="tf-city" />)}
        </svg>
      </div>
      <div ref={box} onScroll={edges} className={`tf-countries${more.up ? ' more-up' : ''}${more.down ? ' more-down' : ''}`}>
        <ul onPointerLeave={() => setHot(null)}>{rows.map(p => (
          <li key={p.name} className={!hot ? undefined : hot === p.name ? 'on' : 'dim'} style={{ '--w': `${(p.v / top) * 100}%` }} onPointerEnter={() => setHot(p.name)}>
            <span className="flag" aria-hidden="true">{p.flag}</span><span className="name">{p.name}</span><span className="v">{num(p.v)}</span><b>{((p.v / all) * 100).toFixed(1)}%</b></li>))}</ul>
      </div>
      {on && <div className="tf-cities"><b>{on.flag} {on.name}</b><ul>{cities.map(c => <li key={c.name}><span>{c.name}</span><em>{num(c.v)}</em></li>)}</ul></div>}
    </div>
  );
}
