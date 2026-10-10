'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { signIn, useSession } from 'next-auth/react';
import toast from 'react-hot-toast';
import { API_URL } from '@/lib/config';

interface MediaItem {
  id: string | number;
  title: string;
  coverUrl: string;
  type: 'movie' | 'game' | 'music' | 'book';
}

const FALLBACK_MEDIA: MediaItem[] = [
  { id: 'm1', title: 'Oppenheimer', coverUrl: 'https://image.tmdb.org/t/p/w342/8Gxv8gSFCU0XGDykEGv7zR1n2ua.jpg', type: 'movie' },
  { id: 'm2', title: 'Interstellar', coverUrl: 'https://image.tmdb.org/t/p/w342/gEU2QvHOm56rjOTaN6zCDm2fh5D.jpg', type: 'movie' },
  { id: 'm3', title: 'Dune: Part Two', coverUrl: 'https://image.tmdb.org/t/p/w342/czemb521wE19Cc7PjGsW73X5nCl.jpg', type: 'movie' },
  { id: 'm4', title: 'Inception', coverUrl: 'https://image.tmdb.org/t/p/w342/o0IWdhOXilq1w3muewHQU6tU8nK.jpg', type: 'movie' },
  { id: 'g1', title: 'Cyberpunk 2077', coverUrl: 'https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/1091500/library_600x900.jpg', type: 'game' },
  { id: 'g2', title: 'Elden Ring', coverUrl: 'https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/1245620/library_600x900.jpg', type: 'game' },
  { id: 'mu1', title: 'Random Access Memories - Daft Punk', coverUrl: 'https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/a4/96/97/a49697a6-aa4b-6d42-ef49-34ef84a1e94b/886444026365.jpg/600x600bb.jpg', type: 'music' },
  { id: 'b1', title: '1984 - George Orwell', coverUrl: 'https://covers.openlibrary.org/b/id/12648792-L.jpg', type: 'book' },
  { id: 'b2', title: 'Dune - Frank Herbert', coverUrl: 'https://covers.openlibrary.org/b/id/10134704-L.jpg', type: 'book' }
];

