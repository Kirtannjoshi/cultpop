'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { signOut } from 'next-auth/react';
import { API_URL } from '../lib/config';

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<{ username: string; avatar: string } | null>(null);
  const [showDropdown, setShowDropdown] = useState(false);
  const [stats, setStats] = useState({ watchlist: 0, reviews: 0, watched: 0 });
  const [diaryLog, setDiaryLog] = useState<any[]>([]);

  const handleLogout = async () => {
    localStorage.removeItem('cultpop_user');
    localStorage.removeItem('cultpop_token');
    setUser(null);
    setShowDropdown(false);
    window.dispatchEvent(new Event('storage'));
    
    // Clear NextAuth session so Google login doesn't auto-redirect
    await signOut({ redirect: false });
    router.push('/');
  };

  const fetchStats = async () => {
    const token = localStorage.getItem('cultpop_token');
    if (!token) return;

    try {
      const wlRes = await fetch(`${API_URL}/api/watchlist`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (wlRes.status === 401) {
        handleLogout();
        return;
      }
      if (wlRes.ok) {
        const wlData = await wlRes.json();
        setStats((prev: any) => ({ ...prev, watchlist: wlData.length }));
      }
      const dyRes = await fetch(`${API_URL}/api/diary`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (dyRes.status === 401) {
        handleLogout();
        return;
      }
      if (dyRes.ok) {
        const dyData = await dyRes.json();
        setDiaryLog(dyData);
        setStats((prev: any) => ({ ...prev, watched: dyData.length }));
      }
      const rvRes = await fetch(`${API_URL}/api/reviews`);
      if (rvRes.ok) {
        const rvData = await rvRes.json();
        setStats((prev: any) => ({ ...prev, reviews: rvData.length || 0 }));
      }
    } catch (e) {
      console.warn('Failed to load user stats:', e);
    }
  };

  useEffect(() => {
    const savedUser = localStorage.getItem('cultpop_user');
    if (savedUser) {
      setUser(JSON.parse(savedUser));
    }

    const handleStorage = () => {
      const saved = localStorage.getItem('cultpop_user');
      setUser(saved ? JSON.parse(saved) : null);
      if (saved) {
        fetchStats();
      }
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
    if (user) {
      fetchStats();
    }
  }, [user]);

  const navLink = (href: string, label: string) => {
    const active = pathname === href || pathname.startsWith(href + '/');
    return (
      <Link
        href={href}
        className={`text-sm font-medium transition-colors ${
          active ? 'text-[#E8FF00]' : 'text-white/70 hover:text-white'
        }`}
      >
        {label}
      </Link>
    );
  };

  if (pathname === '/auth' || pathname === '/login') {
    return null;
  }

  return (
    <nav className="w-full bg-zinc-950/80 backdrop-blur-xl sticky top-0 z-50 border-b border-white/5">
      <div className="flex h-14 md:h-16 items-center justify-between px-3 sm:px-6 lg:px-12">
        <div className="flex items-center shrink-0 min-w-0 pr-2">
          <Link href="/" className="flex items-center focus:outline-none">
            <Image
              src="/brand/cultpop-logo-light.svg"
              alt="CultPop Logo"
              width={120}
              height={30}
              priority
              className="w-auto h-6 sm:h-7 md:h-8 object-contain transition-opacity hover:opacity-90 max-w-[100px] sm:max-w-[130px] md:max-w-none"
            />
          </Link>
        </div>

        <div className="hidden md:flex items-center space-x-6">
          {navLink('/', 'Home')}
          {navLink('/library', 'Library')}
          {user && navLink('/profile', 'Profile')}
        </div>

        <div className="flex items-center space-x-2 sm:space-x-4 shrink-0">
          <button
            onClick={() => router.push('/search')}
            aria-label="Search"
            className={`p-2 rounded-full transition-all cursor-pointer ${
              pathname === '/search' ? 'text-[#E8FF00] bg-white/5' : 'text-white/70 hover:text-white hover:bg-white/5'
            }`}
          >
            <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.35-4.35" />
            </svg>
          </button>

          {user ? (
            <button
              onClick={() => router.push('/settings')}
              aria-label="Settings"
              className={`p-2 rounded-full transition-all cursor-pointer ${
                pathname === '/settings' ? 'text-[#E8FF00] bg-white/5' : 'text-white/70 hover:text-white hover:bg-white/5'
              }`}
            >
              <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.324.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 0 1 1.37.49l1.296 2.247a1.125 1.125 0 0 1-.26 1.43l-1.003.828c-.293.241-.438.613-.43.992a7.723 7.723 0 0 1 0 .255c-.008.378.137.75.43.991l1.004.829c.424.35.534.954.26 1.43l-1.297 2.247a1.125 1.125 0 0 1-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.57 6.57 0 0 1-.22.128c-.331.183-.581.495-.644.869l-.213 1.28c-.09.543-.56.941-1.11.941h-2.594c-.55 0-1.02-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 0 1-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 0 1-1.369-.49l-1.297-2.247a1.125 1.125 0 0 1 .26-1.43l1.004-.829c.292-.24.437-.613.43-.992a7.72 7.72 0 0 1 0-.255c.007-.378-.138-.75-.43-.991l-1.004-.83a1.125 1.125 0 0 1-.26-1.43l1.297-2.247a1.125 1.125 0 0 1 1.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.087.22-.128.332-.183.582-.495.645-.869l.214-1.28Z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
              </svg>
            </button>
          ) : (
            <button
              onClick={() => {
                router.push('/auth');
              }}
              className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-black bg-[#E8FF00] hover:bg-[#E8FF00]/90 px-3 sm:px-4 py-1.5 sm:py-2 transition-colors rounded-lg cursor-pointer"
            >
              Login
            </button>
          )}
        </div>
      </div>

      {/* Mobile App Glass Bottom Bar */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-50 border-t border-white/10 bg-zinc-950/90 backdrop-blur-2xl px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2">
        <div className="grid grid-cols-4 gap-1.5 rounded-2xl border border-white/10 bg-zinc-900/80 p-1.5 shadow-2xl">
          <Link href="/" className={`flex flex-col items-center justify-center rounded-xl py-1.5 text-[9px] font-extrabold uppercase tracking-widest transition-all ${pathname === '/' ? 'bg-[#E8FF00] text-zinc-950 shadow-md' : 'text-zinc-400 hover:text-white'}`}>
            <svg className="mb-0.5 h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="m3 10 9-7 9 7M5 9.5V20h14V9.5" />
            </svg>
            Home
          </Link>
          <Link href="/library" className={`flex flex-col items-center justify-center rounded-xl py-1.5 text-[9px] font-extrabold uppercase tracking-widest transition-all ${pathname === '/library' ? 'bg-[#E8FF00] text-zinc-950 shadow-md' : 'text-zinc-400 hover:text-white'}`}>
            <svg className="mb-0.5 h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h10" />
            </svg>
            Library
          </Link>
          <button onClick={() => router.push('/search')} className={`flex flex-col items-center justify-center rounded-xl py-1.5 text-[9px] font-extrabold uppercase tracking-widest transition-all ${pathname === '/search' ? 'bg-[#E8FF00] text-zinc-950 shadow-md' : 'text-zinc-400 hover:text-white'}`}>
            <svg className="mb-0.5 h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2}>
              <circle cx="11" cy="11" r="7" />
              <path strokeLinecap="round" strokeLinejoin="round" d="m20 20-3.5-3.5" />
            </svg>
            Search
          </button>
          {user ? (
            <Link href="/profile" className={`flex flex-col items-center justify-center rounded-xl py-1.5 text-[9px] font-extrabold uppercase tracking-widest transition-all ${pathname === '/profile' ? 'bg-[#E8FF00] text-zinc-950 shadow-md' : 'text-zinc-400 hover:text-white'}`}>
              <svg className="mb-0.5 h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 7a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 20a8 8 0 0 1 16 0" />
              </svg>
              Profile
            </Link>
          ) : (
            <button onClick={() => router.push('/auth')} className="flex flex-col items-center justify-center rounded-xl py-1.5 text-[9px] font-extrabold uppercase tracking-widest text-zinc-400 hover:text-white">
              <svg className="mb-0.5 h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0Z" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 20a7.5 7.5 0 0 1 15 0" />
              </svg>
              Login
            </button>
          )}
        </div>
      </div>
    </nav>
  );
}

