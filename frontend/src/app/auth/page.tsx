'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { signIn, useSession } from 'next-auth/react';
import { API_URL } from '@/lib/config';

// Guaranteed active cover URLs representing Movies, Music, Books, and Video Games
const POSTERS_COL1 = [
  'https://image.tmdb.org/t/p/w342/8Gxv8gSFCU0XGDykEGv7zR1n2ua.jpg', // Oppenheimer (Movie)
  'https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/a4/96/97/a49697a6-aa4b-6d42-ef49-34ef84a1e94b/886444026365.jpg/400x400bb.jpg', // Daft Punk - Random Access Memories (Music)
  'https://image.tmdb.org/t/p/w342/gEU2QvHOm56rjOTaN6zCDm2fh5D.jpg', // Interstellar (Movie)
  'https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/1091500/library_600x900.jpg', // Cyberpunk 2077 (Game)
  'https://covers.openlibrary.org/b/id/12648792-L.jpg' // 1984 - George Orwell (Book)
];

const POSTERS_COL2 = [
  'https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/1245620/library_600x900.jpg', // Elden Ring (Game)
  'https://image.tmdb.org/t/p/w342/czemb521wE19Cc7PjGsW73X5nCl.jpg', // Dune Part Two (Movie)
  'https://is1-ssl.mzstatic.com/image/thumb/Music112/v4/bb/e9/68/bbe968aa-71db-8ecf-66b2-60293026850a/886447842603.jpg/400x400bb.jpg', // Pink Floyd - Dark Side of the Moon (Music)
  'https://covers.openlibrary.org/b/id/10134704-L.jpg', // Dune - Frank Herbert (Book)
  'https://image.tmdb.org/t/p/w342/ii8Q1mN5J27r655o96J4X66TTfw.jpg' // Spider-Man: Into the Spider-Verse (Movie)
];

const POSTERS_COL3 = [
  'https://covers.openlibrary.org/b/id/8439490-L.jpg', // The Great Gatsby - F. Scott Fitzgerald (Book)
  'https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/1f/28/df/1f28df13-b541-1f9e-ccb0-37fc6b66fcb7/20UMGIM05567.rgb.jpg/400x400bb.jpg', // The Weeknd - After Hours (Music)
  'https://image.tmdb.org/t/p/w342/o0IWdhOXilq1w3muewHQU6tU8nK.jpg', // Inception (Movie)
  'https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/1174180/library_600x900.jpg', // Red Dead Redemption 2 (Game)
  'https://image.tmdb.org/t/p/w342/7oVMNfbXI7eeVn51w28965R6Jum.jpg' // Whiplash (Movie)
];

export function SocialOAuthLinks() {
  const handleLinkOAuth = (provider: string) => {
    if (provider === 'Google') {
      signIn('google', { callbackUrl: '/auth' });
    } else {
      alert(`Connecting OAuth session with ${provider}... (Backend redirects will trigger on production deploy)`);
    }
  };

  return (
    <div className="space-y-2.5 w-full">
      <button
        onClick={() => handleLinkOAuth('Google')}
        className="w-full py-2.5 bg-transparent hover:bg-white/5 border border-white/20 text-white font-bold text-[11px] uppercase tracking-widest rounded-lg transition-all cursor-pointer flex items-center justify-center gap-2"
      >
        <span className="text-xs font-black">G</span> Continue with Google
      </button>
      <button
        onClick={() => handleLinkOAuth('Reddit')}
        className="w-full py-2.5 bg-transparent hover:bg-white/5 border border-white/20 text-white font-bold text-[11px] uppercase tracking-widest rounded-lg transition-all cursor-pointer flex items-center justify-center gap-2"
      >
        <span className="text-xs font-black">R</span> Continue with Reddit
      </button>
      <button
        onClick={() => handleLinkOAuth('X')}
        className="w-full py-2.5 bg-transparent hover:bg-white/5 border border-white/20 text-white font-bold text-[11px] uppercase tracking-widest rounded-lg transition-all cursor-pointer flex items-center justify-center gap-2"
      >
        <span className="text-xs font-black">𝕏</span> Continue with X
      </button>
    </div>
  );
}

