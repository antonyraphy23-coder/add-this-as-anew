// The blank draft's canvas illustration. Ripples (c) is the default; the others stay as review options (?art=a|b|d).
//   a · Windows  — three tilted browser windows with grey pixel sparkles floating around (after the "0 Sessions" reference)
//   b · Dot grid — a dot grid that bulges around a card holding the grey OriginKit flame (after the dot-grid reference)
//   c · Ripples  — the grey flame in a tile, soft rounded rings pulsing out from it
//   d · Windows + logo — option a with the grey flame inside the front window
const LOGO = '/assets/logo.svg';

// a — pixel sparkles: 5px cells on a 3×3 grid, each sprite its own little pattern
const SPRITES = [
  [28, 128, 'x', ['101', '010', '101']],
  [86, 62, 'c', ['111', '100', '011']],
  [160, 34, 'p', ['101', '010', '101', '010']],
  [234, 52, 'g', ['011', '110', '011']],
  [296, 112, 's', ['101', '010', '101']],
];
function Windows({ logo }) {
  const Win = ({ x, y, w, h, r, tone, children }) => (
    <g transform={`rotate(${r} ${x + w / 2} ${y + h / 2})`}>
      <rect x={x} y={y} width={w} height={h} rx="9" fill={tone} stroke="#343437" />
      <line x1={x} y1={y + 20} x2={x + w} y2={y + 20} stroke="#343437" />
      {[0, 1, 2].map(i => <circle key={i} cx={x + 12 + i * 9} cy={y + 10} r="2.6" fill="#45454A" />)}
      {children}
    </g>
  );
  return (
    <svg className="ba ba-a" viewBox="0 0 340 220" fill="none" aria-hidden="true">
      <Win x={58} y={88} w={140} h={112} r={-7} tone="#202022" />
      <Win x={110} y={64} w={150} h={112} r={3} tone="#242426" />
      <Win x={150} y={96} w={152} h={112} r={-3} tone="#28282B">
        {logo && <image className="ba-logo" href={LOGO} x={150 + 76 - 22} y={96 + 20 + 46 - 22} width="44" height="44" />}   {/* d: the grey flame where the site will appear */}
      </Win>
      {SPRITES.map(([x, y, k, rows], i) => (
        <g key={k} className="ba-sprite" style={{ animationDelay: `${i * -0.7}s` }} transform={`translate(${x} ${y}) rotate(${i % 2 ? 12 : -10})`}>
          {rows.flatMap((row, ry) => [...row].map((c, cx) => c === '1' && <rect key={`${ry}-${cx}`} x={cx * 5} y={ry * 5} width="5" height="5" fill={i === 2 ? '#8A8A90' : '#5E5E63'} />))}
        </g>
      ))}
    </svg>
  );
}

// b — dots on a grid, pushed outward around the card (a soft lens), brighter near it; faint lines join them
function DotGrid() {
  const C = [170, 110], cols = 15, rows = 10, gap = 24, R = 150;
  const pts = Array.from({ length: rows }, (_, j) => Array.from({ length: cols }, (_, i) => {
    const x = C[0] + (i - (cols - 1) / 2) * gap, y = C[1] + (j - (rows - 1) / 2) * gap;
    const dx = x - C[0], dy = y - C[1], d = Math.hypot(dx, dy) || 1, f = Math.max(0, 1 - d / R);
    const push = 34 * f * f;   // stronger near the card, fades by R
    return [x + (dx / d) * push, y + (dy / d) * push, f];
  }));
  const line = arr => arr.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  return (
    <svg className="ba ba-b" viewBox="0 0 340 220" fill="none" aria-hidden="true">
      <defs>   {/* the grid fades out toward the edges, so it has no hard border */}
        <radialGradient id="ba-fade" cx="50%" cy="50%" r="50%"><stop offset="45%" stopColor="#fff" /><stop offset="100%" stopColor="#fff" stopOpacity="0" /></radialGradient>
        <mask id="ba-mask"><rect width="340" height="220" fill="url(#ba-fade)" /></mask>
      </defs>
      <g mask="url(#ba-mask)">
      <g stroke="#FFFFFF" strokeOpacity=".05">
        {pts.map((row, j) => <polyline key={`r${j}`} points={line(row)} />)}
        {pts[0].map((_, i) => <polyline key={`c${i}`} points={line(pts.map(r => r[i]))} />)}
      </g>
      {pts.flat().map(([x, y, f], k) => <circle key={k} cx={x} cy={y} r={1.2 + f * 0.9} fill="#FFFFFF" opacity={0.14 + f * 0.6} />)}
      </g>
      <rect x="130" y="70" width="80" height="80" rx="16" fill="#262628" stroke="#3A3A3D" />
      <circle cx="198" cy="82" r="3.5" fill="#46464A" />
      <rect x="194" y="134" width="7" height="7" rx="1.5" stroke="#46464A" />
      <image className="ba-logo" href={LOGO} x="152" y="92" width="36" height="36" />
    </svg>
  );
}

// c — rings around a logo tile, each a step fainter; they breathe outward slowly
function Ripples() {
  return (
    <svg className="ba ba-c" viewBox="0 0 340 220" fill="none" aria-hidden="true">
      {[0, 1, 2, 3].map(i => {
        const s = 92 + i * 34;
        return <rect key={i} className="ba-ring" style={{ animationDelay: `${i * 0.5}s` }} x={170 - s / 2} y={110 - s / 2} width={s} height={s} rx={20 + i * 8} stroke="#FFFFFF" strokeOpacity={0.1 - i * 0.022} />;
      })}
      <rect x="134" y="74" width="72" height="72" rx="18" fill="#252527" stroke="#3A3A3D" />
      <image className="ba-logo" href={LOGO} x="152" y="92" width="36" height="36" />
    </svg>
  );
}

export default function BlankArt({ variant }) {
  return variant === 'b' ? <DotGrid /> : variant === 'c' ? <Ripples /> : <Windows logo={variant === 'd'} />;
}
