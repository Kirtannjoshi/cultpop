'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  Star,
  Film,
  Tv,
  BookMarked,
  Plus,
  ChevronRight,
  ChevronLeft,
  Compass,
  Eye,
  Play,
  X,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { QuickLogModal } from './QuickLogModal';
import { TrackedItem } from '@/lib/services/trackingService';
import { CuratedMovie } from '@/lib/data/curatedMovies';
import {
  computeHybridRecommendations,
  HybridRecommendationResult,
} from '@/lib/algorithms/hybridRecommendationEngine';
import {
  getLocalFollowedArtists,
  syncFollowedArtistsFromBackend,
  FOLLOWED_ARTISTS_EVENT,
} from '@/lib/services/followedArtistsService';
import { getSafePosterUrl, getSafeBackdropUrl, DARK_BLUR_DATA_URL } from '@/lib/utils/movieImage';
import { useTheme, PosterSize } from '@/components/ThemeProvider';

interface HomeClientLayoutProps {
  trendingMovies?: CuratedMovie[];
  nowPlayingMovies?: CuratedMovie[];
  recommendedMovies?: CuratedMovie[];
}

const TMDB_GENRES_MAP: Record<number, string> = {
  28: 'Action', 12: 'Adventure', 16: 'Animation', 35: 'Comedy',
  80: 'Crime', 99: 'Documentary', 18: 'Drama', 10751: 'Family',
  14: 'Fantasy', 36: 'History', 27: 'Horror', 10402: 'Music',
  9648: 'Mystery', 10749: 'Romance', 878: 'Sci-Fi', 10770: 'TV Movie',
  53: 'Thriller', 10752: 'War', 37: 'Western',
};

function mapTmdbToCurated(m: any, category: 'trending' | 'now_playing' | 'recommended'): CuratedMovie {
  const genreList: { id: number; name: string }[] =
    Array.isArray(m.genres) && m.genres.length > 0
      ? m.genres
      : Array.isArray(m.genre_ids) && m.genre_ids.length > 0
      ? m.genre_ids.map((gid: number) => ({ id: gid, name: TMDB_GENRES_MAP[gid] || 'Cinema' }))
      : [{ id: 0, name: 'Cinema' }];

  return {
    id: Number(m.id),
    title: m.title || m.name || 'Untitled',
    poster_path: m.poster_path || '',
    backdrop_path: m.backdrop_path || m.poster_path || '',
    vote_average: typeof m.vote_average === 'number' ? Number(m.vote_average.toFixed(1)) : 7.0,
    release_date: m.release_date || m.first_air_date || '',
    overview: m.overview || '',
    genres: genreList,
    category,
  };
}

interface PosterCardProps {
  movie: CuratedMovie & { mediaType?: 'movie' | 'tv' };
  imageKey: string;
  isFailed: boolean;
  onImageError: (key: string) => void;
  onQuickLog: (movie: CuratedMovie) => void;
  rank?: number;
  subtitle?: string;
  fluid?: boolean;
  posterSize?: PosterSize;
  mediaType?: 'movie' | 'tv';
}

const SHELF_WIDTH_CLASSES: Record<PosterSize, string> = {
  sm: 'w-[116px] sm:w-[128px]',
  md: 'w-[144px] sm:w-[160px]',
  lg: 'w-[176px] sm:w-[196px]',
  xl: 'w-[212px] sm:w-[236px]',
};

const CATALOG_GRID_CLASSES: Record<PosterSize, string> = {
  sm: 'grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8',
  md: 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6',
  lg: 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5',
  xl: 'grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4',
};

/** Shared editorial poster card used across horizontal shelves and the catalog grid. */
function PosterCard({
  movie,
  imageKey,
  isFailed,
  onImageError,
  onQuickLog,
  rank,
  subtitle,
  fluid = false,
  posterSize = 'md',
  mediaType = 'movie',
}: PosterCardProps) {
  const poster = getSafePosterUrl(movie.poster_path);
  const resolvedType = movie.mediaType || mediaType;
  const href = resolvedType === 'tv' ? `/tv/${movie.id}` : `/movie/${movie.id}`;
  const yearLabel =
    subtitle ?? (movie.release_date ? String(new Date(movie.release_date).getFullYear()) : 'Cinema');

  return (
    <div
      className={`group flex flex-col justify-between ${
        fluid ? 'w-full' : `shrink-0 ${SHELF_WIDTH_CLASSES[posterSize]}`
      }`}
    >
      <Link href={href} className="block focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded-[12px]">
        <div className="relative aspect-[2/3] rounded-[12px] overflow-hidden bg-[var(--surface)] border border-[var(--border-subtle)] group-hover:border-[var(--border)] transition-[border-color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)]">
          {poster && !isFailed ? (
            <Image
              src={poster}
              alt={movie.title}
              fill
              onError={() => onImageError(imageKey)}
              sizes={
                fluid
                  ? '(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 16vw'
                  : '(max-width: 640px) 144px, 160px'
              }
              className="object-cover"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center bg-[var(--surface-elevated)]">
              <Film size={20} strokeWidth={1.5} className="text-[var(--text-muted)] mb-2" />
              <span className="text-xs font-medium text-[var(--text-primary)] line-clamp-2">
                {movie.title}
              </span>
            </div>
          )}

          {typeof rank === 'number' && (
            <div className="absolute top-2 left-2 bg-black/75 text-[#efe9de] px-2 py-0.5 rounded-[4px] text-xs font-medium tabular-nums border border-white/10">
              #{rank + 1}
            </div>
          )}

          {movie.vote_average && movie.vote_average > 0 && (
            <div className="absolute top-2 right-2 bg-black/75 text-[#e5a93c] px-1.5 py-0.5 rounded-[4px] text-xs font-medium tabular-nums flex items-center gap-1 border border-white/10">
              <Star size={12} strokeWidth={1.5} fill="currentColor" />
              <span>{movie.vote_average.toFixed(1)}</span>
            </div>
          )}

          <div className="absolute inset-0 bg-black/55 opacity-0 group-hover:opacity-100 transition-opacity duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] flex items-end justify-center p-3">
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onQuickLog(movie);
              }}
              className="w-full h-8 rounded-[8px] bg-[var(--accent)] hover:bg-[var(--primary-hover)] text-[var(--accent-foreground)] font-medium text-xs flex items-center justify-center gap-1.5 transition-colors duration-150 cursor-pointer"
            >
              <Plus size={14} strokeWidth={1.5} />
              <span>Log</span>
            </button>
          </div>
        </div>

        <h3 className="text-sm font-medium mt-2 text-[var(--text-primary)] group-hover:text-[var(--accent)] truncate transition-colors duration-150">
          {movie.title}
        </h3>
        <span className="text-xs text-[var(--text-muted)] tabular-nums">
          {yearLabel}
        </span>
      </Link>
    </div>
  );
}

