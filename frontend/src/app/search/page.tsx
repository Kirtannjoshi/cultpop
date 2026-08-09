'use client';

import { useState, useEffect, useCallback, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { MovieCard } from '@/components/MovieCard';
import { API_URL } from '../../lib/config';

interface Media {
  id: number;
  title: string;
  poster_path: string;
  vote_average?: number;
  release_date?: string;
  isTv?: boolean;
  media_type?: string;
}

// Genre map for movies
const MOVIE_GENRES: Record<string, string> = {
  '28': 'Action', '12': 'Adventure', '16': 'Animation', '35': 'Comedy',
  '80': 'Crime', '99': 'Documentary', '18': 'Drama', '10751': 'Family',
  '14': 'Fantasy', '36': 'History', '27': 'Horror', '10402': 'Music',
  '9648': 'Mystery', '10749': 'Romance', '878': 'Sci-Fi', '10770': 'TV Movie',
  '53': 'Thriller', '10752': 'War', '37': 'Western',
};

// TV genre ids
const TV_GENRES: Record<string, string> = {
  '10759': 'Action & Adventure', '16': 'Animation', '35': 'Comedy',
  '80': 'Crime', '99': 'Documentary', '18': 'Drama', '10751': 'Family',
  '10762': 'Kids', '9648': 'Mystery', '10763': 'News', '10764': 'Reality',
  '10765': 'Sci-Fi & Fantasy', '10766': 'Soap', '10767': 'Talk', '10768': 'War & Politics', '37': 'Western',
};

function SearchContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const genreParam = searchParams.get('genre');

  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Media[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [genreLabel, setGenreLabel] = useState('');
  const [mediaFilter, setMediaFilter] = useState<'all' | 'movie' | 'tv'>('all');
  const [trendingTv, setTrendingTv] = useState<Media[]>([]);
  const [trendingMovies, setTrendingMovies] = useState<Media[]>([]);
  const [loadingTrending, setLoadingTrending] = useState(true);

  // Fetch trending on mount
  useEffect(() => {
    async function fetchTrending() {
      setLoadingTrending(true);
      try {
        const [movRes, tvRes] = await Promise.all([
          fetch(`${API_URL}/api/movies/trending`),
          fetch(`${API_URL}/api/tv/trending`),
        ]);
        const movData = movRes.ok ? await movRes.json() : { results: [] };
        const tvData = tvRes.ok ? await tvRes.json() : { results: [] };
        setTrendingMovies((movData.results || []).slice(0, 8));
        setTrendingTv((tvData.results || []).slice(0, 8));
      } catch {
        // ignore
      } finally {
        setLoadingTrending(false);
      }
    }
    fetchTrending();
  }, []);

  const fetchGenreMovies = useCallback(async (genreId: string) => {
    setLoading(true);
    setSearched(true);
    setGenreLabel(MOVIE_GENRES[genreId] || TV_GENRES[genreId] || 'Genre');
    try {
      const res = await fetch(`${API_URL}/api/discover?genre=${genreId}`);
      const data = await res.json();
      setResults(data.results || []);
    } catch {
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const search = useCallback(async (q: string) => {
    if (!q.trim()) {
      setResults([]);
      setSearched(false);
      return;
    }
    setLoading(true);
    setSearched(true);
    setGenreLabel('');
    try {
      const res = await fetch(`${API_URL}/api/search?q=${encodeURIComponent(q)}`);
      const data = await res.json();
      setResults(data.results || []);
    } catch {
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (genreParam) {
      setQuery('');
      fetchGenreMovies(genreParam);
    }
  }, [genreParam, fetchGenreMovies]);

  useEffect(() => {
    if (!query) return;
    const timer = setTimeout(() => {
      if (searchParams.get('genre')) router.replace('/search');
      search(query);
    }, 350);
    return () => clearTimeout(timer);
  }, [query, search, router, searchParams]);

  // Filtered results by media type
  const filteredResults = results.filter(r => {
    if (mediaFilter === 'all') return true;
    if (mediaFilter === 'tv') return r.isTv === true;
    return !r.isTv;
  });

  const tvCount = results.filter(r => r.isTv).length;
  const movieCount = results.filter(r => !r.isTv).length;

  return (
    <div className="min-h-screen bg-[#111111]">
      {/* Search Header */}
      <div className="w-full border-b border-white/5 px-6 lg:px-12 py-10">
        <h1 className="text-3xl font-bold text-white mb-6">Search</h1>
        <div className="relative max-w-2xl">
          <svg className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-white/40" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.35-4.35" />
          </svg>

          <input
            id="search-input"
            type="text"
            placeholder="Search movies, TV series, anime..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full bg-white/5 border border-white/10 focus:border-[#E8FF00] text-white placeholder-white/30 pl-12 pr-4 py-4 text-lg outline-none transition-colors duration-200 rounded-lg"
          />

          {loading && (
            <div className="absolute right-4 top-1/2 -translate-y-1/2">
              <div className="w-5 h-5 border-2 border-[#E8FF00]/30 border-t-[#E8FF00] rounded-full animate-spin" />
            </div>
          )}

          {(query || genreParam) && !loading && (
            <button
              onClick={() => {
                setQuery('');
                router.replace('/search');
                setResults([]);
                setSearched(false);
                setMediaFilter('all');
              }}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-white/40 hover:text-white transition-colors cursor-pointer"
            >
              ✕
            </button>
          )}
        </div>

        {/* Media type filter (only shown when there are results with mixed types) */}
        {searched && results.length > 0 && (tvCount > 0 || movieCount > 0) && (
          <div className="flex gap-2 mt-4">
            {[
              { key: 'all', label: `All (${results.length})` },
              { key: 'movie', label: `Movies (${movieCount})` },
              { key: 'tv', label: `Series (${tvCount})` },
            ].map(tab => (
              <button
                key={tab.key}
                onClick={() => setMediaFilter(tab.key as typeof mediaFilter)}
                className={`px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider border transition-all cursor-pointer ${
                  mediaFilter === tab.key
                    ? 'bg-[#E8FF00] border-[#E8FF00] text-black'
                    : 'bg-transparent border-white/10 text-white/50 hover:border-white/30 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Results */}
      <div>
        {!loading && searched && filteredResults.length === 0 && (
          <div className="px-6 lg:px-12 pt-16 text-center">
            <p className="text-white/30 text-xl">No {mediaFilter !== 'all' ? mediaFilter : ''} results found</p>
          </div>
        )}

        {!loading && filteredResults.length > 0 && (
          <div className="w-full max-w-[2000px] mx-auto px-4 sm:px-6 lg:px-12 py-8">
            <h2 className="text-xl font-bold mb-6 text-white/90 border-l-4 border-[#E8FF00] pl-3">
              {genreLabel
                ? `${genreLabel} — ${filteredResults.length} titles`
                : `"${query}" — ${filteredResults.length} found`}
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-8 gap-3 sm:gap-4 lg:gap-6">
              {filteredResults.map((item) => (
                <MovieCard key={`${item.isTv ? 'tv' : 'mv'}-${item.id}`} movie={item} />
              ))}
            </div>
          </div>
        )}

        {/* Idle State — show trending */}
        {!searched && (
          <div className="px-6 lg:px-12 py-10 space-y-12">
            {/* Trending Movies */}
            {!loadingTrending && trendingMovies.length > 0 && (
              <div>
                <h2 className="text-sm font-bold text-white/40 uppercase tracking-widest mb-4 border-l-2 border-[#E8FF00] pl-3">Trending Movies</h2>
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
                  {trendingMovies.map(m => (
                    <MovieCard key={`trending-mv-${m.id}`} movie={m} />
                  ))}
                </div>
              </div>
            )}

            {/* Trending TV */}
            {!loadingTrending && trendingTv.length > 0 && (
              <div>
                <h2 className="text-sm font-bold text-white/40 uppercase tracking-widest mb-4 border-l-2 border-blue-500 pl-3">Trending Series</h2>
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
                  {trendingTv.map(m => (
                    <MovieCard key={`trending-tv-${m.id}`} movie={m} />
                  ))}
                </div>
              </div>
            )}

            {loadingTrending && (
              <div className="w-full max-w-[2000px] mx-auto py-10">
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                    <div key={i} className="relative aspect-[2/3] w-full overflow-hidden bg-white/5 border border-white/10 rounded-sm animate-pulse" />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-[#111111] w-full max-w-[2000px] mx-auto px-6 sm:px-8 lg:px-16 py-12">
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-6 sm:gap-8 lg:gap-8">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="relative aspect-[2/3] w-full overflow-hidden bg-white/5 border border-white/10 rounded-sm animate-pulse" />
          ))}
        </div>
      </div>
    }>
      <SearchContent />
    </Suspense>
  );
}
