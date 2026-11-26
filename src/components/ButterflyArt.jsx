/**
 * Drawn butterfly pictures, so the three butterfly gifts each look different:
 *   butterfly-clips    rounded "kawaii" butterflies as pastel pink and mint claw clips
 *   butterfly-lights   golden swallowtails glowing on a string of fairy lights at night
 *   butterfly-pendant  a purple morpho-style butterfly pendant on a gold chain
 * Drawn on a 200×200 canvas; the card crops it to 4:3 around the middle.
 */

// Left half of each wing type, drawn around the body at (0, 0). The right half is mirrored.
const WINGS = {
  round: {
    upper: 'M0,0 C-6,-32 -42,-44 -50,-22 C-56,-6 -34,8 0,4 Z',
    lower: 'M0,4 C-28,6 -44,24 -32,38 C-21,47 -6,31 0,10 Z',
  },
  swallow: {
    upper: 'M0,0 C-10,-26 -50,-46 -60,-36 C-63,-20 -42,2 0,4 Z',
    lower: 'M0,4 C-24,6 -36,18 -31,30 L-36,54 L-25,37 C-14,39 -4,26 0,10 Z',
  },
  morpho: {
    upper: 'M0,-2 C-14,-38 -58,-48 -62,-26 C-64,-10 -42,4 0,4 Z',
    lower: 'M0,4 C-30,4 -50,22 -40,41 C-30,54 -8,37 0,12 Z',
  },
};

function Butterfly({ type, upper, lower, stroke = 'none', strokeWidth = 0, body = '#3a2350', spots, veins, x, y, scale = 1, rotate = 0, filter }) {
  const w = WINGS[type];
  const half = (
    <>
      <path d={w.upper} fill={upper} stroke={stroke} strokeWidth={strokeWidth} strokeLinejoin="round" />
      <path d={w.lower} fill={lower} stroke={stroke} strokeWidth={strokeWidth} strokeLinejoin="round" />
      {veins && (
        <g stroke={veins} strokeWidth={0.9} fill="none" opacity={0.55} strokeLinecap="round">
          <path d="M-2,-1 C-16,-14 -34,-26 -52,-30" />
          <path d="M-2,1 C-18,-4 -36,-10 -56,-16" />
          <path d="M-2,6 C-14,12 -26,22 -34,34" />
        </g>
      )}
      {spots && spots.map(([cx, cy, r], i) => <circle key={i} cx={cx} cy={cy} r={r} fill="#fff" opacity={0.9} />)}
    </>
  );
  return (
    <g transform={`translate(${x} ${y}) rotate(${rotate}) scale(${scale})`} filter={filter}>
      <g>{half}</g>
      <g transform="scale(-1 1)">{half}</g>
      <ellipse cx="0" cy="6" rx="3.2" ry="20" fill={body} />
      <circle cx="0" cy="-14" r="4" fill={body} />
      <path d="M-1,-17 C-5,-28 -10,-33 -15,-35 M1,-17 C5,-28 10,-33 15,-35" stroke={body} strokeWidth="1.6" fill="none" strokeLinecap="round" />
      <circle cx="-15" cy="-35" r="2" fill={body} />
      <circle cx="15" cy="-35" r="2" fill={body} />
    </g>
  );
}

const Sparkle = ({ x, y, s = 1, fill = '#fff', o = 0.9 }) => (
  <path transform={`translate(${x} ${y}) scale(${s})`} d="M0,-7 C1,-2 2,-1 7,0 C2,1 1,2 0,7 C-1,2 -2,1 -7,0 C-2,-1 -1,-2 0,-7 Z" fill={fill} opacity={o} />
);

function Clips() {
  return (
    <>
      <defs>
        <linearGradient id="bfc-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffe4ef" />
          <stop offset="1" stopColor="#ffd0e4" />
        </linearGradient>
        <linearGradient id="bfc-pink" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffb3cf" />
          <stop offset="1" stopColor="#ff7fae" />
        </linearGradient>
        <linearGradient id="bfc-peach" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffd3b5" />
          <stop offset="1" stopColor="#ffab8a" />
        </linearGradient>
        <linearGradient id="bfc-mint" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#c6f5e4" />
          <stop offset="1" stopColor="#7fdcc0" />
        </linearGradient>
        <linearGradient id="bfc-lilac" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e3d6ff" />
          <stop offset="1" stopColor="#b9a2f5" />
        </linearGradient>
      </defs>
      <rect width="200" height="200" fill="url(#bfc-bg)" />
      <circle cx="40" cy="60" r="46" fill="#fff" opacity="0.35" />
      <circle cx="170" cy="150" r="40" fill="#ff9cc4" opacity="0.18" />
      {/* claw-clip teeth under each butterfly */}
      <g fill="#fff" opacity="0.85">
        {[-12, -6, 0, 6, 12].map((dx) => <rect key={`a${dx}`} x={70 + dx - 2} y={112} width="4" height="16" rx="2" transform="rotate(-14 70 112)" />)}
        {[-10, -5, 0, 5, 10].map((dx) => <rect key={`b${dx}`} x={138 + dx - 2} y={118} width="4" height="13" rx="2" transform="rotate(12 138 118)" />)}
      </g>
      <Butterfly type="round" x={70} y={92} rotate={-14} scale={0.95} upper="url(#bfc-pink)" lower="url(#bfc-peach)" stroke="#fff" strokeWidth={2.2} body="#c2457a" spots={[[-30, -16, 3.5], [-24, 24, 2.6]]} />
      <Butterfly type="round" x={138} y={102} rotate={12} scale={0.75} upper="url(#bfc-mint)" lower="url(#bfc-lilac)" stroke="#fff" strokeWidth={2.4} body="#3f8f78" spots={[[-30, -16, 3.5], [-24, 24, 2.6]]} />
      <Sparkle x={150} y={52} s={1.3} />
      <Sparkle x={34} y={138} s={0.9} />
      <Sparkle x={112} y={40} s={0.7} fill="#ff7fae" o={0.7} />
    </>
  );
}

