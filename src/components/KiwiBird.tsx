import type { ReactNode } from 'react';

/** Feather colours for the "colour" wardrobe slot: body and stripe. */
const COLOURS: Record<string, [string, string]> = {
  golden: ['#D9A441', '#B8862E'],
  midnight: ['#555A8A', '#41456F'],
  ocean: ['#5B84AE', '#476C93'],
};

function star(cx: number, cy: number, r: number): string {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const a = (Math.PI / 5) * i - Math.PI / 2;
    const k = i % 2 ? r * 0.45 : r;
    pts.push(`${(cx + k * Math.cos(a)).toFixed(1)},${(cy + k * Math.sin(a)).toFixed(1)}`);
  }
  return pts.join(' ');
}

/** Backdrops for the "bg" slot, drawn behind everything in the 86x78 box. */
const BACKDROPS: Record<string, ReactNode> = {
  aurora: (
    <g>
      <rect x="-6" y="-8" width="98" height="92" rx="16" fill="#22324D" />
      <path d="M-6 30 Q20 8 44 22 T92 10 V28 Q66 40 44 34 T-6 46 Z" fill="#5CC48A" opacity="0.55" />
      <path d="M-6 20 Q24 0 50 14 T92 2 V12 Q66 24 46 22 T-6 32 Z" fill="#B07FD6" opacity="0.45" />
      {[
        [8, 4],
        [30, -2],
        [70, 30],
        [82, 46],
      ].map(([x, y]) => (
        <circle key={x} cx={x} cy={y} r="1" fill="#fff" />
      ))}
    </g>
  ),
  stars: (
    <g>
      <rect x="-6" y="-8" width="98" height="92" rx="16" fill="#1E2A4A" />
      <circle cx="12" cy="8" r="7" fill="#FFF3C4" />
      <circle cx="15" cy="6" r="6" fill="#1E2A4A" />
      {[
        [30, 4],
        [48, -2],
        [80, 8],
        [6, 30],
        [84, 30],
        [24, 18],
      ].map(([x, y]) => (
        <polygon key={`${x}-${y}`} points={star(x, y, 2.6)} fill="#FFE38A" />
      ))}
    </g>
  ),
  alps: (
    <g>
      <rect x="-6" y="-8" width="98" height="92" rx="16" fill="#BFE3F2" />
      <path d="M-6 56 L18 14 L34 38 L52 6 L76 44 L92 26 V84 H-6 Z" fill="#9FB4C8" />
      <path d="M12 24 L18 14 L24 24 L20 22 Z M46 16 L52 6 L58 16 L53 14 Z" fill="#fff" />
      <path d="M-6 66 Q40 52 92 62 V84 H-6 Z" fill="#8ED081" />
    </g>
  ),
};

/** Wardrobe items drawn behind the body. */
const OUTFIT_BACK: Record<string, ReactNode> = {
  backpack: (
    <g>
      <rect x="6" y="26" width="20" height="26" rx="6" fill="#3F8FD0" />
      <rect x="9" y="38" width="14" height="10" rx="3" fill="#2F72AD" />
      <path d="M9 30 h14" stroke="#F7D36A" strokeWidth="2.5" strokeLinecap="round" />
    </g>
  ),
  surfboard: (
    <g transform="rotate(-28 18 36)">
      <ellipse cx="18" cy="36" rx="7.5" ry="28" fill="#7FD3E0" stroke="#fff" strokeWidth="1.5" />
      <path d="M18 9 V63" stroke="#E9A23B" strokeWidth="2.5" />
    </g>
  ),
  kete: (
    <g>
      <path d="M-6 30 H18 L14 54 H-2 Z" fill="#D2AE5E" />
      <path d="M-4 36 H17 M-3 42 H16 M-2 48 H15 M1 30 V54 M6 30 V54 M11 30 V54" stroke="#A9843A" strokeWidth="1.2" />
      <path d="M-1 30 Q6 18 13 30" fill="none" stroke="#A9843A" strokeWidth="2.2" />
    </g>
  ),
  starcape: (
    <g>
      <path d="M54 26 Q14 20 -4 66 Q20 80 44 70 Q48 50 58 38 Z" fill="#2B3A67" />
      {[
        [12, 48],
        [26, 36],
        [6, 64],
        [22, 62],
      ].map(([x, y]) => (
        <polygon key={x} points={star(x, y, 2.4)} fill="#FFE38A" />
      ))}
    </g>
  ),
};

