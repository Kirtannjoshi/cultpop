'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Compass } from 'lucide-react';
import { motion } from 'framer-motion';
import { LibraryNavIcon, TeaNavIcon, ProfileNavIcon } from '@/components/icons/NavIcons';

export function MobileBottomNav() {
  const pathname = usePathname();
  const [user, setUser] = useState<{ username?: string; avatar?: string } | null>(null);

  useEffect(() => {
    const syncUser = () => {
      try {
        const saved = localStorage.getItem('cultpop_user');
        setUser(saved ? JSON.parse(saved) : null);
      } catch {
        setUser(null);
      }
    };
    syncUser();
    window.addEventListener('storage', syncUser);
    return () => window.removeEventListener('storage', syncUser);
  }, []);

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
      icon: LibraryNavIcon,
      isActive: pathname.startsWith('/library') || pathname.startsWith('/watchlist'),
    },
    {
      label: 'Tea',
      href: '/tea',
      icon: TeaNavIcon,
      isActive:
        pathname.startsWith('/tea') ||
        pathname.startsWith('/feed') ||
        pathname.startsWith('/artifacts') ||
        pathname.startsWith('/lines'),
    },
    {
      label: 'Profile',
      href: '/profile',
      icon: ProfileNavIcon,
      isProfile: true,
      isActive: pathname.startsWith('/profile') || pathname.startsWith('/settings'),
    },
  ];

  return (
    <nav
      aria-label="Mobile Navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-50 bg-[var(--surface-deepest)]/95 backdrop-blur-md border-t border-[var(--border-subtle)] safe-area-pb"
    >
      <div className="grid grid-cols-4 h-14 items-center px-2 max-w-lg mx-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = item.isActive;
          const hasAvatar =
            item.isProfile &&
            user?.avatar &&
            (user.avatar.startsWith('http') || user.avatar.startsWith('data:'));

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
                {hasAvatar ? (
                  <span
                    className={`w-5 h-5 rounded-full overflow-hidden border transition-colors ${
                      active ? 'border-[var(--accent)] ring-1 ring-[var(--accent)]' : 'border-[var(--border)]'
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={user.avatar}
                      alt={user.username || 'Profile'}
                      className="w-full h-full object-cover"
                    />
                  </span>
                ) : item.isProfile && user?.username ? (
                  <span
                    className={`w-5 h-5 rounded-full bg-[var(--surface)] border text-[9px] font-medium flex items-center justify-center ${
                      active
                        ? 'border-[var(--accent)] text-[var(--accent)]'
                        : 'border-[var(--border)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {user.username.slice(0, 2).toUpperCase()}
                  </span>
                ) : (
                  <Icon
                    size={18}
                    strokeWidth={1.5}
                    {...(item.label !== 'Discover' ? { active } : {})}
                    className={`transition-colors duration-150 ${
                      active ? 'text-[var(--text-primary)]' : 'text-[var(--text-muted)]'
                    }`}
                  />
                )}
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
