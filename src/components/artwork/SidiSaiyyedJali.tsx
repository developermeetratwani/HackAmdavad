'use client';

import React from 'react';
import { motion } from 'motion/react';

interface SidiSaiyyedJaliProps {
  className?: string;
  strokeColor?: string;
  accentColor?: string;
  animate?: boolean;
}

/**
 * Custom animated SVG inspired by Ahmedabad's iconic Sidi Saiyyed Ni Jali
 * (the Tree of Life stone latticework arch).
 */
export const SidiSaiyyedJali: React.FC<SidiSaiyyedJaliProps> = ({
  className = 'w-64 h-44',
  strokeColor = '#D4A853',
  accentColor = '#F97316',
  animate = true,
}) => {
  return (
    <svg
      viewBox="0 0 360 220"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Sidi Saiyyed Ni Jali architectural latticework"
    >
      {/* Outer Sandstone Arch Frame */}
      <motion.path
        d="M20 205 V115 C20 50, 95 14, 180 14 C265 14, 340 50, 340 115 V205 Z"
        stroke={strokeColor}
        strokeWidth="3.5"
        fill="none"
        initial={animate ? { pathLength: 0, opacity: 0.4 } : undefined}
        animate={animate ? { pathLength: 1, opacity: 1 } : undefined}
        transition={{ duration: 1.6, ease: 'easeInOut' }}
      />
      <path
        d="M32 197 V118 C32 60, 100 26, 180 26 C260 26, 328 60, 328 118 V197 Z"
        stroke={strokeColor}
        strokeWidth="1.5"
        strokeDasharray="4 4"
        opacity="0.7"
      />

      {/* Lattice Grid Base */}
      <g stroke={strokeColor} strokeWidth="0.9" opacity="0.28">
        <path d="M55 197 V70 M95 197 V44 M135 197 V30 M180 197 V26 M225 197 V30 M265 197 V44 M305 197 V70" />
        <path d="M32 165 H328 M34 130 H326 M48 95 H312 M82 62 H278" />
      </g>

      {/* Central Tree of Life Trunk */}
      <motion.path
        d="M180 197 C180 165, 174 142, 180 118 C186 95, 178 74, 180 42"
        stroke={strokeColor}
        strokeWidth="3.5"
        strokeLinecap="round"
        initial={animate ? { pathLength: 0 } : undefined}
        animate={animate ? { pathLength: 1 } : undefined}
        transition={{ duration: 1.4, delay: 0.2, ease: 'easeOut' }}
      />

      {/* Left Swirling Branches */}
      <motion.path
        d="M179 162 C152 152, 128 168, 102 150 C80 135, 76 105, 98 92 C116 80, 134 98, 122 114"
        stroke={strokeColor}
        strokeWidth="2.5"
        strokeLinecap="round"
        initial={animate ? { pathLength: 0 } : undefined}
        animate={animate ? { pathLength: 1 } : undefined}
        transition={{ duration: 1.5, delay: 0.35 }}
      />
      <motion.path
        d="M178 130 C148 116, 138 82, 114 68 C94 56, 68 70, 62 96 C57 118, 72 142, 92 145"
        stroke={strokeColor}
        strokeWidth="2.2"
        strokeLinecap="round"
        initial={animate ? { pathLength: 0 } : undefined}
        animate={animate ? { pathLength: 1 } : undefined}
        transition={{ duration: 1.5, delay: 0.45 }}
      />
      <motion.path
        d="M179 96 C160 76, 146 54, 126 44 C112 37, 96 46, 98 62"
        stroke={strokeColor}
        strokeWidth="2"
        strokeLinecap="round"
        initial={animate ? { pathLength: 0 } : undefined}
        animate={animate ? { pathLength: 1 } : undefined}
        transition={{ duration: 1.3, delay: 0.55 }}
      />

      {/* Right Swirling Branches */}
      <motion.path
        d="M181 162 C208 152, 232 168, 258 150 C280 135, 284 105, 262 92 C244 80, 226 98, 238 114"
        stroke={strokeColor}
        strokeWidth="2.5"
        strokeLinecap="round"
        initial={animate ? { pathLength: 0 } : undefined}
        animate={animate ? { pathLength: 1 } : undefined}
        transition={{ duration: 1.5, delay: 0.35 }}
      />
      <motion.path
        d="M182 130 C212 116, 222 82, 246 68 C266 56, 292 70, 298 96 C303 118, 288 142, 268 145"
        stroke={strokeColor}
        strokeWidth="2.2"
        strokeLinecap="round"
        initial={animate ? { pathLength: 0 } : undefined}
        animate={animate ? { pathLength: 1 } : undefined}
        transition={{ duration: 1.5, delay: 0.45 }}
      />
      <motion.path
        d="M181 96 C200 76, 214 54, 234 44 C248 37, 264 46, 262 62"
        stroke={strokeColor}
        strokeWidth="2"
        strokeLinecap="round"
        initial={animate ? { pathLength: 0 } : undefined}
        animate={animate ? { pathLength: 1 } : undefined}
        transition={{ duration: 1.3, delay: 0.55 }}
      />

      {/* Stylized Heritage Leaves & Rosettes */}
      <g fill={accentColor} opacity="0.85">
        <circle cx="180" cy="36" r="4.5" />
        <circle cx="122" cy="114" r="3.5" />
        <circle cx="238" cy="114" r="3.5" />
        <circle cx="98" cy="62" r="3" />
        <circle cx="262" cy="62" r="3" />
        <circle cx="62" cy="130" r="3" />
        <circle cx="298" cy="130" r="3" />
        <circle cx="145" cy="178" r="3" />
        <circle cx="215" cy="178" r="3" />
      </g>

      {/* Base Stepwell Plinth */}
      <rect
        x="14"
        y="202"
        width="332"
        height="8"
        rx="2"
        fill={strokeColor}
        opacity="0.35"
      />
    </svg>
  );
};
