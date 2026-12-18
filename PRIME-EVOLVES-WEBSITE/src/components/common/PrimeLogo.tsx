import React from 'react';

interface PrimeLogoProps {
  className?: string;
  size?: number;
  glow?: boolean;
}

/**
 * Manually traced geometric hexagonal interlocking S-ribbon logo
 * matching the PRIME SCALPER reference: parallel angular strokes,
 * sharp miter corners, open negative spaces, and neon purple gradient.
 */
export const PrimeLogo: React.FC<PrimeLogoProps> = ({
  className = '',
  size = 100,
  glow = true,
}) => {
  const uid = React.useId().replace(/:/g, '');
  const gradMain = `primeHexMain-${uid}`;
  const gradAccent = `primeHexAccent-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      style={
        glow
          ? {
              filter:
                'drop-shadow(0 0 12px rgba(176, 82, 255, 0.78)) drop-shadow(0 0 32px rgba(124, 34, 255, 0.45))',
            }
          : undefined
      }
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradMain} x1="16" y1="8" x2="104" y2="112" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#E6B8FF" />
          <stop offset="42%" stopColor="#B44CFF" />
          <stop offset="100%" stopColor="#7218E8" />
        </linearGradient>
        <linearGradient id={gradAccent} x1="104" y1="16" x2="16" y2="104" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#D38BFF" />
          <stop offset="55%" stopColor="#9428FF" />
          <stop offset="100%" stopColor="#5B14C9" />
        </linearGradient>
      </defs>

      {/* Outer Upper-Left-to-Right Hexagonal Hook (open negative space inside) */}
      <path
        d="M20 55V33L60 10L100 33V48"
        stroke={`url(#${gradMain})`}
        strokeWidth="6.5"
        strokeLinecap="square"
        strokeLinejoin="miter"
      />
      {/* Parallel Inner Upper Chevron + Central Diagonal Upper Stroke */}
      <path
        d="M32 58V40L60 24L88 40V47"
        stroke={`url(#${gradAccent})`}
        strokeWidth="5.5"
        strokeLinecap="square"
        strokeLinejoin="miter"
      />

      {/* Outer Lower-Right-to-Left Hexagonal Hook (symmetrical mirror) */}
      <path
        d="M100 65V87L60 110L20 87V72"
        stroke={`url(#${gradMain})`}
        strokeWidth="6.5"
        strokeLinecap="square"
        strokeLinejoin="miter"
      />
      {/* Parallel Inner Lower Chevron */}
      <path
        d="M88 62V80L60 96L32 80V73"
        stroke={`url(#${gradAccent})`}
        strokeWidth="5.5"
        strokeLinecap="square"
        strokeLinejoin="miter"
      />

      {/* Interlocking Central Angular S-Channel (two parallel diagonal strokes with open gap) */}
      <path
        d="M32 45L60 61L88 45"
        stroke={`url(#${gradMain})`}
        strokeWidth="5.5"
        strokeLinecap="square"
        strokeLinejoin="miter"
      />
      <path
        d="M20 55L60 78L100 55"
        stroke={`url(#${gradMain})`}
        strokeWidth="6"
        strokeLinecap="square"
        strokeLinejoin="miter"
      />
      <path
        d="M32 73L60 57L88 73"
        stroke={`url(#${gradAccent})`}
        strokeWidth="5"
        strokeLinecap="square"
        strokeLinejoin="miter"
      />
    </svg>
  );
};
