import React from 'react';

interface LegacyMonogramProps {
  className?: string;
}

/**
 * Original, IP-free geometric architectural monogram for Legacy Limited.
 * Two interlocking sterling bevelled 'L' bars inside an octagonal hallmark frame.
 */
export const LegacyMonogram: React.FC<LegacyMonogramProps> = ({ className = 'w-6 h-6' }) => {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="legacy-sterling-grad" x1="4" y1="4" x2="44" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="35%" stopColor="#B8C1D1" />
          <stop offset="65%" stopColor="#F5F7FA" />
          <stop offset="100%" stopColor="#7A8291" />
        </linearGradient>
      </defs>
      {/* Chamfered octagonal hallmark border */}
      <path
        d="M14 4H34L44 14V34L34 44H14L4 34V14L14 4Z"
        stroke="url(#legacy-sterling-grad)"
        strokeWidth="1.6"
        strokeOpacity="0.85"
      />
      {/* Interlocking geometric LL */}
      <path
        d="M15 13V31H27"
        stroke="url(#legacy-sterling-grad)"
        strokeWidth="2.6"
        strokeLinecap="square"
      />
      <path
        d="M22 17V35H34"
        stroke="url(#legacy-sterling-grad)"
        strokeWidth="2.6"
        strokeLinecap="square"
        strokeOpacity="0.82"
      />
    </svg>
  );
};