export function HomeClientLayout({
  trendingMovies = [],
  nowPlayingMovies = [],
  recommendedMovies = [],
}: HomeClientLayoutProps) {
  const { posterSize } = useTheme();
  const [liveTrending, setLiveTrending] = useState<CuratedMovie[]>(trendingMovies);
  const [liveNowPlaying, setLiveNowPlaying] = useState<CuratedMovie[]>(nowPlayingMovies);
  const [liveTvTrending, setLiveTvTrending] = useState<Array<CuratedMovie & { mediaType: 'tv' }>>([]);
  const [extraCatalogMovies, setExtraCatalogMovies] = useState<CuratedMovie[]>([]);
  const [catalogPage, setCatalogPage] = useState<number>(2);
  const [hasMoreRemoteCatalog, setHasMoreRemoteCatalog] = useState<boolean>(true);
  const [heroIndex, setHeroIndex] = useState<number>(0);
  const [heroTouchStartX, setHeroTouchStartX] = useState<number | null>(null);
  const [heroPaused, setHeroPaused] = useState<boolean>(false);
  const [heroMeta, setHeroMeta] = useState<Record<number, { logoUrl?: string | null; trailerKey?: string | null }>>({});
  const [trailerModal, setTrailerModal] = useState<{ title: string; key: string } | null>(null);
  const heroMetaFetchedRef = useRef<Set<number>>(new Set());
  const [liveRecommended] = useState<CuratedMovie[]>(recommendedMovies);

  // QuickLog Modal state
  const [logModalOpen, setLogModalOpen] = useState(false);
  const [selectedMovieForLog, setSelectedMovieForLog] = useState<{
    id: number | string;
    title: string;
    type: 'movie' | 'tv';
    posterUrl?: string | null;
    releaseYear?: number | string | null;
  } | null>(null);

  // User logged items state
  const [loggedMovies, setLoggedMovies] = useState<TrackedItem[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  // Algorithmic recommendations state
  const [hybridRecs, setHybridRecs] = useState<HybridRecommendationResult | null>(null);
  const [algorithmicRecommendations, setAlgorithmicRecommendations] = useState<CuratedMovie[]>([]);
  const [recommendationRationale, setRecommendationRationale] = useState<string>('Curated starter picks');

  // Broken image tracker to prevent 404 broken icons from showing
  const [failedImages, setFailedImages] = useState<Record<string | number, boolean>>({});

  // Endless Discovery feed state + IntersectionObserver sentinel
  const [feedGenreFilter, setFeedGenreFilter] = useState<string>('All');
  const [visibleFeedCount, setVisibleFeedCount] = useState<number>(12);
  const [isLoadingMore, setIsLoadingMore] = useState<boolean>(false);
  const loadingMoreRef = useRef<boolean>(false);
  const fetchedPagesRef = useRef<Set<number>>(new Set([1]));
  const catalogSentinelRef = useRef<HTMLDivElement | null>(null);

  const markImageFailed = useCallback((key: string) => {
    setFailedImages((prev) => (prev[key] ? prev : { ...prev, [key]: true }));
  }, []);

  // Consolidate all movie pools for discovery catalog
  const allDiscoverPool: CuratedMovie[] = Array.from(
    new Map(
      [
        ...liveTrending,
        ...liveNowPlaying,
        ...liveRecommended,
        ...extraCatalogMovies,
      ].map((m) => [m.id, m])
    ).values()
  );

  const filteredDiscoverPool = allDiscoverPool.filter((movie) => {
    if (feedGenreFilter === 'All') return true;
    return movie.genres.some(
      (g) => g.name.toLowerCase() === feedGenreFilter.toLowerCase()
    );
  });

  const displayedDiscoverMovies = filteredDiscoverPool.slice(0, visibleFeedCount);
  const hasMoreLocal = visibleFeedCount < filteredDiscoverPool.length;
  const hasMoreDiscover = hasMoreLocal || hasMoreRemoteCatalog;

  const handleLoadMore = useCallback(async () => {
    if (loadingMoreRef.current) return;
    if (visibleFeedCount + 12 <= filteredDiscoverPool.length) {
      setVisibleFeedCount((prev) => prev + 12);
      return;
    }
    if (!hasMoreRemoteCatalog || catalogPage > 10 || fetchedPagesRef.current.has(catalogPage)) {
      setVisibleFeedCount(filteredDiscoverPool.length);
      if (catalogPage > 10) setHasMoreRemoteCatalog(false);
      return;
    }
    loadingMoreRef.current = true;
    fetchedPagesRef.current.add(catalogPage);
    setIsLoadingMore(true);
    try {
      const res = await fetch(`/api/movies/trending?page=${catalogPage}`);
      if (res.ok) {
        const data = await res.json();
        const results = Array.isArray(data?.results) ? data.results : [];
        const mapped = results
          .filter((m: any) => m.poster_path)
          .map((m: any) => mapTmdbToCurated(m, 'recommended'));
        if (mapped.length > 0) {
          let addedCount = 0;
          setExtraCatalogMovies((prev) => {
            const seen = new Set(prev.map((x) => x.id));
            const unique = mapped.filter((x: CuratedMovie) => !seen.has(x.id));
            addedCount = unique.length;
            return [...prev, ...unique];
          });
          setCatalogPage((p) => p + 1);
          setVisibleFeedCount((prev) => prev + 12);
          if (addedCount === 0 && results.length === 0) {
            setHasMoreRemoteCatalog(false);
          }
        } else {
          setHasMoreRemoteCatalog(false);
        }
      } else {
        setHasMoreRemoteCatalog(false);
      }
    } catch {
      setHasMoreRemoteCatalog(false);
    } finally {
      loadingMoreRef.current = false;
      setIsLoadingMore(false);
    }
  }, [visibleFeedCount, filteredDiscoverPool.length, hasMoreRemoteCatalog, catalogPage]);

  useEffect(() => {
    const sentinel = catalogSentinelRef.current;
    if (!sentinel || !hasMoreDiscover) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          handleLoadMore();
        }
      },
      { rootMargin: '320px 0px' }
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [handleLoadMore, hasMoreDiscover]);

  // Compute hybrid algorithmic recommendations
  const computeAlgorithmicRecommendations = (
    logs: TrackedItem[],
    trendingPool = liveTrending,
    nowPlayingPool = liveNowPlaying,
    recommendedPool = liveRecommended
  ) => {
    try {
      const starredCreators = getLocalFollowedArtists();
      const allCandidates = [
        ...trendingPool,
        ...nowPlayingPool,
        ...recommendedPool,
      ];
      const result = computeHybridRecommendations(logs, allCandidates, starredCreators);
      setHybridRecs(result);
      setAlgorithmicRecommendations(result.forYou);
      setRecommendationRationale(result.forYouRationale);
    } catch {
      setAlgorithmicRecommendations(recommendedPool.slice(0, 10));
      setRecommendationRationale('Curated picks');
    }
  };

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
      computeAlgorithmicRecommendations(logs);
    } catch {
      setLoggedMovies([]);
      computeAlgorithmicRecommendations([]);
    }
    setIsLoaded(true);
  };

  useEffect(() => {
    refreshUserLogs();
    syncFollowedArtistsFromBackend().then(() => refreshUserLogs());

    const handleUpdate = () => refreshUserLogs();
    window.addEventListener('storage', handleUpdate);
    window.addEventListener('cultpop_tracking_update', handleUpdate);
    window.addEventListener(FOLLOWED_ARTISTS_EVENT, handleUpdate);

    return () => {
      window.removeEventListener('storage', handleUpdate);
      window.removeEventListener('cultpop_tracking_update', handleUpdate);
      window.removeEventListener(FOLLOWED_ARTISTS_EVENT, handleUpdate);
    };
  }, []);

  // Live client-side hydration from TMDB / backend API
  useEffect(() => {
    let isMounted = true;
    async function hydrateLiveFeed() {
      try {
        const [trendRes, nowRes, tvRes] = await Promise.all([
          fetch('/api/movies/trending'),
          fetch('/api/movies/now-playing'),
          fetch('/api/tv/trending').catch(() => null),
        ]);

        let updatedTrending = liveTrending;
        let updatedNowPlaying = liveNowPlaying;

        if (trendRes.ok) {
          const trendData = await trendRes.json();
          if (Array.isArray(trendData.results) && trendData.results.length > 0) {
            const mapped = trendData.results
              .filter((m: any) => m.poster_path)
              .map((m: any) => mapTmdbToCurated(m, 'trending'));
            if (mapped.length > 0 && isMounted) {
              updatedTrending = mapped;
              setLiveTrending(mapped);
            }
          }
        }

        if (nowRes.ok) {
          const nowData = await nowRes.json();
          if (Array.isArray(nowData.results) && nowData.results.length > 0) {
            const mapped = nowData.results
              .filter((m: any) => m.poster_path)
              .map((m: any) => mapTmdbToCurated(m, 'now_playing'));
            if (mapped.length > 0 && isMounted) {
              updatedNowPlaying = mapped;
              setLiveNowPlaying(mapped);
            }
          }
        }

        if (tvRes && tvRes.ok) {
          const tvData = await tvRes.json();
          if (Array.isArray(tvData.results) && tvData.results.length > 0) {
            const mappedTv = tvData.results
              .filter((m: any) => m.poster_path)
              .map((m: any) => ({ ...mapTmdbToCurated(m, 'trending'), mediaType: 'tv' as const }));
            if (mappedTv.length > 0 && isMounted) {
              setLiveTvTrending(mappedTv);
            }
          }
        }

        if (isMounted) {
          computeAlgorithmicRecommendations(loggedMovies, updatedTrending, updatedNowPlaying, liveRecommended);
        }
      } catch {
        // graceful fallback to static server curation
      }
    }

    hydrateLiveFeed();
    return () => {
      isMounted = false;
    };
  }, []);

  const openLogModal = (movie: CuratedMovie) => {
    setSelectedMovieForLog({
      id: movie.id,
      title: movie.title,
      type: 'movie',
      posterUrl: getSafePosterUrl(movie.poster_path),
      releaseYear: movie.release_date ? new Date(movie.release_date).getFullYear() : undefined,
    });
    setLogModalOpen(true);
  };

  const heroCandidates = Array.from(
    new Map(
      [
        ...(algorithmicRecommendations.slice(0, 2)),
        ...(liveTrending.slice(0, 5)),
        ...(liveNowPlaying.slice(0, 3)),
        ...trendingMovies,
        ...nowPlayingMovies,
      ]
        .filter((m) => m && Boolean(m.backdrop_path))
        .map((m) => [m.id, m])
    ).values()
  ).slice(0, 6);
  const safeHeroIdx = heroCandidates.length > 0 ? heroIndex % heroCandidates.length : 0;
  const heroMovie = heroCandidates[safeHeroIdx] || liveTrending[0] || liveNowPlaying[0];
  const heroBackdrop = heroMovie ? getSafeBackdropUrl(heroMovie.backdrop_path, 'hero') : null;
  const activeHeroMeta = heroMovie ? heroMeta[heroMovie.id] : undefined;

  // Respect prefers-reduced-motion for carousel auto-advance
  useEffect(() => {
    if (heroCandidates.length <= 1 || heroPaused || trailerModal) return;
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    const timer = setInterval(() => {
      setHeroIndex((i) => (i + 1) % heroCandidates.length);
    }, 7000);
    return () => clearInterval(timer);
  }, [heroCandidates.length, heroPaused, trailerModal]);

  // Lazily fetch title logo & trailer key for the active hero movie (does not block LCP)
  useEffect(() => {
    if (!heroMovie?.id || heroMetaFetchedRef.current.has(heroMovie.id)) return;
    heroMetaFetchedRef.current.add(heroMovie.id);
    fetch(`/api/movies/${heroMovie.id}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!d) return;
        setHeroMeta((prev) => ({
          ...prev,
          [heroMovie.id]: {
            logoUrl: d.logoUrl || null,
            trailerKey: d.trailerKey || null,
          },
        }));
      })
      .catch(() => {});
  }, [heroMovie?.id]);

  // Derived real-data discovery collections (no invented ratings or stats)
  const watchedIdSet = new Set(loggedMovies.map((l) => String(l.id)));
  const criticallyAcclaimed = allDiscoverPool
    .filter((m) => (m.vote_average || 0) >= 7.7)
    .sort((a, b) => (b.vote_average || 0) - (a.vote_average || 0))
    .slice(0, 10);
  const hiddenGems = allDiscoverPool
    .filter((m) => !watchedIdSet.has(String(m.id)) && (m.vote_average || 0) >= 7.3 && m.category !== 'trending')
    .sort((a, b) => (b.vote_average || 0) - (a.vote_average || 0))
    .slice(0, 10);

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--text-primary)] w-full pb-24 md:pb-16">
      
      {/* 1. HERO SPOTLIGHT — Option 1: Editorial Full-Bleed Widescreen */}
      {heroMovie && (
        <section
          aria-label="Featured spotlight"
          className="relative w-full h-[54vh] min-h-[380px] max-h-[560px] overflow-hidden border-b border-[var(--border-subtle)] bg-[var(--surface-deepest)]"
          onMouseEnter={() => setHeroPaused(true)}
          onMouseLeave={() => setHeroPaused(false)}
          onTouchStart={(e) => setHeroTouchStartX(e.touches[0].clientX)}
          onTouchEnd={(e) => {
            if (heroTouchStartX === null || heroCandidates.length <= 1) return;
            const diff = heroTouchStartX - e.changedTouches[0].clientX;
            if (diff > 45) setHeroIndex((i) => (i + 1) % heroCandidates.length);
            else if (diff < -45) setHeroIndex((i) => (i - 1 + heroCandidates.length) % heroCandidates.length);
            setHeroTouchStartX(null);
          }}
        >
          {/* Full-Bleed Backdrop (first slide priority + blur placeholder) */}
          {heroBackdrop && !failedImages[`hero-backdrop-${heroMovie.id}`] ? (
            <Image
              key={heroMovie.id}
              src={heroBackdrop}
              alt={heroMovie.title}
              fill
              priority={safeHeroIdx === 0}
              placeholder="blur"
              blurDataURL={DARK_BLUR_DATA_URL}
              onError={() => markImageFailed(`hero-backdrop-${heroMovie.id}`)}
              sizes="100vw"
              className="object-cover object-top opacity-75"
            />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-[var(--surface-elevated)] via-[var(--surface)] to-[var(--background)]" />
          )}

          {/* Editorial Scrims for high-contrast legible ivory typography */}
          <div className="absolute inset-0 bg-gradient-to-t from-[var(--background)] via-[var(--background)]/55 to-black/25" />
          <div className="absolute inset-0 bg-gradient-to-r from-[var(--background)]/95 via-[var(--background)]/50 to-transparent" />

          {/* Foreground Content */}
          <div className="relative z-10 h-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col justify-end pb-7 sm:pb-10">
            <div className="max-w-2xl space-y-3">
              {/* Meta Line */}
              <div className="flex flex-wrap items-center gap-2 text-xs text-white/80">
                {heroMovie.release_date && (
                  <span className="tabular-nums font-medium">
                    {new Date(heroMovie.release_date).getFullYear()}
                  </span>
                )}
                {heroMovie.genres?.slice(0, 2).map((g) => (
                  <span key={g.id || g.name} className="inline-flex items-center gap-2">
                    <span aria-hidden="true" className="text-white/40">·</span>
                    <span>{g.name}</span>
                  </span>
                ))}
                {heroMovie.vote_average && heroMovie.vote_average > 0 && (
                  <span className="inline-flex items-center gap-1 text-[var(--rating)] font-medium tabular-nums ml-1">
                    <Star size={12} strokeWidth={1.5} fill="currentColor" />
                    <span>{heroMovie.vote_average.toFixed(1)}</span>
                  </span>
                )}
              </div>

              {/* TMDB Title Logo (fallback to styled serif title) */}
              <Link href={`/movie/${heroMovie.id}`} className="block group">
                {activeHeroMeta?.logoUrl && !failedImages[`hero-logo-${heroMovie.id}`] ? (
                  <div className="relative h-14 sm:h-20 w-56 sm:w-80">
                    <Image
                      src={activeHeroMeta.logoUrl}
                      alt={heroMovie.title}
                      fill
                      sizes="(max-width: 640px) 224px, 320px"
                      className="object-contain object-left"
                      onError={() => markImageFailed(`hero-logo-${heroMovie.id}`)}
                    />
                  </div>
                ) : (
                  <h1 className="text-3xl sm:text-5xl lg:text-[54px] font-medium tracking-[-0.025em] text-white font-display leading-[1.04] group-hover:text-white/90 transition-colors">
                    {heroMovie.title}
                  </h1>
                )}
              </Link>

              {/* Brief Synopsis */}
              {heroMovie.overview && (
                <p className="text-xs sm:text-sm text-white/75 leading-relaxed line-clamp-2 max-w-xl">
                  {heroMovie.overview}
                </p>
              )}

              {/* Compact Actions: Play Trailer / Log / Info */}
              <div className="flex flex-wrap items-center gap-2 pt-2">
                {activeHeroMeta?.trailerKey && (
                  <button
                    type="button"
                    onClick={() =>
                      setTrailerModal({
                        title: heroMovie.title,
                        key: activeHeroMeta.trailerKey as string,
                      })
                    }
                    className="inline-flex items-center justify-center gap-2 h-9 px-4 rounded-[8px] bg-[var(--accent)] hover:bg-[var(--primary-hover)] text-[var(--accent-foreground)] font-medium text-xs sm:text-sm transition-colors duration-150 cursor-pointer"
                  >
                    <Play size={14} strokeWidth={1.5} fill="currentColor" />
                    <span>Trailer</span>
                  </button>
                )}

                <motion.button
                  whileTap={{ scale: 0.98 }}
                  transition={{ duration: 0.15, ease: [0.22, 1, 0.36, 1] }}
                  onClick={() => openLogModal(heroMovie)}
                  className={`inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-[8px] font-medium text-xs sm:text-sm transition-colors duration-150 cursor-pointer ${
                    activeHeroMeta?.trailerKey
                      ? 'bg-black/50 backdrop-blur-md hover:bg-black/70 border border-white/20 text-white'
                      : 'bg-[var(--accent)] hover:bg-[var(--primary-hover)] text-[var(--accent-foreground)]'
                  }`}
                >
                  <Plus size={15} strokeWidth={1.5} />
                  <span>Log</span>
                </motion.button>

                <Link
                  href={`/movie/${heroMovie.id}`}
                  aria-label="More info"
                  title="Info"
                  className="inline-flex items-center justify-center gap-1.5 h-9 px-3.5 rounded-[8px] bg-black/50 backdrop-blur-md hover:bg-black/70 border border-white/20 text-white text-xs sm:text-sm font-medium transition-colors duration-150"
                >
                  <Eye size={15} strokeWidth={1.5} />
                  <span className="hidden sm:inline">Info</span>
                </Link>
              </div>
            </div>

            {/* Minimal Bottom-Right Carousel Pills + Arrows */}
            {heroCandidates.length > 1 && (
              <div className="flex items-center justify-between gap-4 mt-5">
                <div className="flex items-center gap-1.5">
                  {heroCandidates.map((c, idx) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setHeroIndex(idx)}
                      aria-label={`Feature ${c.title}`}
                      className={`h-1 rounded-full transition-all cursor-pointer ${
                        idx === safeHeroIdx
                          ? 'w-7 bg-[var(--accent)]'
                          : 'w-2 bg-white/30 hover:bg-white/55'
                      }`}
                    />
                  ))}
                </div>

                <div className="hidden sm:flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setHeroIndex((i) => (i - 1 + heroCandidates.length) % heroCandidates.length)}
                    aria-label="Previous featured title"
                    className="w-8 h-8 rounded-full bg-black/45 backdrop-blur-md border border-white/15 hover:border-white/40 flex items-center justify-center text-white/80 hover:text-white transition-colors cursor-pointer"
                  >
                    <ChevronLeft size={16} strokeWidth={1.5} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setHeroIndex((i) => (i + 1) % heroCandidates.length)}
                    aria-label="Next featured title"
                    className="w-8 h-8 rounded-full bg-black/45 backdrop-blur-md border border-white/15 hover:border-white/40 flex items-center justify-center text-white/80 hover:text-white transition-colors cursor-pointer"
                  >
                    <ChevronRight size={16} strokeWidth={1.5} />
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* 2. TRENDING — Top Movies in the Community */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12 sm:mt-16">
        <div className="flex items-baseline justify-between mb-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-medium tracking-tight text-[var(--text-primary)] font-display">
              Trending
            </h2>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1">
              Most discussed and watched this week
            </p>
          </div>
        </div>

        <div className="flex gap-4 overflow-x-auto scrollbar-hide pb-3 -mx-1 px-1">
          {liveTrending.slice(0, 10).map((movie, rank) => (
            <PosterCard
              key={movie.id}
              movie={movie}
              imageKey={`trend-${movie.id}`}
              isFailed={!!failedImages[`trend-${movie.id}`]}
              onImageError={markImageFailed}
              onQuickLog={openLogModal}
              rank={rank}
              posterSize={posterSize}
            />
          ))}
        </div>
      </section>

      {/* 3. FRESH RELEASES — Theatrical & Premiere Hits */}
      {liveNowPlaying.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12 sm:mt-16">
          <div className="flex items-baseline justify-between mb-4">
            <div>
              <h2 className="text-xl sm:text-2xl font-medium tracking-tight text-[var(--text-primary)] font-display">
                Fresh releases
              </h2>
              <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1">
                In theaters and premiere streaming
              </p>
            </div>
          </div>

          <div className="flex gap-4 overflow-x-auto scrollbar-hide pb-3 -mx-1 px-1">
            {liveNowPlaying.slice(0, 10).map((movie) => (
              <PosterCard
                key={movie.id}
                movie={movie}
                imageKey={`now-${movie.id}`}
                isFailed={!!failedImages[`now-${movie.id}`]}
                onImageError={markImageFailed}
                onQuickLog={openLogModal}
                subtitle={movie.release_date ? String(new Date(movie.release_date).getFullYear()) : 'New'}
                posterSize={posterSize}
              />
            ))}
          </div>
        </section>
      )}

      {/* 4. FOR YOU — Hybrid Recommendations */}
      {algorithmicRecommendations.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12 sm:mt-16">
          <div className="flex items-baseline justify-between mb-4">
            <div>
              <h2 className="text-xl sm:text-2xl font-medium tracking-tight text-[var(--text-primary)] font-display">
                For you
              </h2>
              <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1">
                {recommendationRationale}
              </p>
            </div>
          </div>

          <div className="flex gap-4 overflow-x-auto scrollbar-hide pb-3 -mx-1 px-1">
            {algorithmicRecommendations.slice(0, 10).map((movie) => (
              <PosterCard
                key={movie.id}
                movie={movie}
                imageKey={`fy-${movie.id}`}
                isFailed={!!failedImages[`fy-${movie.id}`]}
                onImageError={markImageFailed}
                onQuickLog={openLogModal}
                subtitle={movie.release_date ? String(new Date(movie.release_date).getFullYear()) : 'Recommended'}
                posterSize={posterSize}
              />
            ))}
          </div>
        </section>
      )}

      {/* 4B. BECAUSE YOU WATCHED — Item-to-Item Cluster */}
      {hybridRecs?.becauseYouWatched && hybridRecs.becauseYouWatched.movies.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12 sm:mt-16">
          <div className="flex items-baseline justify-between mb-4">
            <div>
              <h2 className="text-xl sm:text-2xl font-medium tracking-tight text-[var(--text-primary)] font-display">
                Because you watched {hybridRecs.becauseYouWatched.sourceMovieTitle}
              </h2>
              <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1">
                Similar themes, atmosphere, and creative voices
              </p>
            </div>
          </div>

          <div className="flex gap-4 overflow-x-auto scrollbar-hide pb-3 -mx-1 px-1">
            {hybridRecs.becauseYouWatched.movies.map((movie) => (
              <PosterCard
                key={`byw-${movie.id}`}
                movie={movie}
                imageKey={`byw-${movie.id}`}
                isFailed={!!failedImages[`byw-${movie.id}`]}
                onImageError={markImageFailed}
                onQuickLog={openLogModal}
                posterSize={posterSize}
              />
            ))}
          </div>
        </section>
      )}

      {/* 4C. CREATOR SPOTLIGHT — Starred Director / Producer / Actor */}
      {hybridRecs?.creatorSpotlight && hybridRecs.creatorSpotlight.movies.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12 sm:mt-16">
          <div className="flex items-baseline justify-between mb-4">
            <div>
              <h2 className="text-xl sm:text-2xl font-medium tracking-tight text-[var(--text-primary)] font-display">
                Spotlight: {hybridRecs.creatorSpotlight.creatorName}
              </h2>
              <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1">
                Works from your starred {hybridRecs.creatorSpotlight.role}
              </p>
            </div>
          </div>

          <div className="flex gap-4 overflow-x-auto scrollbar-hide pb-3 -mx-1 px-1">
            {hybridRecs.creatorSpotlight.movies.map((movie) => (
              <PosterCard
                key={`spot-${movie.id}`}
                movie={movie}
                imageKey={`spot-${movie.id}`}
                isFailed={!!failedImages[`spot-${movie.id}`]}
                onImageError={markImageFailed}
                onQuickLog={openLogModal}
                posterSize={posterSize}
              />
            ))}
          </div>
        </section>
      )}

      {/* 4D. DISCOVER BEYOND YOUR BUBBLE — Exploration Cluster */}
      {hybridRecs?.serendipityDiscoveries && hybridRecs.serendipityDiscoveries.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12 sm:mt-16">
          <div className="flex items-baseline justify-between mb-4">
            <div>
              <h2 className="text-xl sm:text-2xl font-medium tracking-tight text-[var(--text-primary)] font-display">
                Beyond your usual genres
              </h2>
              <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1">
                {hybridRecs.serendipityRationale || 'Acclaimed films outside your typical rotation'}
              </p>
            </div>
          </div>

          <div className="flex gap-4 overflow-x-auto scrollbar-hide pb-3 -mx-1 px-1">
            {hybridRecs.serendipityDiscoveries.map((movie) => (
              <PosterCard
                key={`ser-${movie.id}`}
                movie={movie}
                imageKey={`ser-${movie.id}`}
                isFailed={!!failedImages[`ser-${movie.id}`]}
                onImageError={markImageFailed}
                onQuickLog={openLogModal}
                subtitle={movie.genres?.[0]?.name || 'Discovery'}
                posterSize={posterSize}
              />
            ))}
          </div>
        </section>
      )}

      {/* 4E. POPULAR TV SHOWS */}
      {liveTvTrending.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12 sm:mt-16">
          <div className="flex items-baseline justify-between mb-4">
            <div>
              <h2 className="text-xl sm:text-2xl font-medium tracking-tight text-[var(--text-primary)] font-display flex items-center gap-2">
                <Tv size={18} strokeWidth={1.5} className="text-[var(--accent)]" />
                <span>Popular TV shows</span>
              </h2>
              <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1">
                Series trending this week
              </p>
            </div>
          </div>

          <div className="flex gap-4 overflow-x-auto scrollbar-hide pb-3 -mx-1 px-1">
            {liveTvTrending.slice(0, 10).map((show) => (
              <PosterCard
                key={`tv-${show.id}`}
                movie={show}
                mediaType="tv"
                imageKey={`tv-${show.id}`}
                isFailed={!!failedImages[`tv-${show.id}`]}
                onImageError={markImageFailed}
                onQuickLog={openLogModal}
                subtitle={show.release_date ? String(new Date(show.release_date).getFullYear()) : 'Series'}
                posterSize={posterSize}
              />
            ))}
          </div>
        </section>
      )}

      {/* 4F. HIDDEN GEMS */}
      {hiddenGems.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12 sm:mt-16">
          <div className="flex items-baseline justify-between mb-4">
            <div>
              <h2 className="text-xl sm:text-2xl font-medium tracking-tight text-[var(--text-primary)] font-display">
                Hidden gems
              </h2>
              <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1">
                High-rated discoveries you have not logged yet
              </p>
            </div>
          </div>

          <div className="flex gap-4 overflow-x-auto scrollbar-hide pb-3 -mx-1 px-1">
            {hiddenGems.map((movie) => (
              <PosterCard
                key={`gem-${movie.id}`}
                movie={movie}
                imageKey={`gem-${movie.id}`}
                isFailed={!!failedImages[`gem-${movie.id}`]}
                onImageError={markImageFailed}
                onQuickLog={openLogModal}
                subtitle={movie.genres?.[0]?.name || 'Cinema'}
                posterSize={posterSize}
              />
            ))}
          </div>
        </section>
      )}

      {/* 4G. CRITICALLY ACCLAIMED */}
      {criticallyAcclaimed.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12 sm:mt-16">
          <div className="flex items-baseline justify-between mb-4">
            <div>
              <h2 className="text-xl sm:text-2xl font-medium tracking-tight text-[var(--text-primary)] font-display">
                Critically acclaimed
              </h2>
              <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1">
                Top-rated releases across the catalog
              </p>
            </div>
          </div>

          <div className="flex gap-4 overflow-x-auto scrollbar-hide pb-3 -mx-1 px-1">
            {criticallyAcclaimed.map((movie) => (
              <PosterCard
                key={`acc-${movie.id}`}
                movie={movie}
                imageKey={`acc-${movie.id}`}
                isFailed={!!failedImages[`acc-${movie.id}`]}
                onImageError={markImageFailed}
                onQuickLog={openLogModal}
                posterSize={posterSize}
              />
            ))}
          </div>
        </section>
      )}

      {/* 5. YOUR LOG — Personal Film Diary */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12 sm:mt-16">
        <div className="flex items-baseline justify-between mb-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-medium tracking-tight text-[var(--text-primary)] font-display">
              Your log
            </h2>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1 tabular-nums">
              {loggedMovies.length > 0
                ? `${loggedMovies.length} film${loggedMovies.length === 1 ? '' : 's'} recorded in your diary`
                : 'Track and rate films as you watch'}
            </p>
          </div>

          {loggedMovies.length > 0 && (
            <Link
              href="/profile"
              className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center gap-1 transition-colors duration-150"
            >
              <span>View diary</span>
              <ChevronRight size={14} strokeWidth={1.5} />
            </Link>
          )}
        </div>

        {isLoaded && loggedMovies.length > 0 ? (
          <div className="flex gap-4 overflow-x-auto scrollbar-hide pb-3 -mx-1 px-1">
            {loggedMovies.slice(0, 10).map((log) => {
              const logPoster = getSafePosterUrl(log.posterUrl);
              return (
                <Link
                  key={log.id}
                  href={`/movie/${log.id}`}
                  className={`group shrink-0 ${SHELF_WIDTH_CLASSES[posterSize]} focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded-[12px]`}
                >
                  <div className="relative aspect-[2/3] rounded-[12px] overflow-hidden bg-[var(--surface)] border border-[var(--border-subtle)] group-hover:border-[var(--border)] transition-[border-color] duration-150">
                    {logPoster ? (
                      <Image
                        src={logPoster}
                        alt={log.title}
                        fill
                        sizes="(max-width: 640px) 144px, 160px"
                        className="object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-[var(--surface-elevated)] text-[var(--text-muted)]">
                        <Film size={20} strokeWidth={1.5} />
                      </div>
                    )}

                    {/* Signature detail: 6px ember-red status dot */}
                    <div className="absolute top-2 left-2 bg-black/75 text-[#efe9de] px-2 py-0.5 rounded-[4px] text-xs font-medium border border-white/10 flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent)] shrink-0" />
                      <span>Logged</span>
                    </div>

                    {log.userRating && (
                      <div className="absolute top-2 right-2 bg-black/75 text-[#e5a93c] px-1.5 py-0.5 rounded-[4px] text-xs font-medium tabular-nums border border-white/10 flex items-center gap-1">
                        <Star size={12} strokeWidth={1.5} fill="currentColor" />
                        <span>{log.userRating}</span>
                      </div>
                    )}
                  </div>
                  <h4 className="text-sm font-medium mt-2 text-[var(--text-primary)] truncate group-hover:text-[var(--accent)] transition-colors duration-150">
                    {log.title}
                  </h4>
                  {log.releaseYear && (
                    <span className="text-xs text-[var(--text-muted)] tabular-nums">
                      {log.releaseYear}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        ) : (
          <div className="p-6 rounded-[12px] border border-[var(--border-subtle)] bg-[var(--surface)] flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-[8px] bg-[var(--surface-elevated)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--text-secondary)] shrink-0">
                <BookMarked size={18} strokeWidth={1.5} />
              </div>
              <div>
                <h4 className="text-sm font-medium text-[var(--text-primary)]">
                  Your film diary is empty
                </h4>
                <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                  Log films you have watched to track ratings and shape your recommendations
                </p>
              </div>
            </div>
            <Link
              href="/search"
              className="h-9 px-4 rounded-[8px] bg-[var(--accent)] hover:bg-[var(--primary-hover)] text-[var(--accent-foreground)] font-medium text-xs inline-flex items-center justify-center transition-colors duration-150 whitespace-nowrap"
            >
              Find films to log
            </Link>
          </div>
        )}
      </section>

      {/* 6. CATALOG — Genre-Filterable Discovery Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12 sm:mt-16">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <div className="flex items-center gap-2">
              <Compass size={18} strokeWidth={1.5} className="text-[var(--text-secondary)]" />
              <h2 className="text-xl sm:text-2xl font-medium tracking-tight text-[var(--text-primary)] font-display">
                Explore catalog
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1">
              Browse modern and cult cinema by genre
            </p>
          </div>

          {/* Genre Filter Controls */}
          <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide py-1">
            {['All', 'Action', 'Drama', 'Sci-Fi', 'Comedy', 'Horror', 'Thriller'].map((genre) => {
              const selected = feedGenreFilter === genre;
              return (
                <button
                  key={genre}
                  type="button"
                  onClick={() => {
                    setFeedGenreFilter(genre);
                    setVisibleFeedCount(12);
                  }}
                  className={`h-8 px-3 rounded-[8px] text-xs font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap border ${
                    selected
                      ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-foreground)]'
                      : 'bg-[var(--surface)] hover:bg-[var(--surface-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border-[var(--border-subtle)]'
                  }`}
                >
                  {genre}
                </button>
              );
            })}
          </div>
        </div>

        {/* Catalog Grid */}
        <div className={`grid ${CATALOG_GRID_CLASSES[posterSize]} gap-4`}>
          {displayedDiscoverMovies.map((movie) => (
            <PosterCard
              key={movie.id}
              movie={movie}
              imageKey={`grid-${movie.id}`}
              isFailed={!!failedImages[`grid-${movie.id}`]}
              onImageError={markImageFailed}
              onQuickLog={openLogModal}
              fluid
            />
          ))}
        </div>

        {/* Automatic Infinite Scroll Sentinel */}
        <div ref={catalogSentinelRef} className="flex justify-center items-center py-8 min-h-[56px]">
          {isLoadingMore ? (
            <div className="inline-flex items-center gap-2 text-xs text-[var(--text-secondary)]">
              <div className="w-4 h-4 rounded-full border-2 border-t-[var(--accent)] border-[var(--border)] animate-spin" />
              <span>Loading more films...</span>
            </div>
          ) : !hasMoreDiscover && displayedDiscoverMovies.length > 0 ? (
            <span className="text-xs text-[var(--text-muted)]">End of catalog</span>
          ) : null}
        </div>
      </section>

      {/* Quick Log Modal */}
      {selectedMovieForLog && (
        <QuickLogModal
          isOpen={logModalOpen}
          onClose={() => {
            setLogModalOpen(false);
            setSelectedMovieForLog(null);
            refreshUserLogs();
          }}
          item={selectedMovieForLog}
        />
      )}

      {/* Lightweight Muted Trailer Modal (loaded only on click, never blocks LCP) */}
      {trailerModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`${trailerModal.title} trailer`}
          onClick={() => setTrailerModal(null)}
        >
          <div
            className="relative w-full max-w-4xl aspect-video rounded-[12px] overflow-hidden border border-[var(--border)] bg-black shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setTrailerModal(null)}
              aria-label="Close trailer"
              className="absolute top-3 right-3 z-10 w-8 h-8 rounded-full bg-black/70 border border-white/20 text-white flex items-center justify-center hover:bg-black cursor-pointer"
            >
              <X size={16} strokeWidth={1.5} />
            </button>
            <iframe
              src={`https://www.youtube.com/embed/${trailerModal.key}?autoplay=1&mute=1&rel=0`}
              title={`${trailerModal.title} trailer`}
              allow="autoplay; encrypted-media; picture-in-picture"
              allowFullScreen
              className="w-full h-full border-0"
            />
          </div>
        </div>
      )}

    </div>
  );
}
