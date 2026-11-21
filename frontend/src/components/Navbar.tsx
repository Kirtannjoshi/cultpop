'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  Settings,
  User as UserIcon,
  LogOut,
  Film,
  Disc,
  BookOpen,
  Gamepad2,
} from 'lucide-react';
import { useTheme } from '@/components/ThemeProvider';
import { isCategoryEnabled } from '@/config/features';

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { resolvedTheme } = useTheme();
  const [user, setUser] = useState<{ username: string; avatar: string; role?: string } | null>(null);
  const [showUserMenu, setShowUserMenu] = useState(false);

  useEffect(() => {
    try {
      const savedUser = localStorage.getItem('cultpop_user');
      if (savedUser) {
        setUser(JSON.parse(savedUser));
      }
    } catch {}

    const handleStorage = () => {
      try {
        const saved = localStorage.getItem('cultpop_user');
        setUser(saved ? JSON.parse(saved) : null);
      } catch {}
    };

    const handleOpenModal = () => {
      router.push('/auth');
    };

    window.addEventListener('storage', handleStorage);
    window.addEventListener('open-login-modal', handleOpenModal);
    return () => {
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('open-login-modal', handleOpenModal);
    };
  }, [router]);

  if (pathname === '/auth' || pathname === '/login') {
    return null;
  }

  // Exact same items as mobile dock: Home, enabled categories (Movies), 🍵 Tea, Profile (Max 5-6 items, no sub-tabs)
  const navItems = [
    {
      label: 'Home',
      href: '/',
      isActive: pathname === '/',
    },
    {
      label: 'Movies',
      href: '/movies',
      isActive: pathname.startsWith('/movies') || pathname.startsWith('/movie'),
    },
    ...(isCategoryEnabled('music')
      ? [
          {
            label: 'Music',
            href: '/music',
            isActive: pathname.startsWith('/music'),
          },
        ]
      : []),
    ...(isCategoryEnabled('books')
      ? [
          {
            label: 'Books',
            href: '/books',
            isActive: pathname.startsWith('/books') || pathname.startsWith('/book'),
          },
        ]
      : []),
    ...(isCategoryEnabled('games')
      ? [
          {
            label: 'Games',
            href: '/games',
            isActive: pathname.startsWith('/games') || pathname.startsWith('/game'),
          },
        ]
      : []),
    {
      label: '🍵 Tea',
      href: '/tea',
      isActive: pathname.startsWith('/tea') || pathname.startsWith('/feed'),
    },
    {
      label: 'Profile',
      href: '/profile',
      isActive: pathname.startsWith('/profile') || pathname.startsWith('/settings'),
    },
  ];

  return (
    <header className="sticky top-0 sm:top-2.5 z-50 w-full sm:max-w-7xl sm:mx-auto px-0 sm:px-4 lg:px-8 transition-all">
      <div className="backdrop-blur-xl bg-[#0B0A09]/75 sm:bg-white/5 border-b sm:border border-white/10 sm:rounded-2xl shadow-2xl transition-all">
        <div className="flex h-14 items-center justify-between px-4 sm:px-6">
          
          {/* Left: Brand Wordmark + Unified Nav (Max 5-6 items, no sub-tabs) */}
          <div className="flex items-center gap-6 lg:gap-10">
            <Link href="/" className="flex items-center gap-2 focus:outline-none group shrink-0" aria-label="CultPop Home">
              {/* Mobile: Compact lockup (icon + "CultPop" text at smaller size), never icon alone */}
              <div className="flex items-center gap-2 sm:hidden">
                <Image
                  src={resolvedTheme === 'light' ? '/brand/logo/mark-pop-dot-on-light.svg' : '/brand/logo/mark-pop-dot-on-dark.svg'}
                  alt="CultPop"
                  width={24}
                  height={24}
                  priority
                  className="w-6 h-6 object-contain shrink-0"
                />
                <span className="font-display font-black text-sm tracking-tight text-[#F2EDE4] select-none">
                  Cult<span className="text-[#FF4B2B]">Pop</span>
                </span>
              </div>

              {/* Tablet & Desktop: Official standalone wordmark */}
              <div className="hidden sm:block">
                <Image
                  src={resolvedTheme === 'light' ? '/brand/logo/wordmark-on-light.svg' : '/brand/logo/wordmark-on-dark.svg'}
                  alt="CultPop"
                  width={124}
                  height={32}
                  priority
                  style={{ width: 'auto', height: '24px' }}
                  className="w-[120px] sm:w-[124px] h-6 object-contain transition-opacity group-hover:opacity-90"
                />
              </div>
            </Link>

            {/* Desktop Navigation: Exact same items as mobile dock, no sub-tabs */}
            <nav className="hidden md:flex items-center gap-1">
              {navItems.map((item) => {
                const active = item.isActive;
                return (
                  <Link key={item.label} href={item.href} className="relative select-none">
                    <motion.div
                      whileTap={{ scale: 0.94 }}
                      transition={{ type: 'spring', stiffness: 500, damping: 20 }}
                      className={`relative px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 ${
                        active
                          ? 'text-[#FF4B2B] font-bold'
                          : 'text-[#8C857A] hover:text-[#F2EDE4] hover:bg-white/5'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="desktopNavActiveBg"
                          className="absolute inset-0 bg-[#FF4B2B]/10 rounded-lg -z-10"
                          transition={{ type: 'spring', stiffness: 450, damping: 30 }}
                        />
                      )}
                      <span>{item.label}</span>
                      {active && (
                        <motion.span
                          layoutId="desktopNavActiveIndicator"
                          className="absolute bottom-0 left-2 right-2 h-0.5 bg-[#FF4B2B] rounded-full shadow-[0_0_8px_#FF4B2B]"
                          transition={{ type: 'spring', stiffness: 450, damping: 30 }}
                        />
                      )}
                    </motion.div>
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Right: Search & Profile Avatar Menu */}
          <div className="flex items-center gap-2">
            <motion.button
              whileTap={{ scale: 0.9 }}
              transition={{ type: 'spring', stiffness: 500, damping: 20 }}
              onClick={() => router.push('/search')}
              aria-label="Search media"
              className={`p-2 rounded-xl transition-all cursor-pointer ${
                pathname === '/search'
                  ? 'text-[#FF4B2B] bg-[#FF4B2B]/10'
                  : 'text-[#8C857A] hover:text-[#F2EDE4] hover:bg-[#181512]'
              }`}
            >
              <Search size={18} />
            </motion.button>

            {user ? (
              <div className="relative">
                <motion.button
                  whileTap={{ scale: 0.92 }}
                  transition={{ type: 'spring', stiffness: 500, damping: 20 }}
                  onClick={() => setShowUserMenu(!showUserMenu)}
                  className="w-8 h-8 rounded-full bg-[#141210] border border-[#241F1A] flex items-center justify-center text-xs font-bold text-[#FF4B2B] hover:border-[#FF4B2B] transition-colors cursor-pointer overflow-hidden"
                  title={user.username}
                >
                  {user.avatar && (user.avatar.startsWith('http') || user.avatar.startsWith('data:')) ? (
                    <Image
                      src={user.avatar}
                      alt={user.username}
                      width={32}
                      height={32}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    user.username.slice(0, 2).toUpperCase()
                  )}
                </motion.button>

                <AnimatePresence>
                  {showUserMenu && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.95, y: -10 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.95, y: -10 }}
                      transition={{ duration: 0.15 }}
                      className="absolute right-0 mt-2 w-48 rounded-xl bg-[#141210] border border-[#241F1A] shadow-2xl py-1 z-50 divide-y divide-[#241F1A]"
                    >
                      <div className="px-4 py-2.5">
                        <p className="text-xs font-bold text-[#F4EFEA] truncate">
                          {user.username}
                        </p>
                        {user.role && (
                          <span className="text-[10px] text-[#FF4B2B] font-mono tracking-wider uppercase">
                            {user.role}
                          </span>
                        )}
                      </div>

                      <div className="py-1">
                        <Link
                          href="/profile"
                          onClick={() => setShowUserMenu(false)}
                          className="flex items-center gap-2.5 px-4 py-2 text-xs text-[#9E968B] hover:text-[#F4EFEA] hover:bg-[#1E1B17] transition-colors"
                        >
                          <UserIcon size={14} /> Profile & Logbook
                        </Link>
                        <Link
                          href="/settings"
                          onClick={() => setShowUserMenu(false)}
                          className="flex items-center gap-2.5 px-4 py-2 text-xs text-[#9E968B] hover:text-[#F4EFEA] hover:bg-[#1E1B17] transition-colors"
                        >
                          <Settings size={14} /> Settings
                        </Link>
                      </div>

                      <div className="py-1">
                        <button
                          onClick={() => {
                            localStorage.removeItem('cultpop_user');
                            localStorage.removeItem('cultpop_token');
                            setUser(null);
                            setShowUserMenu(false);
                            window.dispatchEvent(new Event('storage'));
                            router.push('/');
                          }}
                          className="flex items-center gap-2.5 px-4 py-2 text-xs text-rose-400 hover:text-rose-300 hover:bg-[#1E1B17] transition-colors w-full text-left cursor-pointer"
                        >
                          <LogOut size={14} /> Log out
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <motion.button
                whileTap={{ scale: 0.94 }}
                transition={{ type: 'spring', stiffness: 500, damping: 20 }}
                onClick={() => router.push('/auth')}
                className="px-3.5 py-1.5 rounded-xl bg-[#FF4B2B] hover:bg-[#e03d1f] text-[#0B0A09] font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer shadow-md"
              >
                Sign In
              </motion.button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
