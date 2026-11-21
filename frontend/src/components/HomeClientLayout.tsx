'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  Star,
  Film,
  BookMarked,
  Plus,
  ChevronRight,
  Sparkles,
  CheckCircle2,
  Bell,
  Clock,
  ArrowRight,
} from 'lucide-react';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { QuickLogModal } from './QuickLogModal';
import { trackingService, TrackedItem } from '@/lib/services/trackingService';

interface Movie {
  id: number;
  title: string;
  poster_path: string;
  vote_average?: number;
  release_date?: string;
  overview?: string;
  backdrop_path?: string;
  genres?: { id: number; name: string }[];
}

interface HomeClientLayoutProps {
  trendingMovies: Movie[];
}

export function HomeClientLayout({ trendingMovies = [] }: HomeClientLayoutProps) {
  // Quick Log modal state
  const [logModalOpen, setLogModalOpen] = useState(false);
  const [selectedMovieForLog, setSelectedMovieForLog] = useState<{
    id: number | string;
    title: string;
    type: 'movie';
    posterUrl?: string | null;
    releaseYear?: string | number | null;
  } | null>(null);

  // User logged items state
  const [loggedMovies, setLoggedMovies] = useState<TrackedItem[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  // Refresh user logs from storage
  const refreshUserLogs = () => {
    if (typeof window === 'undefined') return;
    try {
      const watchedIds = JSON.parse(localStorage.getItem('watched_movies') || '[]');
      const ratedMap = JSON.parse(localStorage.getItem('rated_movies') || '{}');
      const metadata = JSON.parse(localStorage.getItem('cultpop_media_metadata') || '{}');

      const logs: TrackedItem[] = watchedIds.map((id: string | number) => {
        const strId = String(id);
        const meta = metadata[strId] || {};
        return {
          id,
          type: 'movie',
          title: meta.title || `Movie #${id}`,
          posterUrl: meta.posterUrl || null,
          releaseYear: meta.releaseYear || null,
          userRating: ratedMap[strId] || null,
          isLogged: true,
        };
      });

      setLoggedMovies(logs);
    } catch {
      setLoggedMovies([]);
    }
    setIsLoaded(true);
  };

  useEffect(() => {
    refreshUserLogs();

    const handleUpdate = () => refreshUserLogs();
    window.addEventListener('storage', handleUpdate);
    window.addEventListener('cultpop_tracking_update', handleUpdate);

    return () => {
      window.removeEventListener('storage', handleUpdate);
      window.removeEventListener('cultpop_tracking_update', handleUpdate);
    };
  }, []);

  const openLogModal = (movie: Movie) => {
    setSelectedMovieForLog({
      id: movie.id,
      title: movie.title,
      type: 'movie',
      posterUrl: movie.poster_path ? `https://image.tmdb.org/t/p/w780${movie.poster_path}` : null,
      releaseYear: movie.release_date ? new Date(movie.release_date).getFullYear() : undefined,
    });
    setLogModalOpen(true);
  };

  const quickMarkWatched = async (movie: Movie, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    await trackingService.logMedia({
      id: movie.id,
      type: 'movie',
      title: movie.title,
      posterUrl: movie.poster_path ? `https://image.tmdb.org/t/p/w780${movie.poster_path}` : null,
      releaseYear: movie.release_date ? new Date(movie.release_date).getFullYear() : undefined,
      isLogged: true,
    });

    toast.success(`Logged "${movie.title}" to your watched list!`);
    refreshUserLogs();
  };

  const heroMovie = trendingMovies[0];

  return (
    <div className="min-h-screen text-[#F2EDE4] w-full selection:bg-[#FF4B2B] selection:text-[#0B0A09] pb-24 md:pb-16">
      
      {/* ═══════════════════════════════════════════════════════════ */}
      {/* 1. HERO SPOTLIGHT — Single Featured Item (No Carousel)      */}
      {/* ═══════════════════════════════════════════════════════════ */}
      {heroMovie && (
        <section className="relative w-full overflow-hidden border-b border-white/10 bg-[#0B0A09]">
          {/* Ambient blurred backdrop background */}
          <div className="absolute inset-0 -z-10 overflow-hidden">
            {heroMovie.backdrop_path ? (
              <Image
                src={`https://image.tmdb.org/t/p/w1280${heroMovie.backdrop_path}`}
                alt={heroMovie.title}
                fill
                priority
                sizes="100vw"
                className="object-cover opacity-25 filter blur-2xl scale-110"
              />
            ) : null}
            {/* Scrim gradients ensuring WCAG AA contrast */}
            <div className="absolute inset-0 bg-gradient-to-t from-[#0B0A09] via-[#0B0A09]/80 to-[#0B0A09]/40" />
            <div className="absolute inset-0 bg-gradient-to-r from-[#0B0A09] via-[#0B0A09]/70 to-transparent" />
          </div>

          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 lg:py-20">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              
              {/* Left Column: Hero Meta & Actions */}
              <div className="lg:col-span-7 space-y-4 sm:space-y-6">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-[#FF4B2B]/15 text-[#FF4B2B] border border-[#FF4B2B]/30">
                    <Sparkles size={11} /> Spotlight Film
                  </span>
                  {heroMovie.release_date && (
                    <span className="text-xs font-semibold text-[#8C857A]">
                      {new Date(heroMovie.release_date).getFullYear()}
                    </span>
                  )}
                  {heroMovie.vote_average && heroMovie.vote_average > 0 && (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-400 bg-black/60 px-2 py-0.5 rounded-md border border-white/10">
                      <Star size={11} fill="currentColor" /> {heroMovie.vote_average.toFixed(1)}
                    </span>
                  )}
                </div>

                <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight text-[#F2EDE4] font-display leading-[1.08]">
                  {heroMovie.title}
                </h1>

                {heroMovie.overview && (
                  <p className="text-xs sm:text-sm text-[#B8B0A2] leading-relaxed line-clamp-3 sm:line-clamp-4 max-w-2xl">
                    {heroMovie.overview}
                  </p>
                )}

                {/* Primary CTAs */}
                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <motion.button
                    whileTap={{ scale: 0.95 }}
                    transition={{ type: 'spring', stiffness: 500, damping: 20 }}
                    onClick={() => openLogModal(heroMovie)}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#FF4B2B] hover:bg-[#ff6547] text-[#0B0A09] font-black text-xs uppercase tracking-wider shadow-lg shadow-[#FF4B2B]/20 transition-all cursor-pointer"
                  >
                    <BookMarked size={16} />
                    <span>Log & Rate</span>
                  </motion.button>

                  <Link
                    href={`/movie/${heroMovie.id}`}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-[#F2EDE4] font-bold text-xs tracking-wider transition-all"
                  >
                    <Film size={15} />
                    <span>Explore Film Details</span>
                  </Link>
                </div>
              </div>

              {/* Right Column: Hero High-Res Poster Card */}
              <div className="lg:col-span-5 flex justify-center lg:justify-end">
                <div className="relative aspect-[2/3] w-48 sm:w-64 lg:w-72 rounded-2xl overflow-hidden shadow-2xl border border-white/15 bg-white/5 group">
                  {heroMovie.poster_path ? (
                    <Image
                      src={`https://image.tmdb.org/t/p/w780${heroMovie.poster_path}`}
                      alt={heroMovie.title}
                      fill
                      priority
                      sizes="(max-width: 640px) 192px, (max-width: 1024px) 256px, 288px"
                      className="object-cover group-hover:scale-103 transition-transform duration-500"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[#8C857A]">
                      <Film size={40} />
                    </div>
                  )}
                  {/* Subtle dark bottom gradient on poster */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-60" />
                </div>
              </div>

            </div>
          </div>
        </section>
      )}



      {/* ═══════════════════════════════════════════════════════════ */}
      {/* 2. TRENDING — Top Trending Cinema                           */}
      {/* ═══════════════════════════════════════════════════════════ */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-10 sm:mt-14">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-3">
            <div className="w-1.5 h-6 bg-[#FF4B2B] rounded-full" />
            <div>
              <span className="text-[10px] font-black uppercase tracking-widest text-[#FF4B2B] block">
                Box Office & Streaming
              </span>
              <h2 className="text-xl sm:text-2xl font-black tracking-tight text-[#F2EDE4] font-display">
                Trending Movies
              </h2>
            </div>
          </div>

          <Link
            href="/movies"
            className="text-xs font-bold text-[#8C857A] hover:text-[#FF4B2B] uppercase tracking-wider flex items-center gap-1 transition-colors"
          >
            See All in Movies <ChevronRight size={14} />
          </Link>
        </div>

        {/* Trending Cinema Carousel / Grid */}
        <div className="flex gap-4 overflow-x-auto scrollbar-hide pb-3 -mx-1 px-1">
          {trendingMovies.slice(0, 10).map((movie, rank) => (
            <div
              key={movie.id}
              className="group shrink-0 w-[140px] sm:w-[165px] flex flex-col justify-between"
            >
              <Link href={`/movie/${movie.id}`} className="block">
                <div className="relative aspect-[2/3] rounded-xl overflow-hidden bg-white/5 border border-white/10 group-hover:border-[#FF4B2B]/60 transition-all duration-200 shadow-md">
                  {movie.poster_path ? (
                    <Image
                      src={`https://image.tmdb.org/t/p/w342${movie.poster_path}`}
                      alt={movie.title}
                      fill
                      sizes="(max-width: 640px) 140px, 165px"
                      className="object-cover group-hover:scale-104 transition-transform duration-300"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[#8C857A]">
                      <Film size={24} />
                    </div>
                  )}

                  {/* Rank Badge */}
                  <div className="absolute top-2 left-2 bg-black/85 text-white px-2 py-0.5 rounded-md text-[10px] font-black border border-white/10 shadow-sm">
                    #{rank + 1}
                  </div>

                  {/* Rating */}
                  {movie.vote_average && movie.vote_average > 0 && (
                    <div className="absolute top-2 right-2 bg-black/85 text-[#FF4B2B] px-1.5 py-0.5 rounded-md text-[10px] font-bold flex items-center gap-0.5 border border-white/10 shadow-sm">
                      <Star size={9} fill="currentColor" /> {movie.vote_average.toFixed(1)}
                    </div>
                  )}

                  {/* Dark hover scrim with quick log button */}
                  <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center p-2">
                    <button
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        openLogModal(movie);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-[#FF4B2B] text-[#0B0A09] font-bold text-[11px] uppercase tracking-wider shadow-lg flex items-center gap-1.5 hover:bg-[#ff6547] transition-colors cursor-pointer"
                    >
                      <Plus size={13} /> Log
                    </button>
                  </div>
                </div>

                <h3 className="text-xs font-bold mt-2 text-[#F2EDE4] group-hover:text-[#FF4B2B] truncate transition-colors">
                  {movie.title}
                </h3>
                <span className="text-[10px] text-[#8C857A]">
                  {movie.release_date ? new Date(movie.release_date).getFullYear() : 'Cinema'}
                </span>
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* ═══════════════════════════════════════════════════════════ */}
      {/* 3. YOUR LOG — Entertainment Tracking Diary                 */}
      {/* ═══════════════════════════════════════════════════════════ */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12 sm:mt-16">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-3">
            <div className="w-1.5 h-6 bg-gradient-to-b from-[#FF4B2B] to-[#FF8000] rounded-full" />
            <div>
              <span className="text-[10px] font-black uppercase tracking-widest text-[#FF4B2B] block">
                Personal Diary
              </span>
              <h2 className="text-xl sm:text-2xl font-black tracking-tight text-[#F2EDE4] font-display">
                Your Log
              </h2>
            </div>
          </div>

          <Link
            href="/profile"
            className="text-xs font-bold text-[#8C857A] hover:text-[#F2EDE4] uppercase tracking-wider flex items-center gap-1 transition-colors"
          >
            View Full Logbook <ChevronRight size={14} />
          </Link>
        </div>

        {isLoaded && loggedMovies.length > 0 ? (
          /* User has logged items */
          <div className="space-y-4">
            <div className="flex gap-4 overflow-x-auto scrollbar-hide pb-3 -mx-1 px-1">
              {loggedMovies.slice(0, 10).map((log) => (
                <Link
                  key={log.id}
                  href={`/movie/${log.id}`}
                  className="group shrink-0 w-[130px] sm:w-[150px]"
                >
                  <div className="relative aspect-[2/3] rounded-xl overflow-hidden bg-white/5 border border-white/10 group-hover:border-[#FF4B2B]/60 transition-all shadow-md">
                    {log.posterUrl ? (
                      <Image
                        src={log.posterUrl}
                        alt={log.title}
                        fill
                        sizes="(max-width: 640px) 130px, 150px"
                        className="object-cover group-hover:scale-104 transition-transform duration-300"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-[#8C857A]">
                        <Film size={24} />
                      </div>
                    )}

                    <div className="absolute top-2 left-2 bg-black/85 text-emerald-400 px-1.5 py-0.5 rounded-md text-[9px] font-black border border-white/10 flex items-center gap-1">
                      <CheckCircle2 size={10} /> Watched
                    </div>

                    {log.userRating && (
                      <div className="absolute top-2 right-2 bg-black/85 text-amber-400 px-1.5 py-0.5 rounded-md text-[10px] font-bold border border-white/10 flex items-center gap-0.5">
                        <Star size={9} fill="currentColor" /> {log.userRating}
                      </div>
                    )}
                  </div>
                  <h4 className="text-xs font-bold mt-2 text-[#F2EDE4] truncate group-hover:text-[#FF4B2B] transition-colors">
                    {log.title}
                  </h4>
                  {log.releaseYear && (
                    <span className="text-[10px] text-[#8C857A]">{log.releaseYear}</span>
                  )}
                </Link>
              ))}
            </div>

            <div className="flex items-center gap-3 pt-2">
              <Link
                href="/profile"
                className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-[#F2EDE4] transition-colors"
              >
                Manage Logbook ({loggedMovies.length} Logged)
              </Link>
            </div>
          </div>
        ) : (
          /* Empty state: Inviting prompt with 1-tap quick logging */
          <div className="p-6 sm:p-8 rounded-3xl bg-white/5 border border-white/10 backdrop-blur-xl shadow-xl">
            <div className="max-w-2xl">
              <div className="inline-flex p-3 rounded-2xl bg-[#FF4B2B]/10 text-[#FF4B2B] border border-[#FF4B2B]/20 mb-4">
                <BookMarked size={24} />
              </div>
              <h3 className="text-lg sm:text-xl font-black text-[#F2EDE4] font-display mb-2">
                Start Your Cultural Logbook
              </h3>
              <p className="text-xs sm:text-sm text-[#8C857A] leading-relaxed mb-6">
                CultPop is where you log what you watch, rate releases from 1 to 10, and keep a clean diary of your entertainment taste. Tap below to log your first film from this week’s trending list:
              </p>

              {/* 1-Tap Quick Log Suggestions */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
                {trendingMovies.slice(0, 3).map((m) => (
                  <div
                    key={m.id}
                    className="p-3 rounded-xl bg-[#0B0A09]/70 border border-white/10 flex items-center justify-between gap-3 group"
                  >
                    <div className="min-w-0">
                      <h5 className="text-xs font-bold text-[#F2EDE4] truncate">{m.title}</h5>
                      <span className="text-[10px] text-[#8C857A]">
                        ★ {m.vote_average?.toFixed(1) || '8.0'}
                      </span>
                    </div>
                    <button
                      onClick={(e) => quickMarkWatched(m, e)}
                      className="shrink-0 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-[#FF4B2B] hover:text-[#0B0A09] text-[10px] font-bold transition-colors cursor-pointer flex items-center gap-1"
                    >
                      <Plus size={11} /> Log
                    </button>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  onClick={() => {
                    if (heroMovie) openLogModal(heroMovie);
                  }}
                  className="px-5 py-2.5 rounded-xl bg-[#FF4B2B] text-[#0B0A09] font-bold text-xs uppercase tracking-wider hover:bg-[#ff6547] transition-all cursor-pointer shadow-md"
                >
                  Log a Movie Now
                </button>
                <Link
                  href="/movies"
                  className="px-5 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-[#F2EDE4] transition-colors"
                >
                  Browse Full Movie Catalog
                </Link>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* TMDB Attribution Line */}
      <footer className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-16 pt-8 border-t border-white/5 text-center">
        <p className="text-[11px] text-[#8C857A] leading-relaxed">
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
      </footer>

      {/* Quick Log Modal Portal */}
      <QuickLogModal
        isOpen={logModalOpen}
        onClose={() => setLogModalOpen(false)}
        item={selectedMovieForLog}
      />
    </div>
  );
}
