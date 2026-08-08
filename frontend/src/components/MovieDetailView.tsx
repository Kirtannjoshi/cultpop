'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { SourceModal } from './SourceModal';
import { VideoPlayer } from './VideoPlayer';
import WhereToWatch from './WhereToWatch';
import SutraFeed from './SutraFeed';
import { API_URL } from '../lib/config';

interface Movie {
  id: number;
  title: string;
  poster_path: string | null;
  backdrop_path: string | null;
  vote_average?: number;
  release_date?: string;
  overview?: string;
  runtime?: number;
  genres?: { id: number; name: string }[];
  imdb_id?: string;
  isTv?: boolean;
  number_of_seasons?: number;
  number_of_episodes?: number;
  watch_providers?: any;
  imdbRating?: string;
  rottenTomatoes?: string;
}

export function MovieDetailView({ movie, isTv = false }: { movie: Movie; isTv?: boolean }) {
  const router = useRouter();
  const [showModal, setShowModal] = useState(false);
  const [activeSource, setActiveSource] = useState<string | null>(null);
  const [isWatchlisted, setIsWatchlisted] = useState(false);
  const [watchlistLoading, setWatchlistLoading] = useState(false);
  const [isWatched, setIsWatched] = useState(false);
  const [watchedLoading, setWatchedLoading] = useState(false);
  const [credits, setCredits] = useState<{ cast: any[], crew: any[] }>({ cast: [], crew: [] });
  const [trailerId, setTrailerId] = useState<string | null>(null);
  const [showTrailerModal, setShowTrailerModal] = useState(false);
  const [hasStreaming, setHasStreaming] = useState<boolean | null>(null);
  // Personalised poster: re-fetched on mount with JWT so affinity engine can select artwork
  const [personalizedPosterPath, setPersonalizedPosterPath] = useState<string | null>(null);

  const [currentUser, setCurrentUser] = useState<{ username: string; avatar: string } | null>(null);
  const [followedActors, setFollowedActors] = useState<any[]>([]);

  // Tab State
  const [activeTab, setActiveTab] = useState<'reviews' | 'sutra'>('reviews');

  // Reviews States
  const [reviews, setReviews] = useState<any[]>([]);
  const [userRating, setUserRating] = useState(5);
  const [reviewContent, setReviewContent] = useState('');
  const [reviewAuthor, setReviewAuthor] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const fetchReviews = async () => {
    try {
      const res = await fetch(`${API_URL}/api/reviews/${movie.id}`);
      if (res.ok) {
        const data = await res.json();
        setReviews(data);
      }
    } catch (err) {
      console.error('Failed to fetch reviews:', err);
    }
  };

  // Fetch personalised poster on client mount (sends JWT so backend can apply genre affinity)
  useEffect(() => {
    const token = localStorage.getItem('cultpop_token');
    if (!token || !movie.id) return;
    const apiBase = movie.isTv ? 'tv' : 'movies';
    fetch(`${API_URL}/api/${apiBase}/${movie.id}`, {
      headers: { 'Authorization': `Bearer ${token}` }
    })
      .then(r => r.ok ? r.json() : null)
      .then(data => {
        if (data?.poster_path) {
          setPersonalizedPosterPath(data.poster_path);
        }
      })
      .catch(() => {});
  }, [movie.id, movie.isTv]);

  useEffect(() => {
    async function checkWatchlist() {
      const token = localStorage.getItem('cultpop_token');
      if (!token) return;
      try {
        const res = await fetch(`${API_URL}/api/watchlist/check/${movie.id}`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setIsWatchlisted(data.isWatchlisted);
        }
      } catch (err) {
        console.error('Failed to check watchlist status:', err);
      }
    }
    async function fetchCredits() {
      try {
        const apiBase = isTv ? 'tv' : 'movies';
        const res = await fetch(`${API_URL}/api/${apiBase}/${movie.id}/credits`);
        if (res.ok) {
          const data = await res.json();
          setCredits(data);
        }
      } catch (err) {
        console.error('Failed to fetch credits:', err);
      }
    }
    async function fetchTrailer() {
      try {
        const apiBase = isTv ? 'tv' : 'movies';
        const res = await fetch(`${API_URL}/api/${apiBase}/${movie.id}/videos`);
        if (res.ok) {
          const data = await res.json();
          const official = data.results?.find((v: any) => v.type === 'Trailer' && v.site === 'YouTube');
          if (official?.key) {
            setTrailerId(official.key);
          } else if (data.results?.[0]?.key) {
            setTrailerId(data.results[0].key);
          }
        }
      } catch (err) {
        console.error('Failed to fetch trailer:', err);
      }
    }
    async function checkWatched() {
      const token = localStorage.getItem('cultpop_token');
      if (!token) return;
      try {
        const res = await fetch(`${API_URL}/api/diary/check/${movie.id}`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setIsWatched(data.isWatched);
        }
      } catch (err) {
        console.error('Failed to check watched status:', err);
      }
    }
    checkWatchlist();
    checkWatched();
    fetchReviews();
    fetchCredits();
    fetchTrailer();
  }, [movie.id, movie.title]);

  useEffect(() => {
    const saved = localStorage.getItem('cultpop_followed_actors');
    if (saved) {
      setFollowedActors(JSON.parse(saved));
    }
    const savedUser = localStorage.getItem('cultpop_user');
    if (savedUser) {
      const parsed = JSON.parse(savedUser);
      setCurrentUser(parsed);
      setReviewAuthor(parsed.username);
    }
    const handleStorage = () => {
      const savedUser = localStorage.getItem('cultpop_user');
      if (savedUser) {
        const parsed = JSON.parse(savedUser);
        setCurrentUser(parsed);
        setReviewAuthor(parsed.username);
      } else {
        setCurrentUser(null);
        setReviewAuthor('');
        setIsWatchlisted(false);
        setIsWatched(false);
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  // Actor actions migrated to dedicated route /person/[id]};

  const handleWatchedToggle = async () => {
    const token = localStorage.getItem('cultpop_token');
    if (!token) {
      window.dispatchEvent(new CustomEvent('open-login-modal'));
      return;
    }
    setWatchedLoading(true);
    try {
      if (isWatched) {
        const res = await fetch(`${API_URL}/api/diary/${movie.id}`, {
          method: 'DELETE',
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          setIsWatched(false);
        }
      } else {
        const res = await fetch(`${API_URL}/api/diary`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({
            movieId: movie.id,
            title: movie.title,
            poster_path: movie.poster_path,
            vote_average: movie.vote_average,
            release_date: movie.release_date,
            genres: movie.genres || []
          })
        });
        if (res.ok) {
          setIsWatched(true);
        }
      }
      window.dispatchEvent(new Event('storage'));
    } catch (err) {
      console.error('Failed to toggle watched status:', err);
    } finally {
      setWatchedLoading(false);
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = localStorage.getItem('cultpop_token');
    if (!token) {
      window.dispatchEvent(new CustomEvent('open-login-modal'));
      return;
    }
    
    const ratingLabels: Record<number, string> = {
      1: 'Trash',
      3: 'Timepass',
      4: 'Nice',
      5: 'Absolute Cinema'
    };
    const finalContent = reviewContent.trim() || `Marked as ${ratingLabels[userRating] || 'Nice'}`;

    setSubmittingReview(true);
    try {
      const res = await fetch(`${API_URL}/api/reviews`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          movieId: movie.id,
          rating: userRating,
          content: finalContent
        })
      });
      if (res.ok) {
        setReviewContent('');
        setUserRating(5);
        fetchReviews();

        // Automatically log movie into user's Diary Log upon review submission with attached review
        try {
          const diaryRes = await fetch(`${API_URL}/api/diary`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
              movieId: movie.id,
              title: movie.title,
              poster_path: movie.poster_path,
              vote_average: movie.vote_average,
              release_date: movie.release_date,
              userRating: userRating,
              reviewContent: finalContent,
              genres: movie.genres || []
            })
          });
          if (diaryRes.ok) {
            setIsWatched(true);
            window.dispatchEvent(new Event('storage'));
          }
        } catch (diaryErr) {
          console.error('Failed to auto-add to diary on review submit:', diaryErr);
        }
      }
    } catch (err) {
      console.error('Failed to submit review:', err);
    } finally {
      setSubmittingReview(false);
    }
  };


  const handleWatchlistToggle = async () => {
    const token = localStorage.getItem('cultpop_token');
    if (!token) {
      window.dispatchEvent(new CustomEvent('open-login-modal'));
      return;
    }
    setWatchlistLoading(true);
    try {
      if (isWatchlisted) {
        const res = await fetch(`${API_URL}/api/watchlist/${movie.id}`, {
          method: 'DELETE',
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          setIsWatchlisted(false);
        }
      } else {
        const res = await fetch(`${API_URL}/api/watchlist`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({
            movieId: movie.id,
            title: movie.title,
            poster_path: movie.poster_path,
            vote_average: movie.vote_average,
            release_date: movie.release_date
          })
        });
        if (res.ok) {
          setIsWatchlisted(true);
        }
      }
      window.dispatchEvent(new Event('storage'));
    } catch (err) {
      console.error('Failed to toggle watchlist:', err);
    } finally {
      setWatchlistLoading(false);
    }
  };

  const displayBackdrop = movie.backdrop_path
    ? `https://image.tmdb.org/t/p/original${movie.backdrop_path}`
    : null;
  // Use personalizedPosterPath (from client-side JWT fetch with genre affinity) when available
  const activePosterPath = personalizedPosterPath || movie.poster_path;
  const displayPoster = activePosterPath
    ? `https://image.tmdb.org/t/p/w500${activePosterPath}`
    : null;

  return (
    <div className="min-h-screen bg-[#111111] text-white">
      <div className="relative w-full min-h-[40vh] md:h-[60vh] bg-black overflow-hidden flex items-center justify-center">
        {activeSource ? (
          <div className="w-full h-full max-w-6xl mx-auto flex items-center justify-center p-4">
            <VideoPlayer
              src={activeSource}
              title={movie.title}
              onClose={() => setActiveSource(null)}
              onChangeSource={() => setShowModal(true)}
            />
          </div>
        ) : (
          <>
            {displayBackdrop ? (
              <div
                className="absolute inset-0 bg-cover bg-center"
                style={{ backgroundImage: `url(${displayBackdrop})` }}
              />
            ) : (
              <div className="absolute inset-0 bg-white/5" />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-[#111111] via-[#111111]/60 to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-r from-[#111111]/80 via-transparent to-transparent" />
          </>
        )}
      </div>

      <div className="max-w-6xl mx-auto px-6 lg:px-12 -mt-20 md:-mt-48 relative z-10 pb-20">
        <div className="flex flex-col md:flex-row gap-8">
          {displayPoster && (
            <div className="flex-shrink-0 w-full max-w-md mx-auto md:mx-0 md:w-64 flex flex-col gap-4">
              <div className="border border-white/10 shadow-2xl shadow-black/50 overflow-hidden bg-white/5 aspect-[2/3]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={displayPoster}
                  alt={movie.title}
                  className="w-full h-full object-cover"
                />
              </div>
              <WhereToWatch 
                title={movie.title} 
                year={movie.release_date ? new Date(movie.release_date).getFullYear().toString() : ''} 
                imdbId={movie.id.toString()} 
                isTv={isTv}
                releaseDate={movie.release_date}
                watchProviders={movie.watch_providers}
                onAvailabilityLoaded={(streaming) => setHasStreaming(streaming)}
              />
            </div>
          )}

          <div className="flex flex-col justify-end gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-4xl md:text-6xl font-bold text-white leading-tight">
                {movie.title}
              </h1>
              {hasStreaming !== null && (
                <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                  hasStreaming 
                    ? 'bg-green-500/10 border border-green-500/20 text-green-400' 
                    : isTv
                      ? 'bg-blue-500/10 border border-blue-500/20 text-blue-400'
                      : 'bg-[#E8FF00]/10 border border-[#E8FF00]/20 text-[#E8FF00]'
                }`}>
                  {hasStreaming ? '📺 Streaming Now' : isTv ? '🔍 Check JustWatch' : '🎟️ In Theaters Only'}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-4 text-sm text-white/60">
              {movie.release_date && (
                <span>{new Date(movie.release_date).getFullYear()}</span>
              )}
              {isTv && (movie as any).number_of_seasons && (
                <span className="text-white/80 font-semibold">{(movie as any).number_of_seasons} Season{(movie as any).number_of_seasons > 1 ? 's' : ''}</span>
              )}
              {isTv && (movie as any).number_of_episodes && (
                <span>{(movie as any).number_of_episodes} Episodes</span>
              )}
              {!isTv && movie.runtime && (
                <span>{Math.floor(movie.runtime / 60)}h {movie.runtime % 60}m</span>
              )}
              {isTv && movie.runtime && (
                <span>~{movie.runtime}min / ep</span>
              )}
              {movie.vote_average && (
                <span className="flex items-center gap-1 text-[#E8FF00] font-semibold" title="TMDB User Score">
                  <span className="text-[10px] text-white/40 font-bold mr-0.5">TMDB</span>
                  <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 20 20">
                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                  </svg>
                  {movie.vote_average.toFixed(1)}
                </span>
              )}
              {movie.imdbRating && movie.imdbRating !== 'N/A' && (
                <span className="flex items-center gap-1 text-yellow-400 font-semibold" title="IMDb Rating">
                  <span className="text-[10px] text-white/40 font-bold mr-0.5">IMDb</span>
                  <span>⭐ {movie.imdbRating}</span>
                </span>
              )}
              {movie.rottenTomatoes && movie.rottenTomatoes !== 'N/A' && (
                <span className="flex items-center gap-1 text-red-500 font-semibold" title="Rotten Tomatoes Score">
                  <span className="text-[10px] text-white/40 font-bold mr-0.5">RT</span>
                  <span>🍅 {movie.rottenTomatoes}</span>
                </span>
              )}
            </div>

            {movie.genres && movie.genres.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {movie.genres.map((g) => (
                  <button
                    key={g.id}
                    onClick={() => router.push(`/search?genre=${g.id}`)}
                    className="px-3 py-1 border border-white/20 text-xs text-white/70 hover:text-[#E8FF00] hover:border-[#E8FF00] transition-colors uppercase tracking-wider cursor-pointer"
                  >
                    {g.name}
                  </button>
                ))}
              </div>
            )}

            {/* Seasons strip for TV shows */}
            {isTv && (movie as any).seasons && (movie as any).seasons.length > 0 && (
              <div className="mt-2">
                <h3 className="text-[10px] font-bold uppercase tracking-wider text-white/40 mb-2">Seasons</h3>
                <div className="flex gap-2 flex-wrap">
                  {((movie as any).seasons as any[])
                    .filter(s => s.season_number > 0) // skip specials (season 0)
                    .map((s: any) => (
                      <div
                        key={s.id}
                        title={s.name}
                        className="flex flex-col items-center bg-white/5 border border-white/10 rounded-lg px-3 py-2 hover:border-[#E8FF00]/40 hover:bg-[#E8FF00]/5 transition-all cursor-default"
                      >
                        <span className="text-[10px] font-black text-[#E8FF00] uppercase tracking-widest">S{s.season_number}</span>
                        <span className="text-[8px] text-white/40 mt-0.5">{s.episode_count} eps</span>
                        {s.air_date && (
                          <span className="text-[8px] text-white/30">{s.air_date.split('-')[0]}</span>
                        )}
                      </div>
                    ))}
                </div>
              </div>
            )}

            {movie.overview && (
              <p className="text-white/70 text-base md:text-lg leading-relaxed max-w-2xl">
                {movie.overview}
              </p>
            )}

            {credits.cast.length > 0 && (
              <div className="mt-4 max-w-2xl">
                <h3 className="text-[10px] font-bold uppercase tracking-wider text-white/40 mb-3">Cast & Crew</h3>
                <div className="flex gap-4 overflow-x-auto pb-2 scrollbar-thin scrollbar-thumb-white/10">
                  {credits.crew.filter(c => c.job === 'Director').map(dir => (
                    <div key={dir.name} className="flex-shrink-0 w-20 bg-white/5 border border-white/5 rounded p-2 text-center flex flex-col justify-center min-h-[72px]">
                      <span className="text-[8px] text-[#E8FF00] font-bold uppercase tracking-wider block mb-0.5">Director</span>
                      <p className="text-[10px] font-bold text-white line-clamp-2 leading-tight">{dir.name}</p>
                    </div>
                  ))}
                  {credits.cast.slice(0, 10).map((actor) => (
                    <Link
                      key={actor.name}
                      href={`/person/${actor.id}`}
                      className="flex-shrink-0 w-16 flex flex-col gap-1 text-center cursor-pointer hover:scale-105 transition-transform"
                    >
                      <div className="w-12 h-12 rounded-full overflow-hidden bg-white/5 border border-white/10 mx-auto aspect-square">
                        {actor.profile_path ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={`https://image.tmdb.org/t/p/w185${actor.profile_path}`}
                            alt={actor.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-[10px] font-bold text-white/30">
                            {actor.name[0]}
                          </div>
                        )}
                      </div>
                      <p className="text-[10px] font-bold text-white line-clamp-1 leading-tight">{actor.name}</p>
                      <p className="text-[8px] text-white/50 line-clamp-1 leading-none">{actor.character}</p>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {(() => {
              const imdbId = movie.imdb_id || (movie as any).imdb_id;
              const wikipediaUrl = `https://en.wikipedia.org/w/index.php?search=${encodeURIComponent(movie.title + ' film')}`;
              const imdbUrl = imdbId ? `https://www.imdb.com/title/${imdbId}/` : `https://www.imdb.com/find?q=${encodeURIComponent(movie.title)}`;
              const letterboxdUrl = imdbId ? `https://letterboxd.com/imdb/${imdbId}/` : `https://letterboxd.com/search/${encodeURIComponent(movie.title)}/`;
              const googleUrl = `https://www.google.com/search?q=${encodeURIComponent(movie.title + ' movie')}`;

              return (
                <div className="flex flex-wrap items-center gap-4 mt-2">
                  <div className="flex flex-wrap gap-3">
                    {trailerId && (
                      <button
                        onClick={() => setShowTrailerModal(true)}
                        className="px-6 py-3 border border-white/20 text-white font-bold text-sm uppercase tracking-wider hover:border-[#E8FF00] hover:text-[#E8FF00] transition-colors cursor-pointer"
                      >
                        🎬 Trailer
                      </button>
                    )}
                    <button
                      onClick={handleWatchlistToggle}
                      disabled={watchlistLoading}
                      className={`px-6 py-3 border text-sm uppercase tracking-wider transition-colors disabled:opacity-50 cursor-pointer ${
                        isWatchlisted
                          ? 'border-[#E8FF00] text-[#E8FF00] bg-[#E8FF00]/10 hover:bg-[#E8FF00]/20'
                          : 'border-white/30 text-white hover:border-[#E8FF00] hover:text-[#E8FF00]'
                      }`}
                    >
                      {watchlistLoading ? '...' : isWatchlisted ? '✓ Watchlisted' : '+ Watchlist'}
                    </button>
                    <button
                      onClick={handleWatchedToggle}
                      disabled={watchedLoading}
                      className={`px-6 py-3 border text-sm uppercase tracking-wider transition-colors disabled:opacity-50 cursor-pointer ${
                        isWatched
                          ? 'border-green-500 text-green-500 bg-green-500/10 hover:bg-green-500/20'
                          : 'border-white/30 text-white hover:border-green-500 hover:text-green-500'
                      }`}
                    >
                      {watchedLoading ? '...' : isWatched ? '✓ Watched' : '👁 Watched'}
                    </button>
                  </div>

                  <div className="flex items-center gap-4 border-l border-white/10 pl-4 h-10">
                    <a
                      href={wikipediaUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="opacity-50 hover:opacity-100 transition-opacity hover:scale-105 transform duration-200"
                      title="Search Wikipedia"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src="https://upload.wikimedia.org/wikipedia/commons/8/80/Wikipedia-logo-v2.svg" alt="Wikipedia" className="w-5 h-5 invert" />
                    </a>
                    <a
                      href={imdbUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="opacity-50 hover:opacity-100 transition-opacity hover:scale-105 transform duration-200"
                      title="View on IMDb"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src="https://upload.wikimedia.org/wikipedia/commons/6/69/IMDB_Logo_2016.svg" alt="IMDb" className="h-4" />
                    </a>
                    <a
                      href={letterboxdUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="opacity-50 hover:opacity-100 transition-opacity hover:scale-105 transform duration-200 flex items-center justify-center"
                      title="View on Letterboxd"
                    >
                      <svg viewBox="0 0 50 16" className="h-3 w-10 text-white fill-current">
                        <circle cx="8" cy="8" r="7" fill="#FF8000" />
                        <circle cx="18" cy="8" r="7" fill="#00C030" />
                        <circle cx="28" cy="8" r="7" fill="#00B0EA" />
                      </svg>
                    </a>
                    <a
                      href={googleUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="opacity-50 hover:opacity-100 transition-opacity hover:scale-105 transform duration-200"
                      title="Google Search"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src="https://upload.wikimedia.org/wikipedia/commons/2/2f/Google_2015_logo.svg" alt="Google" className="h-4" />
                    </a>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-6 lg:px-12 pb-20 mt-16 border-t border-white/5 pt-12">
        <div className="flex gap-8 border-b border-white/5 mb-8">
          <button
            onClick={() => setActiveTab('reviews')}
            className={`pb-4 text-lg font-bold border-b-2 transition-all outline-none cursor-pointer ${
              activeTab === 'reviews'
                ? 'border-[#E8FF00] text-[#E8FF00]'
                : 'border-transparent text-white/40 hover:text-white'
            }`}
          >
            Reviews ({reviews.length})
          </button>
          <button
            onClick={() => setActiveTab('sutra')}
            className={`pb-4 text-lg font-bold border-b-2 transition-all outline-none cursor-pointer ${
              activeTab === 'sutra'
                ? 'border-[#E8FF00] text-[#E8FF00]'
                : 'border-transparent text-white/40 hover:text-white'
            }`}
          >
            Feed
          </button>
        </div>

        {activeTab === 'reviews' ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-12 animate-fadeIn">
            <div className="lg:col-span-1 bg-white/5 border border-white/10 p-6 flex flex-col gap-6">
              <h3 className="text-lg font-semibold text-white/90">Add Your Review</h3>
              {currentUser ? (
                <form onSubmit={handleReviewSubmit} className="flex flex-col gap-4">
                  <div className="flex flex-col gap-2">
                    <span className="text-xs text-white/60 uppercase tracking-wider">Rating</span>
                    <div className="flex flex-wrap gap-2">
                      {([
                        { label: 'Trash', rating: 1, color: 'hover:border-red-500 hover:text-red-500', activeColor: 'border-red-500 text-red-500 bg-red-500/10' },
                        { label: 'Timepass', rating: 3, color: 'hover:border-yellow-500 hover:text-yellow-500', activeColor: 'border-yellow-500 text-yellow-500 bg-yellow-500/10' },
                        { label: 'Nice', rating: 4, color: 'hover:border-blue-500 hover:text-blue-500', activeColor: 'border-blue-500 text-blue-500 bg-blue-500/10' },
                        { label: 'Absolute Cinema', rating: 5, color: 'hover:border-[#E8FF00] hover:text-[#E8FF00]', activeColor: 'border-[#E8FF00] text-[#E8FF00] bg-[#E8FF00]/10' }
                      ]).map((tag) => (
                        <button
                          key={tag.label}
                          type="button"
                          onClick={() => setUserRating(tag.rating)}
                          className={`px-3 py-1.5 border text-xs font-bold uppercase tracking-wider transition-all rounded cursor-pointer ${
                            userRating === tag.rating
                              ? tag.activeColor
                              : `border-white/10 text-white/60 ${tag.color}`
                          }`}
                        >
                          {tag.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center gap-3 bg-black/20 p-3 border border-white/5 rounded">
                    <div className="w-8 h-8 rounded-full bg-[#E8FF00] flex items-center justify-center text-black font-bold text-sm">
                      {currentUser.avatar}
                    </div>
                    <div>
                      <span className="text-[10px] text-white/40 block uppercase font-bold tracking-wider">Reviewing as</span>
                      <span className="text-xs font-bold text-[#E8FF00] block">{currentUser.username}</span>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2">
                    <span className="text-xs text-white/60 uppercase tracking-wider">Review</span>
                    <textarea
                      rows={4}
                      placeholder="Share your thoughts about this movie (optional)..."
                      value={reviewContent}
                      onChange={(e) => setReviewContent(e.target.value)}
                      className="bg-black/40 border border-white/10 focus:border-[#E8FF00] px-4 py-2.5 text-sm text-white placeholder-white/20 outline-none transition-colors resize-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submittingReview}
                    className="w-full py-3 bg-[#E8FF00] text-[#111111] font-bold text-sm uppercase tracking-wider hover:bg-[#E8FF00]/90 transition-colors disabled:opacity-50 mt-2"
                  >
                    {submittingReview ? 'Submitting...' : 'Submit Review'}
                  </button>
                </form>
              ) : (
                <div className="text-center py-10 bg-black/20 border border-white/5 rounded flex flex-col items-center justify-center gap-4">
                  <p className="text-xs text-white/40">You must be logged in to review movies.</p>
                  <button
                    type="button"
                    onClick={() => {
                      window.dispatchEvent(new CustomEvent('open-login-modal'));
                    }}
                    className="px-5 py-2.5 bg-[#E8FF00] text-black font-bold text-xs uppercase tracking-wider hover:bg-[#E8FF00]/80 transition-colors"
                  >
                    Log In / Sign Up
                  </button>
                </div>
              )}
            </div>

            <div className="lg:col-span-2 flex flex-col gap-6">
              <h3 className="text-lg font-semibold text-white/90">Community Reviews</h3>
              
              {reviews.length > 0 ? (
                <div className="flex flex-col gap-5 max-h-[600px] overflow-y-auto pr-2">
                  {reviews.map((rev) => {
                    const initials = rev.author ? rev.author[0].toUpperCase() : '?';
                    const ratingTag = rev.rating === 1 ? { label: 'Trash', color: 'text-red-500 border-red-500/30 bg-red-500/5' }
                      : rev.rating === 3 ? { label: 'Timepass', color: 'text-yellow-500 border-yellow-500/30 bg-yellow-500/5' }
                      : rev.rating === 4 ? { label: 'Nice', color: 'text-blue-400 border-blue-400/30 bg-blue-400/5' }
                      : { label: 'Absolute Cinema', color: 'text-[#E8FF00] border-[#E8FF00]/30 bg-[#E8FF00]/5' };
                    return (
                      <div key={rev._id} className="flex gap-3 border-b border-white/5 pb-5">
                        {/* Avatar chip */}
                        <div className="w-8 h-8 rounded-full bg-white/10 flex-shrink-0 flex items-center justify-center text-xs font-black text-white/70 border border-white/10 mt-0.5">
                          {initials}
                        </div>
                        <div className="flex-grow min-w-0">
                          <div className="flex justify-between items-center mb-1.5 gap-2">
                            <div>
                              <span className="font-bold text-white/90 text-sm">{rev.author}</span>
                              <span className="text-[10px] text-white/25 ml-2">{new Date(rev.createdAt).toLocaleDateString()}</span>
                            </div>
                            <span className={`text-[10px] font-black uppercase tracking-widest px-2.5 py-1 border rounded-full flex-shrink-0 ${ratingTag.color}`}>
                              {ratingTag.label}
                            </span>
                          </div>
                          <p className="text-white/65 text-sm leading-relaxed whitespace-pre-wrap">{rev.content}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-12 bg-white/5 border border-white/10 flex flex-col justify-center items-center">
                  <span className="text-white/20 text-4xl mb-2">✍</span>
                  <p className="text-white/30 text-sm">No reviews yet. Be the first to share your thoughts!</p>
                </div>
              )}
            </div>
          </div>
        ) : (
          <SutraFeed movie={movie} />
        )}
      </div>

      {showModal && (
        <SourceModal
          movieTitle={movie.title}
          onConfirm={(url) => {
            setActiveSource(url);
            setShowModal(false);
          }}
          onClose={() => setShowModal(false)}
        />
      )}

      {showTrailerModal && trailerId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 animate-fadeIn">
          <div className="relative w-full max-w-4xl aspect-video bg-black rounded-lg border border-white/10 overflow-hidden">
            <button
              onClick={() => setShowTrailerModal(false)}
              className="absolute top-3 right-3 z-10 px-3 py-1.5 bg-black/60 hover:bg-black border border-white/10 text-white text-xs uppercase tracking-wider rounded cursor-pointer transition-colors"
            >
              Close ✕
            </button>
            <iframe
              src={`https://www.youtube.com/embed/${trailerId}?autoplay=1`}
              title={`${movie.title} Trailer`}
              className="w-full h-full border-none"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
          {/* Actor Detail Modal removed - now handles via dedicated /person/[id] route */}
        </div>
      )}
    </div>
  );
}