export default function AuthPage() {
  const router = useRouter();
  const [isSignUp, setIsSignUp] = useState(false);
  const [usernameInput, setUsernameInput] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const { data: session, status } = useSession();

  const [col1, setCol1] = useState<MediaItem[]>([]);
  const [col2, setCol2] = useState<MediaItem[]>([]);
  const [col3, setCol3] = useState<MediaItem[]>([]);

  useEffect(() => {
    const savedUser = localStorage.getItem('cultpop_user');
    if (savedUser) {
      router.push('/library');
    }
  }, [router]);

  useEffect(() => {
    const syncGoogleAuth = async () => {
      if (session?.user && !localStorage.getItem('cultpop_token')) {
        setLoading(true);
        try {
          const res = await fetch(`${API_URL}/api/auth/google`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
              email: session.user.email,
              name: session.user.name 
            })
          });
          const data = await res.json();
          if (res.ok) {
            localStorage.setItem('cultpop_token', data.token);
            localStorage.setItem('cultpop_user', JSON.stringify(data.user));
            window.dispatchEvent(new Event('storage'));
            router.push('/library');
          } else {
            setAuthError(data.error || 'Google Authentication Failed');
          }
        } catch {
          setAuthError('Failed to connect to authentication server');
        } finally {
          setLoading(false);
        }
      }
    };
    
    if (status === 'authenticated') {
      syncGoogleAuth();
    }
  }, [session, status, router]);

  useEffect(() => {
    const shuffled = [...FALLBACK_MEDIA].sort(() => 0.5 - Math.random());
    setCol1(shuffled.filter((_, i) => i % 3 === 0));
    setCol2(shuffled.filter((_, i) => i % 3 === 1));
    setCol3(shuffled.filter((_, i) => i % 3 === 2));
  }, []);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setLoading(true);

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
        setLoading(false);
        return;
      }

      localStorage.setItem('cultpop_token', data.token);
      localStorage.setItem('cultpop_user', JSON.stringify(data.user));
      window.dispatchEvent(new Event('storage'));
      router.push('/library');
    } catch {
      setAuthError('Failed to connect to authentication server.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full min-h-screen bg-[#0B0B0C] flex flex-col md:flex-row text-[#F2F2F0] overflow-hidden relative">
      <style>{`
        @keyframes scrollUpSlow {
          0% { transform: translateY(0); }
          100% { transform: translateY(-50%); }
        }
        @keyframes scrollDownSlow {
          0% { transform: translateY(-50%); }
          100% { transform: translateY(0); }
        }
        .animate-scroll-up {
          animation: scrollUpSlow 60s linear infinite;
        }
        .animate-scroll-down {
          animation: scrollDownSlow 60s linear infinite;
        }
        .mask-gradient {
          mask-image: linear-gradient(to bottom, transparent 0%, black 10%, black 90%, transparent 100%);
          -webkit-mask-image: linear-gradient(to bottom, transparent 0%, black 10%, black 90%, transparent 100%);
        }
      `}</style>

      {/* Poster-Wall Matrix Background (Desktop) */}
      <div className="hidden md:block md:w-1/2 lg:w-[55%] relative h-screen overflow-hidden mask-gradient bg-[#0B0B0C] select-none">
        <div className="grid grid-cols-3 gap-3 px-4 h-[200%] w-full">
          <div className="flex flex-col gap-3 animate-scroll-up">
            {[...col1, ...col1].map((item, i) => (
              <div key={`c1-${i}`} className="relative w-full aspect-[2/3] rounded-[12px] overflow-hidden bg-[#141416] border border-[#26262A]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={item.coverUrl} alt={item.title} className="w-full h-full object-cover opacity-75" />
              </div>
            ))}
          </div>

          <div className="flex flex-col gap-3 animate-scroll-down">
            {[...col2, ...col2].map((item, i) => (
              <div key={`c2-${i}`} className="relative w-full aspect-[2/3] rounded-[12px] overflow-hidden bg-[#141416] border border-[#26262A]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={item.coverUrl} alt={item.title} className="w-full h-full object-cover opacity-75" />
              </div>
            ))}
          </div>

          <div className="flex flex-col gap-3 animate-scroll-up">
            {[...col3, ...col3].map((item, i) => (
              <div key={`c3-${i}`} className="relative w-full aspect-[2/3] rounded-[12px] overflow-hidden bg-[#141416] border border-[#26262A]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={item.coverUrl} alt={item.title} className="w-full h-full object-cover opacity-75" />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right Form Container */}
      <div className="w-full md:w-1/2 lg:w-[45%] flex flex-col justify-between p-6 sm:p-10 md:p-12 bg-[#0B0B0C] relative z-30 min-h-screen">
        <div className="max-w-md w-full mx-auto my-auto space-y-6 bg-[#141416] p-6 sm:p-8 rounded-[12px] border border-[#26262A]">
          
          <div>
            <Link href="/" className="inline-block mb-4 focus:outline-none">
              <span className="font-display text-2xl font-extrabold tracking-tight text-[#F2F2F0]">
                Cult<span className="text-[#D4F000]">Pop</span>
              </span>
            </Link>

            <h1 className="text-2xl font-bold text-[#F2F2F0]">
              {isSignUp ? 'Create your account' : 'Welcome back'}
            </h1>
            <p className="text-xs text-[#A1A1A6] mt-1">
              Your personal pop-culture logbook for movies, TV, music, books, and games.
            </p>
          </div>

          {/* Tab Switcher */}
          <div className="grid grid-cols-2 p-1 bg-[#0B0B0C] rounded-[8px] border border-[#26262A]">
            <button
              type="button"
              onClick={() => { setAuthError(null); setIsSignUp(false); }}
              className={`py-1.5 text-xs font-semibold rounded-[8px] transition-colors cursor-pointer ${
                !isSignUp ? 'bg-[#D4F000] text-[#0B0B0C]' : 'text-[#A1A1A6] hover:text-[#F2F2F0]'
              }`}
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={() => { setAuthError(null); setIsSignUp(true); }}
              className={`py-1.5 text-xs font-semibold rounded-[8px] transition-colors cursor-pointer ${
                isSignUp ? 'bg-[#D4F000] text-[#0B0B0C]' : 'text-[#A1A1A6] hover:text-[#F2F2F0]'
              }`}
            >
              Create account
            </button>
          </div>

          {authError && (
            <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-xs p-3 rounded-[8px]">
              {authError}
            </div>
          )}

          {/* Login: Google + Email Only */}
          <div className="space-y-4">
            <button
              type="button"
              onClick={() => signIn('google', { callbackUrl: '/library' })}
              className="w-full py-2.5 bg-[#0B0B0C] hover:bg-[#1C1C20] border border-[#26262A] text-[#F2F2F0] font-medium text-xs rounded-[8px] transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <svg viewBox="0 0 24 24" className="w-4 h-4">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
              </svg>
              Continue with Google
            </button>

            <div className="relative flex items-center justify-center my-2">
              <div className="border-t border-[#26262A] w-full" />
              <span className="absolute bg-[#141416] px-2 text-[10px] text-[#A1A1A6]">or</span>
            </div>

            <form onSubmit={handleAuthSubmit} className="space-y-3">
              <div>
                <label className="text-xs text-[#A1A1A6] block mb-1">Username or email</label>
                <input
                  type="text"
                  required
                  placeholder="Enter username or email"
                  value={usernameInput}
                  onChange={(e) => setUsernameInput(e.target.value)}
                  className="w-full bg-[#0B0B0C] border border-[#26262A] focus:border-[#D4F000] rounded-[8px] px-3 py-2 text-xs text-[#F2F2F0] placeholder-[#A1A1A6]/50 outline-none transition-colors"
                />
              </div>

              {isSignUp && (
                <div>
                  <label className="text-xs text-[#A1A1A6] block mb-1">Email address</label>
                  <input
                    type="email"
                    required
                    placeholder="Enter email address"
                    value={emailInput}
                    onChange={(e) => setEmailInput(e.target.value)}
                    className="w-full bg-[#0B0B0C] border border-[#26262A] focus:border-[#D4F000] rounded-[8px] px-3 py-2 text-xs text-[#F2F2F0] placeholder-[#A1A1A6]/50 outline-none transition-colors"
                  />
                </div>
              )}

              <div>
                <label className="text-xs text-[#A1A1A6] block mb-1">Password</label>
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  className="w-full bg-[#0B0B0C] border border-[#26262A] focus:border-[#D4F000] rounded-[8px] px-3 py-2 text-xs text-[#F2F2F0] placeholder-[#A1A1A6]/50 outline-none transition-colors"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 bg-[#D4F000] hover:bg-[#c2dc00] text-[#0B0B0C] font-semibold text-xs rounded-[8px] transition-colors cursor-pointer disabled:opacity-50 mt-2"
              >
                {loading ? 'Authenticating...' : isSignUp ? 'Create account' : 'Sign in'}
              </button>
            </form>
          </div>

        </div>

        <div className="text-center text-[11px] text-[#A1A1A6] mt-4">
          CultPop Media Library
        </div>
      </div>
    </div>
  );
}
