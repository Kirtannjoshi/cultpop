'use client';

import { useState, useEffect, Suspense } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { signIn, useSession } from 'next-auth/react';
import { motion } from 'framer-motion';
import { AlertCircle, Eye, EyeOff, Loader2, Star, Film } from 'lucide-react';
import toast from 'react-hot-toast';
import { API_URL } from '@/lib/config';
import { useTheme } from '@/components/ThemeProvider';

// Curated cinephile diary showcase with TMDB artwork + local SVG fallback
const CINEPHILE_DIARY_SHOWCASE = [
  {
    id: 1,
    title: 'Dune: Part Two',
    year: '2024',
    posterUrl: 'https://image.tmdb.org/t/p/w500/1pdfLvkbY9ohJlCjQH2CZjjYVvJ.jpg',
    fallbackSvg: '/auth/poster-01.svg',
    director: 'Denis Villeneuve',
    stars: '5.0',
    tag: 'IMAX 70mm',
    user: 'cinemaniac',
    review: 'A staggering achievement in world-building and sound design.',
  },
  {
    id: 2,
    title: 'Oppenheimer',
    year: '2023',
    posterUrl: 'https://image.tmdb.org/t/p/w500/8Gxv8gSFCU0XGDykEGv7zR1n2ua.jpg',
    fallbackSvg: '/auth/poster-02.svg',
    director: 'Christopher Nolan',
    stars: '5.0',
    tag: 'Rewatch',
    user: 'orion_films',
    review: 'Relentless kinetic momentum. Bureaucratic hearings turned into a thriller.',
  },
  {
    id: 3,
    title: 'Parasite',
    year: '2019',
    posterUrl: 'https://image.tmdb.org/t/p/w500/7IiTTgloJzvGI1TAYymCfbfl3vT.jpg',
    fallbackSvg: '/auth/poster-03.svg',
    director: 'Bong Joon-ho',
    stars: '5.0',
    tag: 'Masterpiece',
    user: 'seoul_cine',
    review: 'Surgical precision in pacing, framing, and tonal shifts.',
  },
  {
    id: 4,
    title: 'Blade Runner 2049',
    year: '2017',
    posterUrl: 'https://image.tmdb.org/t/p/w500/gajva2L0rPYkEWjzgFlBXCAVBE5.jpg',
    fallbackSvg: '/auth/poster-04.svg',
    director: 'Denis Villeneuve',
    stars: '4.5',
    tag: 'Archival pick',
    user: 'synthwave_eye',
    review: 'Every frame is a painted canvas. Roger Deakins at his zenith.',
  },
  {
    id: 5,
    title: 'Interstellar',
    year: '2014',
    posterUrl: 'https://image.tmdb.org/t/p/w500/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg',
    fallbackSvg: '/auth/poster-05.svg',
    director: 'Christopher Nolan',
    stars: '5.0',
    tag: '70mm print',
    user: 'cosmos_log',
    review: 'A cosmic epic anchored by Hans Zimmer and human devotion.',
  },
  {
    id: 6,
    title: 'Poor Things',
    year: '2023',
    posterUrl: 'https://image.tmdb.org/t/p/w500/kCGlIMHnOm8JPXq3rXM6c5wMxcT.jpg',
    fallbackSvg: '/auth/poster-06.svg',
    director: 'Yorgos Lanthimos',
    stars: '4.5',
    tag: 'First watch',
    user: 'art_house',
    review: 'Dazzling production design and fearless comedic invention.',
  },
];

const BLUR_PLACEHOLDER =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAQAAAAGCAYAAADkOT5CAAAAE0lEQVR42mNk+M9QzwAEjAwMDAwAFr4C/fK1KxAAAAAASUVORK5CYII=';

