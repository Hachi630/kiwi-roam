import type { ReactNode } from 'react';
import { typeColors, typeIcons } from '../theme/tokens';
import type { PlaceType } from '../types';

export function TypeIcon({ type, size = 16, color }: { type: PlaceType; size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden="true">
      <path d={typeIcons[type]} fill={color ?? typeColors[type]} />
    </svg>
  );
}

/** Original kiwi mascot: round brown body, long curved beak, pink cheek. */
/** Wardrobe items drawn over the Kiwi guide, in its 86x78 viewBox. */
const OUTFIT_BACK: Record<string, ReactNode> = {
  backpack: (
    <g>
      <rect x="6" y="26" width="20" height="26" rx="6" fill="#3F8FD0" />
      <rect x="9" y="38" width="14" height="10" rx="3" fill="#2F72AD" />
      <path d="M9 30 h14" stroke="#F7D36A" strokeWidth="2.5" strokeLinecap="round" />
    </g>
  ),
};
const OUTFIT_FRONT: Record<string, ReactNode> = {
  scarf: (
    <g>
      <path d="M47 37 Q58 46 71 36 L72 42 Q58 52 47 43 Z" fill="#E2683C" />
      <path d="M51 42 L45 57 L51 56 L56 44 Z" fill="#C9542C" />
    </g>
  ),
  hat: (
    <g>
      <ellipse cx="60" cy="19" rx="17" ry="4" fill="#E9B44C" />
      <path d="M49 19 Q49 6 60 6 Q71 6 71 19 Z" fill="#F7D36A" />
      <path d="M49.5 16 h21" stroke="#5CC48A" strokeWidth="3" />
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
  crown: (
    <g>
      <path d="M49 19 L50 7 L55.5 13 L60 4 L64.5 13 L70 7 L71 19 Z" fill="#F7C531" stroke="#D9A20E" strokeWidth="1" />
      <circle cx="60" cy="14" r="1.8" fill="#E2683C" />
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
  pole: (
    <g>
      <path d="M77 76 L71 40" stroke="#8C6239" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M70.6 38 L71.4 44" stroke="#E2683C" strokeWidth="4" strokeLinecap="round" />
    </g>
  ),
};

export function KiwiBird({ size = 86, bob = false, outfit = [] }: { size?: number; bob?: boolean; outfit?: string[] }) {
  return (
    <svg
      className={bob ? 'kiwi-bird bob' : 'kiwi-bird'}
      width={size}
      height={(size * 78) / 86}
      viewBox="0 0 86 78"
      aria-hidden="true"
      overflow="visible"
    >
      <ellipse cx="38" cy="72" rx="28" ry="5" fill="#9FD3C2" />
      {outfit.map((id) => OUTFIT_BACK[id] && <g key={id}>{OUTFIT_BACK[id]}</g>)}
      <ellipse cx="38" cy="46" rx="30" ry="24" fill="#9A6A42" />
      <path
        d="M14 40 q8 -6 14 0 M24 52 q8 -6 14 0 M40 38 q8 -6 14 0"
        fill="none"
        stroke="#83563A"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="60" cy="30" r="14" fill="#9A6A42" />
      <path d="M72 32 Q80 36 86 46" fill="none" stroke="#E9C27A" strokeWidth="4" strokeLinecap="round" />
      <circle cx="63" cy="27" r="2.6" fill="#3B2A1C" />
      <circle cx="64" cy="26" r="0.9" fill="#FFFFFF" />
      <ellipse cx="56" cy="35" rx="3.5" ry="2" fill="#F2A7A0" />
      <path d="M30 68 v6 M44 68 v6" stroke="#E9C27A" strokeWidth="3.5" strokeLinecap="round" />
      {outfit.map((id) => OUTFIT_FRONT[id] && <g key={id}>{OUTFIT_FRONT[id]}</g>)}
    </svg>
  );
}

export function KiwiLogo() {
  return (
    <svg width="40" height="34" viewBox="0 0 40 34" aria-hidden="true">
      <ellipse cx="18" cy="20" rx="14" ry="11" fill="#9A6A42" />
      <circle cx="28" cy="13" r="7" fill="#9A6A42" />
      <path d="M34 13 L40 18" stroke="#E9C27A" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="30" cy="11" r="1.4" fill="#3B2A1C" />
      <path d="M14 30 v3 M20 30 v3" stroke="#E9C27A" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

/** Illustrated header for a place card, one scene per type. */
export function CardArt({ type }: { type: PlaceType }) {
  return (
    <svg className="card-art" viewBox="0 0 372 220" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="372" height="220" fill="#A8DDF0" />
      <circle cx="300" cy="56" r="24" fill="#FFE38A" />
      <path d="M150 60 Q160 46 172 60 Q178 70 168 72 Q160 66 150 72 Q142 70 150 60 Z" fill="#FFFFFF" />
      {type === 'hike' && (
        <>
          <path d="M0 150 Q60 70 110 110 Q160 20 210 80 Q250 50 290 90 Q330 70 372 120 L372 220 L0 220 Z" fill="#C9D8E6" />
          <path d="M150 54 L160 40 L172 54 Z" fill="#FFFFFF" />
          <path d="M0 175 Q90 145 180 170 T372 162 L372 220 L0 220 Z" fill="#8ED081" />
          <path d="M0 198 Q100 178 200 196 T372 190 L372 220 L0 220 Z" fill="#6DBE6A" />
          <path d="M120 220 Q150 196 200 188 Q236 182 262 172" fill="none" stroke="#FFF2C6" strokeWidth="5" strokeLinecap="round" strokeDasharray="1 11" />
          <path d="M60 190 l12 -26 l12 26 z" fill="#3E9E68" />
          <path d="M300 182 l10 -22 l10 22 z" fill="#3E9E68" />
        </>
      )}
      {type === 'beach' && (
        <>
          <path d="M0 120 Q93 108 186 120 T372 118 L372 220 L0 220 Z" fill="#7FD3E0" />
          <path d="M0 140 q20 -8 40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0" fill="none" stroke="#FFFFFF" strokeWidth="3" opacity="0.7" />
          <path d="M0 170 Q120 150 240 168 T372 160 L372 220 L0 220 Z" fill="#F7E3A6" />
          <path d="M70 186 q0 -40 14 -60" stroke="#8B5E3C" strokeWidth="5" fill="none" strokeLinecap="round" />
          <path d="M84 126 q-24 -6 -36 8 M84 126 q20 -10 34 2 M84 126 q-6 -18 4 -26" stroke="#3E9E68" strokeWidth="6" fill="none" strokeLinecap="round" />
          <circle cx="280" cy="186" r="8" fill="#FF9AA2" />
        </>
      )}
      {type === 'park' && (
        <>
          <path d="M0 160 Q120 130 220 150 T372 140 L372 220 L0 220 Z" fill="#8ED081" />
          <path d="M0 196 Q100 180 200 194 T372 188 L372 220 L0 220 Z" fill="#6DBE6A" />
          {[60, 150, 270].map((x, i) => (
            <g key={x}>
              <rect x={x - 4} y={140 - i * 6} width="8" height="30" rx="3" fill="#8B5E3C" />
              <circle cx={x} cy={128 - i * 6} r={24 - i * 2} fill="#5DB06A" />
              <circle cx={x - 8} cy={122 - i * 6} r="8" fill="#7FC77E" />
            </g>
          ))}
          <path d="M190 190 h40 v-6 h-40 z M196 190 v10 M224 190 v10" stroke="#B07A4E" strokeWidth="4" fill="#C9935F" />
        </>
      )}
      {type === 'sight' && (
        <>
          <path d="M0 140 Q80 60 160 110 Q230 40 300 100 Q340 80 372 110 L372 220 L0 220 Z" fill="#C9D8E6" />
          <path d="M0 170 Q140 120 240 150 Q300 160 372 140 L372 220 L0 220 Z" fill="#8ED081" />
          <path d="M240 150 l0 -40 M228 110 h24" stroke="#8B5E3C" strokeWidth="5" strokeLinecap="round" />
          <path d="M240 82 L245 94 L258 95 L248 103 L251 116 L240 109 L229 116 L232 103 L222 95 L235 94 Z" fill="#E9A23B" />
          <path d="M0 200 Q100 186 200 198 T372 194 L372 220 L0 220 Z" fill="#6DBE6A" />
        </>
      )}
      {type === 'falls' && (
        <>
          <path d="M0 220 L0 60 Q40 50 120 70 L140 220 Z" fill="#9FB4A8" />
          <path d="M372 220 L372 50 Q320 40 230 66 L210 220 Z" fill="#9FB4A8" />
          <path d="M120 70 Q175 58 230 66 L232 76 Q175 68 122 80 Z" fill="#6DBE6A" />
          <path d="M126 78 Q175 70 228 74 L214 190 L140 190 Z" fill="#BFEAF2" />
          {[140, 160, 180, 200].map((x) => (
            <path key={x} d={`M${x} 82 L${x - 2} 186`} stroke="#FFFFFF" strokeWidth="3" opacity="0.8" strokeLinecap="round" />
          ))}
          <ellipse cx="176" cy="196" rx="90" ry="20" fill="#7FD3E0" />
          <ellipse cx="176" cy="190" rx="50" ry="8" fill="#FFFFFF" opacity="0.7" />
          <path d="M0 210 Q100 196 186 210 T372 206 L372 220 L0 220 Z" fill="#6DBE6A" />
        </>
      )}
    </svg>
  );
}
