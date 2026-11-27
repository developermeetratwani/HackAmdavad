import React from 'react';
import Image from 'next/image';

interface AmdavadLogoProps {
  className?: string;
  width?: number;
  height?: number;
  priority?: boolean;
}

/**
 * React wrapper for the official Hacks Amdavad logo.
 */
export const AmdavadLogo: React.FC<AmdavadLogoProps> = ({
  className = 'h-12 w-auto object-contain',
  width = 220,
  height = 76,
  priority = false,
}) => {
  return (
    <Image
      src="/amdavad-logo.png"
      alt="Hacks Amdavad 2027 Logo"
      width={width}
      height={height}
      className={className}
      priority={priority}
      loading="eager"
    />
  );
};
