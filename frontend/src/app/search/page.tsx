'use client';

import { useState, useEffect, useCallback, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import { UnifiedMediaCard } from '@/components/UnifiedMediaCard';
import { API_URL } from '../../lib/config';
import { BookOpen, Clapperboard, Disc3, Gamepad2, User, Sparkles, TrendingUp } from 'lucide-react';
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
    <div className="min-h-screen bg-zinc-950 text-white">
      {/* Search Header Banner */}
      <div className="w-full border-b border-white/5 px-4 sm:px-8 lg:px-16 py-8 md:py-12 bg-zinc-950/80 backdrop-blur-xl">
        <div className="max-w-4xl mx-auto space-y-4">
          <span className="text-[10px] font-black uppercase tracking-widest text-[#FF4B2B] bg-[#FF4B2B]/10 px-3 py-1 rounded-md border border-[#FF4B2B]/20 inline-flex items-center gap-1.5">
            <Sparkles size={11} /> Unified CultPop Search Engine
          </span>
          <h1 className="text-2xl sm:text-4xl font-black text-white tracking-tight">
            Search Across Media
          </h1>
          <p className="text-xs text-zinc-400">
            Discover movies, TV series, video games, original motion picture scores, artists, and books in one place.
          </p>

          <div className="relative pt-2">
            <svg className="absolute left-4 top-6 w-5 h-5 text-zinc-500 pointer-events-none" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.35-4.35" />
            </svg>

            <input
              id="search-input"
              type="text"
              placeholder="Search movie, TV series, video game, book, soundtrack, or artist..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full bg-zinc-900 border border-white/10 focus:border-[#FF4B2B] text-white placeholder-zinc-500 pl-12 pr-12 py-4 text-sm md:text-base outline-none transition-all rounded-2xl shadow-2xl"
            />

            {loading && (
              <div className="absolute right-4 top-6">
                <div className="w-5 h-5 border-2 border-[#FF4B2B]/30 border-t-[#FF4B2B] rounded-full animate-spin" />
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
                className="absolute right-4 top-6 text-zinc-400 hover:text-white transition-colors cursor-pointer text-sm"
              >
                ✕
              </button>
            )}
          </div>

          {/* Category Tabs */}
          <div className="pt-2 flex items-center gap-2 overflow-x-auto scrollbar-hide">
            {categoryTabs.map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveCategory(tab.key)}
                className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer whitespace-nowrap border flex items-center gap-1.5 ${
                  activeCategory === tab.key
                    ? 'bg-[#FF4B2B] text-zinc-950 border-[#FF4B2B] font-black shadow-md'
                    : 'bg-zinc-900/60 text-zinc-400 hover:text-white border-white/5'
                }`}
              >
                <span>{tab.label}</span>
                {searched && tab.count !== undefined && tab.count > 0 && (
                  <span className={`text-[9px] px-1.5 py-0.2 rounded-full font-extrabold ${activeCategory === tab.key ? 'bg-zinc-950 text-[#FF4B2B]' : 'bg-white/10 text-zinc-300'}`}>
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
            <p className="text-white/40 text-lg font-bold">No results found for &ldquo;{query}&rdquo;</p>
            <p className="text-xs text-zinc-500">Try searching for popular titles like Project Hail Mary, Harry Potter, Dune, Cyberpunk, or The Witcher.</p>
          </div>
        )}

        {!loading && searched && hasAnyResults && (
          <div className="w-full max-w-[2000px] mx-auto px-4 sm:px-6 lg:px-12 py-8 space-y-10">
            {/* Movies & TV Series */}
            {(activeCategory === 'all' || activeCategory === 'movies') && moviesResults.length > 0 && (
              <section className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Clapperboard size={18} className="text-[#FF4B2B]" />
                    <h2 className="text-sm font-black uppercase tracking-widest text-white">Movies & TV Series</h2>
                  </div>
                  <span className="text-xs text-zinc-500">{moviesResults.length} items</span>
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
                    <Gamepad2 size={18} className="text-emerald-400" />
                    <h2 className="text-sm font-black uppercase tracking-widest text-white">Video Games</h2>
                  </div>
                  <span className="text-xs text-zinc-500">{gamesResults.length} items</span>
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
                    <User size={18} className="text-pink-400" />
                    <h2 className="text-sm font-black uppercase tracking-widest text-white">Artists & Performers</h2>
                  </div>
                  <span className="text-xs text-zinc-500">{musicArtists.length} items</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
                  {musicArtists.map((item) => (
                    <UnifiedMediaCard
                      key={`artist-${item.id}`}
                      item={{
                        id: item.artistId || item.id,
                        title: item.title,
                        type: 'artist',
                        posterUrl: item.artworkUrl,
                        subtitle: item.artistName
                      }}
                    />
                  ))}
                </div>
              </section>
            )}

            {/* Music Albums & OSTs */}
            {(activeCategory === 'all' || activeCategory === 'music') && musicResults.length > 0 && (
              <section className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Disc3 size={18} className="text-[#FF4B2B]" />
                    <h2 className="text-sm font-black uppercase tracking-widest text-white">Music Albums & OSTs</h2>
                  </div>
                  <span className="text-xs text-zinc-500">{musicResults.length} items</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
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
                    <BookOpen size={18} className="text-purple-400" />
                    <h2 className="text-sm font-black uppercase tracking-widest text-white">Books & Literature</h2>
                  </div>
                  <span className="text-xs text-zinc-500">{bookResults.length} items</span>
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
                  <TrendingUp size={18} className="text-[#FF4B2B]" />
                  <h2 className="text-sm font-black uppercase tracking-widest text-white border-l-2 border-[#FF4B2B] pl-3">
                    Trending Movies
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
                  <TrendingUp size={18} className="text-blue-500" />
                  <h2 className="text-sm font-black uppercase tracking-widest text-white border-l-2 border-blue-500 pl-3">
                    Trending TV Series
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
      <div className="min-h-screen bg-zinc-950 w-full max-w-[2000px] mx-auto px-6 sm:px-8 lg:px-16 py-12">
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="relative aspect-[2/3] w-full overflow-hidden bg-white/5 border border-white/10 rounded-2xl animate-pulse" />
          ))}
        </div>
      </div>
    }>
      <SearchContent />
    </Suspense>
  );
}
