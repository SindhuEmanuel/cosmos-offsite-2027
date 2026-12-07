// Hand-drawn SVG scenery used across the app: a Dharma chakra, a temple skyline and guild banners.
import { GUILD_META } from '../api/store';

export function Chakra({ size = 120, className = '', style }) {
  const spokes = Array.from({ length: 24 }, (_, i) => i * 15);
  return (
    <svg className={className} style={style} width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="2">
        <circle cx="50" cy="50" r="46" /><circle cx="50" cy="50" r="38" strokeWidth="1" /><circle cx="50" cy="50" r="7" fill="currentColor" />
        {spokes.map(a => <line key={a} x1="50" y1="12" x2="50" y2="43" transform={`rotate(${a} 50 50)`} />)}
        {spokes.map(a => <circle key={'d' + a} cx="50" cy="8" r="2" fill="currentColor" stroke="none" transform={`rotate(${a + 7.5} 50 50)`} />)}
      </g>
    </svg>
  );
}

// Kalinga temple skyline: stepped deul towers, domes, fort walls with battlements and flags
function Tower({ cx, w = 84, tiers = 7, base = 170 }) {
  const out = []; let y = base;
  for (let i = 0; i < tiers; i++) {
    const tw = w * (1 - i * 0.12); const h = 15 - i * 0.8;
    y -= h; out.push(<rect key={i} x={cx - tw / 2} y={y} width={tw} height={h + 0.6} rx="1.5" />);
    out.push(<rect key={'l' + i} x={cx - tw / 2 - 3} y={y + h - 2.5} width={tw + 6} height="2.5" />);
  }
  out.push(<ellipse key="d" cx={cx} cy={y - 3} rx={w * 0.2} ry="9" />);
  out.push(<rect key="s" x={cx - 1.2} y={y - 30} width="2.4" height="22" />);
  out.push(<path key="f" d={`M${cx + 1.2} ${y - 30} l14 4 l-14 4Z`} />);
  return <g>{out}</g>;
}
export function Skyline({ className = '' }) {
  const merlons = Array.from({ length: 40 }, (_, i) => <rect key={i} x={i * 20 + 4} y="132" width="10" height="8" />);
  return (
    <svg className={className} viewBox="0 0 800 180" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <g fill="currentColor">
        <rect x="0" y="140" width="800" height="40" />
        {merlons}
        <Tower cx={150} w={70} tiers={6} /><Tower cx={400} w={104} tiers={8} /><Tower cx={655} w={74} tiers={6} />
        <path d="M250 140v-34h14v-8h14v8h14v34Z" /><path d="M520 140v-30h12v-8h12v8h12v30Z" />
        <ellipse cx="268" cy="104" rx="16" ry="9" /><ellipse cx="538" cy="108" rx="14" ry="8" />
        <path d="M30 140v-24h12v-8h12v8h12v24Z" /><path d="M720 140v-26h12v-8h12v8h12v26Z" />
      </g>
    </svg>
  );
}

export function HeroArt() {
  return (
    <div className="hero-art" aria-hidden="true">
      <div className="hero-sun" />
      <Chakra size={420} className="hero-chakra" />
      <Skyline className="hero-skyline" />
    </div>
  );
}

// A hanging guild banner with its emblem
export function GuildBanner({ id, name, sub, onClick, children }) {
  const g = GUILD_META[id];
  return (
    <div className="guild-banner" style={{ '--g': g.color, '--gd': g.dark }} onClick={onClick}>
      <span className="guild-emblem" aria-hidden="true">{g.emblem}</span>
      <b>{name}</b>
      {sub && <small>{sub}</small>}
      {children}
    </div>
  );
}
