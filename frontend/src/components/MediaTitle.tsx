'use client';

import { useState } from 'react';
import Image from 'next/image';

interface MediaTitleProps {
  title: string;
  logoUrl?: string | null;
  size?: 'hero' | 'detail';
  className?: string;
}

/**
 * Shared title treatment used by BOTH the Home Hero and Media Detail page
 * so official TMDB title logos and stylized display-font fallbacks never drift apart.
 */
export function MediaTitle({ title, logoUrl, size = 'hero', className = '' }: MediaTitleProps) {
  const [logoFailed, setLogoFailed] = useState(false);

  const logoSizeClass =
    size === 'hero'
      ? 'h-14 sm:h-20 w-56 sm:w-80'
      : 'h-12 sm:h-16 md:h-20 w-48 sm:w-72 md:w-80';

  const headingClass =
    size === 'hero'
      ? 'text-3xl sm:text-5xl lg:text-[54px] font-medium tracking-[-0.025em] text-white font-display leading-[1.04] drop-shadow-md'
      : 'text-2xl sm:text-3xl md:text-5xl font-medium text-[var(--text-primary)] font-display leading-[1.08] tracking-[-0.02em]';

  if (logoUrl && !logoFailed) {
    return (
      <div className={`relative ${logoSizeClass} ${className}`}>
        <Image
          src={logoUrl}
          alt={title}
          fill
          sizes={size === 'hero' ? '(max-width: 640px) 224px, 320px' : '(max-width: 640px) 192px, 320px'}
          className="object-contain object-left drop-shadow-md"
          onError={() => setLogoFailed(true)}
        />
      </div>
    );
  }

  return <h1 className={`${headingClass} ${className}`}>{title}</h1>;
}

