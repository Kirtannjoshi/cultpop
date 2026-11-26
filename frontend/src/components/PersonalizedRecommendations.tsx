'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { API_URL } from '../lib/config';
import { getSafePosterUrl } from '@/lib/utils/movieImage';

interface Movie {
  id: number;
  title: string;
  poster_path: string | null;
  vote_average?: number;
  character?: string;
  isTv?: boolean;
}

interface FollowedActor {
  id: number;
  name: string;
  profile_path: string | null;
}

export function PersonalizedRecommendations() {
  const [user, setUser] = useState<any>(null);
  const [genreRecommendations, setGenreRecommendations] = useState<Movie[]>([]);
  const [genreName, setGenreName] = useState('');
  const [baseMovieTitle, setBaseMovieTitle] = useState('');
  
  const [actorFeeds, setActorFeeds] = useState<{ actorName: string; movies: Movie[] }[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchDynamicFeeds = async () => {
    const token = localStorage.getItem('cultpop_token');
    if (!token) return;
    setLoading(true);
    try {
      // 1. Compile Genre-based Recommendations
      let baseMovieId = null;
      let matchedTitle = '';
      
      const dyRes = await fetch(`${API_URL}/api/diary`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (dyRes.ok) {
        const dyData = await dyRes.json();
        if (dyData.length > 0) {
          baseMovieId = dyData[0].movieId;
          matchedTitle = dyData[0].title;
        }
      }

      if (!baseMovieId) {
        const wlRes = await fetch(`${API_URL}/api/watchlist`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (wlRes.ok) {
          const wlData = await wlRes.json();
          if (wlData.length > 0) {
            baseMovieId = wlData[0].movieId || wlData[0].id;
            matchedTitle = wlData[0].title;
          }
        }
      }

      if (baseMovieId) {
        // Fetch base movie details to discover its genres
        const detailsRes = await fetch(`${API_URL}/api/movies/${baseMovieId}`);
        if (detailsRes.ok) {
          const details = await detailsRes.json();
          if (details.genres && details.genres.length > 0) {
            const firstGenre = details.genres[0];
            setGenreName(firstGenre.name);
            setBaseMovieTitle(matchedTitle);

            const discoverRes = await fetch(`${API_URL}/api/discover?genre=${firstGenre.id}`);
            if (discoverRes.ok) {
              const discoverData = await discoverRes.json();
              setGenreRecommendations(discoverData.results || []);
            }
          }
        }
      }

      // 2. Compile Followed Creators' Feeds
      const savedFollowed = localStorage.getItem('cultpop_followed_actors');
      if (savedFollowed) {
        const followed: FollowedActor[] = JSON.parse(savedFollowed);
        const feeds = [];
        
        // We limit to fetching the first 2 followed actors to ensure fast page loads
        for (const actor of followed.slice(0, 2)) {
          const personRes = await fetch(`${API_URL}/api/person/${actor.id}`);
          if (personRes.ok) {
            const personData = await personRes.json();
            const castCredits = personData.movie_credits?.cast || [];
            if (castCredits.length > 0) {
              feeds.push({
                actorName: actor.name,
                movies: castCredits.slice(0, 6)
              });
            }
          }
        }
        setActorFeeds(feeds);
      }
    } catch (e) {
      console.error('Failed to compile dynamic feeds:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const saved = localStorage.getItem('cultpop_user');
    if (saved) {
      setUser(JSON.parse(saved));
    }

    const handleStorageChange = () => {
      const updated = localStorage.getItem('cultpop_user');
      setUser(updated ? JSON.parse(updated) : null);
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  useEffect(() => {
    if (user) {
      fetchDynamicFeeds();
    } else {
      setGenreRecommendations([]);
      setActorFeeds([]);
    }
  }, [user]);

  if (!user) {
    return (
      <div className="max-w-6xl mx-auto px-6 lg:px-12 py-8">
        <div className="bg-gradient-to-r from-white/5 to-white/[0.02] border border-white/5 rounded-xl p-8 text-center space-y-3">
          <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest block">Personalized recommendations</span>
          <h3 className="text-lg font-bold text-white">Unlock Curated Recommendations</h3>
          <p className="text-sm text-gray-400 max-w-md mx-auto leading-normal">
            Log in and build your watchlist or follow your favorite creators to receive tailor-made suggestions based on your personal taste.
          </p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-6 lg:px-12 py-8 space-y-6">
        <div className="h-6 w-48 bg-white/5 rounded animate-pulse" />
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-4">
          {[1, 2, 3, 4, 5, 6].map(i => (
            <div key={i} className="aspect-[2/3] bg-white/5 rounded animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  const hasFeeds = genreRecommendations.length > 0 || actorFeeds.length > 0;

  if (!hasFeeds) {
    return (
      <div className="max-w-6xl mx-auto px-6 lg:px-12 py-8 animate-fadeIn">
        <div className="bg-gradient-to-r from-[#FF4B2B]/5 to-transparent border border-white/5 rounded-xl p-8 text-center space-y-3">
          <span className="text-xs font-medium text-[var(--accent)] block">Curate your feed</span>
          <h3 className="text-lg font-medium text-[var(--text-primary)] font-display">Your feed is empty</h3>
          <p className="text-sm text-[var(--text-secondary)] max-w-md mx-auto leading-normal">
            Start watchlisting movies, logging watch diaries, and following actors to generate dynamic recommendations.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-12 pb-8">
      {/* 1. Genre Matches Shelf */}
      {genreRecommendations.length > 0 && (
        <div className="max-w-6xl mx-auto px-6 lg:px-12 py-4 space-y-4 animate-fadeIn">
          <div className="flex flex-col gap-0.5 border-b border-[var(--border-subtle)] pb-2">
            <span className="text-xs font-medium text-[var(--text-muted)]">Matched genre feed</span>
            <h2 className="text-lg font-medium text-[var(--text-primary)] font-display">
              More <span className="text-[var(--accent)]">{genreName}</span> cinema <span className="text-[var(--text-secondary)]">like {baseMovieTitle}</span>
            </h2>
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-4">
            {genreRecommendations.slice(0, 6).map((movie) => (
              <Link
                key={`genre-${movie.id}`}
                href={movie.isTv ? `/tv/${movie.id}` : `/movie/${movie.id}`}
                className="group flex flex-col gap-2 bg-[var(--surface)] border border-[var(--border-subtle)] rounded-[12px] overflow-hidden p-2 hover:border-[var(--border)] transition-[border-color] duration-150"
              >
                <div className="aspect-[2/3] w-full rounded-[8px] overflow-hidden bg-[var(--surface-deepest)] relative">
                  {getSafePosterUrl(movie.poster_path) ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={getSafePosterUrl(movie.poster_path)!}
                      alt={movie.title}
                      loading="lazy"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-xs font-medium text-[var(--text-muted)] p-2 text-center">
                      {movie.title}
                    </div>
                  )}
                </div>
                <div className="space-y-0.5 px-0.5">
                  <h3 className="text-xs font-medium text-[var(--text-primary)] group-hover:text-[var(--accent)] transition-colors duration-150 leading-tight line-clamp-1">{movie.title}</h3>
                  {movie.vote_average !== undefined && (
                    <span className="text-xs text-[var(--rating)] tabular-nums font-medium">★ {movie.vote_average.toFixed(1)}</span>
                  )}
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* 2. Followed Creators Feed Shelves */}
      {actorFeeds.map((feed) => (
        <div key={feed.actorName} className="max-w-6xl mx-auto px-6 lg:px-12 py-4 space-y-4 animate-fadeIn">
          <div className="flex flex-col gap-0.5 border-b border-[var(--border-subtle)] pb-2">
            <span className="text-xs font-medium text-[var(--text-muted)]">Followed creator shelf</span>
            <h2 className="text-lg font-medium text-[var(--text-primary)] font-display">
              Starring <span className="text-[var(--accent)]">{feed.actorName}</span>
            </h2>
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-4">
            {feed.movies.map((movie) => (
              <Link
                key={`actor-${feed.actorName}-${movie.id}`}
                href={movie.isTv ? `/tv/${movie.id}` : `/movie/${movie.id}`}
                className="group flex flex-col gap-2 bg-[var(--surface)] border border-[var(--border-subtle)] rounded-[12px] overflow-hidden p-2 hover:border-[var(--border)] transition-[border-color] duration-150"
              >
                <div className="aspect-[2/3] w-full rounded-[8px] overflow-hidden bg-[var(--surface-deepest)] relative">
                  {getSafePosterUrl(movie.poster_path) ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={getSafePosterUrl(movie.poster_path)!}
                      alt={movie.title}
                      loading="lazy"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-xs font-medium text-[var(--text-muted)] p-2 text-center">
                      {movie.title}
                    </div>
                  )}
                </div>
                <div className="space-y-0.5 px-0.5">
                  <h3 className="text-xs font-medium text-[var(--text-primary)] group-hover:text-[var(--accent)] transition-colors duration-150 leading-tight line-clamp-1">{movie.title}</h3>
                  {movie.character && (
                    <span className="text-xs text-[var(--text-muted)] block truncate">as {movie.character}</span>
                  )}
                </div>
              </Link>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
