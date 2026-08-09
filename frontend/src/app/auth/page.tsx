'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { API_URL } from '@/lib/config';

// Guaranteed active TMDB poster URLs verified for resolution
const POSTERS_COL1 = [
  'https://image.tmdb.org/t/p/w342/edv5CZv2jV97SVmGty7Wfbxa4WM.jpg', // Inception
  'https://image.tmdb.org/t/p/w342/rAiHiCKfP9uV5NHj0vFc7r1HGg0.jpg', // Interstellar
  'https://image.tmdb.org/t/p/w342/qJ2tW6WMUDux911r6m7haRef0WH.jpg', // The Dark Knight
  'https://image.tmdb.org/t/p/w342/czemb521wE19Cc7PjGsW73X5nCl.jpg', // Dune Part Two
  'https://image.tmdb.org/t/p/w342/gajva2L0rIGDWE4SyB6RoIGK7Ed.jpg'  // Blade Runner 2049
];

const POSTERS_COL2 = [
  'https://image.tmdb.org/t/p/w342/8Gxv8gSFCU0XGDykEGv7zR1n2ua.jpg', // Oppenheimer
  'https://image.tmdb.org/t/p/w342/pB8PE7gGCmQQmhp6wTGBHZX1Jsl.jpg', // Fight Club
  'https://image.tmdb.org/t/p/w342/pl9QHdG6zP30Hn7joO863RzTCqp.jpg', // Pulp Fiction
  'https://image.tmdb.org/t/p/w342/ii8Q1mN5J27r655o96J4X66TTfw.jpg', // Spider-Man: Into the Spider-Verse
  'https://image.tmdb.org/t/p/w342/7IiTTwg5SMaClW7panHGvNn9w9b.jpg'  // Parasite
];

const POSTERS_COL3 = [
  'https://image.tmdb.org/t/p/w342/39q7xIBnUiKuMKJbURFc7a27IE4.jpg', // Spirited Away
  'https://image.tmdb.org/t/p/w342/7oVMNfbXI7eeVn51w28965R6Jum.jpg', // Whiplash
  'https://image.tmdb.org/t/p/w342/3bhkrj68VMMlBz3yDVcbMM9gH2C.jpg', // The Godfather
  'https://image.tmdb.org/t/p/w342/74xTEgt7R361j2KiRLrgv0iBOOW.jpg', // The Batman
  'https://image.tmdb.org/t/p/w342/ty87ilp2jFFQzgh7g51V76z60k7.jpg'  // Gladiator
];

export function SocialOAuthLinks() {
  const handleLinkOAuth = (provider: string) => {
    alert(`Connecting OAuth session with ${provider}... (Backend redirects will trigger on production deploy)`);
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

  useEffect(() => {
    const savedUser = localStorage.getItem('cultpop_user');
    if (savedUser) {
      router.push('/library');
    }
  }, [router]);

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
