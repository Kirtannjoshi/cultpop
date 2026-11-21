'use client';

import { useState, useEffect, Suspense } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { signIn, useSession } from 'next-auth/react';
import { motion } from 'framer-motion';
import { AlertCircle, Film } from 'lucide-react';
import toast from 'react-hot-toast';
import { API_URL } from '@/lib/config';

// 10 Static Movie Posters located in /public/auth/
const STATIC_POSTERS = [
  { id: 1, src: '/auth/poster-1.jpg', alt: 'Cinema Poster 1' },
  { id: 2, src: '/auth/poster-2.jpg', alt: 'Cinema Poster 2' },
  { id: 3, src: '/auth/poster-3.jpg', alt: 'Cinema Poster 3' },
  { id: 4, src: '/auth/poster-4.jpg', alt: 'Cinema Poster 4' },
  { id: 5, src: '/auth/poster-5.jpg', alt: 'Cinema Poster 5' },
  { id: 6, src: '/auth/poster-6.jpg', alt: 'Cinema Poster 6' },
  { id: 7, src: '/auth/poster-7.jpg', alt: 'Cinema Poster 7' },
  { id: 8, src: '/auth/poster-8.jpg', alt: 'Cinema Poster 8' },
  { id: 9, src: '/auth/poster-9.jpg', alt: 'Cinema Poster 9' },
  { id: 10, src: '/auth/poster-10.jpg', alt: 'Cinema Poster 10' },
];

// Base64 blur placeholder (dark charcoal placeholder)
const BLUR_PLACEHOLDER =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAQAAAAGCAYAAADkOT5CAAAAE0lEQVR42mNk+M9QzwAEjAwMDAwAFr4C/fK1KxAAAAAASUVORK5CYII=';

