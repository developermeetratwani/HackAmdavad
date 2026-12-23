import React from 'react';
import Image from 'next/image';

interface AmdavadLogoProps {
  className?: string;
  width?: number;
  height?: number;
  priority?: boolean;
}

/**
 * React wrapper for the official Amdavad Hacks logo.
 */
export const AmdavadLogo: React.FC<AmdavadLogoProps> = ({
  className = 'h-12 w-auto object-contain',
  width = 220,
  height = 76,
  priority = false,
}) => {
  return (
    <Image
      src="/amdavad-logo.webp"
      alt="Amdavad Hacks 2027 — Student Hybrid Hackathon Logo"
      width={width}
      height={height}
      className={className}
      priority={priority}
      loading={priority ? 'eager' : 'lazy'}
      decoding="async"
    />
  );
};
