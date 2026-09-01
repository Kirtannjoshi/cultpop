'use client';

import { useState, useEffect, useCallback, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import { MediaCard } from '@/components/MediaCard';
import { API_URL } from '../../lib/config';
import { BookOpen, Clapperboard, Disc3 } from 'lucide-react';
import toast from 'react-hot-toast';

interface Media {
  id: number;
  title: string;
  poster_path: string;
  vote_average?: number;
  release_date?: string;
  isTv?: boolean;
  media_type?: string;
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

type SearchCategory = 'all' | 'movies' | 'music' | 'artists' | 'books';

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
      setMusicResults([]);
      setMusicArtists([]);
      setBookResults([]);
    } catch {
      setMoviesResults([]);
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
      const url = `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(q)}&maxResults=12${apiKey ? `&key=${apiKey}` : ''}`;
      const booksPromise = fetch(url)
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

      const [movieResponse, musicResponse, booksResponse] = await Promise.allSettled([
        fetch(`/api/search/movies?q=${encodeURIComponent(q)}`),
        fetch(`/api/music/search?q=${encodeURIComponent(q)}`),
        booksPromise,
      ]);

      const moviesData = movieResponse.status === 'fulfilled' && movieResponse.value.ok
        ? await movieResponse.value.json()
        : { results: [] };
      const musicData = musicResponse.status === 'fulfilled' && musicResponse.value.ok
        ? await musicResponse.value.json()
        : { results: [] };
      const booksData = booksResponse.status === 'fulfilled' && booksResponse.value.ok
        ? await booksResponse.value.json()
        : { results: [] };

      setMoviesResults((moviesData.results || []).slice(0, 12));
      setMusicResults((musicData.albums || musicData.results || []).slice(0, 12));
      setMusicArtists((musicData.artists || []).slice(0, 12));
      setBookResults((booksData.results || []).slice(0, 12));
    } catch {
      setMoviesResults([]);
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

  const hasAnyResults = moviesResults.length > 0 || musicResults.length > 0 || musicArtists.length > 0 || bookResults.length > 0;
  const categoryTabs: { key: SearchCategory; label: string }[] = [
    { key: 'all', label: 'All Results' },
    { key: 'movies', label: 'Movies & TV' },
    { key: 'music', label: 'Albums & OSTs' },
    { key: 'artists', label: 'Artists & Singers' },
    { key: 'books', label: 'Books & Scripts' },
  ];

  return (
    <div className="min-h-screen bg-zinc-950 text-white">
      <div className="w-full border-b border-white/5 px-4 sm:px-8 lg:px-16 py-8 md:py-12 bg-zinc-950/80 backdrop-blur-xl">
        <div className="max-w-4xl mx-auto space-y-4">
          <span className="text-[10px] font-black uppercase tracking-widest text-[#E8FF00] bg-[#E8FF00]/10 px-3 py-1 rounded-md border border-[#E8FF00]/20">
            Unified CultPop Search
          </span>
          <h1 className="text-2xl sm:text-4xl font-black text-white tracking-tight">Search Everything</h1>
          <p className="text-xs text-zinc-400">Discover movies, TV shows, music albums, artists, screenplays, and books across the global catalog.</p>

          <div className="relative pt-2">
            <svg className="absolute left-4 top-6 w-5 h-5 text-zinc-500 pointer-events-none" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.35-4.35" />
            </svg>

            <input
              id="search-input"
              type="text"
              placeholder="Type movie, actor, singer, album, screenplay, or book title..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full bg-zinc-900 border border-white/10 focus:border-[#E8FF00] text-white placeholder-zinc-500 pl-12 pr-12 py-4 text-sm md:text-base outline-none transition-all rounded-2xl shadow-xl"
            />

            {loading && (
              <div className="absolute right-4 top-6">
                <div className="w-5 h-5 border-2 border-[#E8FF00]/30 border-t-[#E8FF00] rounded-full animate-spin" />
              </div>
            )}

            {(query || genreParam) && !loading && (
              <button
                onClick={() => {
                  setQuery('');
                  router.replace('/search');
                  setMoviesResults([]);
                  setMusicResults([]);
                  setMusicArtists([]);
                  setBookResults([]);
                  setSearched(false);
                  setActiveCategory('all');
                }}
                className="absolute right-4 top-6 text-zinc-400 hover:text-white transition-colors cursor-pointer"
              >
                ✕
              </button>
            )}
          </div>

          <div className="pt-2 flex items-center gap-2 overflow-x-auto scrollbar-hide">
            {categoryTabs.map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveCategory(tab.key)}
                className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer whitespace-nowrap border ${
                  activeCategory === tab.key
                    ? 'bg-[#E8FF00] text-zinc-950 border-[#E8FF00] font-black shadow-md'
                    : 'bg-zinc-900/60 text-zinc-400 hover:text-white border-white/5'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div>
        {!loading && searched && !hasAnyResults && (
          <div className="px-6 lg:px-12 pt-16 text-center">
            <p className="text-white/30 text-xl">No results found</p>
          </div>
        )}

        {!loading && searched && hasAnyResults && (
          <div className="w-full max-w-[2000px] mx-auto px-4 sm:px-6 lg:px-12 py-8 space-y-10">
            {(activeCategory === 'all' || activeCategory === 'movies') && moviesResults.length > 0 && (
              <section>
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <Clapperboard size={16} className="text-[#E8FF00]" />
                    <h2 className="text-sm font-semibold uppercase tracking-[0.24em] text-white/60">Movies & TV</h2>
                  </div>
                  <span className="text-xs text-zinc-500">{moviesResults.length} results</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-8 gap-3 sm:gap-4 lg:gap-6">
                  {moviesResults.map((item) => (
                    <MediaCard key={`movie-${item.id}`} movie={item} />
                  ))}
                </div>
              </section>
            )}

            {(activeCategory === 'all' || activeCategory === 'music') && musicArtists.length > 0 && (
              <section>
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <Disc3 size={16} className="text-[#E8FF00]" />
                    <h2 className="text-sm font-semibold uppercase tracking-[0.24em] text-white/60">Artists</h2>
                  </div>
                  <span className="text-xs text-zinc-500">{musicArtists.length} results</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
                  {musicArtists.map((item) => (
                    <Link
                      key={`artist-${item.id}`}
                      href={`/music/artist/${item.artistId || item.id}`}
                      className="rounded-xl border border-white/5 bg-zinc-900/40 p-3 transition-colors hover:border-white/10"
                    >
                      <div className="aspect-square overflow-hidden rounded-full bg-zinc-950 ring-1 ring-zinc-800/70">
                        {item.artworkUrl ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img src={item.artworkUrl} alt={item.title} className="h-full w-full object-cover" />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-zinc-700">
                            <Disc3 size={28} />
                          </div>
                        )}
                      </div>
                      <div className="mt-3 text-center">
                        <h3 className="text-sm font-semibold text-white">{item.title}</h3>
                        <p className="text-xs text-zinc-400">{item.artistName}</p>
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {(activeCategory === 'all' || activeCategory === 'music') && musicResults.length > 0 && (
              <section>
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <Disc3 size={16} className="text-[#E8FF00]" />
                    <h2 className="text-sm font-semibold uppercase tracking-[0.24em] text-white/60">Albums</h2>
                  </div>
                  <span className="text-xs text-zinc-500">{musicResults.length} results</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
                  {musicResults.map((item) => (
                    <Link key={`music-${item.id}`} href={`/music/album/${item.id}`} className="rounded-xl border border-white/5 bg-zinc-900/40 p-3 transition-colors hover:border-white/10">
                      <div className="aspect-square overflow-hidden rounded-lg bg-zinc-950">
                        {item.artworkUrl ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img src={item.artworkUrl} alt={item.title} className="h-full w-full object-cover" />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-zinc-700">
                            <Disc3 size={28} />
                          </div>
                        )}
                      </div>
                      <div className="mt-3">
                        <h3 className="text-sm font-semibold text-white">{item.title}</h3>
                        <p className="text-xs text-zinc-400">{item.artistName}</p>
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {(activeCategory === 'all' || activeCategory === 'books') && bookResults.length > 0 && (
              <section>
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <BookOpen size={16} className="text-[#E8FF00]" />
                    <h2 className="text-sm font-semibold uppercase tracking-[0.24em] text-white/60">Books</h2>
                  </div>
                  <span className="text-xs text-zinc-500">{bookResults.length} results</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {bookResults.map((item) => (
                    <Link
                      key={`book-${item.id}`}
                      href={`/book/${item.id}`}
                      className="group block rounded-xl border border-white/5 bg-zinc-900/40 p-4 hover:border-white/10 hover:bg-zinc-900/60 transition-colors"
                    >
                      <div className="flex items-start gap-4">
                        <div className="w-12 h-18 bg-zinc-800 rounded-lg overflow-hidden shrink-0 border border-white/5 relative">
                          {item.coverUrl ? (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img src={item.coverUrl} alt={item.title} className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-zinc-600">
                              <BookOpen size={18} />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3 className="text-sm font-semibold text-white truncate group-hover:text-[#E8FF00] transition-colors">{item.title}</h3>
                          <p className="text-xs text-zinc-400 mt-0.5 truncate">by {item.author}</p>
                          {item.firstPublishYear && <p className="mt-2 text-[10px] text-zinc-500 font-bold uppercase tracking-wider">First published {item.firstPublishYear}</p>}
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}

        {!searched && (
          <div className="px-6 lg:px-12 py-10 space-y-12">
            {!loadingTrending && trendingMovies.length > 0 && (
              <div>
                <h2 className="text-sm font-bold text-white/40 uppercase tracking-widest mb-4 border-l-2 border-[#E8FF00] pl-3">Trending Movies</h2>
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
                  {trendingMovies.map((m) => (
                    <MediaCard key={`trending-mv-${m.id}`} movie={m} />
                  ))}
                </div>
              </div>
            )}

            {!loadingTrending && trendingTv.length > 0 && (
              <div>
                <h2 className="text-sm font-bold text-white/40 uppercase tracking-widest mb-4 border-l-2 border-blue-500 pl-3">Trending Series</h2>
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
                  {trendingTv.map((m) => (
                    <MediaCard key={`trending-tv-${m.id}`} movie={m} />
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
