'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion } from 'framer-motion';
import { Film, Disc, BookOpen, Gamepad2 } from 'lucide-react';
import { isCategoryEnabled } from '@/config/features';

export type CategoryId =
  | 'movies'
  | 'music'
  | 'books'
  | 'games'
  | 'cinema'
  | 'tv'
  | 'charts'
  | 'comics';

export interface CategoryTab {
  id: 'movies' | 'music' | 'books' | 'games';
  label: string;
  href: string;
  icon: React.ComponentType<{ size?: number; className?: string; style?: React.CSSProperties }>;
  color: string;
  badge?: string;
}

export const CATEGORY_TABS: CategoryTab[] = [
  { id: 'movies', label: 'Movies', href: '/movies', icon: Film, color: '#FF4B2B' },
  { id: 'music', label: 'Music', href: '/music', icon: Disc, color: '#1ED760' },
  { id: 'books', label: 'Books', href: '/books', icon: BookOpen, color: '#FB923C' },
  { id: 'games', label: 'Games', href: '/games', icon: Gamepad2, color: '#A855F7' },
];

interface CategoryTabsProps {
  activeTab?: CategoryId;
  onTabChange?: (id: CategoryId) => void;
  className?: string;
}

export function CategoryTabs({ activeTab: propActiveTab, onTabChange, className = '' }: CategoryTabsProps) {
  const pathname = usePathname();

  const activeTab = useMemo<CategoryId>(() => {
    const raw =
      propActiveTab ||
      (pathname?.startsWith('/music')
        ? 'music'
        : pathname?.startsWith('/books') || pathname?.startsWith('/book')
        ? 'books'
        : pathname?.startsWith('/games') || pathname?.startsWith('/game')
        ? 'games'
        : 'movies');

    if (raw === 'cinema' || raw === 'tv' || raw === 'charts') return 'movies';
    if (raw === 'comics') return 'books';
    return raw;
  }, [propActiveTab, pathname]);

  return (
    <div
      className={`w-full sticky top-14 z-20 bg-[#0B0A09]/80 backdrop-blur-xl border-b border-white/10 transition-all ${className}`}
    >
      <div className="relative max-w-7xl mx-auto">
        {/* Mobile Edge Fade Masks */}
        <div className="pointer-events-none absolute left-0 top-0 bottom-0 w-6 sm:w-10 z-10 bg-gradient-to-r from-[#0B0A09] to-transparent opacity-90" />
        <div className="pointer-events-none absolute right-0 top-0 bottom-0 w-6 sm:w-10 z-10 bg-gradient-to-l from-[#0B0A09] to-transparent opacity-90" />

        {/* Category Tabs Container — Only enabled categories */}
        <div className="flex items-center justify-center sm:justify-start gap-2 py-2.5 px-4 sm:px-6 md:px-8">
          {CATEGORY_TABS.filter((tab) => isCategoryEnabled(tab.id)).map((tab) => {
            const isActive = activeTab === tab.id;
            const Icon = tab.icon;

            const content = (
              <motion.div
                whileTap={{ scale: 0.92 }}
                transition={{ type: 'spring', stiffness: 500, damping: 20 }}
                className={`flex items-center gap-2 px-4 py-1.5 text-xs font-bold uppercase tracking-wider transition-all outline-none cursor-pointer whitespace-nowrap rounded-xl relative select-none ${
                  isActive
                    ? 'text-white'
                    : 'text-[#8C857A] hover:text-[#F2EDE4] hover:bg-white/5'
                }`}
              >
                {/* Active Sliding Background Pill via layoutId */}
                {isActive && (
                  <motion.div
                    layoutId="categoryActivePill"
                    className="absolute inset-0 rounded-xl bg-white/10 border border-white/20 shadow-md"
                    transition={{ type: 'spring', stiffness: 400, damping: 28 }}
                  />
                )}

                <Icon
                  size={14}
                  className={`relative z-10 transition-colors ${
                    isActive ? 'opacity-100' : 'opacity-70'
                  }`}
                  style={{ color: isActive ? tab.color : undefined }}
                />

                <span className="relative z-10">{tab.label}</span>

                {/* Active Dot Indicator */}
                {isActive && (
                  <motion.span
                    layoutId="categoryActiveDot"
                    className="relative z-10 w-1.5 h-1.5 rounded-full"
                    style={{ backgroundColor: tab.color, boxShadow: `0 0 8px ${tab.color}` }}
                    transition={{ type: 'spring', stiffness: 450, damping: 30 }}
                  />
                )}
              </motion.div>
            );

            if (onTabChange) {
              return (
                <button
                  key={tab.id}
                  onClick={() => onTabChange(tab.id)}
                  className="focus:outline-none"
                >
                  {content}
                </button>
              );
            }

            return (
              <Link key={tab.id} href={tab.href} className="focus:outline-none">
                {content}
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
