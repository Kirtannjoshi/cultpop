'use client';

import { useState, useEffect, useCallback, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import { UnifiedMediaCard } from '@/components/UnifiedMediaCard';
import { API_URL } from '../../lib/config';
import { BookOpen, Clapperboard, Disc3, Gamepad2, User, Search as SearchIcon, TrendingUp, ArrowUpRight } from 'lucide-react';
import toast from 'react-hot-toast';

interface Media {
  id: number | string;
  title: string;
  poster_path?: string;
  coverUrl?: string;
  artworkUrl?: string;
  vote_average?: number;
  rating?: number;
  release_date?: string;
  isTv?: boolean;
  media_type?: string;
}

interface GameResult {
  id: number | string;
  name: string;
  coverUrl?: string;
  rating?: number;
  releaseDate?: string;
}

interface MusicResult {
  id: number | string;
  title: string;
  artistName: string;
  artworkUrl?: string | null;
  releaseDate?: string;
  primaryGenreName?: string;
  kind?: 'album' | 'artist';
  artistId?: string;
}

interface BookResult {
  id: number | string;
  title: string;
  author: string;
  coverUrl?: string | null;
  firstPublishYear?: string;
  subjects?: string[];
}

type SearchCategory = 'all' | 'movies' | 'games' | 'music' | 'artists' | 'books';

const MOVIE_GENRES: Record<string, string> = {
  '28': 'Action', '12': 'Adventure', '16': 'Animation', '35': 'Comedy',
  '80': 'Crime', '99': 'Documentary', '18': 'Drama', '10751': 'Family',
  '14': 'Fantasy', '36': 'History', '27': 'Horror', '10402': 'Music',
  '9648': 'Mystery', '10749': 'Romance', '878': 'Sci-Fi', '10770': 'TV Movie',
  '53': 'Thriller', '10752': 'War', '37': 'Western',
};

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
  const [moviesResults, setMoviesResults] = useState<Media[]>([]);
  const [gamesResults, setGamesResults] = useState<GameResult[]>([]);
  const [musicResults, setMusicResults] = useState<MusicResult[]>([]);
  const [musicArtists, setMusicArtists] = useState<MusicResult[]>([]);
  const [bookResults, setBookResults] = useState<BookResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [genreLabel, setGenreLabel] = useState('');
  const [activeCategory, setActiveCategory] = useState<SearchCategory>('all');
  const [trendingTv, setTrendingTv] = useState<Media[]>([]);
  const [trendingMovies, setTrendingMovies] = useState<Media[]>([]);
  const [loadingTrending, setLoadingTrending] = useState(true);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('cultpop_recent_searches') || '[]');
      if (Array.isArray(saved)) setRecentSearches(saved.slice(0, 6));
    } catch {}
  }, []);

  const recordRecentSearch = useCallback((term: string) => {
    const clean = term.trim();
    if (clean.length < 2) return;
    setRecentSearches((prev) => {
      const next = [clean, ...prev.filter((t) => t.toLowerCase() !== clean.toLowerCase())].slice(0, 6);
      try {
        localStorage.setItem('cultpop_recent_searches', JSON.stringify(next));
      } catch {}
      return next;
    });
  }, []);

  const clearRecentSearches = () => {
    setRecentSearches([]);
    try {
      localStorage.removeItem('cultpop_recent_searches');
    } catch {}
  };

  // Keyboard shortcuts: "/" focuses search, "Escape" clears query
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const input = document.getElementById('search-input') as HTMLInputElement | null;
      if (!input) return;
      if (e.key === '/' && document.activeElement !== input && document.activeElement?.tagName !== 'INPUT' && document.activeElement?.tagName !== 'TEXTAREA') {
        e.preventDefault();
        input.focus();
      } else if (e.key === 'Escape' && document.activeElement === input) {
        setQuery('');
        input.blur();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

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
    setActiveCategory('movies');
    setGenreLabel(MOVIE_GENRES[genreId] || TV_GENRES[genreId] || 'Genre');
    try {
      const res = await fetch(`${API_URL}/api/discover?genre=${genreId}`);
      const data = await res.json();
      setMoviesResults(data.results || []);
      setGamesResults([]);
      setMusicResults([]);
      setMusicArtists([]);
      setBookResults([]);
    } catch {
      setMoviesResults([]);
      setGamesResults([]);
      setMusicResults([]);
      setMusicArtists([]);
      setBookResults([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const search = useCallback(async (q: string) => {
    if (!q.trim()) {
      setMoviesResults([]);
      setGamesResults([]);
      setMusicResults([]);
      setMusicArtists([]);
      setBookResults([]);
      setSearched(false);
      setActiveCategory('all');
      return;
    }

    setLoading(true);
    setSearched(true);
    setGenreLabel('');
    setActiveCategory('all');

    try {
      const apiKey = process.env.NEXT_PUBLIC_GOOGLE_BOOKS_API_KEY || process.env.NEXT_PUBLIC_YOUTUBE_API_KEY;
      const booksUrl = `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(q)}&maxResults=12${apiKey ? `&key=${apiKey}` : ''}`;
      
      const booksPromise = fetch(booksUrl)
        .then(res => {
          if (res.status === 429) {
            toast.error("Google Books API notice.", { id: 'search-books-quota', duration: 4000 });
          }
          return res.ok ? res.json() : { items: [] };
        })
        .then(data => {
          const results = (data.items || []).map((item: any) => {
            const info = item.volumeInfo || {};
            const coverUrl = info.imageLinks?.thumbnail || info.imageLinks?.smallThumbnail || null;
            return {
              id: item.id,
              title: info.title || 'Untitled Book',
              author: info.authors ? info.authors[0] : 'Unknown Author',
              coverUrl: coverUrl ? coverUrl.replace('http:', 'https:') : null,
              firstPublishYear: info.publishedDate ? info.publishedDate.split('-')[0] : '',
              subjects: info.categories ? info.categories.slice(0, 3) : []
            };
          });
          return { ok: true, json: async () => ({ results }) } as any;
        })
        .catch(() => ({ ok: false, json: async () => ({ results: [] }) }) as any);

      const [movieResponse, gamesResponse, musicResponse, booksResponse] = await Promise.allSettled([
        fetch(`/api/search/movies?q=${encodeURIComponent(q)}`),
        fetch(`/api/games/search?q=${encodeURIComponent(q)}`),
        fetch(`/api/music/search?q=${encodeURIComponent(q)}`),
        booksPromise,
      ]);

      const moviesData = movieResponse.status === 'fulfilled' && movieResponse.value.ok
        ? await movieResponse.value.json()
        : { results: [] };
      const gamesData = gamesResponse.status === 'fulfilled' && gamesResponse.value.ok
        ? await gamesResponse.value.json()
        : { results: [] };
      const musicData = musicResponse.status === 'fulfilled' && musicResponse.value.ok
        ? await musicResponse.value.json()
        : { results: [] };
      const booksData = booksResponse.status === 'fulfilled' && booksResponse.value.ok
        ? await booksResponse.value.json()
        : { results: [] };

      setMoviesResults((moviesData.results || []).slice(0, 12));
      setGamesResults((gamesData.results || []).slice(0, 12));
      setMusicResults((musicData.albums || musicData.results || []).slice(0, 12));
      setMusicArtists((musicData.artists || []).slice(0, 12));
      setBookResults((booksData.results || []).slice(0, 12));
    } catch {
      setMoviesResults([]);
      setGamesResults([]);
      setMusicResults([]);
      setMusicArtists([]);
      setBookResults([]);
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
    }, 300);
    return () => clearTimeout(timer);
  }, [query, search, router, searchParams]);

  const hasAnyResults = moviesResults.length > 0 || gamesResults.length > 0 || musicResults.length > 0 || musicArtists.length > 0 || bookResults.length > 0;
  
  const categoryTabs: { key: SearchCategory; label: string; count?: number }[] = [
    { key: 'all', label: 'All Results' },
    { key: 'movies', label: 'Movies & TV', count: moviesResults.length },
    { key: 'games', label: 'Video Games', count: gamesResults.length },
    { key: 'music', label: 'Albums & OSTs', count: musicResults.length },
    { key: 'artists', label: 'Artists', count: musicArtists.length },
    { key: 'books', label: 'Books & Scripts', count: bookResults.length },
  ];

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--text-primary)]">
      {/* Search Header Banner */}
      <div className="w-full border-b border-[var(--border-subtle)] px-4 sm:px-8 lg:px-16 py-6 md:py-10 bg-[var(--surface)]">
        <div className="max-w-4xl mx-auto space-y-3">
          <h1 className="text-2xl sm:text-3xl font-medium font-display text-[var(--text-primary)] tracking-[-0.02em]">
            Search across media
          </h1>
          <p className="text-xs text-[var(--text-secondary)]">
            Movies, series, games, music, artists, and books in one place.
          </p>

          <div className="relative pt-1">
            <SearchIcon
              size={18}
              strokeWidth={1.5}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none"
            />

            <input
              id="search-input"
              type="text"
              placeholder="Search movies, albums, artists, books, or games"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && query.trim().length >= 2) {
                  recordRecentSearch(query);
                }
              }}
              className="w-full h-11 bg-[var(--background)] border border-[var(--border)] focus:border-[var(--accent)] text-[var(--text-primary)] placeholder-[var(--text-muted)] pl-11 pr-10 text-sm outline-none transition-colors rounded-[10px]"
            />

            {loading && (
              <div className="absolute right-3.5 top-1/2 -translate-y-1/2">
                <div className="w-4 h-4 border-2 border-[var(--accent)]/30 border-t-[var(--accent)] rounded-full animate-spin" />
              </div>
            )}

            {(query || genreParam) && !loading && (
              <button
                onClick={() => {
                  setQuery('');
                  router.replace('/search');
                  setMoviesResults([]);
                  setGamesResults([]);
                  setMusicResults([]);
                  setMusicArtists([]);
                  setBookResults([]);
                  setSearched(false);
                  setActiveCategory('all');
                }}
                aria-label="Clear search"
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors cursor-pointer text-sm"
              >
                ✕
              </button>
            )}
          </div>

          {/* Recent Searches (when idle) */}
          {!query && recentSearches.length > 0 && (
            <div className="pt-1 flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] text-[var(--text-muted)] mr-1">Recent:</span>
              {recentSearches.map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => {
                    setQuery(term);
                    recordRecentSearch(term);
                  }}
                  className="px-2.5 py-1 rounded-full bg-[var(--background)] border border-[var(--border-subtle)] hover:border-[var(--accent)] text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer transition-colors"
                >
                  {term}
                </button>
              ))}
              <button
                type="button"
                onClick={clearRecentSearches}
                className="text-[11px] text-[var(--text-muted)] hover:text-[var(--text-primary)] ml-1 underline underline-offset-2 cursor-pointer"
              >
                Clear
              </button>
            </div>
          )}

          {/* Category Tabs */}
          <div className="pt-2 flex items-center gap-2 overflow-x-auto scrollbar-hide">
            {categoryTabs.map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveCategory(tab.key)}
                className={`px-3.5 py-2 rounded-[8px] text-xs font-medium transition-colors cursor-pointer whitespace-nowrap border flex items-center gap-1.5 ${
                  activeCategory === tab.key
                    ? 'bg-[var(--accent)] text-[var(--accent-foreground)] border-[var(--accent)]'
                    : 'bg-[var(--background)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border-[var(--border-subtle)]'
                }`}
              >
                <span>{tab.label}</span>
                {searched && tab.count !== undefined && tab.count > 0 && (
                  <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium tabular-nums ${activeCategory === tab.key ? 'bg-black/15 text-[var(--accent-foreground)]' : 'bg-[var(--surface-elevated)] text-[var(--text-secondary)]'}`}>
                    {tab.count}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Results Section */}
      <div>
        {!loading && searched && !hasAnyResults && (
          <div className="px-6 lg:px-12 pt-16 text-center space-y-2">
            <p className="text-[var(--text-muted)] text-lg font-medium">No results found for &ldquo;{query}&rdquo;</p>
            <p className="text-xs text-[var(--text-muted)]">Try searching for popular titles like Project Hail Mary, Harry Potter, Dune, Cyberpunk, or The Witcher.</p>
          </div>
        )}

        {!loading && searched && hasAnyResults && (
          <div className="w-full max-w-[2000px] mx-auto px-4 sm:px-6 lg:px-12 py-8 space-y-10">
            {/* Movies & TV Series */}
            {(activeCategory === 'all' || activeCategory === 'movies') && moviesResults.length > 0 && (
              <section className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Clapperboard size={16} strokeWidth={1.5} className="text-[var(--accent)]" />
                    <h2 className="text-sm font-medium text-[var(--text-primary)]">Movies & TV series</h2>
                  </div>
                  <span className="text-xs text-[var(--text-muted)]">{moviesResults.length} items</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8 gap-3 sm:gap-4">
                  {moviesResults.map((item) => (
                    <UnifiedMediaCard
                      key={`movie-${item.id}`}
                      item={{
                        id: item.id,
                        title: item.title,
                        type: item.isTv || item.media_type === 'tv' ? 'tv' : 'movie',
                        posterUrl: item.poster_path,
                        releaseYear: item.release_date ? item.release_date.split('-')[0] : null,
                        rating: item.vote_average,
                        isTv: item.isTv || item.media_type === 'tv'
                      }}
                    />
                  ))}
                </div>
              </section>
            )}

            {/* Video Games */}
            {(activeCategory === 'all' || activeCategory === 'games') && gamesResults.length > 0 && (
              <section className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Gamepad2 size={16} strokeWidth={1.5} className="text-emerald-500" />
                    <h2 className="text-sm font-medium text-[var(--text-primary)]">Video games</h2>
                  </div>
                  <span className="text-xs text-[var(--text-muted)]">{gamesResults.length} items</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8 gap-3 sm:gap-4">
                  {gamesResults.map((item) => (
                    <UnifiedMediaCard
                      key={`game-${item.id}`}
                      item={{
                        id: item.id,
                        title: item.name,
                        type: 'game',
                        posterUrl: item.coverUrl,
                        releaseYear: item.releaseDate ? item.releaseDate.split('-')[0] : null,
                        rating: item.rating
                      }}
                    />
                  ))}
                </div>
              </section>
            )}

            {/* Music Artists */}
            {(activeCategory === 'all' || activeCategory === 'artists') && musicArtists.length > 0 && (
              <section className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <User size={16} strokeWidth={1.5} className="text-[var(--accent)]" />
                    <h2 className="text-sm font-medium text-[var(--text-primary)]">Artists & performers</h2>
                  </div>
                  <span className="text-xs text-[var(--text-muted)]">{musicArtists.length} items</span>
                </div>
                <div className="flex flex-wrap gap-2.5">
                  {musicArtists.map((item) => {
                    const targetId = item.artistId || item.id;
                    const displayName = item.artistName || item.title;
                    const initial = displayName.trim().charAt(0).toUpperCase() || 'A';
                    return (
                      <Link
                        key={`artist-${item.id}`}
                        href={`/music/artist/${encodeURIComponent(String(targetId))}`}
                        className="group inline-flex items-center gap-2.5 pl-1.5 pr-3 py-1.5 rounded-full bg-[var(--surface)] border border-[var(--border-subtle)] hover:border-[var(--accent)] transition-colors"
                      >
                        <span className="w-7 h-7 rounded-full overflow-hidden bg-[var(--surface-elevated)] border border-[var(--border-subtle)] flex items-center justify-center shrink-0">
                          {item.artworkUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={item.artworkUrl} alt={displayName} className="w-full h-full object-cover" />
                          ) : (
                            <span className="text-xs font-medium text-[var(--text-secondary)] font-display">
                              {initial}
                            </span>
                          )}
                        </span>
                        <span className="text-xs font-medium text-[var(--text-primary)] group-hover:text-[var(--accent)] transition-colors">
                          {displayName}
                        </span>
                        <ArrowUpRight size={13} strokeWidth={1.5} className="text-[var(--text-muted)] group-hover:text-[var(--accent)] transition-colors" />
                      </Link>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Music Albums & OSTs */}
            {(activeCategory === 'all' || activeCategory === 'music') && musicResults.length > 0 && (
              <section className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Disc3 size={16} strokeWidth={1.5} className="text-[var(--accent)]" />
                    <h2 className="text-sm font-medium text-[var(--text-primary)]">Music albums & OSTs</h2>
                  </div>
                  <span className="text-xs text-[var(--text-muted)]">{musicResults.length} items</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-7 gap-4">
                  {musicResults.map((item) => (
                    <UnifiedMediaCard
                      key={`music-${item.id}`}
                      item={{
                        id: item.id,
                        title: item.title,
                        type: 'album',
                        posterUrl: item.artworkUrl,
                        subtitle: item.artistName
                      }}
                    />
                  ))}
                </div>
              </section>
            )}

            {/* Books & Screenplays */}
            {(activeCategory === 'all' || activeCategory === 'books') && bookResults.length > 0 && (
              <section className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <BookOpen size={16} strokeWidth={1.5} className="text-[var(--text-secondary)]" />
                    <h2 className="text-sm font-medium text-[var(--text-primary)]">Books & literature</h2>
                  </div>
                  <span className="text-xs text-[var(--text-muted)]">{bookResults.length} items</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8 gap-3 sm:gap-4">
                  {bookResults.map((item) => (
                    <UnifiedMediaCard
                      key={`book-${item.id}`}
                      item={{
                        id: item.id,
                        title: item.title,
                        type: 'book',
                        posterUrl: item.coverUrl,
                        releaseYear: item.firstPublishYear,
                        subtitle: `By ${item.author}`
                      }}
                    />
                  ))}
                </div>
              </section>
            )}
          </div>
        )}

        {/* Default Trending View when not searching */}
        {!searched && (
          <div className="max-w-[2000px] mx-auto px-4 sm:px-6 lg:px-12 py-10 space-y-12">
            {!loadingTrending && trendingMovies.length > 0 && (
              <section className="space-y-4">
                <div className="flex items-center gap-2">
                  <TrendingUp size={16} strokeWidth={1.5} className="text-[var(--accent)]" />
                  <h2 className="text-sm font-medium text-[var(--text-primary)] border-l-2 border-[var(--accent)] pl-3">
                    Trending movies
                  </h2>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8 gap-3 sm:gap-4">
                  {trendingMovies.map((m) => (
                    <UnifiedMediaCard
                      key={`trending-mv-${m.id}`}
                      item={{
                        id: m.id,
                        title: m.title,
                        type: 'movie',
                        posterUrl: m.poster_path,
                        releaseYear: m.release_date ? m.release_date.split('-')[0] : null,
                        rating: m.vote_average
                      }}
                    />
                  ))}
                </div>
              </section>
            )}

            {!loadingTrending && trendingTv.length > 0 && (
              <section className="space-y-4">
                <div className="flex items-center gap-2">
                  <TrendingUp size={16} strokeWidth={1.5} className="text-blue-500" />
                  <h2 className="text-sm font-medium text-[var(--text-primary)] border-l-2 border-blue-500 pl-3">
                    Trending TV series
                  </h2>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8 gap-3 sm:gap-4">
                  {trendingTv.map((m) => (
                    <UnifiedMediaCard
                      key={`trending-tv-${m.id}`}
                      item={{
                        id: m.id,
                        title: m.title,
                        type: 'tv',
                        posterUrl: m.poster_path,
                        releaseYear: m.release_date ? m.release_date.split('-')[0] : null,
                        rating: m.vote_average,
                        isTv: true
                      }}
                    />
                  ))}
                </div>
              </section>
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
      <div className="min-h-screen bg-[var(--background)] w-full max-w-[2000px] mx-auto px-6 sm:px-8 lg:px-16 py-12">
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="relative aspect-[2/3] w-full overflow-hidden bg-[var(--surface)] border border-[var(--border-subtle)] rounded-2xl" />
          ))}
        </div>
      </div>
    }>
      <SearchContent />
    </Suspense>
  );
}