function getFriendlyOAuthErrorMessage(error: string | null): string | null {
  if (!error) return null;
  switch (error.toLowerCase()) {
    case 'oauthsignin':
    case 'oauthcallback':
    case 'oauthcreateaccount':
      return 'Google sign-in was canceled or could not be completed. Please try again.';
    case 'accessdenied':
      return 'Google sign-in was canceled or denied. Please ensure your Google email is verified and try again.';
    case 'configuration':
      return 'There was a temporary configuration issue with Google sign-in. Please contact support.';
    case 'verification':
      return 'The sign-in request expired. Please try signing in again.';
    default:
      return 'Unable to complete sign-in. Please try again.';
  }
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { resolvedTheme } = useTheme();
  const { status } = useSession();
  const oauthError = searchParams?.get('error') || null;
  const friendlyError = getFriendlyOAuthErrorMessage(oauthError);

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [loadingGoogle, setLoadingGoogle] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeDiaryIndex, setActiveDiaryIndex] = useState(0);
  const [failedPosters, setFailedPosters] = useState<Record<number, boolean>>({});

  useEffect(() => {
    if (status === 'authenticated') {
      router.replace('/profile');
    }
  }, [status, router]);

  const handleCredentialsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);

    const cleanUsername = username.trim().toLowerCase();
    if (!cleanUsername) {
      setAuthError('Please enter your username.');
      return;
    }
    if (!password) {
      setAuthError('Please enter your password.');
      return;
    }

    setIsSubmitting(true);

    try {
      try {
        const backendRes = await fetch(`${API_URL}/api/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username: cleanUsername, password }),
        });

        const backendData = await backendRes.json();

        if (backendRes.status === 429) {
          const msg = backendData.message || 'Too many attempts. Account locked for 15 minutes.';
          setAuthError(msg);
          setIsSubmitting(false);
          return;
        }

        if (!backendRes.ok) {
          const msg = backendData.message || 'Invalid username or password.';
          setAuthError(msg);
          setIsSubmitting(false);
          return;
        }

        if (backendData.token) {
          localStorage.setItem('cultpop_token', backendData.token);
        }
        if (backendData.user) {
          localStorage.setItem('cultpop_user', JSON.stringify(backendData.user));
          if (backendData.user.username) {
            localStorage.setItem('username', backendData.user.username);
          }
        }
      } catch (err: any) {
        console.warn('Backend login preflight error:', err);
      }

      const res = await signIn('credentials', {
        redirect: false,
        username: cleanUsername,
        password,
      });

      if (res?.error) {
        if (res.error.toLowerCase().includes('locked')) {
          setAuthError(res.error);
        } else if (res.error.toLowerCase().includes('network') || res.error.toLowerCase().includes('attempts')) {
          setAuthError(res.error);
        } else {
          setAuthError('Invalid username or password.');
        }
        setIsSubmitting(false);
        return;
      }

      toast.success(`Signed in as @${cleanUsername}`);
      router.push('/profile');
    } catch {
      setAuthError('Invalid username or password.');
      setIsSubmitting(false);
    }
  };

  const handleGoogleSignIn = () => {
    setLoadingGoogle(true);
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    signIn('google', { callbackUrl: origin ? `${origin}/profile` : '/profile' });
  };

  const displayedError = authError || friendlyError;

  return (
    <div className="w-full min-h-dvh bg-[var(--background)] text-[var(--text-primary)] flex flex-col justify-center items-center p-4 sm:p-6 lg:p-12 relative overflow-y-auto select-none">
      
      {/* Main Centered Content Container */}
      <div className="w-full max-w-6xl my-auto flex flex-col lg:flex-row items-center justify-center gap-10 lg:gap-16 py-8">

        {/* 1. EDITORIAL FILM POSTER & LOG SHOWCASE (Desktop lg+) */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="hidden lg:flex flex-col w-full max-w-lg xl:max-w-xl shrink-0"
        >
          {/* Editorial header */}
          <div className="mb-6 space-y-2">
            <div className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent)]" />
              <span className="text-xs font-medium text-[var(--text-secondary)]">
                Film diary
              </span>
            </div>
            <h2 className="text-3xl xl:text-4xl font-medium tracking-[-0.02em] text-[var(--text-primary)] font-display leading-[1.08]">
              Log what you watch, share your taste
            </h2>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              Record films in your diary, rate with stars, follow directors and actors, and browse community notes.
            </p>
          </div>

          {/* 3x2 Expressive Poster Grid */}
          <div className="grid grid-cols-3 gap-4">
            {CINEPHILE_DIARY_SHOWCASE.map((entry, idx) => {
              const isActive = activeDiaryIndex === idx;
              const useFallback = failedPosters[entry.id];
              return (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => setActiveDiaryIndex(idx)}
                  className="group text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded-[12px] cursor-pointer"
                >
                  <div
                    className={`relative aspect-[2/3] w-full rounded-[12px] overflow-hidden border transition-[border-color] duration-150 bg-[var(--surface)] ${
                      isActive
                        ? 'border-[var(--accent)]'
                        : 'border-[var(--border-subtle)] group-hover:border-[var(--border)]'
                    }`}
                  >
                    {!useFallback ? (
                      <Image
                        src={entry.posterUrl}
                        alt={entry.title}
                        fill
                        unoptimized
                        priority={idx < 3}
                        placeholder="blur"
                        blurDataURL={BLUR_PLACEHOLDER}
                        onError={() => setFailedPosters((prev) => ({ ...prev, [entry.id]: true }))}
                        sizes="180px"
                        className="object-cover"
                      />
                    ) : (
                      <Image
                        src={entry.fallbackSvg}
                        alt={entry.title}
                        fill
                        className="object-cover"
                      />
                    )}

                    {/* Signature 6px dot on active film */}
                    {isActive && (
                      <span className="absolute top-2 left-2 w-2 h-2 rounded-full bg-[var(--accent)] ring-2 ring-black/60" />
                    )}

                    {/* Clean tabular star rating */}
                    <div className="absolute top-2 right-2 bg-black/75 text-[#e5a93c] px-1.5 py-0.5 rounded-[4px] text-xs font-medium tabular-nums flex items-center gap-1 border border-white/10">
                      <Star size={11} strokeWidth={1.5} fill="currentColor" />
                      <span>{entry.stars}</span>
                    </div>
                  </div>

                  <div className="mt-2 px-0.5">
                    <p
                      className={`text-xs font-medium truncate transition-colors duration-150 ${
                        isActive ? 'text-[var(--accent)]' : 'text-[var(--text-primary)] group-hover:text-[var(--accent)]'
                      }`}
                    >
                      {entry.title}
                    </p>
                    <p className="text-xs text-[var(--text-muted)] tabular-nums">
                      {entry.year}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Active Film Log Note */}
          {(() => {
            const activeEntry = CINEPHILE_DIARY_SHOWCASE[activeDiaryIndex] || CINEPHILE_DIARY_SHOWCASE[0];
            return (
              <div className="mt-5 p-4 rounded-[12px] bg-[var(--surface)] border border-[var(--border-subtle)] flex items-start justify-between gap-4">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-medium text-[var(--text-primary)]">{activeEntry.title}</span>
                    <span className="text-[var(--text-muted)]">·</span>
                    <span className="text-[var(--text-secondary)]">Dir. {activeEntry.director}</span>
                    <span className="px-2 py-0.5 rounded-[4px] bg-[var(--surface-elevated)] border border-[var(--border-subtle)] text-[var(--text-secondary)]">
                      {activeEntry.tag}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                    &ldquo;{activeEntry.review}&rdquo; <span className="text-[var(--text-muted)]">— @{activeEntry.user}</span>
                  </p>
                </div>
                <Film size={16} strokeWidth={1.5} className="text-[var(--text-muted)] shrink-0 mt-0.5" />
              </div>
            );
          })()}
        </motion.div>

        {/* 2. AUTHENTICATION CONTAINER */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.05, ease: [0.22, 1, 0.36, 1] }}
          className="w-full max-w-sm sm:max-w-md flex flex-col justify-center z-10"
        >
          
          {/* Main Form Card */}
          <div className="bg-[var(--surface)] border border-[var(--border)] rounded-[16px] p-6 sm:p-8">
            
            {/* Wordmark centered */}
            <div className="flex justify-center mb-6">
              <Link href="/" className="inline-block focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded-[6px]" aria-label="CultPop Home">
                <Image
                  src={resolvedTheme === 'light' ? '/brand/logo/wordmark-on-light.svg' : '/brand/logo/wordmark-on-dark.svg'}
                  alt="CultPop"
                  width={140}
                  height={32}
                  priority
                  className="w-auto h-7 sm:h-8 object-contain hover:opacity-85 transition-opacity duration-150"
                />
              </Link>
            </div>

            <div className="text-center mb-6">
              <h1 className="font-display text-2xl font-medium text-[var(--text-primary)] tracking-tight">
                Sign in to CultPop
              </h1>
              <p className="text-xs text-[var(--text-secondary)] mt-1">
                Log every movie you watch
              </p>
            </div>

            {/* Inline Error Alert */}
            {displayedError && (
              <motion.div
                role="alert"
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-5 flex items-start gap-2.5 p-3 rounded-[8px] bg-[var(--error)]/10 border border-[var(--error)]/30 text-[var(--error)] text-xs leading-relaxed"
              >
                <AlertCircle size={16} strokeWidth={1.5} className="shrink-0 mt-0.5" />
                <span>{displayedError}</span>
              </motion.div>
            )}

            {/* 1. Continue with Google Button */}
            <motion.button
              type="button"
              disabled={loadingGoogle || isSubmitting}
              whileTap={{ scale: 0.98 }}
              transition={{ duration: 0.12, ease: [0.22, 1, 0.36, 1] }}
              onClick={handleGoogleSignIn}
              className="w-full h-10 px-4 bg-[var(--surface-elevated)] hover:bg-[var(--background)] border border-[var(--border)] text-[var(--text-primary)] font-medium text-sm rounded-[8px] transition-colors duration-150 flex items-center justify-center gap-3 cursor-pointer disabled:opacity-50"
            >
              <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0">
                <path
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  fill="#4285F4"
                />
                <path
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  fill="#34A853"
                />
                <path
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  fill="#FBBC05"
                />
                <path
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  fill="#EA4335"
                />
              </svg>
              <span>{loadingGoogle ? 'Connecting to Google...' : 'Continue with Google'}</span>
            </motion.button>

            {/* 2. Divider */}
            <div className="relative my-5">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-[var(--border-subtle)]" />
              </div>
              <div className="relative flex justify-center text-xs">
                <span className="bg-[var(--surface)] px-3 text-[var(--text-muted)]">or use a username</span>
              </div>
            </div>

            {/* 3. Credentials Login Form */}
            <form onSubmit={handleCredentialsSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="username"
                  className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5"
                >
                  Username
                </label>
                <input
                  id="username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="your_username"
                  autoComplete="username"
                  required
                  className="w-full h-10 bg-[var(--background)] border border-[var(--border)] focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)] text-[var(--text-primary)] text-sm rounded-[8px] px-3.5 outline-none transition-colors duration-150"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="password"
                    className="block text-xs font-medium text-[var(--text-secondary)]"
                  >
                    Password
                  </label>
                </div>
                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Password"
                    autoComplete="current-password"
                    required
                    className="w-full h-10 bg-[var(--background)] border border-[var(--border)] focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)] text-[var(--text-primary)] text-sm rounded-[8px] px-3.5 pr-10 outline-none transition-colors duration-150"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors duration-150 cursor-pointer"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff size={16} strokeWidth={1.5} /> : <Eye size={16} strokeWidth={1.5} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting || loadingGoogle}
                className="w-full h-10 px-4 bg-[var(--accent)] hover:bg-[var(--primary-hover)] disabled:opacity-50 text-white font-medium text-sm rounded-[8px] shadow-[inset_0_1px_0_rgba(255,255,255,0.14)] transition-colors duration-150 flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed mt-2"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 size={16} strokeWidth={1.5} className="animate-spin" />
                    <span>Signing in...</span>
                  </>
                ) : (
                  <span>Sign in</span>
                )}
              </button>
            </form>
          </div>

          {/* Secondary Card (Sign Up Prompt) */}
          <div className="bg-[var(--surface)] border border-[var(--border)] rounded-[12px] p-4 mt-3 text-center">
            <span className="text-xs text-[var(--text-secondary)]">Don&apos;t have an account? </span>
            <Link
              href="/signup"
              className="text-xs text-[var(--accent)] hover:underline font-medium transition-colors duration-150 ml-1"
            >
              Sign up
            </Link>
          </div>

          {/* Terms & Privacy Notice */}
          <p className="text-xs text-[var(--text-muted)] text-center mt-4 leading-relaxed text-balance">
            By continuing, you agree to CultPop&apos;s{' '}
            <Link
              href="/terms"
              className="text-[var(--text-secondary)] hover:text-[var(--accent)] underline underline-offset-2 transition-colors duration-150 whitespace-nowrap"
            >
              Terms of&nbsp;Service
            </Link>{' '}
            and{' '}
            <Link
              href="/privacy"
              className="text-[var(--text-secondary)] hover:text-[var(--accent)] underline underline-offset-2 transition-colors duration-150 whitespace-nowrap"
            >
              Privacy&nbsp;Policy
            </Link>
            .
          </p>

          {/* TMDB Attribution Line */}
          <p className="text-xs text-[var(--text-muted)] text-center mt-3 leading-relaxed">
            This product uses the TMDB API but is not endorsed or certified by{' '}
            <a
              href="https://www.themoviedb.org"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] underline underline-offset-2 transition-colors duration-150"
            >
              TMDB
            </a>
            .
          </p>

        </motion.div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="w-full min-h-dvh bg-[var(--background)] flex items-center justify-center">
          <div className="w-8 h-8 rounded-full border-2 border-t-[var(--accent)] border-[var(--border)] animate-spin" />
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
