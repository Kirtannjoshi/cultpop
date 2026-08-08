'use client';

import { useState, useEffect } from 'react';
import { MovieGrid } from '@/components/MovieGrid';
import { API_URL } from '../../lib/config';

interface Movie {
  id: number;
  title: string;
  poster_path: string;
  vote_average?: number;
  release_date?: string;
}

interface WatchlistItem {
  movieId: number;
  title: string;
  poster_path: string;
  vote_average?: number;
  release_date?: string;
}

export default function WatchlistPage() {
  const [movies, setMovies] = useState<Movie[]>([]);
  const [loading, setLoading] = useState(true);
  const [hasToken, setHasToken] = useState(true);

  useEffect(() => {
    async function fetchWatchlist() {
      const token = localStorage.getItem('cultpop_token');
      if (!token) {
        setHasToken(false);
        setLoading(false);
        return;
      }
      try {
        const res = await fetch(`${API_URL}/api/watchlist`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          const data: WatchlistItem[] = await res.json();
          // Map backend WatchlistItem structure to Movie structure for MovieGrid
          const mappedMovies: Movie[] = data.map((item) => ({
            id: item.movieId,
            title: item.title,
            poster_path: item.poster_path,
            vote_average: item.vote_average,
            release_date: item.release_date
          }));
          setMovies(mappedMovies);
        }
      } catch (err) {
        console.error('Failed to load watchlist:', err);
      } finally {
        setLoading(false);
      }
    }
    fetchWatchlist();
  }, []);

  return (
    <div className="min-h-screen bg-[#111111] pb-20">
      {/* Header */}
      <div className="w-full border-b border-white/5 px-6 lg:px-12 py-10">
        <h1 className="text-3xl font-bold text-white mb-2">My Watchlist</h1>
        <p className="text-white/40 text-sm">Movies you want to watch</p>
      </div>

      {/* Grid */}
      <div className="mt-6">
        {loading ? (
          <div className="flex justify-center items-center py-20">
            <div className="w-8 h-8 border-2 border-[#E8FF00]/30 border-t-[#E8FF00] rounded-full animate-spin" />
          </div>
        ) : !hasToken ? (
          <div className="text-center py-20">
            <svg className="w-16 h-16 text-white/10 mx-auto mb-4" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 1 0-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 0 0 2.25-2.25v-6.75a2.25 2.25 0 0 0-2.25-2.25H6.75a2.25 2.25 0 0 0-2.25 2.25v6.75a2.25 2.25 0 0 0 2.25 2.25Z" />
            </svg>
            <p className="text-white/30 text-xl font-medium">Authentication Required</p>
            <p className="text-white/20 text-sm mt-2">Please log in using the button in the top right navigation bar to view your watchlist.</p>
          </div>
        ) : movies.length > 0 ? (
          <MovieGrid movies={movies} />
        ) : (
          <div className="text-center py-20">
            <svg
              className="w-16 h-16 text-white/10 mx-auto mb-4"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.5}
              viewBox="0 0 24 24"
            >
              <path d="M12 9v6m3-3H9m12 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
            </svg>
            <p className="text-white/30 text-xl font-medium">Your watchlist is empty</p>
            <p className="text-white/20 text-sm mt-2">Add movies from the home screen or search.</p>
          </div>
        )}
      </div>
    </div>
  );
}