const POHUTUKAWA_HEADS = [
  [48, 20],
  [52, 15],
  [58, 13],
  [64, 14],
  [70, 18],
];

/** Wardrobe items drawn over the body. */
const OUTFIT_FRONT: Record<string, ReactNode> = {
  scarf: (
    <g>
      <path d="M47 37 Q58 46 71 36 L72 42 Q58 52 47 43 Z" fill="#E2683C" />
      <path d="M51 42 L45 57 L51 56 L56 44 Z" fill="#C9542C" />
    </g>
  ),
  bandana: (
    <g>
      <path d="M47 37 Q59 45 72 36 L61 53 Z" fill="#3E9E68" />
      {[
        [56, 42],
        [62, 44],
        [60, 49],
        [66, 40],
      ].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="1" fill="#fff" />
      ))}
    </g>
  ),
  compass: (
    <g>
      <path d="M49 38 Q58 47 70 38" fill="none" stroke="#8B5E3C" strokeWidth="1.4" />
      <circle cx="59" cy="47" r="5" fill="#F7C531" stroke="#D9A20E" strokeWidth="1.2" />
      <path d="M59 43.5 L60.3 47 L59 50.5 L57.7 47 Z" fill="#E2683C" />
    </g>
  ),
  camera: (
    <g>
      <path d="M48 36 Q58 50 71 37" fill="none" stroke="#3B2A1C" strokeWidth="1.4" />
      <rect x="53" y="45" width="13" height="9" rx="2" fill="#4A4A55" />
      <circle cx="59.5" cy="49.5" r="3" fill="#9FC7E0" stroke="#2A2A35" strokeWidth="1.2" />
      <rect x="55" y="43.5" width="4" height="2" rx="0.6" fill="#4A4A55" />
    </g>
  ),
  binoculars: (
    <g>
      <path d="M48 36 Q58 50 71 37" fill="none" stroke="#3B2A1C" strokeWidth="1.4" />
      <rect x="51.5" y="44" width="6" height="9" rx="2.5" fill="#3A5A40" />
      <rect x="59.5" y="44" width="6" height="9" rx="2.5" fill="#3A5A40" />
      <rect x="57" y="46" width="3" height="3" fill="#2B4430" />
    </g>
  ),
  tuituft: (
    <g fill="#FFFFFF">
      <circle cx="66" cy="41" r="2.6" />
      <circle cx="69.5" cy="41.5" r="2.6" />
    </g>
  ),
  hat: (
    <g>
      <ellipse cx="60" cy="19" rx="17" ry="4" fill="#E9B44C" />
      <path d="M49 19 Q49 6 60 6 Q71 6 71 19 Z" fill="#F7D36A" />
      <path d="M49.5 16 h21" stroke="#5CC48A" strokeWidth="3" />
    </g>
  ),
  beanie: (
    <g>
      <path d="M47 22 Q47 8 60 8 Q73 8 73 22 Z" fill="#D9534F" />
      <rect x="46" y="18" width="28" height="5.5" rx="2.5" fill="#B94440" />
      <circle cx="60" cy="7" r="3.6" fill="#FFF8E7" />
    </g>
  ),
  explorer: (
    <g>
      <ellipse cx="60" cy="19" rx="18" ry="4" fill="#C9A66B" />
      <path d="M48 19 Q48 4 60 4 Q72 4 72 19 Z" fill="#E6CB93" />
      <path d="M48.4 16 h23.2" stroke="#8B5E3C" strokeWidth="2.6" />
    </g>
  ),
  headlamp: (
    <g>
      <path d="M71 21 L90 13 L90 29 Z" fill="#FFE38A" opacity="0.55" />
      <path d="M47 25 Q59 17 73 21" fill="none" stroke="#3B3B46" strokeWidth="3" />
      <circle cx="69" cy="20.5" r="3.6" fill="#F7C531" stroke="#3B3B46" strokeWidth="1.2" />
    </g>
  ),
  flower: (
    <g>
      {[0, 72, 144, 216, 288].map((r) => (
        <ellipse key={r} cx="53" cy="13" rx="3.2" ry="5" fill="#FF9AA2" transform={`rotate(${r} 53 17)`} />
      ))}
      <circle cx="53" cy="17" r="3" fill="#FFE38A" />
    </g>
  ),
  clover: (
    <g>
      <path d="M53 18 Q52 22 50 24" stroke="#3E9E68" strokeWidth="1.6" fill="none" />
      {[
        [53, 13],
        [57, 16],
        [53, 19],
        [49, 16],
      ].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="3" fill="#5CC48A" />
      ))}
    </g>
  ),
  keafeather: (
    <g transform="rotate(-24 52 12)">
      <path d="M52 20 Q46 10 52 0 Q58 10 52 20 Z" fill="#6B8E3A" />
      <path d="M52 20 Q49.5 12 52 4" fill="none" stroke="#E9772E" strokeWidth="1.6" />
    </g>
  ),
  autumnleaf: (
    <g transform="rotate(-18 54 12)">
      <path d="M54 20 Q44 14 48 6 Q52 9 54 3 Q56 9 60 6 Q64 14 54 20 Z" fill="#E77A2E" />
      <path d="M54 20 V8" stroke="#B9561C" strokeWidth="1.2" />
    </g>
  ),
  pohutukawa: (
    <g>
      <ellipse cx="45" cy="22" rx="3.5" ry="1.8" fill="#3E9E68" transform="rotate(-30 45 22)" />
      <ellipse cx="73" cy="21" rx="3.5" ry="1.8" fill="#3E9E68" transform="rotate(30 73 21)" />
      {POHUTUKAWA_HEADS.map(([x, y]) => (
        <g key={x}>
          {[0, 60, 120, 180, 240, 300].map((a) => (
            <path
              key={a}
              d={`M${x} ${y} l${(4.6 * Math.cos((a * Math.PI) / 180)).toFixed(1)} ${(4.6 * Math.sin((a * Math.PI) / 180)).toFixed(1)}`}
              stroke="#E8384F"
              strokeWidth="0.9"
            />
          ))}
          <circle cx={x} cy={y} r="3.2" fill="#D7263D" />
          <circle cx={x} cy={y} r="1.1" fill="#FFE38A" />
        </g>
      ))}
    </g>
  ),
  crown: (
    <g>
      <path d="M49 19 L50 7 L55.5 13 L60 4 L64.5 13 L70 7 L71 19 Z" fill="#F7C531" stroke="#D9A20E" strokeWidth="1" />
      <circle cx="60" cy="14" r="1.8" fill="#E2683C" />
    </g>
  ),
  starcrown: (
    <g>
      <path d="M47 18 Q60 10 73 18" fill="none" stroke="#F7C531" strokeWidth="1.6" />
      {[
        [48, 14, 3],
        [54, 9, 3.6],
        [60, 6, 4.4],
        [66, 9, 3.6],
        [72, 14, 3],
      ].map(([x, y, r]) => (
        <polygon key={x} points={star(x, y, r)} fill="#FFE38A" stroke="#E0B444" strokeWidth="0.6" />
      ))}
    </g>
  ),
  sunglasses: (
    <g>
      <circle cx="64" cy="27" r="4.6" fill="#2A2A35" />
      <circle cx="54.5" cy="27.5" r="3.6" fill="#2A2A35" />
      <path d="M58 27 h2" stroke="#2A2A35" strokeWidth="1.6" />
      <circle cx="65.5" cy="25.5" r="1.2" fill="#fff" opacity="0.7" />
    </g>
  ),
  goggles: (
    <g>
      <path d="M46 26 Q50 23 54 25" stroke="#3B3B46" strokeWidth="2.4" fill="none" />
      <rect x="53" y="21.5" width="18" height="10" rx="5" fill="#F29B3B" stroke="#3B3B46" strokeWidth="1.6" />
      <path d="M56 24 Q62 22 68 25" stroke="#FFE38A" strokeWidth="1.4" fill="none" opacity="0.9" />
    </g>
  ),
  pole: (
    <g>
      <path d="M77 76 L71 40" stroke="#8C6239" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M70.6 38 L71.4 44" stroke="#E2683C" strokeWidth="4" strokeLinecap="round" />
    </g>
  ),
  iceaxe: (
    <g>
      <path d="M77 76 L72 40" stroke="#8C6239" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M64 41 Q72 36 81 39 L80 41 Q72 39 66 43 Z" fill="#9AA5B1" />
    </g>
  ),
  map: (
    <g transform="rotate(-12 78 58)">
      <path d="M68 50 L73.5 52 L79 50 L84.5 52 V64 L79 62 L73.5 64 L68 62 Z" fill="#F7E3A6" stroke="#C9A24E" strokeWidth="1" />
      <path d="M73.5 52 V64 M79 50 V62" stroke="#C9A24E" strokeWidth="0.8" />
      <path d="M70 60 Q74 55 77 58 T83 54" fill="none" stroke="#E2683C" strokeWidth="1.2" strokeDasharray="1.6 1.4" />
    </g>
  ),
  lantern: (
    <g>
      <circle cx="78" cy="58" r="10" fill="#FFE38A" opacity="0.4" />
      <path d="M74 50 Q78 44 82 50" fill="none" stroke="#5A4632" strokeWidth="1.4" />
      <rect x="73.5" y="50" width="9" height="12" rx="2.5" fill="#FFD66B" stroke="#5A4632" strokeWidth="1.4" />
      <rect x="73" y="61" width="10" height="2.4" rx="1" fill="#5A4632" />
    </g>
  ),
  picnic: (
    <g>
      <path d="M72 56 Q78 46 84 56" fill="none" stroke="#A9843A" strokeWidth="1.8" />
      <rect x="70" y="56" width="16" height="10" rx="2" fill="#D2AE5E" />
      <path d="M70 58 H86 V61 H70 Z" fill="#E8384F" opacity="0.85" />
      <path d="M74 58 V61 M78 58 V61 M82 58 V61" stroke="#fff" strokeWidth="1.2" />
    </g>
  ),
  leafbrella: (
    <g>
      <path d="M78 74 Q79 40 77 14" stroke="#6B8E3A" strokeWidth="2" fill="none" strokeLinecap="round" />
      <path d="M56 16 Q76 -14 100 14 Q88 8 78 15 Q66 8 56 16 Z" fill="#5CC48A" />
      <path d="M78 15 Q77 4 78 -4" stroke="#3E9E68" strokeWidth="1.4" fill="none" />
    </g>
  ),
  notebook: (
    <g transform="rotate(-8 78 58)">
      <rect x="71" y="50" width="13" height="16" rx="1.6" fill="#E77FA0" />
      <rect x="73.5" y="53" width="8" height="3" rx="0.6" fill="#FFF8E7" />
      <path d="M86 48 L80 64" stroke="#F7C531" strokeWidth="2.2" strokeLinecap="round" />
    </g>
  ),
  beachball: (
    <g>
      <circle cx="78" cy="62" r="8" fill="#fff" />
      <path d="M78 54 A8 8 0 0 1 86 62 L78 62 Z" fill="#E8384F" />
      <path d="M70 62 A8 8 0 0 0 78 70 L78 62 Z" fill="#3F8FD0" />
      <path d="M78 54 A8 8 0 0 0 70 62 L78 62 Z" fill="#FFD66B" />
      <circle cx="78" cy="62" r="8" fill="none" stroke="#5A4632" strokeWidth="0.8" />
    </g>
  ),
  kite: (
    <g>
      <path d="M74 62 Q80 40 82 18" fill="none" stroke="#7A6248" strokeWidth="0.9" />
      <path d="M82 4 L89 13 L82 22 L75 13 Z" fill="#FF9AA2" />
      <path d="M82 4 V22 M75 13 H89" stroke="#E07882" strokeWidth="0.9" />
      <path d="M82 22 q-3 4 0 7 q3 3 0 6" fill="none" stroke="#FFD66B" strokeWidth="1.6" />
    </g>
  ),
  goldpan: (
    <g>
      <path d="M86 64 L92 68" stroke="#5A4632" strokeWidth="2.4" strokeLinecap="round" />
      <ellipse cx="78" cy="64" rx="10" ry="4" fill="#9AA5B1" />
      <ellipse cx="78" cy="63.5" rx="7.5" ry="2.6" fill="#6E7B87" />
      <circle cx="76" cy="63.3" r="1.1" fill="#F7C531" />
      <circle cx="79.5" cy="64" r="0.9" fill="#F7C531" />
    </g>
  ),
};

