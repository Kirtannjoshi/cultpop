'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';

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
      const wlRes = await fetch('http://localhost:5000/api/watchlist', {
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
      const dyRes = await fetch('http://localhost:5000/api/diary', {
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
      const rvRes = await fetch('http://localhost:5000/api/reviews');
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
      ? 'http://localhost:5000/api/auth/signup' 
      : 'http://localhost:5000/api/auth/login';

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
        {navLink('/', 'Home')}
        {navLink('/watchlist', 'Watchlist')}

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
          <div className="relative">
            <button
              onClick={() => setShowDropdown(!showDropdown)}
              className="w-8 h-8 rounded-full bg-gradient-to-tr from-[#E8FF00] to-yellow-500 flex items-center justify-center cursor-pointer hover:scale-105 transition-transform border border-black outline-none"
            >
              <span className="text-xs font-bold text-black">{user.avatar}</span>
            </button>

            {/* Profile Dropdown Menu Card */}
            {showDropdown && (
              <div className="absolute right-0 mt-2 w-64 bg-[#181818] border border-white/10 rounded-lg p-4 shadow-2xl z-50 space-y-4 animate-fadeIn">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-[#E8FF00] flex items-center justify-center">
                    <span className="text-sm font-bold text-black">{user.avatar}</span>
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-white leading-tight">{user.username}</h4>
                    <span className="text-[10px] text-yellow-400 font-medium uppercase tracking-wider">Cult Curator</span>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center border-y border-white/5 py-3">
                  <div>
                    <span className="block text-base font-bold text-white">{stats.watchlist}</span>
                    <span className="text-[9px] text-gray-500 uppercase font-medium">Watchlist</span>
                  </div>
                  <div>
                    <span className="block text-base font-bold text-white">{stats.watched}</span>
                    <span className="text-[9px] text-gray-500 uppercase font-medium">Watched</span>
                  </div>
                  <div>
                    <span className="block text-base font-bold text-white">{stats.reviews}</span>
                    <span className="text-[9px] text-gray-500 uppercase font-medium">Reviews</span>
                  </div>
                </div>

                {/* Diary Log List */}
                <div className="space-y-2">
                  <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">My Diary Log</span>
                  {diaryLog.length > 0 ? (
                    <div className="flex flex-col gap-2 max-h-36 overflow-y-auto pr-1">
                      {diaryLog.map((item) => (
                        <div key={item.movieId} className="flex items-center gap-2 bg-black/20 border border-white/5 p-1 rounded hover:bg-black/40 transition-colors">
                          <div className="w-8 h-10 bg-white/5 rounded overflow-hidden flex-shrink-0 relative">
                            {item.poster_path ? (
                              /* eslint-disable-next-line @next/next/no-img-element */
                              <img
                                src={item.poster_path.startsWith('http') ? item.poster_path : `https://image.tmdb.org/t/p/w92${item.poster_path}`}
                                alt={item.title}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-[8px] text-white/30 uppercase">
                                {item.title[0]}
                              </div>
                            )}
                          </div>
                          <div className="min-w-0 flex-grow">
                            <Link
                              href={`/movie/${item.movieId}`}
                              onClick={() => setShowDropdown(false)}
                              className="text-[11px] font-bold text-white leading-tight block hover:text-[#E8FF00] transition-colors truncate"
                            >
                              {item.title}
                            </Link>
                            <span className="text-[8px] text-gray-500 block">Watched {new Date(item.watchedAt).toLocaleDateString()}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-4 bg-black/10 border border-white/5 rounded">
                      <span className="text-[10px] text-gray-500 leading-normal block">No movies logged yet.</span>
                    </div>
                  )}
                </div>

                <div className="space-y-1.5 pt-1 border-t border-white/5">
                  <button
                    onClick={() => {
                      setShowDropdown(false);
                      router.push('/profile');
                    }}
                    className="w-full text-left text-xs text-white/80 hover:text-[#E8FF00] py-1 transition-colors"
                  >
                    👤 My Profile
                  </button>
                  <button
                    onClick={() => {
                      setShowDropdown(false);
                      router.push('/watchlist');
                    }}
                    className="w-full text-left text-xs text-white/80 hover:text-[#E8FF00] py-1 transition-colors"
                  >
                    🎬 My Watchlist
                  </button>
                  <button
                    onClick={handleLogout}
                    className="w-full text-left text-xs text-red-400 hover:text-red-300 py-1 transition-colors font-semibold"
                  >
                    Log Out
                  </button>
                </div>
              </div>
            )}
          </div>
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
    </nav>
  );
}

