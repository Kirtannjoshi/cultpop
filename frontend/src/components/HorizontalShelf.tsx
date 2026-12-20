'use client';

import { useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface HorizontalShelfProps {
  children: React.ReactNode;
  className?: string;
  scrollStep?: number;
}

/**
 * Horizontal scrolling row with hidden scrollbar (touch/keyboard friendly)
 * and hover-revealed left/right arrow buttons for desktop mouse users.
 */
export function HorizontalShelf({
  children,
  className = '',
  scrollStep = 420,
}: HorizontalShelfProps) {
  const scrollerRef = useRef<HTMLDivElement | null>(null);

  const scrollBy = (delta: number) => {
    scrollerRef.current?.scrollBy({ left: delta, behavior: 'smooth' });
  };

  return (
    <div className="group/shelf relative">
      <button
        type="button"
        onClick={() => scrollBy(-scrollStep)}
        aria-label="Scroll left"
        className="hidden md:flex absolute left-1 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-[var(--surface)]/90 backdrop-blur-md border border-[var(--border)] text-[var(--text-primary)] items-center justify-center opacity-0 group-hover/shelf:opacity-100 transition-opacity duration-150 hover:border-[var(--accent)] cursor-pointer shadow-md"
      >
        <ChevronLeft size={16} strokeWidth={1.5} />
      </button>

      <div
        ref={scrollerRef}
        className={`flex gap-4 overflow-x-auto scrollbar-hide snap-x snap-mandatory scroll-smooth pb-2 ${className}`}
      >
        {children}
      </div>

      <button
        type="button"
        onClick={() => scrollBy(scrollStep)}
        aria-label="Scroll right"
        className="hidden md:flex absolute right-1 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-[var(--surface)]/90 backdrop-blur-md border border-[var(--border)] text-[var(--text-primary)] items-center justify-center opacity-0 group-hover/shelf:opacity-100 transition-opacity duration-150 hover:border-[var(--accent)] cursor-pointer shadow-md"
      >
        <ChevronRight size={16} strokeWidth={1.5} />
      </button>
    </div>
  );
}

