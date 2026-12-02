import type { ReactNode } from 'react';

/** One original souvenir per region, drawn in a 64x64 box. Collected on the
 *  first check-in in that region. */
export const SOUVENIRS: Record<string, ReactNode> = {
  // Cape Reinga lighthouse
  northland: (
    <g>
      <path d="M26 54 L29 18 H35 L38 54 Z" fill="#FFF8E7" stroke="#5A4632" strokeWidth="2" />
      <path d="M27.6 36 H36.4 M28.6 26 H35.4" stroke="#E2683C" strokeWidth="4" />
      <rect x="27" y="11" width="10" height="8" rx="2" fill="#FFE38A" stroke="#5A4632" strokeWidth="2" />
      <path d="M26 11 L32 5 L38 11 Z" fill="#5A4632" />
      <path d="M38 15 L56 10 V20 Z M26 15 L8 10 V20 Z" fill="#FFE38A" opacity="0.6" />
      <path d="M14 56 H50" stroke="#5A4632" strokeWidth="3" strokeLinecap="round" />
    </g>
  ),
  // city tower
  auckland: (
    <g>
      <path d="M30 58 L31 24 H33 L34 58 Z" fill="#B9C3CC" stroke="#5A4632" strokeWidth="1.6" />
      <ellipse cx="32" cy="22" rx="9" ry="4" fill="#E6ECF1" stroke="#5A4632" strokeWidth="1.8" />
      <rect x="27" y="14" width="10" height="6" rx="2" fill="#7FD3E0" stroke="#5A4632" strokeWidth="1.6" />
      <path d="M32 14 V3" stroke="#5A4632" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M18 58 H46" stroke="#5A4632" strokeWidth="3" strokeLinecap="round" />
    </g>
  ),
  // glow-worm jar
  waikato: (
    <g>
      <rect x="18" y="16" width="28" height="40" rx="8" fill="#2B3A67" stroke="#5A4632" strokeWidth="2" />
      <rect x="20" y="9" width="24" height="8" rx="2.5" fill="#C9A66B" stroke="#5A4632" strokeWidth="2" />
      {[
        [26, 26],
        [36, 30],
        [30, 38],
        [40, 44],
        [24, 46],
        [34, 50],
      ].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="1.8" fill="#A9F5E6" />
      ))}
    </g>
  ),
  // geyser
  'bay-of-plenty': (
    <g>
      <path d="M32 46 Q24 30 30 12 Q32 6 34 12 Q40 30 32 46 Z" fill="#DDF3FA" stroke="#7FB8CC" strokeWidth="1.6" />
      <circle cx="22" cy="20" r="6" fill="#EEF8FB" />
      <circle cx="42" cy="16" r="5" fill="#EEF8FB" />
      <path d="M10 56 Q16 44 32 46 Q48 44 54 56 Z" fill="#C9B79C" stroke="#5A4632" strokeWidth="2" />
    </g>
  ),
  // first sunrise
  gisborne: (
    <g>
      <path d="M8 40 A24 24 0 0 1 56 40 Z" fill="#FFD66B" />
      {[0, 30, 60, 90, 120, 150, 180].map((a) => (
        <path
          key={a}
          d={`M${32 + 28 * Math.cos((a * Math.PI) / 180)} ${40 - 28 * Math.sin((a * Math.PI) / 180)} L${32 + 34 * Math.cos((a * Math.PI) / 180)} ${40 - 34 * Math.sin((a * Math.PI) / 180)}`}
          stroke="#E9A23B"
          strokeWidth="3"
          strokeLinecap="round"
        />
      ))}
      <path d="M4 42 Q18 36 32 42 T60 42 V56 H4 Z" fill="#7FD3E0" />
      <path d="M8 50 Q18 46 28 50" stroke="#fff" strokeWidth="2" fill="none" />
    </g>
  ),
  // art deco fan
  'hawkes-bay': (
    <g>
      <path d="M32 50 L8 26 A34 34 0 0 1 56 26 Z" fill="#F5D9A8" stroke="#5A4632" strokeWidth="2" />
      <path d="M32 50 L16 18 M32 50 L32 14 M32 50 L48 18" stroke="#5A4632" strokeWidth="1.8" />
      <path d="M32 50 L22 30 A12 12 0 0 1 42 30 Z" fill="#5CC48A" stroke="#5A4632" strokeWidth="1.6" />
      <rect x="20" y="50" width="24" height="6" rx="2" fill="#E9A23B" stroke="#5A4632" strokeWidth="1.8" />
    </g>
  ),
  // snow-capped cone
  taranaki: (
    <g>
      <path d="M4 54 L32 10 L60 54 Z" fill="#7FA77C" stroke="#5A4632" strokeWidth="2" strokeLinejoin="round" />
      <path d="M22 26 L32 10 L42 26 L37 23 L32 28 L27 23 Z" fill="#fff" />
      <path d="M4 54 H60" stroke="#5A4632" strokeWidth="3" strokeLinecap="round" />
    </g>
  ),
  // river paddle
  'manawatu-whanganui': (
    <g>
      <path d="M14 50 L44 16" stroke="#8B5E3C" strokeWidth="4" strokeLinecap="round" />
      <path d="M40 20 Q46 6 56 6 Q58 16 46 24 Z" fill="#C9935F" stroke="#5A4632" strokeWidth="2" />
      <path d="M4 56 Q14 50 24 56 T44 56 T60 56" stroke="#7FD3E0" strokeWidth="3.5" fill="none" strokeLinecap="round" />
    </g>
  ),
  // red cable car
  wellington: (
    <g>
      <path d="M4 14 L60 34" stroke="#5A4632" strokeWidth="2" />
      <path d="M16 22 L44 32 L40 54 L12 44 Z" fill="#D7263D" stroke="#5A4632" strokeWidth="2" strokeLinejoin="round" />
      <path d="M18 30 L28 33.5 L26 42 L16 38.5 Z M32 35 L40 38 L38 46 L30 43 Z" fill="#DDF3FA" />
      <path d="M28 27 L30 20" stroke="#5A4632" strokeWidth="2" />
    </g>
  ),
  // sea kayak
  tasman: (
    <g>
      <path d="M4 40 Q32 50 60 40 Q32 34 4 40 Z" fill="#F29B3B" stroke="#5A4632" strokeWidth="2" />
      <ellipse cx="32" cy="40" rx="6" ry="2.4" fill="#5A4632" />
      <path d="M14 28 L50 52" stroke="#5A4632" strokeWidth="2.4" strokeLinecap="round" />
      <ellipse cx="13" cy="27" rx="3" ry="5" transform="rotate(-56 13 27)" fill="#3F8FD0" />
      <ellipse cx="51" cy="53" rx="3" ry="5" transform="rotate(-56 51 53)" fill="#3F8FD0" />
      <path d="M2 56 Q12 52 22 56 T42 56 T62 56" stroke="#7FD3E0" strokeWidth="3" fill="none" />
    </g>
  ),
  // sunny Nelson: an apple
  nelson: (
    <g>
      <path d="M32 18 Q20 10 12 22 Q6 38 18 52 Q26 60 32 54 Q38 60 46 52 Q58 38 52 22 Q44 10 32 18 Z" fill="#E8384F" stroke="#5A4632" strokeWidth="2" />
      <path d="M32 18 Q32 10 36 6" stroke="#5A4632" strokeWidth="2.4" fill="none" strokeLinecap="round" />
      <path d="M34 12 Q42 4 48 10 Q40 16 34 12 Z" fill="#5CC48A" />
      <ellipse cx="22" cy="28" rx="3" ry="5" fill="#fff" opacity="0.5" />
    </g>
  ),
  // grapes
  marlborough: (
    <g>
      {[
        [24, 22],
        [32, 22],
        [40, 22],
        [28, 30],
        [36, 30],
        [24, 38],
        [32, 38],
        [40, 38],
        [28, 46],
        [36, 46],
        [32, 54],
      ].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="5" fill="#B8D46B" stroke="#5A4632" strokeWidth="1.6" />
      ))}
      <path d="M32 16 V6" stroke="#5A4632" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M33 10 Q44 2 52 10 Q42 16 33 10 Z" fill="#5CC48A" />
    </g>
  ),
  // pancake rocks
  'west-coast': (
    <g>
      {[0, 1, 2, 3, 4].map((i) => (
        <rect key={i} x={14 + (i % 2) * 2} y={16 + i * 8} width={34 - (i % 2) * 2} height="7" rx="3.5" fill={i % 2 ? '#C9B79C' : '#DCCBAF'} stroke="#5A4632" strokeWidth="1.6" />
      ))}
      <path d="M4 58 Q16 52 28 58 T60 58" stroke="#7FD3E0" strokeWidth="3.5" fill="none" />
      <circle cx="54" cy="22" r="4" fill="#fff" />
      <circle cx="10" cy="30" r="3" fill="#fff" />
    </g>
  ),
  // sheep
  canterbury: (
    <g>
      {[
        [22, 30],
        [30, 26],
        [38, 28],
        [44, 34],
        [38, 40],
        [28, 40],
        [20, 36],
      ].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="8" fill="#FFF8E7" stroke="#5A4632" strokeWidth="1.6" />
      ))}
      <ellipse cx="12" cy="30" rx="6" ry="7.5" fill="#5A4632" />
      <circle cx="10" cy="28" r="1.3" fill="#fff" />
      <path d="M24 46 V56 M36 46 V56" stroke="#5A4632" strokeWidth="3" strokeLinecap="round" />
    </g>
  ),
  // gondola
  otago: (
    <g>
      <path d="M2 10 L62 24" stroke="#5A4632" strokeWidth="2" />
      <path d="M32 17 V26" stroke="#5A4632" strokeWidth="2.2" />
      <rect x="18" y="26" width="28" height="24" rx="6" fill="#5CC48A" stroke="#5A4632" strokeWidth="2" />
      <rect x="22" y="30" width="20" height="10" rx="3" fill="#DDF3FA" />
      <path d="M8 60 L22 46 L32 54 L44 40 L60 60 Z" fill="#9FB4C8" />
    </g>
  ),
  // oyster
  southland: (
    <g>
      <path d="M8 36 Q10 16 32 14 Q54 16 56 36 Q44 50 32 50 Q20 50 8 36 Z" fill="#C9C2B4" stroke="#5A4632" strokeWidth="2" />
      <path d="M12 36 Q32 44 52 36 Q46 46 32 46 Q18 46 12 36 Z" fill="#EDE4D3" />
      <circle cx="32" cy="38" r="4.5" fill="#fff" stroke="#E0D6EA" strokeWidth="1.5" />
      <path d="M16 26 Q32 18 48 26 M20 20 Q32 14 44 20" stroke="#A39C8E" strokeWidth="1.4" fill="none" />
    </g>
  ),
};

export const REGION_NAMES: Record<string, string> = {
  northland: 'Northland',
  auckland: 'Auckland',
  waikato: 'Waikato',
  'bay-of-plenty': 'Bay of Plenty',
  gisborne: 'Gisborne',
  'hawkes-bay': "Hawke's Bay",
  taranaki: 'Taranaki',
  'manawatu-whanganui': 'Manawatū-Whanganui',
  wellington: 'Wellington',
  tasman: 'Tasman',
  nelson: 'Nelson',
  marlborough: 'Marlborough',
  'west-coast': 'West Coast',
  canterbury: 'Canterbury',
  otago: 'Otago',
  southland: 'Southland',
};

export function SouvenirArt({ region, size = 64, locked }: { region: string; size?: number; locked?: boolean }) {
  return (
    <svg
      className={locked ? 'souvenir-art locked' : 'souvenir-art'}
      width={size}
      height={size}
      viewBox="0 0 64 64"
      aria-hidden="true"
    >
      {SOUVENIRS[region]}
    </svg>
  );
}
