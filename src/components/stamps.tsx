import { useId } from 'react';
import { typeChips, typeIcons } from '../theme/tokens';
import type { PlaceType } from '../types';

/** Stable small hash so a stamp keeps its tilt across renders. */
function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Outer edge per type: serrated peaks, waves, scallops, star points, plain. */
function edgePath(type: PlaceType, r: number): string {
  const c = 60;
  const pts: string[] = [];
  const n = 120;
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2;
    let k = 1;
    if (type === 'hike') k = 1 + 0.06 * Math.abs(((i % 8) - 4) / 4) - 0.03;
    if (type === 'beach') k = 1 + 0.035 * Math.sin(a * 14);
    if (type === 'park') k = 1 + 0.05 * Math.abs(Math.sin(a * 9));
    if (type === 'sight') k = 1 + 0.07 * Math.max(0, Math.cos(a * 8)) ** 3;
    pts.push(`${(c + r * k * Math.cos(a)).toFixed(2)} ${(c + r * k * Math.sin(a)).toFixed(2)}`);
  }
  return `M${pts.join(' L')} Z`;
}

type Props = { id: string; name: string; type: PlaceType; date?: string; size?: number; className?: string };

export function Stamp({ id, name, type, date, size = 120, className }: Props) {
  const uid = useId().replace(/:/g, '');
  const ink = typeChips[type].fg; // darker than the map colours, readable on cream
  const tilt = (hash(id) % 25) - 12;
  const label = name.length > 26 ? `${name.slice(0, 25)}…` : name;
  return (
    <svg
      className={className ? `stamp ${className}` : 'stamp'}
      width={size}
      height={size}
      viewBox="0 0 120 120"
      role="img"
      aria-label={date ? `${name} · ${date}` : name}
      style={{ transform: `rotate(${tilt}deg)` }}
    >
      <defs>
        <path id={`arc-${uid}`} d="M 22 60 A 38 38 0 0 1 98 60" />
        <path id={`arc-b-${uid}`} d="M 26 66 A 34 34 0 0 0 94 66" />
      </defs>
      <g fill="none" stroke={ink} opacity="0.9">
        <path d={edgePath(type, 54)} strokeWidth="3" />
        <circle cx="60" cy="60" r="46" strokeWidth="1.5" />
        <circle cx="60" cy="60" r="27" strokeWidth="1.5" strokeDasharray="2 3" />
      </g>
      <text fill={ink} fontSize={label.length > 18 ? 8.5 : 10} fontWeight="800" letterSpacing="0.5">
        <textPath href={`#arc-${uid}`} startOffset="50%" textAnchor="middle">
          {label.toUpperCase()}
        </textPath>
      </text>
      {date && (
        <text fill={ink} fontSize="9" fontWeight="700" letterSpacing="1">
          <textPath href={`#arc-b-${uid}`} startOffset="50%" textAnchor="middle">
            {date}
          </textPath>
        </text>
      )}
      <g transform="translate(46 46) scale(1.75)">
        <path d={typeIcons[type]} fill={ink} opacity="0.9" />
      </g>
    </svg>
  );
}
