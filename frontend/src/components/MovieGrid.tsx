'use client';

import { useState, useEffect, useRef } from 'react';
import { UnifiedMediaCard, SkeletonUnifiedMediaCard } from './UnifiedMediaCard';
import { API_URL } from '@/lib/config';

interface Movie {
  id: number;
  title: string;
  poster_path: string;
  vote_average?: number;
  release_date?: string;
}

export function MovieGrid({
  movies: initialMovies,
  title,
  endpoint,
  initialLimit
}: {
  movies: Movie[];
  title?: string;
  endpoint?: string;
  initialLimit?: number;
}) {
  const [movies, setMovies] = useState<Movie[]>([]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const observerTarget = useRef<HTMLDivElement | null>(null);
  const loadingRef = useRef(false);
  const lastLoadRef = useRef(0);

  useEffect(() => {
    if (!endpoint) {
      setMovies(initialLimit ? initialMovies.slice(0, initialLimit) : initialMovies);
      return;
    }

    const cachedMovies = sessionStorage.getItem(`movies_${endpoint}`);
    const cachedPage = sessionStorage.getItem(`page_${endpoint}`);
    const cachedHasMore = sessionStorage.getItem(`has_more_${endpoint}`);

    if (cachedMovies && cachedPage) {
      setMovies(JSON.parse(cachedMovies));
      setPage(parseInt(cachedPage));
      setHasMore(cachedHasMore === 'true');
    } else {
      setMovies(initialLimit ? initialMovies.slice(0, initialLimit) : initialMovies);
      setPage(1);
      setHasMore(true);
    }
  }, [initialMovies, endpoint, initialLimit]);

  useEffect(() => {
    if (!endpoint || movies.length === 0) return;
    sessionStorage.setItem(`movies_${endpoint}`, JSON.stringify(movies));
    sessionStorage.setItem(`page_${endpoint}`, page.toString());
    sessionStorage.setItem(`has_more_${endpoint}`, hasMore.toString());
  }, [movies, page, hasMore, endpoint]);

  useEffect(() => {
    if (!endpoint || !hasMore) return;

    const loadMore = async () => {
      if (loadingRef.current || !hasMore) return;

      const now = Date.now();
      if (now - lastLoadRef.current < 400) return;

      loadingRef.current = true;
      setLoading(true);
      lastLoadRef.current = now;
      const nextPage = page + 1;

      try {
        const res = await fetch(`${API_URL}${endpoint}?page=${nextPage}`);
        if (res.ok) {
          const data = await res.json();
          const newMovies = data.results || [];
          if (newMovies.length === 0) {
            setHasMore(false);
          } else {
            setMovies((prev) => {
              const existingIds = new Set(prev.map((m) => m.id));
              const filteredNew = newMovies.filter((m: Movie) => !existingIds.has(m.id));
              return [...prev, ...filteredNew];
            });
            setPage(nextPage);
          }
        } else {
          setHasMore(false);
        }
      } catch (error) {
        console.error('Failed to load more movies:', error);
        setHasMore(false);
      } finally {
        loadingRef.current = false;
        setLoading(false);
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          void loadMore();
        }
      },
      { threshold: 0.1, rootMargin: '140px' }
    );

    const currentTarget = observerTarget.current;
    if (currentTarget) {
      observer.observe(currentTarget);
    }

    return () => {
      if (currentTarget) {
        observer.unobserve(currentTarget);
      }
    };
  }, [endpoint, page, hasMore]);

  return (
    <div className="w-full max-w-[2000px] mx-auto px-6 sm:px-8 lg:px-16 py-12 md:py-16">
      {title && (
        <h2 className="text-sm font-bold uppercase tracking-widest mb-8 text-cultpop-white/60 border-l-4 border-cultpop-yellow pl-4">
          {title}
        </h2>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-6 sm:gap-8 lg:gap-8">
        {movies.map((movie) => (
          <UnifiedMediaCard
            key={movie.id}
            item={{
              id: movie.id,
              title: movie.title,
              type: 'movie',
              posterUrl: movie.poster_path,
              releaseYear: movie.release_date ? movie.release_date.split('-')[0] : null,
              rating: movie.vote_average,
            }}
          />
        ))}
      </div>

      {endpoint && hasMore && (
        <div className="w-full mt-12">
          <div ref={observerTarget} className="h-2 w-full" aria-hidden="true" />
          {loading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-6 sm:gap-8 lg:gap-8 mt-6">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <SkeletonUnifiedMediaCard key={i} />
              ))}
            </div>
          ) : (
            <div className="w-full flex justify-center py-6">
              <span className="text-[10px] text-cultpop-white/30 uppercase tracking-widest font-black">Scroll to Load More</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
