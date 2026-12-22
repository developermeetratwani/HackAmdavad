import React from 'react';

interface GujaratiPatternProps {
  className?: string;
}

/**
 * Traditional Gujarati stepwell & toran-inspired geometric divider.
 * Uses CSS variables so diamonds blend seamlessly on light and dark surfaces.
 */
export const GujaratiPattern: React.FC<GujaratiPatternProps> = ({
  className = 'w-full h-10',
}) => {
  return (
    <svg
      viewBox="0 0 1200 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path
        d="M0 20 H1200"
        stroke="var(--border-gold)"
        strokeWidth="1"
        strokeOpacity="0.45"
      />
      {Array.from({ length: 24 }).map((_, idx) => {
        const cx = idx * 50 + 25;
        return (
          <g key={idx}>
            <polygon
              points={`${cx},6 ${cx + 12},20 ${cx},34 ${cx - 12},20`}
              fill="var(--surface-page)"
              stroke="var(--border-gold)"
              strokeWidth="1.2"
            />
            <circle cx={cx} cy="20" r="3.5" fill="#F97316" />
          </g>
        );
      })}
    </svg>
  );
};