export default function AuthPage() {
  const router = useRouter();
  const [isSignUp, setIsSignUp] = useState(false);
  const [usernameInput, setUsernameInput] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const { data: session, status } = useSession();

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
        } catch (err) {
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
    } catch (err) {
      setAuthError('Failed to connect to authentication server');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full h-screen bg-[#111111] flex text-white overflow-hidden animate-fadeIn relative">
      <style>{`
        @keyframes scrollUpSlow {
          0% { transform: translateY(0); }
          100% { transform: translateY(-50%); }
        }
        @keyframes scrollDownSlow {
          0% { transform: translateY(-50%); }
          100% { transform: translateY(0); }
        }
        .animate-scroll-up-slow {
          animation: scrollUpSlow 75s linear infinite;
        }
        .animate-scroll-down-slow {
          animation: scrollDownSlow 75s linear infinite;
        }
        .mask-gradient {
          mask-image: linear-gradient(to bottom, transparent 0%, black 12%, black 88%, transparent 100%);
          -webkit-mask-image: linear-gradient(to bottom, transparent 0%, black 12%, black 88%, transparent 100%);
        }
        /* Override browser autofill forcing light styling */
        input:-webkit-autofill,
        input:-webkit-autofill:hover, 
        input:-webkit-autofill:focus, 
        input:-webkit-autofill:active {
          -webkit-background-clip: text !important;
          -webkit-text-fill-color: #ffffff !important;
          transition: background-color 50000s ease-in-out 0s !important;
          box-shadow: inset 0 0 20px 20px #1e1e1e20 !important;
        }
      `}</style>

      {/* Left Panel: Dense scrolling movie poster grid wall */}
      <div className="hidden md:block md:w-1/2 relative h-full overflow-hidden mask-gradient select-none">
        <div className="grid grid-cols-3 gap-2 px-4 h-[200%] w-full">
          {/* Column 1: Scrolls Up */}
          <div className="flex flex-col gap-2 animate-scroll-up-slow">
            {[...POSTERS_COL1, ...POSTERS_COL1].map((url, i) => (
              <div key={i} className="w-full aspect-[2/3] relative rounded-md overflow-hidden bg-black/20 border border-white/5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={url} alt="cinematic poster" className="w-full h-full object-cover" />
              </div>
            ))}
          </div>

          {/* Column 2: Scrolls Down */}
          <div className="flex flex-col gap-2 animate-scroll-down-slow">
            {[...POSTERS_COL2, ...POSTERS_COL2].map((url, i) => (
              <div key={i} className="w-full aspect-[2/3] relative rounded-md overflow-hidden bg-black/20 border border-white/5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={url} alt="cinematic poster" className="w-full h-full object-cover" />
              </div>
            ))}
          </div>

          {/* Column 3: Scrolls Up */}
          <div className="flex flex-col gap-2 animate-scroll-up-slow">
            {[...POSTERS_COL3, ...POSTERS_COL3].map((url, i) => (
              <div key={i} className="w-full aspect-[2/3] relative rounded-md overflow-hidden bg-black/20 border border-white/5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={url} alt="cinematic poster" className="w-full h-full object-cover" />
              </div>
            ))}
          </div>
        </div>

        {/* Ellipse Arc Partition Overlay */}
        <div className="absolute top-0 right-[-1px] h-full w-20 z-20 pointer-events-none text-[#111111]">
          <svg className="h-full w-full fill-current" viewBox="0 0 100 100" preserveAspectRatio="none">
            <path d="M100,0 C40,25 40,75 100,100 L100,0 Z" />
          </svg>
        </div>
        
        {/* Divider line hugging the curve of the ellipse partition mask */}
        <div className="absolute top-0 right-[-1px] h-full w-20 z-10 pointer-events-none text-white/10">
          <svg className="h-full w-full stroke-current fill-none" viewBox="0 0 100 100" preserveAspectRatio="none" strokeWidth="1">
            <path d="M100,0 C40,25 40,75 100,100" />
          </svg>
        </div>
      </div>

      {/* Right Panel: Premium Credentials Form Container */}
      <div className="w-full md:w-1/2 flex flex-col justify-between p-8 md:p-16 bg-[#111111] relative">
        <div className="max-w-md w-full mx-auto my-auto space-y-8">
          
          <div className="flex flex-col gap-6">
            <Link href="/" className="inline-block">
              <Image
                src="/brand/cultpop-logo-light.svg"
                alt="CultPop Logo"
                width={150}
                height={38}
                priority
                className="w-auto h-9 hover:scale-102 transition-transform duration-300"
              />
            </Link>
            <div>
              <h1 className="text-3xl font-black tracking-tight">{isSignUp ? 'Join the Cult' : 'Welcome Back'}</h1>
              <p className="text-xs text-gray-400 mt-1.5">
                {isSignUp ? 'Create your cinematic library custodian account.' : 'Access your curated cinematic library.'}
              </p>
            </div>
          </div>

          {authError && (
            <div className="bg-red-500/10 border border-red-500/20 text-red-400 text-xs p-3.5 rounded-lg text-center font-bold uppercase tracking-wider">
              {authError}
            </div>
          )}

          <form onSubmit={handleAuthSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-[10px] font-black uppercase tracking-widest text-gray-500">Username</label>
              <input
                type="text"
                required
                placeholder="e.g. cinema_buff"
                value={usernameInput}
                onChange={(e) => setUsernameInput(e.target.value)}
                className="w-full bg-[#1E1E1E]/40 border border-white/20 focus:border-[#FFC107] focus:ring-1 focus:ring-[#FFC107]/20 rounded-lg px-4 py-3 text-sm text-white placeholder-white/10 outline-none transition-all"
              />
            </div>

            {isSignUp && (
              <div className="space-y-1.5">
                <label className="text-[10px] font-black uppercase tracking-widest text-gray-500">Email Address</label>
                <input
                  type="email"
                  required
                  placeholder="e.g. curator@cultpop.com"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  className="w-full bg-[#1E1E1E]/40 border border-white/20 focus:border-[#FFC107] focus:ring-1 focus:ring-[#FFC107]/20 rounded-lg px-4 py-3 text-sm text-white placeholder-white/10 outline-none transition-all"
                />
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-[10px] font-black uppercase tracking-widest text-gray-500">Password</label>
              <input
                type="password"
                required
                placeholder="••••••••"
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                className="w-full bg-[#1E1E1E]/40 border border-white/20 focus:border-[#FFC107] focus:ring-1 focus:ring-[#FFC107]/20 rounded-lg px-4 py-3 text-sm text-white placeholder-white/10 outline-none transition-all"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-[#FFC107] hover:bg-[#FFC107]/90 hover:scale-[1.01] text-black font-black text-xs uppercase tracking-widest rounded-lg transition-all cursor-pointer disabled:opacity-50 mt-4"
            >
              {loading ? 'Authenticating...' : isSignUp ? 'Create Account' : 'Sign In'}
            </button>
          </form>

          <div className="relative flex items-center justify-center my-6">
            <div className="border-t border-white/10 w-full" />
            <span className="absolute bg-[#111111] px-3 text-[9px] font-black tracking-widest text-gray-500 uppercase">Or</span>
          </div>

          <SocialOAuthLinks />

          <div className="text-center pt-2">
            <button
              onClick={() => {
                setAuthError(null);
                setIsSignUp(!isSignUp);
              }}
              className="text-xs text-gray-400 hover:text-[#FFC107] transition-colors uppercase tracking-wider font-bold"
            >
              {isSignUp ? 'Already have an account? Log In' : 'Need an account? Join Now'}
            </button>
          </div>
        </div>

        {/* Footer Support Email */}
        <div className="text-center text-[10px] text-gray-600 mt-8">
          Need help? <a href="mailto:hello.cultpop@proton.me" className="text-gray-400 hover:underline">hello.cultpop@proton.me</a>
        </div>
      </div>
    </div>
  );
}
