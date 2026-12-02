import type { ReactNode } from 'react';

/** Original cozy-style animal portraits, drawn to match the Kiwi guide.
 *  All share a 100x100 viewBox: ground shadow at the bottom, facing right. */

const INK = '#3B2A1C';
const BLUSH = '#F2A7A0';

function Eye({ x, y, r = 3 }: { x: number; y: number; r?: number }) {
  return (
    <>
      <circle cx={x} cy={y} r={r} fill={INK} />
      <circle cx={x + r * 0.35} cy={y - r * 0.35} r={r * 0.35} fill="#fff" />
    </>
  );
}

function Blush({ x, y }: { x: number; y: number }) {
  return <ellipse cx={x} cy={y} rx="4" ry="2.2" fill={BLUSH} opacity="0.85" />;
}

function Shadow({ rx = 28 }: { rx?: number }) {
  return <ellipse cx="50" cy="92" rx={rx} ry="4.5" fill="#9FD3C2" />;
}

type BirdProps = {
  body: string;
  belly?: string;
  head?: string;
  wing?: string;
  beak?: ReactNode;
  legs?: string;
  tail?: ReactNode;
  back?: ReactNode; // drawn before the body
  front?: ReactNode; // drawn after the face
  eye?: ReactNode;
};

/** Round songbird base; species add markings on top. */
function Bird({ body, belly, head, wing, beak, legs = '#6B4B2E', tail, back, front, eye }: BirdProps) {
  return (
    <>
      <Shadow />
      {back}
      {tail ?? <path d="M24 62 L6 72 L10 58 Z" fill={wing ?? body} />}
      <path d="M40 80 v9 M53 80 v9" stroke={legs} strokeWidth="3" strokeLinecap="round" />
      <ellipse cx="46" cy="62" rx="26" ry="21" fill={body} />
      {belly && <ellipse cx="54" cy="68" rx="15" ry="13" fill={belly} />}
      <path d="M28 58 q14 -12 28 2 q-13 10 -28 -2 z" fill={wing ?? body} opacity={wing ? 1 : 0.6} />
      <circle cx="63" cy="38" r="17" fill={head ?? body} />
      {beak ?? <path d="M78 37 L90 40 L78 44 Z" fill="#4A3A2A" />}
      {eye ?? <Eye x={68} y={35} />}
      <Blush x={62} y={45} />
      {front}
    </>
  );
}

