'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { API_URL } from '../lib/config';

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<{ username: string; avatar: string } | null>(null);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [usernameInput, setUsernameInput] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [stats, setStats] = useState({ watchlist: 0, reviews: 0, watched: 0 });
  const [diaryLog, setDiaryLog] = useState<any[]>([]);

  const handleLogout = () => {
    localStorage.removeItem('cultpop_user');
    localStorage.removeItem('cultpop_token');
    setUser(null);
    setShowDropdown(false);
    window.dispatchEvent(new Event('storage'));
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
      setAuthError(null);
      setShowAuthModal(true);
    };

    window.addEventListener('storage', handleStorage);
    window.addEventListener('open-login-modal', handleOpenModal);
    return () => {
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('open-login-modal', handleOpenModal);
    };
  }, []);

  useEffect(() => {
    if (user) {
      fetchStats();
    }
  }, [user]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);

    const url = isSignUp 
      ? `${API_URL}/api/auth/signup` 
      : `${API_URL}/api/auth/login`;

    const body = isSignUp 
      ? { username: usernameInput.trim(), email: emailInput.trim(), password: passwordInput }
      : { username: usernameInput.trim(), password: passwordInput };

    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });

      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Authentication failed');
        return;
      }

      localStorage.setItem('cultpop_token', data.token);
      localStorage.setItem('cultpop_user', JSON.stringify(data.user));
      setUser(data.user);
      setShowAuthModal(false);
      setUsernameInput('');
      setEmailInput('');
      setPasswordInput('');
      // Trigger storage event for page component sync
      window.dispatchEvent(new Event('storage'));
    } catch (err) {
      setAuthError('Failed to connect to authentication server');
    }
  };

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

  return (
    <nav className="w-full h-16 border-b border-white/5 bg-[#111111] flex items-center justify-between px-6 lg:px-12 sticky top-0 z-50">
      <div className="flex items-center">
        <Link href="/">
          <Image
            src="/brand/cultpop-logo-light.svg"
            alt="CultPop Logo"
            width={120}
            height={30}
            priority
            className="w-auto h-8"
          />
        </Link>
      </div>

      <div className="flex items-center space-x-6">
        {/* Desktop-only Navigation Links */}
        <div className="hidden md:flex items-center space-x-6">
          {navLink('/', 'Home')}
          {navLink('/watchlist', 'Watchlist')}
          {user && navLink('/profile', 'Profile')}
        </div>

        {/* Search Icon Button */}
        <button
          onClick={() => router.push('/search')}
          aria-label="Search"
          className={`p-2 transition-colors ${
            pathname === '/search' ? 'text-[#E8FF00]' : 'text-white/70 hover:text-white'
          }`}
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.35-4.35" />
          </svg>
        </button>

        {/* Profile / Auth section */}
        {user ? (
          <button
            onClick={() => router.push('/settings')}
            aria-label="Settings"
            className={`p-2 transition-colors cursor-pointer ${
              pathname === '/settings' ? 'text-[#E8FF00]' : 'text-white/70 hover:text-white'
            }`}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.324.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 0 1 1.37.49l1.296 2.247a1.125 1.125 0 0 1-.26 1.43l-1.003.828c-.293.241-.438.613-.43.992a7.723 7.723 0 0 1 0 .255c-.008.378.137.75.43.991l1.004.829c.424.35.534.954.26 1.43l-1.297 2.247a1.125 1.125 0 0 1-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.57 6.57 0 0 1-.22.128c-.331.183-.581.495-.644.869l-.213 1.28c-.09.543-.56.941-1.11.941h-2.594c-.55 0-1.02-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 0 1-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 0 1-1.369-.49l-1.297-2.247a1.125 1.125 0 0 1 .26-1.43l1.004-.829c.292-.24.437-.613.43-.992a7.72 7.72 0 0 1 0-.255c.007-.378-.138-.75-.43-.991l-1.004-.83a1.125 1.125 0 0 1-.26-1.43l1.297-2.247a1.125 1.125 0 0 1 1.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.087.22-.128.332-.183.582-.495.645-.869l.214-1.28Z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
            </svg>
          </button>
        ) : (
          <button
            onClick={() => {
              setAuthError(null);
              setShowAuthModal(true);
            }}
            className="text-xs font-bold uppercase tracking-wider text-black bg-[#E8FF00] hover:bg-[#E8FF00]/90 px-4 py-2 transition-colors rounded cursor-pointer"
          >
            Login
          </button>
        )}
      </div>

      {/* Auth Modal Overlay */}
      {showAuthModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm animate-fadeIn">
          <div className="relative w-full max-w-sm bg-[#181818] border border-white/10 rounded-lg p-6 shadow-2xl space-y-6">
            <button
              onClick={() => setShowAuthModal(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-white text-sm"
            >
              ✕
            </button>
            <div className="text-center">
              <h3 className="text-lg font-bold text-white">{isSignUp ? 'Join CultPop' : 'Welcome Back'}</h3>
              <p className="text-xs text-gray-400 mt-1">Track your watchlists and write reviews</p>
            </div>

            {authError && (
              <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-xs p-3 rounded text-center font-medium">
                {authError}
              </div>
            )}

            <form onSubmit={handleAuthSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Username</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. cinema_buff"
                  value={usernameInput}
                  onChange={(e) => setUsernameInput(e.target.value)}
                  className="w-full bg-black/40 border border-white/10 focus:border-[#E8FF00] rounded px-3 py-2 text-xs text-white outline-none"
                />
              </div>

              {isSignUp && (
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Email Address</label>
                  <input
                    type="email"
                    required
                    placeholder="e.g. curator@cultpop.com"
                    value={emailInput}
                    onChange={(e) => setEmailInput(e.target.value)}
                    className="w-full bg-black/40 border border-white/10 focus:border-[#E8FF00] rounded px-3 py-2 text-xs text-white outline-none"
                  />
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Password</label>
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  className="w-full bg-black/40 border border-white/10 focus:border-[#E8FF00] rounded px-3 py-2 text-xs text-white outline-none"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-[#E8FF00] hover:bg-[#E8FF00]/90 text-black font-bold text-xs uppercase tracking-wider rounded transition-colors cursor-pointer"
              >
                {isSignUp ? 'Sign Up' : 'Log In'}
              </button>
            </form>

            <div className="text-center pt-2">
              <button
                onClick={() => {
                  setAuthError(null);
                  setIsSignUp(!isSignUp);
                }}
                className="text-xs text-gray-400 hover:text-[#E8FF00] transition-colors"
              >
                {isSignUp ? 'Already have an account? Log In' : 'Need an account? Sign Up'}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Sticky Mobile Bottom Navigation Bar */}
      <div className="fixed bottom-0 left-0 right-0 z-50 bg-[#111111]/90 backdrop-blur-md border-t border-white/5 py-2 px-6 flex items-center justify-around md:hidden">
        <Link href="/" className={`flex flex-col items-center gap-0.5 text-[10px] font-bold uppercase tracking-wider transition-colors ${pathname === '/' ? 'text-[#E8FF00]' : 'text-white/60 hover:text-white'}`}>
          <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="m2.25 12 8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25" />
          </svg>
          <span>Home</span>
        </Link>
        <Link href="/watchlist" className={`flex flex-col items-center gap-0.5 text-[10px] font-bold uppercase tracking-wider transition-colors ${pathname === '/watchlist' ? 'text-[#E8FF00]' : 'text-white/60 hover:text-white'}`}>
          <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6A2.25 2.25 0 0 1 6 3.75h2.25A2.25 2.25 0 0 1 10.5 6v2.25a2.25 2.25 0 0 1-2.25 2.25H6a2.25 2.25 0 0 1-2.25-2.25V6ZM3.75 15.75A2.25 2.25 0 0 1 6 13.5h2.25a2.25 2.25 0 0 1 2.25 2.25V18a2.25 2.25 0 0 1-2.25 2.25H6A2.25 2.25 0 0 1 3.75 18v-2.25ZM13.5 6a2.25 2.25 0 0 1 2.25-2.25H18A2.25 2.25 0 0 1 20.25 6v2.25A2.25 2.25 0 0 1 18 10.5h-2.25a2.25 2.25 0 0 1-2.25-2.25V6ZM13.5 15.75a2.25 2.25 0 0 1 2.25-2.25H18a2.25 2.25 0 0 1 2.25 2.25V18A2.25 2.25 0 0 1 18 20.25h-2.25A2.25 2.25 0 0 1 13.5 18v-2.25Z" />
          </svg>
          <span>Watchlist</span>
        </Link>
        {user ? (
          <Link href="/profile" className={`flex flex-col items-center gap-0.5 text-[10px] font-bold uppercase tracking-wider transition-colors ${pathname === '/profile' ? 'text-[#E8FF00]' : 'text-white/60 hover:text-white'}`}>
            <div className="w-5 h-5 rounded-full bg-gradient-to-tr from-[#E8FF00] to-yellow-500 flex items-center justify-center border border-black overflow-hidden flex-shrink-0">
              <span className="text-[9px] font-bold text-black">{user.avatar}</span>
            </div>
            <span>Profile</span>
          </Link>
        ) : (
          <button onClick={() => setShowAuthModal(true)} className={`flex flex-col items-center gap-0.5 text-[10px] font-bold uppercase tracking-wider transition-colors text-white/60 hover:text-white`}>
            <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z" />
            </svg>
            <span>Login</span>
          </button>
        )}
      </div>
    </nav>
  );
}

