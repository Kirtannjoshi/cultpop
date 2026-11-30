'use client';

import { useState, useEffect, useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { signOut } from 'next-auth/react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  Settings,
  User as UserIcon,
  LogOut,
  BookOpen,
  Library,
  FolderHeart,
  Shield,
  Compass,
} from 'lucide-react';
import InboxSendIcon from '@/components/icons/InboxSendIcon';
import NotificationIcon from '@/components/icons/NotificationIcon';
import { useTheme } from '@/components/ThemeProvider';
import { isCategoryEnabled } from '@/config/features';

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { resolvedTheme } = useTheme();
  const [user, setUser] = useState<{ username: string; avatar: string; role?: string } | null>(null);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [unreadMessages, setUnreadMessages] = useState(0);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!showUserMenu) return;
    const onPointerDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setShowUserMenu(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowUserMenu(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [showUserMenu]);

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

  useEffect(() => {
    if (!user) {
      setUnreadMessages(0);
      return;
    }
    let cancelled = false;
    const fetchUnread = async () => {
      try {
        const res = await fetch('/api/notifications');
        if (res.ok && !cancelled) {
          const data = await res.json();
          setUnreadMessages(Number(data.unreadCount || 0));
        }
      } catch {}
    };
    fetchUnread();
    const timer = setInterval(fetchUnread, 30000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [user]);

  if (pathname === '/auth' || pathname === '/login' || pathname === '/signup') {
    return null;
  }

  // Unified navigation items: Home, Tea, Profile (plus optional categories if enabled)
  const navItems = [
    {
      label: 'Home',
      href: '/',
      isActive: pathname === '/' || pathname.startsWith('/movie') || pathname.startsWith('/movies'),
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
      label: 'Library',
      href: '/library',
      isActive: pathname.startsWith('/library') || pathname.startsWith('/watchlist'),
    },
    {
      label: 'Tea',
      href: '/tea',
      isActive:
        pathname.startsWith('/tea') ||
        pathname.startsWith('/feed') ||
        pathname.startsWith('/artifacts') ||
        pathname.startsWith('/lines'),
    },
    {
      label: 'Profile',
      href: '/profile',
      isActive: pathname.startsWith('/profile') || pathname.startsWith('/settings'),
    },
  ];

  return (
    <header className="sticky top-0 z-50 w-full bg-[var(--background)]/92 backdrop-blur-md border-b border-[var(--border-subtle)] transition-colors duration-150">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex h-14 items-center justify-between">
          
          {/* Left: Brand Wordmark + Unified Nav */}
          <div className="flex items-center gap-6 lg:gap-8">
            <Link href="/" className="flex items-center focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded-[6px] shrink-0" aria-label="CultPop Home">
              <Image
                src={resolvedTheme === 'light' ? '/brand/logo/wordmark-on-light.svg' : '/brand/logo/wordmark-on-dark.svg'}
                alt="CultPop"
                width={130}
                height={30}
                priority
                className="w-auto h-6 sm:h-7 object-contain transition-opacity duration-150 hover:opacity-85"
              />
            </Link>

            {/* Desktop Navigation */}
            <nav className="hidden md:flex items-center gap-1" aria-label="Primary Navigation">
              {navItems.map((item) => {
                const active = item.isActive;
                return (
                  <Link key={item.label} href={item.href} className="relative select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded-[8px]">
                    <div
                      className={`relative h-8 px-3 text-sm font-medium rounded-[8px] transition-colors duration-150 flex items-center ${
                        active
                          ? 'text-[var(--text-primary)]'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="desktopNavActivePill"
                          layout="position"
                          className="absolute inset-0 bg-[var(--surface-elevated)] border border-[var(--border-subtle)] rounded-[8px] -z-10"
                          transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                        />
                      )}
                      <span>{item.label}</span>
                    </div>
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Right: Search & Profile Avatar Menu */}
          <div className="flex items-center gap-2">
            <motion.button
              type="button"
              whileTap={{ scale: 0.98 }}
              transition={{ duration: 0.12, ease: [0.22, 1, 0.36, 1] }}
              onClick={() => router.push('/explore')}
              aria-label="Explore catalog"
              title="Explore"
              className={`w-9 h-9 rounded-[8px] flex items-center justify-center transition-colors duration-150 cursor-pointer ${
                pathname.startsWith('/explore')
                  ? 'text-[var(--accent)] bg-[var(--surface-elevated)] border border-[var(--border-subtle)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface)]'
              }`}
            >
              <Compass size={18} strokeWidth={1.5} />
            </motion.button>

            <motion.button
              type="button"
              whileTap={{ scale: 0.98 }}
              transition={{ duration: 0.12, ease: [0.22, 1, 0.36, 1] }}
              onClick={() => router.push('/search')}
              aria-label="Search media"
              className={`w-9 h-9 rounded-[8px] flex items-center justify-center transition-colors duration-150 cursor-pointer ${
                pathname === '/search'
                  ? 'text-[var(--accent)] bg-[var(--surface-elevated)] border border-[var(--border-subtle)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface)]'
              }`}
            >
              <Search size={18} strokeWidth={1.5} />
            </motion.button>

            <motion.button
              type="button"
              whileTap={{ scale: 0.98 }}
              transition={{ duration: 0.12, ease: [0.22, 1, 0.36, 1] }}
              onClick={() => router.push('/messages')}
              aria-label="Direct messages"
              title="Messages"
              className={`relative w-9 h-9 rounded-[8px] flex items-center justify-center transition-colors duration-150 cursor-pointer ${
                pathname.startsWith('/messages') || pathname.startsWith('/inbox')
                  ? 'text-[var(--accent)] bg-[var(--surface-elevated)] border border-[var(--border-subtle)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface)]'
              }`}
            >
              <InboxSendIcon size={18} strokeWidth={1.5} />
            </motion.button>

            <motion.button
              type="button"
              whileTap={{ scale: 0.98 }}
              transition={{ duration: 0.12, ease: [0.22, 1, 0.36, 1] }}
              onClick={() => router.push('/notifications')}
              aria-label="Notifications and friend requests"
              title="Notifications"
              className={`relative w-9 h-9 rounded-[8px] flex items-center justify-center transition-colors duration-150 cursor-pointer ${
                pathname.startsWith('/notifications')
                  ? 'text-[var(--accent)] bg-[var(--surface-elevated)] border border-[var(--border-subtle)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface)]'
              }`}
            >
              <NotificationIcon size={18} strokeWidth={1.5} unread={unreadMessages > 0} />
              {unreadMessages > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-[var(--accent)] text-[var(--accent-foreground)] text-[10px] font-semibold flex items-center justify-center tabular-nums">
                  {unreadMessages > 9 ? '9+' : unreadMessages}
                </span>
              )}
            </motion.button>

            {user ? (
              <div className="relative" ref={menuRef}>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.98 }}
                  transition={{ duration: 0.12, ease: [0.22, 1, 0.36, 1] }}
                  onClick={() => setShowUserMenu(!showUserMenu)}
                  aria-expanded={showUserMenu}
                  aria-haspopup="menu"
                  className="w-8 h-8 rounded-full bg-[var(--surface)] border border-[var(--border)] flex items-center justify-center text-xs font-medium text-[var(--accent)] hover:border-[var(--accent)] transition-colors duration-150 cursor-pointer overflow-hidden"
                  title={user.username}
                  aria-label="Account menu"
                >
                  {user.avatar && (user.avatar.startsWith('http') || user.avatar.startsWith('data:')) ? (
                    <Image
                      src={user.avatar}
                      alt={user.username}
                      width={32}
                      height={32}
                      unoptimized
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    user.username.slice(0, 2).toUpperCase()
                  )}
                </motion.button>

                <AnimatePresence>
                  {showUserMenu && (
                    <motion.div
                      role="menu"
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                      className="absolute right-0 mt-2 w-52 rounded-[12px] bg-[var(--surface)] border border-[var(--border)] shadow-lg py-1 z-50 divide-y divide-[var(--border-subtle)]"
                    >
                      <div className="px-4 py-2.5">
                        <p className="text-xs font-medium text-[var(--text-primary)] truncate">
                          {user.username}
                        </p>
                        {user.role && (
                          <span className="text-[11px] text-[var(--accent)] font-mono">
                            {user.role}
                          </span>
                        )}
                      </div>

                      <div className="py-1">
                        {[
                          { label: 'My Profile', href: '/profile', icon: UserIcon, active: pathname === '/profile' },
                          { label: 'My Logbook', href: '/profile#logbook', icon: BookOpen, active: false },
                          { label: 'My Library', href: '/library', icon: Library, active: pathname === '/library' },
                          { label: 'My Collections', href: '/library?tab=shelves', icon: FolderHeart, active: false },
                          { label: 'Settings', href: '/settings', icon: Settings, active: pathname === '/settings' },
                        ].map((item) => {
                          const Icon = item.icon;
                          return (
                            <Link
                              key={item.label}
                              href={item.href}
                              role="menuitem"
                              onClick={() => setShowUserMenu(false)}
                              className={`flex items-center gap-2.5 px-4 py-2 text-xs transition-colors duration-150 ${
                                item.active
                                  ? 'text-[var(--accent)] bg-[var(--surface-elevated)] font-medium'
                                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-elevated)]'
                              }`}
                            >
                              <Icon size={16} strokeWidth={1.5} />
                              <span>{item.label}</span>
                            </Link>
                          );
                        })}
                        {user.role === 'admin' && (
                          <Link
                            href="/admin"
                            role="menuitem"
                            onClick={() => setShowUserMenu(false)}
                            className={`flex items-center gap-2.5 px-4 py-2 text-xs transition-colors duration-150 ${
                              pathname.startsWith('/admin')
                                ? 'text-[var(--accent)] bg-[var(--surface-elevated)] font-medium'
                                : 'text-[var(--accent)] hover:bg-[var(--surface-elevated)]'
                            }`}
                          >
                            <Shield size={16} strokeWidth={1.5} />
                            <span>Admin dashboard</span>
                          </Link>
                        )}
                      </div>

                      <div className="py-1">
                        <button
                          type="button"
                          onClick={async () => {
                            localStorage.removeItem('cultpop_user');
                            localStorage.removeItem('cultpop_token');
                            localStorage.removeItem('cultpop_conn_google');
                            setUser(null);
                            setShowUserMenu(false);
                            window.dispatchEvent(new Event('storage'));
                            await signOut({ redirect: false });
                            router.push('/');
                          }}
                          className="flex items-center gap-2.5 px-4 py-2 text-xs text-[var(--error)] hover:bg-[var(--surface-elevated)] transition-colors duration-150 w-full text-left cursor-pointer"
                        >
                          <LogOut size={16} strokeWidth={1.5} />
                          <span>Log out</span>
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <motion.button
                type="button"
                whileTap={{ scale: 0.98 }}
                transition={{ duration: 0.12, ease: [0.22, 1, 0.36, 1] }}
                onClick={() => router.push('/auth')}
                className="h-8 px-3.5 rounded-[8px] bg-[var(--accent)] hover:bg-[var(--primary-hover)] text-white font-medium text-xs transition-colors duration-150 cursor-pointer"
              >
                Sign in
              </motion.button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