const ART: Record<string, () => ReactNode> = {
  tui: () => (
    <Bird
      body="#2F4A5C"
      wing="#3E6B6E"
      front={
        <>
          <circle cx="60" cy="56" r="4" fill="#fff" />
          <circle cx="66" cy="57" r="4" fill="#fff" />
          <path d="M52 30 q3 -2 6 0 M58 27 q3 -2 6 0" stroke="#7BA7B0" strokeWidth="1.6" fill="none" strokeLinecap="round" />
        </>
      }
    />
  ),
  kereru: () => (
    <Bird
      body="#4F7F5A"
      belly="#FBF7EE"
      head="#5E8F66"
      wing="#7A5C8C"
      beak={<path d="M78 37 L88 40 L78 43 Z" fill="#D9473F" />}
      legs="#D9473F"
      eye={
        <>
          <circle cx="68" cy="35" r="4" fill="#D9473F" />
          <circle cx="68" cy="35" r="2.4" fill={INK} />
          <circle cx="69" cy="34" r="0.8" fill="#fff" />
        </>
      }
    />
  ),
  piwakawaka: () => (
    <Bird
      body="#7A5A3E"
      belly="#E9B97A"
      head="#5B4330"
      tail={
        <g fill="#5B4330">
          <path d="M26 62 L2 44 L8 40 Z" />
          <path d="M26 62 L0 58 L2 52 Z" />
          <path d="M26 62 L2 72 L2 66 Z" />
          <path d="M26 64 L8 84 L4 80 Z" />
          <path d="M8 40 L2 44 M2 52 L0 58" stroke="#fff" strokeWidth="2" />
        </g>
      }
      front={<path d="M58 30 q8 -4 16 0" stroke="#fff" strokeWidth="2.4" fill="none" strokeLinecap="round" />}
    />
  ),
  korimako: () => (
    <Bird
      body="#7E9A4A"
      belly="#B8C77A"
      head="#6E8A3E"
      wing="#556B2F"
      beak={<path d="M78 38 Q86 38 90 44" stroke="#2A2A2A" strokeWidth="3" fill="none" strokeLinecap="round" />}
      eye={
        <>
          <circle cx="68" cy="35" r="3.4" fill="#B3263A" />
          <circle cx="68" cy="35" r="2" fill={INK} />
        </>
      }
    />
  ),
  miromiro: () => (
    <Bird
      body="#2B2B2B"
      belly="#FFF6DA"
      head="#2B2B2B"
      wing="#2B2B2B"
      front={<path d="M54 26 q4 -3 8 0" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" />}
      eye={
        <>
          <circle cx="68" cy="35" r="3.2" fill="#000" />
          <circle cx="69" cy="34" r="1" fill="#fff" />
        </>
      }
    />
  ),
  pukeko: () => (
    <>
      <Shadow />
      <path d="M40 74 l-4 16 M54 74 l4 16" stroke="#E2683C" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M22 58 L10 52 L14 64 Z" fill="#FFFFFF" />
      <ellipse cx="46" cy="58" rx="25" ry="19" fill="#2E4FA0" />
      <path d="M28 54 q14 -12 28 2 q-13 10 -28 -2 z" fill="#1E2C4A" />
      <circle cx="64" cy="34" r="14" fill="#2E4FA0" />
      <path d="M70 22 Q80 22 80 32 L92 38 L76 42 Z" fill="#D7262E" />
      <Eye x={68} y={33} />
      <Blush x={61} y={41} />
    </>
  ),
  putangitangi: () => (
    <>
      <Shadow />
      <path d="M22 60 L8 56 L12 66 Z" fill="#3B2F2A" />
      <ellipse cx="46" cy="64" rx="28" ry="18" fill="#B5643A" />
      <path d="M26 60 q16 -12 32 2 q-15 10 -32 -2 z" fill="#3B2F2A" />
      <path d="M30 64 q10 4 18 0" stroke="#2F7D62" strokeWidth="3" fill="none" />
      <path d="M60 52 Q58 40 62 32" stroke="#fff" strokeWidth="12" strokeLinecap="round" fill="none" />
      <circle cx="64" cy="30" r="13" fill="#fff" />
      <path d="M76 30 Q86 30 90 34 Q86 38 76 36 Z" fill="#3B3B3B" />
      <Eye x={68} y={28} />
      <Blush x={62} y={36} />
      <path d="M40 80 v9 M52 80 v9" stroke="#3B3B3B" strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  kotare: () => (
    <Bird
      body="#2F8F9D"
      belly="#F6E2B8"
      head="#2F8F9D"
      wing="#1F6E7A"
      beak={<path d="M76 34 L94 40 L76 44 Z" fill="#2A2A2A" />}
      front={
        <>
          <path d="M50 44 Q62 50 78 44" stroke="#F6E2B8" strokeWidth="5" fill="none" strokeLinecap="round" />
          <path d="M60 37 L80 37" stroke="#1E2C4A" strokeWidth="3" strokeLinecap="round" opacity="0.7" />
        </>
      }
      eye={<Eye x={68} y={32} />}
    />
  ),
  kekeno: () => (
    <>
      <Shadow rx={34} />
      <path d="M18 80 Q10 86 4 80 Q12 76 18 74 Z" fill="#6E5A48" />
      <path d="M20 82 Q30 50 56 46 Q70 46 72 60 Q70 80 50 86 Q30 90 20 82 Z" fill="#8A7360" />
      <path d="M44 84 q4 -10 12 -10 q-2 8 -12 10 z" fill="#6E5A48" />
      <circle cx="66" cy="38" r="15" fill="#8A7360" />
      <ellipse cx="78" cy="42" rx="7" ry="5" fill="#A68E78" />
      <circle cx="84" cy="40" r="2" fill={INK} />
      <path d="M78 44 l8 2 M78 46 l7 4" stroke="#5A4632" strokeWidth="1" />
      <circle cx="60" cy="27" r="2.4" fill="#6E5A48" />
      <Eye x={70} y={33} />
      <Blush x={66} y={44} />
    </>
  ),
  kea: () => (
    <Bird
      body="#6F7F3A"
      head="#7A8A44"
      wing="#5C6B2E"
      tail={<path d="M24 64 L6 76 L12 60 Z" fill="#E2683C" />}
      beak={<path d="M76 34 Q90 32 90 42 Q88 48 82 46 Q86 40 76 42 Z" fill="#4A4A4A" />}
      front={<path d="M28 60 q10 8 22 4" stroke="#E2683C" strokeWidth="4" fill="none" strokeLinecap="round" />}
    />
  ),
  kaka: () => (
    <Bird
      body="#6B5536"
      belly="#B84A2E"
      head="#8C8C80"
      wing="#5A4A30"
      beak={<path d="M76 34 Q90 32 90 42 Q88 48 82 46 Q86 40 76 42 Z" fill="#5A5A5A" />}
      front={<ellipse cx="70" cy="44" rx="5" ry="3" fill="#C47A3A" />}
    />
  ),
  toutouwai: () => (
    <>
      <Shadow />
      <path d="M40 74 l-2 16 M52 74 l2 16" stroke="#6B4B2E" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M24 56 L8 50 L12 62 Z" fill="#4D4D4D" />
      <ellipse cx="46" cy="58" rx="24" ry="19" fill="#5C5C5C" />
      <ellipse cx="54" cy="64" rx="13" ry="11" fill="#F4F0E6" />
      <path d="M28 54 q14 -12 28 2 q-13 10 -28 -2 z" fill="#4D4D4D" />
      <circle cx="62" cy="34" r="16" fill="#5C5C5C" />
      <circle cx="74" cy="40" r="2.2" fill="#F4F0E6" />
      <path d="M77 34 L88 37 L77 40 Z" fill="#2A2A2A" />
      <Eye x={67} y={31} />
      <Blush x={61} y={41} />
    </>
  ),
  weka: () => (
    <>
      <Shadow />
      <path d="M40 78 l-2 12 M54 78 l2 12" stroke="#A0522D" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M22 58 L10 48 L12 62 Z" fill="#6B4A2E" />
      <ellipse cx="46" cy="62" rx="27" ry="20" fill="#8C6239" />
      <path d="M26 56 l6 6 M34 52 l6 6 M42 50 l6 6 M30 66 l6 6 M40 64 l6 6" stroke="#5E3F22" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="64" cy="38" r="15" fill="#8C6239" />
      <path d="M77 36 L94 42 L77 45 Z" fill="#C98A5A" />
      <circle cx="69" cy="35" r="3.4" fill="#C0392B" />
      <circle cx="69" cy="35" r="1.8" fill={INK} />
      <Blush x={62} y={45} />
    </>
  ),
  ruru: () => (
    <>
      <Shadow rx={24} />
      <path d="M42 86 v4 M56 86 v4" stroke="#E9C27A" strokeWidth="3" strokeLinecap="round" />
      <ellipse cx="49" cy="58" rx="26" ry="30" fill="#6B4A2E" />
      <ellipse cx="49" cy="66" rx="16" ry="20" fill="#A67C52" />
      <path d="M40 58 l3 3 M52 60 l3 3 M44 70 l3 3 M56 72 l3 3 M38 78 l3 3" stroke="#F4E6CC" strokeWidth="2" strokeLinecap="round" />
      <circle cx="39" cy="40" r="10" fill="#8C6239" />
      <circle cx="59" cy="40" r="10" fill="#8C6239" />
      <circle cx="39" cy="40" r="6.5" fill="#F7C531" />
      <circle cx="59" cy="40" r="6.5" fill="#F7C531" />
      <circle cx="39" cy="40" r="3.6" fill={INK} />
      <circle cx="59" cy="40" r="3.6" fill={INK} />
      <circle cx="40.4" cy="38.6" r="1.2" fill="#fff" />
      <circle cx="60.4" cy="38.6" r="1.2" fill="#fff" />
      <path d="M46 48 L49 54 L52 48 Z" fill="#4A3A2A" />
      <path d="M30 34 q8 -6 14 0 M54 34 q8 -6 14 0" stroke="#F4E6CC" strokeWidth="2" fill="none" />
    </>
  ),
  korora: () => (
    <>
      <Shadow rx={22} />
      <path d="M40 88 h8 M54 88 h8" stroke="#F2B8A0" strokeWidth="4" strokeLinecap="round" />
      <ellipse cx="50" cy="58" rx="22" ry="30" fill="#5A7FA6" />
      <ellipse cx="54" cy="64" rx="14" ry="22" fill="#FBF7EE" />
      <path d="M30 52 Q20 66 26 74 Q32 66 34 56 Z" fill="#4A6C8F" />
      <circle cx="54" cy="34" r="15" fill="#5A7FA6" />
      <path d="M66 34 L80 38 L66 42 Z" fill="#3B3B3B" />
      <Eye x={59} y={31} />
      <Blush x={56} y={42} />
    </>
  ),
  takapu: () => (
    <>
      <Shadow rx={30} />
      <path d="M42 80 v9 M54 80 v9" stroke="#5A6B6E" strokeWidth="3" strokeLinecap="round" />
      <path d="M22 60 L4 70 L8 56 Z" fill="#2A2A2A" />
      <ellipse cx="46" cy="62" rx="27" ry="20" fill="#FBF7EE" />
      <path d="M22 60 q16 -14 34 0 q-16 6 -34 0 z" fill="#E8E2D2" />
      <path d="M22 60 q6 -4 12 -4 l-4 8 z" fill="#2A2A2A" />
      <circle cx="64" cy="38" r="16" fill="#F2D37A" />
      <path d="M77 36 L96 44 L77 46 Z" fill="#9FB6C2" />
      <path d="M76 38 L96 44" stroke="#3B3B3B" strokeWidth="1" />
      <Eye x={70} y={35} r={2.6} />
      <path d="M66 32 q4 -2 8 2" stroke="#3B3B3B" strokeWidth="1.2" fill="none" />
      <Blush x={63} y={45} />
    </>
  ),
  titiwai: () => (
    <>
      <rect x="6" y="6" width="88" height="88" rx="20" fill="#24304A" />
      <path d="M6 22 Q30 14 50 20 T94 18 V6 H6 Z" fill="#3A3048" />
      {[
        [22, 22, 30],
        [34, 20, 46],
        [48, 22, 38],
        [60, 20, 54],
        [72, 22, 34],
        [84, 20, 44],
      ].map(([x, y1, y2], i) => (
        <g key={i}>
          <path d={`M${x} ${y1} V${y2}`} stroke="#9EE7F0" strokeWidth="1" opacity="0.7" />
          <circle cx={x} cy={y2} r="2.2" fill="#BFF6FF" />
          <circle cx={x} cy={y2} r="5" fill="#7FE3F5" opacity="0.3" />
        </g>
      ))}
      <ellipse cx="50" cy="76" rx="26" ry="6" fill="#2F6B7A" opacity="0.5" />
      <path d="M38 76 q6 -2 12 0 q6 2 12 0" stroke="#7FE3F5" strokeWidth="1.5" fill="none" opacity="0.6" />
    </>
  ),
  weta: () => (
    <>
      <Shadow rx={30} />
      <path
        d="M34 66 L20 86 M44 70 L38 88 M58 70 L66 88 M66 64 L84 84 M30 60 L8 54 M70 56 L88 40"
        stroke="#5E3F22"
        strokeWidth="3"
        strokeLinecap="round"
        fill="none"
      />
      <path d="M20 86 l-4 2 M66 88 l4 2 M84 84 l4 0" stroke="#5E3F22" strokeWidth="2" strokeLinecap="round" />
      <ellipse cx="44" cy="62" rx="24" ry="13" fill="#8C5A32" />
      <path d="M28 58 h30 M26 64 h34 M30 70 h26" stroke="#6E4422" strokeWidth="2" />
      <circle cx="70" cy="56" r="11" fill="#A06A3E" />
      <path d="M76 48 Q86 24 96 18 M72 47 Q76 24 84 12" stroke="#5E3F22" strokeWidth="1.6" fill="none" strokeLinecap="round" />
      <Eye x={74} y={54} r={2.6} />
      <Blush x={70} y={62} />
    </>
  ),
  kiwi: () => (
    <>
      <Shadow />
      <ellipse cx="44" cy="58" rx="30" ry="24" fill="#9A6A42" />
      <path d="M20 52 q8 -6 14 0 M30 64 q8 -6 14 0 M46 50 q8 -6 14 0" fill="none" stroke="#83563A" strokeWidth="2" strokeLinecap="round" />
      <circle cx="66" cy="42" r="14" fill="#9A6A42" />
      <path d="M78 44 Q88 50 94 62" fill="none" stroke="#E9C27A" strokeWidth="4" strokeLinecap="round" />
      <Eye x={69} y={39} r={2.6} />
      <Blush x={62} y={47} />
      <path d="M36 80 v8 M50 80 v8" stroke="#E9C27A" strokeWidth="3.5" strokeLinecap="round" />
    </>
  ),
  hoiho: () => (
    <>
      <Shadow rx={22} />
      <path d="M40 88 h8 M54 88 h8" stroke="#F2B8A0" strokeWidth="4" strokeLinecap="round" />
      <ellipse cx="50" cy="58" rx="22" ry="30" fill="#6E7F8C" />
      <ellipse cx="54" cy="64" rx="14" ry="22" fill="#FBF7EE" />
      <path d="M30 52 Q20 66 26 74 Q32 66 34 56 Z" fill="#5A6B78" />
      <circle cx="54" cy="34" r="15" fill="#C9B26A" />
      <path d="M40 30 Q54 20 68 30" stroke="#F7D73A" strokeWidth="5" fill="none" strokeLinecap="round" />
      <path d="M66 34 L80 38 L66 42 Z" fill="#D98A6A" />
      <circle cx="60" cy="31" r="3.4" fill="#F7D73A" />
      <circle cx="60" cy="31" r="1.9" fill={INK} />
      <Blush x={56} y={42} />
    </>
  ),
  whio: () => (
    <>
      <Shadow rx={30} />
      <path d="M22 60 L8 56 L12 66 Z" fill="#4E6272" />
      <ellipse cx="46" cy="64" rx="28" ry="18" fill="#6B8296" />
      <path d="M34 66 l3 3 M42 70 l3 3 M50 66 l3 3 M40 60 l3 3" stroke="#A0522D" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M26 60 q16 -12 32 2 q-15 10 -32 -2 z" fill="#4E6272" />
      <circle cx="64" cy="40" r="14" fill="#6B8296" />
      <path d="M76 40 Q86 40 90 44 Q86 48 76 46 Z" fill="#F0D9D2" />
      <path d="M88 42 l3 2 -3 2" fill="#3B3B3B" />
      <circle cx="68" cy="38" r="3.2" fill="#F7D73A" />
      <circle cx="68" cy="38" r="1.7" fill={INK} />
      <Blush x={62} y={46} />
      <path d="M40 80 v9 M52 80 v9" stroke="#5A5A5A" strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  whakahao: () => (
    <>
      <Shadow rx={36} />
      <path d="M16 80 Q8 88 2 80 Q10 76 16 74 Z" fill="#4A3A2C" />
      <path d="M18 82 Q26 46 56 42 Q74 42 76 58 Q74 80 52 86 Q30 92 18 82 Z" fill="#5E4A38" />
      <path d="M44 84 q4 -12 14 -12 q-2 10 -14 12 z" fill="#4A3A2C" />
      <path d="M50 44 Q62 34 72 44" fill="#4A3A2C" />
      <circle cx="68" cy="34" r="16" fill="#5E4A38" />
      <ellipse cx="81" cy="38" rx="8" ry="6" fill="#7A6450" />
      <circle cx="88" cy="36" r="2" fill={INK} />
      <path d="M80 41 l8 2 M80 43 l7 4" stroke="#3B2A1C" strokeWidth="1" />
      <Eye x={72} y={29} />
      <Blush x={68} y={40} />
    </>
  ),
  tupoupou: () => (
    <>
      <path d="M2 80 Q14 74 26 80 T50 80 T74 80 T98 80 V96 H2 Z" fill="#7FD3E0" />
      <path d="M14 58 L2 48 L4 64 Z M14 58 L4 70" fill="#2F2F35" />
      <path d="M12 58 Q30 34 62 38 Q84 40 92 52 Q84 64 58 66 Q30 68 12 58 Z" fill="#9AA3AB" />
      <path d="M26 60 Q48 70 82 56 Q66 66 44 66 Q32 66 26 60 Z" fill="#F4F4F2" />
      <path d="M42 38 Q46 22 58 30 Q60 36 56 38 Z" fill="#2F2F35" />
      <path d="M86 48 Q92 50 94 54 Q88 56 84 54" fill="#2F2F35" />
      <path d="M56 54 Q60 62 52 66 Q50 60 52 56 Z" fill="#2F2F35" />
      <Eye x={78} y={48} r={2.4} />
      <Blush x={76} y={55} />
    </>
  ),
  tuatara: () => (
    <>
      <Shadow rx={34} />
      <path d="M22 70 Q4 74 2 64 Q12 68 20 64 Z" fill="#6F7F52" />
      <path d="M30 74 l-6 14 M44 76 l-2 14 M58 76 l4 14 M68 72 l8 12" stroke="#5E6B44" strokeWidth="4" strokeLinecap="round" />
      <ellipse cx="46" cy="66" rx="28" ry="13" fill="#7E8E5C" />
      <path d="M22 58 l4 -6 4 6 4 -6 4 6 4 -6 4 6 4 -6 4 6 4 -6 4 6" fill="#EDE3C4" stroke="#D9CBA0" strokeWidth="1" />
      <path d="M30 70 h4 M40 72 h4 M50 70 h4 M36 64 h3 M48 64 h3" stroke="#A6B07E" strokeWidth="2.4" strokeLinecap="round" />
      <ellipse cx="78" cy="58" rx="16" ry="11" fill="#7E8E5C" />
      <path d="M86 64 Q92 62 94 58" stroke="#5E6B44" strokeWidth="1.6" fill="none" />
      <Eye x={82} y={54} r={3.2} />
      <Blush x={76} y={63} />
    </>
  ),
  riroriro: () => (
    <Bird
      body="#9A9C94"
      belly="#EDEBE2"
      head="#8E918A"
      wing="#7E817A"
      beak={<path d="M78 37 L87 40 L78 42 Z" fill="#3B3B3B" />}
      eye={
        <>
          <circle cx="68" cy="35" r="3.6" fill="#B23A2E" />
          <circle cx="68" cy="35" r="2" fill={INK} />
          <circle cx="68.8" cy="34.2" r="0.7" fill="#fff" />
        </>
      }
      front={<path d="M12 64 l-4 3 M14 67 l-4 4" stroke="#FBF7EE" strokeWidth="2" strokeLinecap="round" />}
    />
  ),
  tauhou: () => (
    <Bird
      body="#8FA35A"
      belly="#E9D9B8"
      head="#9AAE62"
      wing="#6E8244"
      beak={<path d="M78 37 L87 40 L78 42 Z" fill="#3B3B3B" />}
      front={<circle cx="68" cy="35" r="5.4" fill="none" stroke="#fff" strokeWidth="2.4" />}
    />
  ),
  torea: () => (
    <>
      <Shadow />
      <path d="M40 78 v11 M54 78 v11" stroke="#F0A6A0" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M24 60 L8 66 L12 54 Z" fill="#232323" />
      <ellipse cx="46" cy="60" rx="26" ry="19" fill="#232323" />
      <path d="M30 66 Q46 82 66 66 Q60 78 46 79 Q34 78 30 66 Z" fill="#FBF7EE" />
      <circle cx="62" cy="38" r="15" fill="#232323" />
      <path d="M74 36 L98 42 L74 44 Z" fill="#E86A2C" />
      <circle cx="67" cy="35" r="3.6" fill="#E86A2C" />
      <circle cx="67" cy="35" r="2" fill="#B21F1F" />
      <circle cx="67.7" cy="34.3" r="0.7" fill="#fff" />
      <Blush x={60} y={45} />
    </>
  ),
  poaka: () => (
    <>
      <Shadow rx={20} />
      <path d="M44 60 L40 90 M52 60 L58 90" stroke="#F08FA6" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M28 46 L8 50 L14 42 Z" fill="#232323" />
      <ellipse cx="44" cy="46" rx="20" ry="13" fill="#FBF7EE" />
      <path d="M26 42 q14 -10 30 0 q-14 8 -30 0 z" fill="#232323" />
      <path d="M54 40 Q60 36 60 26" stroke="#232323" strokeWidth="9" strokeLinecap="round" fill="none" />
      <circle cx="62" cy="24" r="11" fill="#FBF7EE" />
      <path d="M60 14 Q72 12 72 22" fill="#232323" />
      <path d="M71 24 L94 26" stroke="#232323" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="66" cy="22" r="2.6" fill="#C0392B" />
      <circle cx="66" cy="22" r="1.4" fill={INK} />
      <Blush x={61} y={30} />
    </>
  ),
  kawau: () => (
    <>
      <Shadow rx={30} />
      <rect x="40" y="78" width="16" height="14" rx="3" fill="#A98A64" />
      <path d="M44 70 v8 M52 70 v8" stroke="#2A2A2A" strokeWidth="3" strokeLinecap="round" />
      <path d="M38 50 Q4 30 6 58 Q22 52 38 60 Z" fill="#2B3236" />
      <path d="M58 50 Q92 30 92 58 Q76 52 58 60 Z" fill="#2B3236" />
      <ellipse cx="48" cy="58" rx="12" ry="16" fill="#353D42" />
      <ellipse cx="50" cy="62" rx="7" ry="10" fill="#FBF7EE" />
      <circle cx="50" cy="34" r="11" fill="#353D42" />
      <path d="M58 34 L74 36 Q76 38 72 39 L58 38 Z" fill="#D9B25A" />
      <Eye x={53} y={32} r={2.4} />
      <Blush x={48} y={40} />
    </>
  ),
  tarapunga: () => (
    <Bird
      body="#FBF7EE"
      head="#FFFFFF"
      wing="#B8C2C8"
      legs="#D7262E"
      tail={<path d="M24 62 L6 70 L10 58 Z" fill="#232323" />}
      beak={<path d="M77 37 L91 40 L77 44 Z" fill="#D7262E" />}
      front={<path d="M28 58 q6 2 10 6" stroke="#232323" strokeWidth="2.4" fill="none" strokeLinecap="round" />}
    />
  ),
  titipounamu: () => (
    <>
      <Shadow rx={18} />
      <rect x="10" y="10" width="20" height="84" rx="6" fill="#8A6B4A" />
      <path d="M14 30 q6 4 12 0 M14 60 q6 4 12 0" stroke="#7FB069" strokeWidth="3" fill="none" />
      <path d="M40 70 L34 78" stroke="#6B4B2E" strokeWidth="2.4" strokeLinecap="round" />
      <ellipse cx="48" cy="56" rx="16" ry="14" fill="#9CC45A" />
      <ellipse cx="52" cy="62" rx="9" ry="8" fill="#F1EAD0" />
      <path d="M36 60 L30 66 L38 64 Z" fill="#7FA34A" />
      <circle cx="58" cy="40" r="12" fill="#A8CC66" />
      <path d="M69 40 L84 37 L69 43 Z" fill="#3B3B3B" />
      <path d="M52 37 Q60 34 68 38" stroke="#F1EAD0" strokeWidth="2" fill="none" strokeLinecap="round" />
      <Eye x={61} y={40} r={2.4} />
      <Blush x={57} y={47} />
    </>
  ),
  kakariki: () => (
    <Bird
      body="#5DB04A"
      head="#62B850"
      wing="#3E8F3A"
      belly="#8ED081"
      tail={<path d="M24 64 L2 80 L8 64 Z" fill="#3E8F3A" />}
      beak={<path d="M76 36 Q88 38 84 48 Q80 42 76 43 Z" fill="#8FA2B8" />}
      front={<path d="M52 24 Q62 18 74 26 Q64 26 56 30 Z" fill="#D9342B" />}
      eye={
        <>
          <circle cx="68" cy="36" r="3.4" fill="#D9342B" />
          <circle cx="68" cy="36" r="2" fill={INK} />
          <circle cx="68.7" cy="35.3" r="0.7" fill="#fff" />
        </>
      }
    />
  ),
  tuturiwhatu: () => (
    <>
      <Shadow />
      <path d="M2 86 Q20 80 50 84 T98 84 V96 H2 Z" fill="#F7E3A6" />
      <path d="M42 76 v10 M54 76 v10" stroke="#6B6B6B" strokeWidth="3" strokeLinecap="round" />
      <path d="M24 58 L10 62 L14 52 Z" fill="#9C8466" />
      <ellipse cx="48" cy="60" rx="24" ry="18" fill="#B49B7A" />
      <path d="M32 66 Q48 80 68 64 Q62 78 48 78 Q36 76 32 66 Z" fill="#E8A57A" />
      <circle cx="62" cy="38" r="14" fill="#B49B7A" />
      <path d="M58 46 Q66 52 74 44" fill="#FBF7EE" />
      <path d="M75 37 L88 40 L75 42 Z" fill="#232323" />
      <path d="M58 34 L76 36" stroke="#5A4632" strokeWidth="2" strokeLinecap="round" opacity="0.6" />
      <Eye x={66} y={36} r={2.8} />
      <Blush x={60} y={45} />
    </>
  ),
  karearea: () => (
    <>
      <Shadow />
      <path d="M40 80 v9 M53 80 v9" stroke="#E8C23A" strokeWidth="3.4" strokeLinecap="round" />
      <path d="M26 62 L8 76 L14 60 Z" fill="#4A3A30" />
      <ellipse cx="46" cy="62" rx="25" ry="21" fill="#5A4636" />
      <ellipse cx="54" cy="68" rx="15" ry="13" fill="#E9D5B4" />
      <path d="M46 62 l4 3 M54 66 l4 3 M48 72 l4 3 M58 72 l3 3" stroke="#7A5C44" strokeWidth="2" strokeLinecap="round" />
      <path d="M28 58 q14 -12 28 2 q-13 10 -28 -2 z" fill="#3E302A" />
      <circle cx="63" cy="38" r="16" fill="#4A3A30" />
      <path d="M58 44 Q66 54 76 44 Q70 48 64 46 Z" fill="#E9D5B4" />
      <path d="M76 34 Q88 34 86 46 L80 42 L76 44 Z" fill="#3B3B3B" />
      <path d="M76 34 L80 36 L76 40 Z" fill="#E8C23A" />
      <circle cx="68" cy="35" r="4.2" fill="#E8C23A" />
      <Eye x={68} y={35} r={2.8} />
      <Blush x={62} y={46} />
    </>
  ),
  mokokakariki: () => (
    <>
      <Shadow rx={34} />
      <path d="M2 82 Q30 74 60 80 T98 76" stroke="#8A6B4A" strokeWidth="8" fill="none" strokeLinecap="round" />
      <path d="M22 66 Q6 60 8 72 Q12 82 24 74" stroke="#5DBE4E" strokeWidth="6" fill="none" strokeLinecap="round" />
      <path d="M30 70 l-6 10 M44 72 l-2 8 M58 72 l4 8 M68 68 l8 8" stroke="#4FA844" strokeWidth="4" strokeLinecap="round" />
      <ellipse cx="46" cy="64" rx="26" ry="11" fill="#5DBE4E" />
      <path d="M30 62 h4 M42 60 h4 M54 62 h4" stroke="#FBF7EE" strokeWidth="2.4" strokeLinecap="round" opacity="0.8" />
      <ellipse cx="76" cy="56" rx="15" ry="10" fill="#62C653" />
      <path d="M86 60 Q90 60 92 56" stroke="#3E8F3A" strokeWidth="1.6" fill="none" />
      <Eye x={80} y={52} r={3.4} />
      <Blush x={74} y={61} />
    </>
  ),
  takahe: () => (
    <>
      <Shadow rx={30} />
      <path d="M40 78 l-4 12 M56 78 l4 12" stroke="#E2683C" strokeWidth="4" strokeLinecap="round" />
      <path d="M22 60 L10 54 L14 66 Z" fill="#FBF7EE" />
      <ellipse cx="46" cy="60" rx="28" ry="22" fill="#2E5FA8" />
      <path d="M26 56 q16 -14 32 2 q-15 12 -32 -2 z" fill="#3E8F5A" />
      <path d="M30 52 q8 -6 18 -4" stroke="#6CC08A" strokeWidth="2" fill="none" strokeLinecap="round" />
      <circle cx="64" cy="36" r="16" fill="#2D4E9A" />
      <path d="M70 22 Q84 22 84 34 L94 42 Q86 48 76 44 Z" fill="#D7262E" />
      <Eye x={68} y={34} />
      <Blush x={61} y={44} />
    </>
  ),
  tieke: () => (
    <Bird
      body="#1F1F22"
      head="#232326"
      wing="#1A1A1C"
      beak={<path d="M77 36 L92 40 L77 44 Z" fill="#2A2A2A" />}
      front={
        <>
          <path d="M28 52 q14 -10 30 0 q-6 12 -30 6 z" fill="#A0522D" />
          <ellipse cx="76" cy="48" rx="3" ry="4.4" fill="#F08A24" />
        </>
      }
    />
  ),
  hihi: () => (
    <Bird
      body="#6B5E3A"
      belly="#C9BC8E"
      head="#1E1E1E"
      wing="#5A4E30"
      beak={<path d="M78 37 L89 40 L78 43 Z" fill="#2A2A2A" />}
      front={
        <>
          <path d="M42 50 Q50 46 58 52 Q52 56 42 54 Z" fill="#F2C230" />
          <path d="M70 26 l6 -6 M73 29 l7 -4" stroke="#FBF7EE" strokeWidth="2.2" strokeLinecap="round" />
        </>
      }
    />
  ),
  kokako: () => (
    <Bird
      body="#5E7385"
      head="#677D90"
      wing="#4E6272"
      tail={<path d="M24 62 L2 72 L8 56 Z" fill="#4E6272" />}
      beak={<path d="M76 35 Q90 38 78 45 Z" fill="#232323" />}
      front={
        <>
          <path d="M60 32 L80 34" stroke="#232323" strokeWidth="3" strokeLinecap="round" />
          <circle cx="72" cy="50" r="4.4" fill="#3B6FD0" />
        </>
      }
    />
  ),
  toroa: () => (
    <>
      <path d="M2 82 Q14 76 26 82 T50 82 T74 82 T98 82 V96 H2 Z" fill="#7FD3E0" />
      <path d="M44 56 Q20 40 2 46 Q18 56 40 64 Z" fill="#3A3A3E" />
      <path d="M56 56 Q80 40 98 46 Q82 56 60 64 Z" fill="#3A3A3E" />
      <ellipse cx="50" cy="64" rx="18" ry="12" fill="#FBF7EE" />
      <path d="M38 70 L32 76 L42 74 Z" fill="#D9D3C2" />
      <circle cx="62" cy="52" r="11" fill="#FFFFFF" />
      <path d="M71 50 L88 54 Q90 57 86 58 L71 56 Z" fill="#F2B8A0" />
      <path d="M63 47 q3 -1 6 1" stroke="#7A7A7A" strokeWidth="1.4" fill="none" />
      <Eye x={66} y={50} r={2.4} />
      <Blush x={61} y={57} />
    </>
  ),
  paraoa: () => (
    <>
      <path d="M2 80 Q14 74 26 80 T50 80 T74 80 T98 80 V96 H2 Z" fill="#7FD3E0" />
      <path d="M14 56 L2 44 L6 62 Z M14 56 L4 70" fill="#4A4F5C" />
      <path d="M12 58 Q20 40 50 38 L86 38 Q96 40 96 52 Q96 64 84 66 L40 68 Q20 68 12 58 Z" fill="#5E6474" />
      <path d="M86 66 L56 64" stroke="#3F4450" strokeWidth="2" strokeLinecap="round" />
      <path d="M50 66 Q56 72 50 76 Q46 72 48 66 Z" fill="#4A4F5C" />
      <path d="M90 34 q2 -8 -2 -12 M90 34 q4 -6 8 -6" stroke="#BFE9F0" strokeWidth="2.4" fill="none" strokeLinecap="round" />
      <path d="M40 46 q6 -2 12 0 M56 46 q6 -2 12 0" stroke="#717889" strokeWidth="1.6" fill="none" />
      <Eye x={78} y={54} r={2.4} />
      <Blush x={80} y={60} />
    </>
  ),
  kakahi: () => (
    <>
      <path d="M2 80 Q14 74 26 80 T50 80 T74 80 T98 80 V96 H2 Z" fill="#7FD3E0" />
      <path d="M14 58 L2 46 L4 64 Z M14 58 L4 70" fill="#1F1F24" />
      <path d="M12 58 Q30 36 62 38 Q86 40 94 54 Q86 66 58 68 Q30 70 12 58 Z" fill="#1F1F24" />
      <path d="M30 62 Q52 72 86 58 Q70 68 48 68 Q36 68 30 62 Z" fill="#F4F4F2" />
      <path d="M44 38 Q46 14 56 10 Q58 26 58 38 Z" fill="#1F1F24" />
      <ellipse cx="80" cy="47" rx="6" ry="3" fill="#F4F4F2" />
      <path d="M38 44 q8 -3 14 2" stroke="#9AA3AB" strokeWidth="2.4" fill="none" strokeLinecap="round" />
      <Eye x={82} y={52} r={2.2} />
      <Blush x={80} y={58} />
    </>
  ),
  tohora: () => (
    <>
      <path d="M2 80 Q14 74 26 80 T50 80 T74 80 T98 80 V96 H2 Z" fill="#7FD3E0" />
      <path d="M14 58 L2 44 L6 62 Z M14 58 L4 70" fill="#2F3238" />
      <path d="M12 60 Q24 38 54 38 Q82 38 94 54 Q86 68 56 68 Q28 70 12 60 Z" fill="#3A3D44" />
      <path d="M70 40 Q86 42 94 54" stroke="#2A2C31" strokeWidth="3" fill="none" strokeLinecap="round" />
      <circle cx="80" cy="40" r="2.4" fill="#E9E2CF" />
      <circle cx="86" cy="44" r="2" fill="#E9E2CF" />
      <circle cx="90" cy="49" r="1.6" fill="#E9E2CF" />
      <path d="M50 66 Q58 74 50 78 Q46 72 46 66 Z" fill="#2F3238" />
      <path d="M68 34 q-4 -8 -10 -10 M68 34 q4 -8 10 -10" stroke="#BFE9F0" strokeWidth="2.4" fill="none" strokeLinecap="round" />
      <Eye x={78} y={56} r={2.2} />
      <Blush x={76} y={62} />
    </>
  ),
  pupurangi: () => (
    <>
      <Shadow rx={34} />
      <path d="M14 84 Q20 72 40 72 L84 72 Q96 74 94 84 Z" fill="#C9A57A" />
      <path d="M78 72 Q80 58 84 50 M86 72 Q90 60 94 54" stroke="#C9A57A" strokeWidth="3.4" fill="none" strokeLinecap="round" />
      <circle cx="84" cy="49" r="3" fill={INK} />
      <circle cx="94" cy="53" r="3" fill={INK} />
      <circle cx="44" cy="54" r="26" fill="#6B3A22" />
      <circle cx="44" cy="54" r="26" fill="none" stroke="#E0A040" strokeWidth="3" strokeDasharray="10 6" />
      <path d="M44 54 m-16 0 a16 16 0 1 1 16 16 a10 10 0 1 1 -8 -16 a5 5 0 1 1 6 6" stroke="#E0A040" strokeWidth="3" fill="none" strokeLinecap="round" />
      <Blush x={86} y={64} />
    </>
  ),
};

export function AnimalArt({ id, size = 72, locked = false }: { id: string; size?: number; locked?: boolean }) {
  const draw = ART[id];
  return (
    <svg
      className={locked ? 'animal-art locked' : 'animal-art'}
      width={size}
      height={size}
      viewBox="0 0 100 100"
      aria-hidden="true"
    >
      {draw ? draw() : <circle cx="50" cy="50" r="30" fill="#ccc" />}
    </svg>
  );
}
