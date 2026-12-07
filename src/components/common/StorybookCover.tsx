import clsx from 'clsx';

interface StorybookCoverProps {
  variant?: number;
  className?: string;
  badge?: string;
  locked?: boolean;
}

const PALETTES = [
  { bg: '#7A5548', hill1: '#5B3D33', hill2: '#9E7363', sun: '#F4A938', leaf: '#489B63' },
  { bg: '#489B63', hill1: '#2F7246', hill2: '#6FB987', sun: '#F4A938', leaf: '#FDFBF9' },
  { bg: '#3B93C6', hill1: '#286C96', hill2: '#64AED7', sun: '#F4A938', leaf: '#52B788' },
  { bg: '#5B3D33', hill1: '#3D2821', hill2: '#8D6659', sun: '#F4A261', leaf: '#489B63' },
  { bg: '#D98643', hill1: '#9B5623', hill2: '#F4A938', sun: '#FDFBF9', leaf: '#489B63' },
];

/**
 * Hand-drawn warm storybook SVG artwork echoing design.md's earthy terracotta,
 * sage, amber, and sky aesthetic without heavy 3D clutter.
 */
export function StorybookCover({
  variant = 0,
  className,
  badge,
  locked = false,
}: StorybookCoverProps) {
  const palette = PALETTES[Math.abs(variant) % PALETTES.length];

  return (
    <div
      className={clsx(
        'relative overflow-hidden select-none',
        locked && 'grayscale-[25%]',
        className
      )}
      style={{ backgroundColor: palette.bg }}
    >
      <svg
        viewBox="0 0 320 220"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="h-full w-full object-cover"
        preserveAspectRatio="xMidYMid slice"
      >
        {/* Warm glow sun/moon */}
        <circle cx="245" cy="54" r="34" fill={palette.sun} fillOpacity="0.9" />
        <circle cx="245" cy="54" r="48" fill={palette.sun} fillOpacity="0.18" />

        {/* Soft storybook stars & organic dots */}
        <circle cx="52" cy="42" r="3.5" fill="#FDFBF9" fillOpacity="0.6" />
        <circle cx="88" cy="28" r="2.2" fill="#FDFBF9" fillOpacity="0.5" />
        <circle cx="142" cy="48" r="2.8" fill="#FDFBF9" fillOpacity="0.45" />
        <path
          d="M178 30C180 35 182 37 187 39C182 41 180 43 178 48C176 43 174 41 169 39C174 37 176 35 178 30Z"
          fill="#FDFBF9"
          fillOpacity="0.7"
        />

        {/* Back rolling organic hill */}
        <path
          d="M-10 154C42 108 115 104 176 138C236 172 282 124 332 142V230H-10V154Z"
          fill={palette.hill2}
        />

        {/* Foreground hill */}
        <path
          d="M-10 176C58 148 130 162 204 184C254 198 295 170 332 178V230H-10V176Z"
          fill={palette.hill1}
        />

        {/* Organic botanical stem */}
        <path
          d="M66 196C64 166 74 134 94 108"
          stroke="#FDFBF9"
          strokeOpacity="0.7"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <ellipse
          cx="82"
          cy="144"
          rx="14"
          ry="7"
          transform="rotate(-28 82 144)"
          fill={palette.leaf}
          fillOpacity="0.88"
        />
        <ellipse
          cx="58"
          cy="158"
          rx="12"
          ry="6"
          transform="rotate(24 58 158)"
          fill={palette.leaf}
          fillOpacity="0.85"
        />
        <ellipse
          cx="98"
          cy="118"
          rx="13"
          ry="6.5"
          transform="rotate(-40 98 118)"
          fill="#FDFBF9"
          fillOpacity="0.78"
        />

        {/* Open storybook motif */}
        <path
          d="M190 164C206 154 224 154 236 164C248 154 266 154 282 164V192C266 184 248 184 236 194C224 184 206 184 190 192V164Z"
          fill="#FDFBF9"
          fillOpacity="0.92"
        />
        <path
          d="M236 164V194"
          stroke={palette.hill1}
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </svg>

      {badge && (
        <span className="absolute top-3 left-3 rounded-full bg-[#242120]/55 px-3 py-1 text-[11px] font-semibold text-[#FDFBF9] backdrop-blur-sm">
          {badge}
        </span>
      )}
    </div>
  );
}
