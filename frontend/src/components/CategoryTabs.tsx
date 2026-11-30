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
  { id: 'movies', label: 'Movies', href: '/', icon: Film, color: '#FF4B2B' },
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
      className={`w-full sticky top-14 z-20 bg-[var(--background)]/92 backdrop-blur-md border-b border-[var(--border-subtle)] transition-colors ${className}`}
    >
      <div className="relative max-w-7xl mx-auto">
        {/* Category Tabs Container — Only enabled categories */}
        <div className="flex items-center justify-center sm:justify-start gap-2 py-2.5 px-4 sm:px-6 lg:px-8 overflow-x-auto scrollbar-hide">
          {CATEGORY_TABS.filter((tab) => isCategoryEnabled(tab.id)).map((tab) => {
            const isActive = activeTab === tab.id;
            const Icon = tab.icon;

            const content = (
              <motion.div
                whileTap={{ scale: 0.96 }}
                transition={{ duration: 0.12, ease: [0.22, 1, 0.36, 1] }}
                className={`flex items-center gap-2 px-3.5 py-1.5 text-xs font-medium transition-colors outline-none cursor-pointer whitespace-nowrap rounded-[8px] relative select-none ${
                  isActive
                    ? 'text-[var(--text-primary)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface)]'
                }`}
              >
                {isActive && (
                  <motion.div
                    layoutId="categoryActivePill"
                    className="absolute inset-0 rounded-[8px] bg-[var(--surface-elevated)] border border-[var(--border-subtle)]"
                    transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                  />
                )}

                <Icon
                  size={15}
                  className={`relative z-10 transition-colors ${
                    isActive ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'
                  }`}
                />

                <span className="relative z-10">{tab.label}</span>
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
