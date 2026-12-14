import React from 'react';

function starPolygonPoints(cx: number, cy: number, spikes: number, outerR: number, innerR: number): string {
  const pts: string[] = [];
  const step = Math.PI / spikes;
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = i * step - Math.PI / 2;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
  }
  return pts.join(' ');
}

const SEAL_18_POINTS = starPolygonPoints(70, 70, 18, 68, 56);
const STAMP_32_POINTS = starPolygonPoints(70, 70, 32, 68, 59);
const COVER_STAR_POINTS = starPolygonPoints(180, 250, 18, 84, 70);

export const BestSellerSeal: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 140 140"
    className={className}
    role="img"
    aria-label="الأكثر مبيعاً"
  >
    <polygon points={SEAL_18_POINTS} fill="#d55575" />
    <text
      x="70"
      y="58"
      textAnchor="middle"
      fill="#3a1e1e"
      fontFamily="'Aref Ruqaa', serif"
      fontWeight="700"
      fontSize="27"
    >
      الأكثر
    </text>
    <text
      x="70"
      y="90"
      textAnchor="middle"
      fill="#3a1e1e"
      fontFamily="'Aref Ruqaa', serif"
      fontWeight="700"
      fontSize="27"
    >
      مبيعاً
    </text>
    <path
      d="M44 106q26-8 52 0"
      fill="none"
      stroke="#3a1e1e"
      strokeWidth="3.4"
      strokeLinecap="round"
    />
  </svg>
);

export const ConfirmationStamp: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg viewBox="0 0 140 140" className={className} aria-hidden="true">
    <polygon points={STAMP_32_POINTS} fill="#d55575" />
    <path
      d="M46 72 L63 88 L95 54"
      fill="none"
      stroke="#fff8f3"
      strokeWidth="7.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const NavWave: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg viewBox="0 0 72 9" className={className} aria-hidden="true" fill="none">
    <path
      d="M2 5.5 C 9 1.5, 15 1.5, 22 5.5 S 35 9.5, 42 5.5 S 55 1.5, 62 5.5 S 68 8, 70 5.5"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
    />
  </svg>
);

export const BurstIcon: React.FC<{ className?: string; rotationDeg?: number }> = ({
  className = 'w-4 h-4',
  rotationDeg = 0,
}) => (
  <svg
    viewBox="0 0 24 24"
    className={className}
    aria-hidden="true"
    style={{
      transform: `rotate(${rotationDeg}deg)`,
      transition: 'transform 0.56s cubic-bezier(0.2, 0.86, 0.31, 1.09)',
    }}
  >
    <g stroke="currentColor" strokeWidth="3.2" strokeLinecap="round">
      <line x1="12" y1="2.5" x2="12" y2="21.5" />
      <line x1="2.5" y1="12" x2="21.5" y2="12" />
      <line x1="5.3" y1="5.3" x2="18.7" y2="18.7" />
      <line x1="18.7" y1="5.3" x2="5.3" y2="18.7" />
    </g>
  </svg>
);

