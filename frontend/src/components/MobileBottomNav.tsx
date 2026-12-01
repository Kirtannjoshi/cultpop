'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { User, Compass, Coffee, Library } from 'lucide-react';
import { motion } from 'framer-motion';

export function MobileBottomNav() {
  const pathname = usePathname();

  // Hide on auth / login / signup / full-screen messages pages
  if (
    pathname === '/auth' ||
    pathname === '/login' ||
    pathname === '/signup' ||
    pathname.startsWith('/messages')
  ) {
    return null;
  }

  // Unified 4-tab navigation: Discover, Library, Tea, Profile
  const navItems = [
    {
      label: 'Discover',
      href: '/',
      icon: Compass,
      isActive:
        pathname === '/' ||
        pathname.startsWith('/explore') ||
        pathname.startsWith('/movie') ||
        pathname.startsWith('/movies') ||
        pathname.startsWith('/music') ||
        pathname.startsWith('/books') ||
        pathname.startsWith('/book') ||
        pathname.startsWith('/games') ||
        pathname.startsWith('/game'),
    },
    {
      label: 'Library',
      href: '/library',
      icon: Library,
      isActive: pathname.startsWith('/library') || pathname.startsWith('/watchlist'),
    },
    {
      label: 'Tea',
      href: '/tea',
      icon: Coffee,
      isActive:
        pathname.startsWith('/tea') ||
        pathname.startsWith('/feed') ||
        pathname.startsWith('/artifacts') ||
        pathname.startsWith('/lines'),
    },
    {
      label: 'Profile',
      href: '/profile',
      icon: User,
      isActive: pathname.startsWith('/profile') || pathname.startsWith('/settings'),
    },
  ];

  const gridColsClass =
    navItems.length === 3
      ? 'grid-cols-3'
      : navItems.length === 4
      ? 'grid-cols-4'
      : navItems.length === 5
      ? 'grid-cols-5'
      : 'grid-cols-6';

  return (
    <nav
      aria-label="Mobile Navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-50 bg-[var(--surface-deepest)]/95 backdrop-blur-md border-t border-[var(--border-subtle)] safe-area-pb"
    >
      <div className={`grid ${gridColsClass} h-14 items-center px-2 max-w-lg mx-auto`}>
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = item.isActive;

          return (
            <Link
              key={item.label}
              href={item.href}
              className="relative flex flex-col items-center justify-center h-11 rounded-[8px] select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
            >
              {active && (
                <motion.div
                  layoutId="mobileActiveDockPill"
                  layout="position"
                  className="absolute inset-x-1 inset-y-0.5 bg-[var(--surface-elevated)] border border-[var(--border-subtle)] rounded-[8px]"
                  transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                />
              )}

              <div className="relative z-10 flex flex-col items-center justify-center gap-0.5">
                <Icon
                  size={18}
                  strokeWidth={1.5}
                  className={`transition-colors duration-150 ${
                    active ? 'text-[var(--text-primary)]' : 'text-[var(--text-muted)]'
                  }`}
                />
                <span
                  className={`text-[11px] font-medium transition-colors duration-150 leading-tight ${
                    active ? 'text-[var(--text-primary)]' : 'text-[var(--text-muted)]'
                  }`}
                >
                  {item.label}
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