function getFriendlyOAuthErrorMessage(error: string | null): string | null {
  if (!error) return null;
  switch (error.toLowerCase()) {
    case 'oauthsignin':
    case 'oauthcallback':
    case 'accessdenied':
    case 'oauthcreateaccount':
      return 'Google sign-in was canceled or could not be completed. Please try again.';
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
  const oauthError = searchParams?.get('error') || null;
  const friendlyError = getFriendlyOAuthErrorMessage(oauthError);

  const [loading, setLoading] = useState(false);
  const [posterErrors, setPosterErrors] = useState<Record<number, boolean>>({});
  const { data: session, status } = useSession();

  // If already authenticated, redirect to profile
  useEffect(() => {
    try {
      const savedUser = localStorage.getItem('cultpop_user');
      if (savedUser) {
        router.push('/profile');
      }
    } catch {}
  }, [router]);

  // Synchronize Google OAuth session to client storage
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
              name: session.user.name,
            }),
          });
          const data = await res.json();
          if (res.ok) {
            localStorage.setItem('cultpop_token', data.token);
            localStorage.setItem('cultpop_user', JSON.stringify(data.user));
            localStorage.setItem('cultpop_conn_google', session.user.email || 'true');
            window.dispatchEvent(new Event('storage'));
            toast.success(`Welcome back, ${data.user.username || 'Explorer'}!`);
            router.push('/profile');
            return;
          }
        } catch {
          // Graceful fallback to client session when backend is in local/offline mode
        }

        const username = session.user.name || session.user.email?.split('@')[0] || 'CultPop Explorer';
        const fallbackUser = {
          _id: 'google_' + (session.user.email || 'user').replace(/[^a-zA-Z0-9]/g, '_'),
          id: 'google_' + (session.user.email || 'user').replace(/[^a-zA-Z0-9]/g, '_'),
          username,
          email: session.user.email,
          image: session.user.image,
          authProvider: 'google',
          createdAt: new Date().toISOString(),
        };
        const fallbackToken = 'cp_google_sess_' + Math.random().toString(36).substring(2);
        localStorage.setItem('cultpop_token', fallbackToken);
        localStorage.setItem('cultpop_user', JSON.stringify(fallbackUser));
        localStorage.setItem('cultpop_conn_google', session.user.email || 'true');
        window.dispatchEvent(new Event('storage'));
        toast.success(`Signed in as ${username}`);
        router.push('/profile');
        setLoading(false);
      }
    };

    if (status === 'authenticated') {
      syncGoogleAuth();
    }
  }, [session, status, router]);

  const handleGoogleSignIn = () => {
    setLoading(true);
    signIn('google', { callbackUrl: '/profile' });
  };

  const handlePosterError = (id: number) => {
    setPosterErrors((prev) => ({ ...prev, [id]: true }));
  };

  return (
    <div className="w-full min-h-screen bg-[#0B0A09] flex flex-col lg:flex-row items-center justify-center p-4 sm:p-6 lg:p-12 relative overflow-hidden select-none">
      
      {/* ═══════════════════════════════════════════════════════════ */}
      {/* 1. POSTER COLLAGE (Hidden below lg breakpoint)              */}
      {/* ═══════════════════════════════════════════════════════════ */}
      <div className="hidden lg:grid grid-cols-5 gap-3 w-full max-w-2xl shrink-0 opacity-80 pointer-events-none mr-8">
        {STATIC_POSTERS.map((poster, index) => {
          const hasError = posterErrors[poster.id];
          return (
            <div
              key={poster.id}
              className="relative aspect-[2/3] w-full rounded-xl overflow-hidden border border-white/10 bg-gradient-to-br from-[#181512] to-[#0B0A09] shadow-lg"
            >
              {!hasError ? (
                <Image
                  src={poster.src}
                  alt={poster.alt}
                  width={200}
                  height={300}
                  placeholder="blur"
                  blurDataURL={BLUR_PLACEHOLDER}
                  priority={index === 0}
                  onError={() => handlePosterError(poster.id)}
                  className="w-full h-full object-cover"
                />
              ) : (
                /* Fallback to solid gradient tile on error */
                <div className="w-full h-full bg-gradient-to-br from-[#1E1B17] via-[#141210] to-[#0B0A09] flex items-center justify-center text-[#8C857A]">
                  <Film size={20} className="opacity-50" />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* ═══════════════════════════════════════════════════════════ */}
      {/* 2. AUTH CARD (Vertically centered on mobile, aligned on lg) */}
      {/* ═══════════════════════════════════════════════════════════ */}
      <div className="w-full max-w-md my-auto flex flex-col justify-center">
        
        {/* SVG Wordmark above the card */}
        <div className="flex justify-center mb-6">
          <Link href="/" className="inline-block focus:outline-none" aria-label="CultPop Home">
            <Image
              src="/brand/logo/wordmark-on-dark.svg"
              alt="CultPop"
              width={140}
              height={32}
              priority
              className="w-auto h-7 object-contain hover:opacity-90 transition-opacity"
            />
          </Link>
        </div>

        {/* Glass Card Container (WCAG AA Contrast) */}
        <div className="bg-white/5 border border-white/10 rounded-2xl p-6 sm:p-8 backdrop-blur-xl shadow-2xl">
          
          <div className="text-center mb-6">
            <h1 className="font-display text-2xl sm:text-3xl font-black text-[#F2EDE4] tracking-tight">
              Sign in to CultPop
            </h1>
            <p className="text-xs sm:text-sm text-[#B8B0A2] mt-1.5 font-medium">
              Log every movie you watch.
            </p>
          </div>

          {/* Inline Human-Readable OAuth Error Alert */}
          {friendlyError && (
            <motion.div
              role="alert"
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-5 flex items-start gap-2.5 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs leading-relaxed"
            >
              <AlertCircle size={16} className="shrink-0 mt-0.5 text-rose-400" />
              <span>{friendlyError}</span>
            </motion.div>
          )}

          {/* Single "Continue with Google" Action */}
          <div className="space-y-4">
            <motion.button
              type="button"
              disabled={loading}
              whileTap={{ scale: 0.98 }}
              onClick={handleGoogleSignIn}
              className="w-full py-3 px-4 bg-[#141210] hover:bg-[#1E1B17] border border-white/15 hover:border-white/25 text-[#F2EDE4] font-bold text-xs uppercase tracking-wider rounded-xl transition-all shadow-md flex items-center justify-center gap-3 cursor-pointer disabled:opacity-50"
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
              <span>{loading ? 'Connecting to Google...' : 'Continue with Google'}</span>
            </motion.button>

            {/* Terms & Privacy Notice */}
            <p className="text-[11px] text-[#8C857A] text-center pt-2 leading-relaxed">
              By continuing, you agree to CultPop&apos;s{' '}
              <Link
                href="/terms"
                className="text-[#F2EDE4] hover:text-[#FF4B2B] underline underline-offset-2 transition-colors"
              >
                Terms of Service
              </Link>{' '}
              and{' '}
              <Link
                href="/privacy"
                className="text-[#F2EDE4] hover:text-[#FF4B2B] underline underline-offset-2 transition-colors"
              >
                Privacy Policy
              </Link>
              .
            </p>
          </div>
        </div>

        {/* TMDB Attribution Line (Requirement 6) */}
        <p className="text-[10px] text-[#8C857A] text-center mt-6 leading-relaxed">
          This product uses the TMDB API but is not endorsed or certified by{' '}
          <a
            href="https://www.themoviedb.org"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#B8B0A2] hover:text-[#F2EDE4] underline underline-offset-2 transition-colors"
          >
            TMDB
          </a>
          .
        </p>

      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="w-full min-h-screen bg-[#0B0A09] flex items-center justify-center">
          <div className="w-8 h-8 rounded-full border-2 border-t-[#FF4B2B] border-white/10 animate-spin" />
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
