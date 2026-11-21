'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Film, User, Disc, BookOpen, Gamepad2 } from 'lucide-react';
import { motion } from 'framer-motion';
import { isCategoryEnabled } from '@/config/features';

export function MobileBottomNav() {
  const pathname = usePathname();

  // Hide on auth / login pages
  if (pathname === '/auth' || pathname === '/login') {
    return null;
  }

  // Base navigation items: Home, active categories, 🍵 Tea, Profile (Max 5-6 items, no sub-tabs)
  const navItems = [
    {
      label: 'Home',
      href: '/',
      icon: Home,
      isActive: pathname === '/',
    },
    {
      label: 'Movies',
      href: '/movies',
      icon: Film,
      isActive: pathname.startsWith('/movies') || pathname.startsWith('/movie'),
    },
    ...(isCategoryEnabled('music')
      ? [
          {
            label: 'Music',
            href: '/music',
            icon: Disc,
            isActive: pathname.startsWith('/music'),
          },
        ]
      : []),
    ...(isCategoryEnabled('books')
      ? [
          {
            label: 'Books',
            href: '/books',
            icon: BookOpen,
            isActive: pathname.startsWith('/books') || pathname.startsWith('/book'),
          },
        ]
      : []),
    ...(isCategoryEnabled('games')
      ? [
          {
            label: 'Games',
            href: '/games',
            icon: Gamepad2,
            isActive: pathname.startsWith('/games') || pathname.startsWith('/game'),
          },
        ]
      : []),
    {
      label: '🍵 Tea',
      href: '/tea',
      // Tea emoji as custom visual or icon
      icon: () => <span className="text-base leading-none select-none">🍵</span>,
      isActive: pathname.startsWith('/tea') || pathname.startsWith('/feed'),
    },
    {
      label: 'Profile',
      href: '/profile',
      icon: User,
      isActive: pathname.startsWith('/profile') || pathname.startsWith('/settings'),
    },
  ];

  const gridColsClass =
    navItems.length === 4
      ? 'grid-cols-4'
      : navItems.length === 5
      ? 'grid-cols-5'
      : 'grid-cols-6';

  return (
    <nav
      aria-label="Mobile Navigation"
      className="md:hidden fixed bottom-2.5 left-2.5 right-2.5 z-50 max-w-md mx-auto backdrop-blur-xl bg-[#0B0A09]/80 bg-white/5 border border-white/10 rounded-2xl shadow-2xl safe-area-pb"
    >
      <div className={`grid ${gridColsClass} h-[56px] items-center px-1`}>
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = item.isActive;

          return (
            <Link
              key={item.label}
              href={item.href}
              className="relative flex flex-col items-center justify-center min-h-[44px] min-w-[44px] py-1 select-none"
            >
              <motion.div
                className="relative flex flex-col items-center justify-center w-full h-full py-1"
                whileTap={{ scale: 0.9 }}
                transition={{ type: 'spring', stiffness: 500, damping: 20 }}
              >
                {/* Active Sliding Tab Indicator via layoutId */}
                {active && (
                  <motion.div
                    layoutId="mobileActiveTabIndicator"
                    className="absolute inset-0 bg-[#FF4B2B]/12 rounded-xl border border-[#FF4B2B]/25"
                    transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                  />
                )}

                {/* Subtle Icon Morph / Bounce on selection */}
                <motion.div
                  className="relative z-10 flex items-center justify-center"
                  animate={active ? { scale: 1.15, y: -2 } : { scale: 1, y: 0 }}
                  transition={{ type: 'spring', stiffness: 500, damping: 14 }}
                >
                  <Icon
                    size={20}
                    className={`transition-colors ${
                      active ? 'text-[#FF4B2B] stroke-[2.5]' : 'text-[#8C857A] hover:text-[#F2EDE4] stroke-[1.5]'
                    }`}
                  />
                </motion.div>

                <span
                  className={`relative z-10 text-[10px] tracking-tight mt-0.5 transition-colors ${
                    active ? 'font-bold text-[#F2EDE4]' : 'font-medium text-[#8C857A]'
                  }`}
                >
                  {item.label}
                </span>

                {/* Sliding active pip at bottom */}
                {active && (
                  <motion.span
                    layoutId="mobileActiveTabDot"
                    className="absolute bottom-1 w-1.5 h-1.5 bg-[#FF4B2B] rounded-full shadow-[0_0_6px_#FF4B2B]"
                    transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                  />
                )}
              </motion.div>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
