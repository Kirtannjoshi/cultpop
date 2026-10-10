'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { signOut } from 'next-auth/react';
import { Search, Settings, User as UserIcon, Film, Music, BookOpen, Gamepad2 } from 'lucide-react';

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<{ username: string; avatar: string; role?: string } | null>(null);

  useEffect(() => {
    const savedUser = localStorage.getItem('cultpop_user');
    if (savedUser) {
      setUser(JSON.parse(savedUser));
    }

    const handleStorage = () => {
      const saved = localStorage.getItem('cultpop_user');
      setUser(saved ? JSON.parse(saved) : null);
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

  const isPrimaryActive = (href: string) => {
    if (href === '/') return pathname === '/';
    return pathname === href || pathname.startsWith(href + '/');
  };

  const isMediaTabActive = (tab: string) => {
    if (tab === 'movies') return pathname === '/' || pathname.startsWith('/movie') || pathname.startsWith('/tv');
    if (tab === 'music') return pathname.startsWith('/music');
    if (tab === 'books') return pathname.startsWith('/book') || pathname.startsWith('/author');
    if (tab === 'games') return pathname.startsWith('/game');
    return false;
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b border-[#26262A] bg-[#0B0B0C]/90 backdrop-blur-md">
      {/* Primary Top Bar */}
      <div className="max-w-7xl mx-auto flex h-16 items-center justify-between px-4 sm:px-6 lg:px-8">
        
        {/* Brand Logo & Main Nav */}
        <div className="flex items-center gap-8">
          <Link href="/" className="flex items-center focus:outline-none">
            <span className="font-display text-xl sm:text-2xl font-extrabold tracking-tight text-[#F2F2F0]">
              Cult<span className="text-[#D4F000]">Pop</span>
            </span>
          </Link>

          {/* Primary Nav Links */}
          <nav className="hidden md:flex items-center gap-6">
            <Link
              href="/"
              className={`text-sm font-medium transition-colors ${
                isPrimaryActive('/') && !pathname.startsWith('/music') && !pathname.startsWith('/game') && !pathname.startsWith('/book')
                  ? 'text-[#D4F000]'
                  : 'text-[#A1A1A6] hover:text-[#F2F2F0]'
              }`}
            >
              Home
            </Link>
            <Link
              href="/library"
              className={`text-sm font-medium transition-colors ${
                isPrimaryActive('/library') ? 'text-[#D4F000]' : 'text-[#A1A1A6] hover:text-[#F2F2F0]'
              }`}
            >
              Library
            </Link>
            {user && (
              <Link
                href="/profile"
                className={`text-sm font-medium transition-colors ${
                  isPrimaryActive('/profile') ? 'text-[#D4F000]' : 'text-[#A1A1A6] hover:text-[#F2F2F0]'
                }`}
              >
                Profile
              </Link>
            )}
          </nav>
        </div>

        {/* Media-Type Tabs (Desktop) */}
        <div className="hidden lg:flex items-center gap-1 bg-[#141416] p-1 rounded-[12px] border border-[#26262A]">
          <Link
            href="/"
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-[8px] transition-colors ${
              isMediaTabActive('movies')
                ? 'bg-[#0B0B0C] text-[#D4F000] shadow-sm'
                : 'text-[#A1A1A6] hover:text-[#F2F2F0]'
            }`}
          >
            <Film size={14} /> Movies & TV
          </Link>
          <Link
            href="/music"
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-[8px] transition-colors ${
              isMediaTabActive('music')
                ? 'bg-[#0B0B0C] text-[#D4F000] shadow-sm'
                : 'text-[#A1A1A6] hover:text-[#F2F2F0]'
            }`}
          >
            <Music size={14} /> Music
          </Link>
          <Link
            href="/library?tab=books"
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-[8px] transition-colors ${
              isMediaTabActive('books')
                ? 'bg-[#0B0B0C] text-[#D4F000] shadow-sm'
                : 'text-[#A1A1A6] hover:text-[#F2F2F0]'
            }`}
          >
            <BookOpen size={14} /> Books
          </Link>
          <Link
            href="/games"
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-[8px] transition-colors ${
              isMediaTabActive('games')
                ? 'bg-[#0B0B0C] text-[#D4F000] shadow-sm'
                : 'text-[#A1A1A6] hover:text-[#F2F2F0]'
            }`}
          >
            <Gamepad2 size={14} /> Games
          </Link>
        </div>

        {/* Right Action Icons */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => router.push('/search')}
            aria-label="Search media"
            className={`p-2 rounded-[8px] transition-colors cursor-pointer ${
              pathname === '/search' ? 'text-[#D4F000] bg-[#141416]' : 'text-[#A1A1A6] hover:text-[#F2F2F0] hover:bg-[#141416]'
            }`}
          >
            <Search size={18} />
          </button>

          {user ? (
            <div className="flex items-center gap-2">
              <button
                onClick={() => router.push('/settings')}
                aria-label="Account Settings"
                className={`p-2 rounded-[8px] transition-colors cursor-pointer ${
                  pathname === '/settings' ? 'text-[#D4F000] bg-[#141416]' : 'text-[#A1A1A6] hover:text-[#F2F2F0] hover:bg-[#141416]'
                }`}
              >
                <Settings size={18} />
              </button>
              <Link
                href="/profile"
                className="w-8 h-8 rounded-full bg-[#141416] border border-[#26262A] flex items-center justify-center text-xs font-bold text-[#D4F000] hover:border-[#D4F000] transition-colors"
                title={user.username}
              >
                {user.avatar || user.username[0].toUpperCase()}
              </Link>
            </div>
          ) : (
            <button
              onClick={() => router.push('/auth')}
              className="text-xs font-semibold text-[#0B0B0C] bg-[#D4F000] hover:bg-[#c2dc00] px-4 py-2 rounded-[8px] transition-colors cursor-pointer"
            >
              Sign In
            </button>
          )}
        </div>
      </div>

      {/* Sub-Header Media Type Tabs (Mobile & Tablet) */}
      <div className="lg:hidden flex items-center justify-around border-t border-[#26262A] bg-[#141416] px-2 py-2 overflow-x-auto scrollbar-hide">
        <Link
          href="/"
          className={`flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-[8px] whitespace-nowrap ${
            isMediaTabActive('movies') ? 'bg-[#0B0B0C] text-[#D4F000]' : 'text-[#A1A1A6]'
          }`}
        >
          <Film size={13} /> Movies & TV
        </Link>
        <Link
          href="/music"
          className={`flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-[8px] whitespace-nowrap ${
            isMediaTabActive('music') ? 'bg-[#0B0B0C] text-[#D4F000]' : 'text-[#A1A1A6]'
          }`}
        >
          <Music size={13} /> Music
        </Link>
        <Link
          href="/library?tab=books"
          className={`flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-[8px] whitespace-nowrap ${
            isMediaTabActive('books') ? 'bg-[#0B0B0C] text-[#D4F000]' : 'text-[#A1A1A6]'
          }`}
        >
          <BookOpen size={13} /> Books
        </Link>
        <Link
          href="/games"
          className={`flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-[8px] whitespace-nowrap ${
            isMediaTabActive('games') ? 'bg-[#0B0B0C] text-[#D4F000]' : 'text-[#A1A1A6]'
          }`}
        >
          <Gamepad2 size={13} /> Games
        </Link>
      </div>
    </header>
  );
}