type Props = {
  size?: number;
  bob?: boolean;
  outfit?: string[];
  /** also draw the worn backdrop (big portraits, not the chat bubble) */
  scene?: boolean;
};

/** Original kiwi mascot: round brown body, long curved beak, pink cheek. */
export function KiwiBird({ size = 86, bob = false, outfit = [], scene = false }: Props) {
  const colour = outfit.map((id) => COLOURS[id]).find(Boolean);
  const [body, stripe] = colour ?? ['#9A6A42', '#83563A'];
  const backdrop = scene ? outfit.map((id) => BACKDROPS[id]).find(Boolean) : undefined;
  return (
    <svg
      className={bob ? 'kiwi-bird bob' : 'kiwi-bird'}
      width={size}
      height={(size * 78) / 86}
      viewBox="0 0 86 78"
      aria-hidden="true"
      overflow="visible"
    >
      {backdrop}
      <ellipse cx="38" cy="72" rx="28" ry="5" fill={backdrop ? 'rgb(0 0 0 / 0.18)' : '#9FD3C2'} />
      {outfit.map((id) => OUTFIT_BACK[id] && <g key={id}>{OUTFIT_BACK[id]}</g>)}
      <ellipse cx="38" cy="46" rx="30" ry="24" fill={body} />
      <path
        d="M14 40 q8 -6 14 0 M24 52 q8 -6 14 0 M40 38 q8 -6 14 0"
        fill="none"
        stroke={stripe}
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="60" cy="30" r="14" fill={body} />
      <path d="M72 32 Q80 36 86 46" fill="none" stroke="#E9C27A" strokeWidth="4" strokeLinecap="round" />
      <circle cx="63" cy="27" r="2.6" fill="#3B2A1C" />
      <circle cx="64" cy="26" r="0.9" fill="#FFFFFF" />
      <ellipse cx="56" cy="35" rx="3.5" ry="2" fill="#F2A7A0" />
      <path d="M30 68 v6 M44 68 v6" stroke="#E9C27A" strokeWidth="3.5" strokeLinecap="round" />
      {outfit.map((id) => OUTFIT_FRONT[id] && <g key={id}>{OUTFIT_FRONT[id]}</g>)}
    </svg>
  );
}