export const GiftCoverSvg: React.FC<{ coverIndex: number; className?: string }> = ({
  coverIndex,
  className = 'w-full h-full',
}) => {
  if (coverIndex === 0) {
    // "لأجلك!" — 22 rays from (180, 250), pink disc, rounded bar shape
    const rays = Array.from({ length: 22 }, (_, i) => {
      const a1 = (i * 360) / 22;
      const a2 = a1 + 360 / 44;
      const r = 420;
      const x1 = 180 + Math.cos((a1 * Math.PI) / 180) * r;
      const y1 = 250 + Math.sin((a1 * Math.PI) / 180) * r;
      const x2 = 180 + Math.cos((a2 * Math.PI) / 180) * r;
      const y2 = 250 + Math.sin((a2 * Math.PI) / 180) * r;
      return `M180 250 L${x1.toFixed(1)} ${y1.toFixed(1)} L${x2.toFixed(1)} ${y2.toFixed(1)} Z`;
    });

    return (
      <svg viewBox="0 0 360 462" className={className} role="img" aria-label="غلاف بطاقة لأجلك">
        <rect width="360" height="462" fill="#f4b6c2" />
        {rays.map((d, i) => (
          <path key={i} d={d} fill="#ea9cb0" />
        ))}
        <text
          x="180"
          y="96"
          textAnchor="middle"
          fill="#3a1e1e"
          fontFamily="'Aref Ruqaa', serif"
          fontWeight="700"
          fontSize="74"
        >
          لأجلك!
        </text>
        <path
          d="M84 116 Q116 106 148 116 T212 116 T276 116"
          fill="none"
          stroke="#3a1e1e"
          strokeWidth="4.5"
          strokeLinecap="round"
        />
        <circle cx="180" cy="252" r="96" fill="#d55575" />
        <g transform="translate(180 252) rotate(-18)">
          <rect x="-64" y="-26" width="128" height="52" rx="18" fill="#fff5ec" stroke="#3a1e1e" strokeWidth="4" />
          <path d="M-12 -26 L4 0 L-8 26" fill="none" stroke="#d55575" strokeWidth="5" strokeLinecap="round" />
        </g>
        <text
          x="180"
          y="418"
          textAnchor="middle"
          fill="#3a1e1e"
          fontFamily="'Aref Ruqaa', serif"
          fontWeight="700"
          fontSize="24"
        >
          سناك صغير.. وحب كبير
        </text>
      </svg>
    );
  }

  if (coverIndex === 1) {
    // "عيد ميلاد سعيد" — lavender ground, 8 confetti dashes, candle on raspberry bar
    const confetti = [
      { x: 46, y: 54, r: -28, c: '#d55575' },
      { x: 306, y: 64, r: 22, c: '#f6d38a' },
      { x: 58, y: 215, r: 35, c: '#fff8f3' },
      { x: 312, y: 230, r: -40, c: '#d55575' },
      { x: 44, y: 344, r: -18, c: '#f6d38a' },
      { x: 300, y: 356, r: 26, c: '#fff8f3' },
      { x: 112, y: 184, r: 16, c: '#f6d38a' },
      { x: 256, y: 188, r: -22, c: '#d55575' },
    ];

    return (
      <svg viewBox="0 0 360 462" className={className} role="img" aria-label="غلاف بطاقة عيد ميلاد سعيد">
        <rect width="360" height="462" fill="#d9b8e8" />
        {confetti.map((item, idx) => (
          <rect
            key={idx}
            x={item.x}
            y={item.y}
            width="24"
            height="9"
            rx="4.5"
            fill={item.c}
            transform={`rotate(${item.r} ${item.x + 12} ${item.y + 4.5})`}
          />
        ))}
        <text
          x="180"
          y="92"
          textAnchor="middle"
          fill="#3a1e1e"
          fontFamily="'Aref Ruqaa', serif"
          fontWeight="700"
          fontSize="58"
        >
          عيد ميلاد
        </text>
        <text
          x="180"
          y="156"
          textAnchor="middle"
          fill="#3a1e1e"
          fontFamily="'Aref Ruqaa', serif"
          fontWeight="700"
          fontSize="62"
        >
          سعيد!
        </text>
        {/* Candle */}
        <path d="M180 198 C194 218, 192 236, 180 242 C168 236, 166 218, 180 198 Z" fill="#f6b93b" />
        <path d="M180 212 C186 222, 185 233, 180 237 C175 233, 174 222, 180 212 Z" fill="#fff8f3" />
        <rect x="169" y="242" width="22" height="58" rx="6" fill="#fff8f3" stroke="#3a1e1e" strokeWidth="3.5" />
        <path d="M169 258 L191 250 M169 276 L191 268" stroke="#d55575" strokeWidth="4" />
        {/* Raspberry bar */}
        <rect x="88" y="298" width="184" height="62" rx="20" fill="#d55575" stroke="#3a1e1e" strokeWidth="4" />
        <path d="M104 316 Q142 332 180 316 T256 316" fill="none" stroke="#fff8f3" strokeWidth="4" strokeLinecap="round" />
        <text
          x="180"
          y="418"
          textAnchor="middle"
          fill="#3a1e1e"
          fontFamily="'Aref Ruqaa', serif"
          fontWeight="700"
          fontSize="24"
        >
          اتمنّ أمنية.. وخدلك قطمة
        </text>
      </svg>
    );
  }

  // "شكراً لك!" — warm gold ground, 7 wavy stripes, dark 18-point star
  const waves = [52, 112, 172, 232, 292, 352, 412];
  return (
    <svg viewBox="0 0 360 462" className={className} role="img" aria-label="غلاف بطاقة شكراً لك">
      <rect width="360" height="462" fill="#f6d38a" />
      {waves.map((y, idx) => (
        <path
          key={idx}
          d={`M-20 ${y} Q 40 ${y - 16}, 100 ${y} T 220 ${y} T 380 ${y}`}
          fill="none"
          stroke="#e8b45c"
          strokeWidth="12"
          strokeLinecap="round"
        />
      ))}
      <text
        x="180"
        y="76"
        textAnchor="middle"
        fill="#3a1e1e"
        fontFamily="'Tajawal', sans-serif"
        fontWeight="800"
        fontSize="18"
      >
        قرمشة مليانة تقدير
      </text>
      <text
        x="180"
        y="128"
        textAnchor="middle"
        fill="#3a1e1e"
        fontFamily="'Aref Ruqaa', serif"
        fontWeight="700"
        fontSize="44"
      >
        مقرمشة ولذيذة
      </text>
      <polygon points={COVER_STAR_POINTS} fill="#3a1e1e" />
      <text
        x="180"
        y="244"
        textAnchor="middle"
        fill="#f6d38a"
        fontFamily="'Aref Ruqaa', serif"
        fontWeight="700"
        fontSize="44"
      >
        شكراً
      </text>
      <text
        x="180"
        y="290"
        textAnchor="middle"
        fill="#f6d38a"
        fontFamily="'Aref Ruqaa', serif"
        fontWeight="700"
        fontSize="44"
      >
        لك!
      </text>
      <text
        x="180"
        y="418"
        textAnchor="middle"
        fill="#3a1e1e"
        fontFamily="'Aref Ruqaa', serif"
        fontWeight="700"
        fontSize="24"
      >
        مخبوزة بكل امتنان
      </text>
    </svg>
  );
};