function Lights() {
  const bulbs = [[18, 50], [46, 60], [74, 66], [102, 68], [130, 66], [158, 60], [186, 50]];
  return (
    <>
      <defs>
        <linearGradient id="bfl-bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1d1846" />
          <stop offset="1" stopColor="#3b2a6e" />
        </linearGradient>
        <radialGradient id="bfl-glow">
          <stop offset="0" stopColor="#ffe9a8" stopOpacity="0.95" />
          <stop offset="1" stopColor="#ffb547" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="bfl-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff1b8" />
          <stop offset="1" stopColor="#ffb547" />
        </linearGradient>
        <linearGradient id="bfl-amber" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffd27a" />
          <stop offset="1" stopColor="#ff8a4c" />
        </linearGradient>
        <filter id="bfl-blur" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="2.4" />
        </filter>
      </defs>
      <rect width="200" height="200" fill="url(#bfl-bg)" />
      {[[30, 120], [176, 140], [90, 160], [150, 36], [60, 30]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="1.2" fill="#fff" opacity="0.6" />)}
      <path d="M0,42 Q100,84 200,42" stroke="#8b7fc7" strokeWidth="1.4" fill="none" />
      {[[46, 60, 120], [102, 68, 140], [158, 60, 118]].map(([x, y, end], i) => (
        <line key={i} x1={x} y1={y} x2={x} y2={end} stroke="#8b7fc7" strokeWidth="0.9" />
      ))}
      {bulbs.map(([x, y], i) => (
        <g key={i}>
          <circle cx={x} cy={y + 4} r="12" fill="url(#bfl-glow)" />
          <circle cx={x} cy={y + 4} r="3.4" fill="#fff4c9" />
        </g>
      ))}
      {[[46, 126, 0.42, -8], [102, 146, 0.5, 6], [158, 124, 0.4, 10]].map(([x, y, s, r], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r={30 * s + 10} fill="url(#bfl-glow)" opacity="0.7" />
          <Butterfly type="swallow" x={x} y={y} scale={s} rotate={r} upper="url(#bfl-gold)" lower="url(#bfl-amber)" body="#7a4a12" filter={undefined} />
        </g>
      ))}
      <Butterfly type="swallow" x={102} y={146} scale={0.5} rotate={6} upper="#fff1b8" lower="#ffd27a" body="#7a4a12" filter="url(#bfl-blur)" />
    </>
  );
}

function Pendant() {
  return (
    <>
      <defs>
        <linearGradient id="bfp-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f1e8ff" />
          <stop offset="1" stopColor="#d9c6ff" />
        </linearGradient>
        <linearGradient id="bfp-up" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#c08bff" />
          <stop offset="0.55" stopColor="#7b3fe4" />
          <stop offset="1" stopColor="#4b1fa8" />
        </linearGradient>
        <linearGradient id="bfp-low" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#9d5cf5" />
          <stop offset="1" stopColor="#d36bff" />
        </linearGradient>
        <linearGradient id="bfp-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffe7a3" />
          <stop offset="1" stopColor="#d49a2a" />
        </linearGradient>
      </defs>
      <rect width="200" height="200" fill="url(#bfp-bg)" />
      <circle cx="100" cy="104" r="62" fill="#fff" opacity="0.45" />
      {/* chain */}
      <path d="M20,22 C50,46 78,62 100,66 C122,62 150,46 180,22" fill="none" stroke="url(#bfp-gold)" strokeWidth="2.2" strokeDasharray="3.2 2.2" strokeLinecap="round" />
      <ellipse cx="100" cy="70" rx="4" ry="5" fill="none" stroke="url(#bfp-gold)" strokeWidth="2.2" />
      <Butterfly
        type="morpho"
        x={100}
        y={112}
        scale={0.88}
        upper="url(#bfp-up)"
        lower="url(#bfp-low)"
        stroke="url(#bfp-gold)"
        strokeWidth={2.6}
        body="#c8902a"
        veins="#2a0f66"
        spots={[[-50, -24, 2.6], [-56, -14, 1.8], [-36, 30, 2.2], [-28, 36, 1.5]]}
      />
      <Sparkle x={150} y={150} s={1.2} fill="#fff" />
      <Sparkle x={48} y={152} s={0.8} fill="#b48aff" o={0.8} />
      <Sparkle x={156} y={86} s={0.7} fill="#fff" />
    </>
  );
}

const SCENES = { 'butterfly-clips': Clips, 'butterfly-lights': Lights, 'butterfly-pendant': Pendant };

export const hasButterflyArt = (art) => Boolean(art && SCENES[art]);

export default function ButterflyArt({ art, title }) {
  const Scene = SCENES[art];
  if (!Scene) return null;
  return (
    <svg className="art-svg" viewBox="0 0 200 200" preserveAspectRatio="xMidYMid slice" role="img" aria-label={title}>
      <Scene />
    </svg>
  );
}
