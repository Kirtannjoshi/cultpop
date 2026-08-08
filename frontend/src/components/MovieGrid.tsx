'use client';

import { useState, useEffect, useRef } from 'react';
import { MovieCard } from './MovieCard';
import { API_URL } from '@/lib/config';

interface Movie {
  id: number;
  title: string;
  poster_path: string;
  vote_average?: number;
  release_date?: string;
}

export function MovieGrid({ movies: initialMovies, title, endpoint }: { movies: Movie[], title?: string, endpoint?: string }) {
  const [movies, setMovies] = useState<Movie[]>(initialMovies);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const observerTarget = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setMovies(initialMovies);
    setPage(1);
    setHasMore(true);
  }, [initialMovies]);

  useEffect(() => {
    if (!endpoint || !hasMore) return;

    const observer = new IntersectionObserver(
      async (entries) => {
        if (entries[0].isIntersecting && !loading) {
          setLoading(true);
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
                  const existingIds = new Set(prev.map(m => m.id));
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
            setLoading(false);
          }
        }
      },
      { threshold: 0.1, rootMargin: '200px' }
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
  }, [endpoint, page, loading, hasMore]);

  return (
    <div className="w-full max-w-[2000px] mx-auto px-4 sm:px-6 lg:px-12 py-8">
      {title && (
        <h2 className="text-xl font-bold mb-6 text-cultpop-white/90 border-l-4 border-cultpop-yellow pl-3">
          {title}
        </h2>
      )}
      
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-8 gap-3 sm:gap-4 lg:gap-6">
        {movies.map((movie) => (
          <MovieCard key={movie.id} movie={movie} />
        ))}
      </div>

      {endpoint && hasMore && (
        <div ref={observerTarget} className="w-full flex justify-center mt-8 py-4">
          {loading ? (
            <div className="flex gap-2">
              <span className="w-2.5 h-2.5 bg-cultpop-yellow rounded-full animate-bounce [animation-delay:-0.3s]"></span>
              <span className="w-2.5 h-2.5 bg-cultpop-yellow rounded-full animate-bounce [animation-delay:-0.15s]"></span>
              <span className="w-2.5 h-2.5 bg-cultpop-yellow rounded-full animate-bounce"></span>
            </div>
          ) : (
            <span className="text-xs text-cultpop-white/30 uppercase tracking-widest font-bold">Scroll to Load More</span>
          )}
        </div>
      )}
    </div>
  );
}
