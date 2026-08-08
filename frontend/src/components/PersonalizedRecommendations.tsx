'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';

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
      
      const dyRes = await fetch('http://localhost:5000/api/diary', {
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
        const wlRes = await fetch('http://localhost:5000/api/watchlist', {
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
        const detailsRes = await fetch(`http://localhost:5000/api/movies/${baseMovieId}`);
        if (detailsRes.ok) {
          const details = await detailsRes.json();
          if (details.genres && details.genres.length > 0) {
            const firstGenre = details.genres[0];
            setGenreName(firstGenre.name);
            setBaseMovieTitle(matchedTitle);

            const discoverRes = await fetch(`http://localhost:5000/api/discover?genre=${firstGenre.id}`);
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
          const personRes = await fetch(`http://localhost:5000/api/person/${actor.id}`);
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
        <div className="bg-gradient-to-r from-[#E8FF00]/5 to-transparent border border-white/5 rounded-xl p-8 text-center space-y-3">
          <span className="text-[10px] font-bold text-[#E8FF00] uppercase tracking-widest block">Curate your feeds</span>
          <h3 className="text-lg font-bold text-white">Your Feed is Empty</h3>
          <p className="text-sm text-gray-400 max-w-md mx-auto leading-normal">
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
          <div className="flex flex-col gap-0.5 border-b border-white/5 pb-2">
            <span className="text-[9px] font-black text-[#E8FF00] uppercase tracking-widest">Matched Genre Feed</span>
            <h2 className="text-lg font-bold text-white">
              🌿 More <span className="text-[#E8FF00] font-black">{genreName}</span> Cinema <span className="text-white/40 font-medium">like {baseMovieTitle}</span>
            </h2>
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-4">
            {genreRecommendations.slice(0, 6).map((movie) => (
              <Link
                key={`genre-${movie.id}`}
                href={movie.isTv ? `/tv/${movie.id}` : `/movie/${movie.id}`}
                className="group flex flex-col gap-2 bg-[#181818] border border-white/5 rounded overflow-hidden p-1.5 hover:border-white/20 transition-all shadow-md"
              >
                <div className="aspect-[2/3] w-full rounded overflow-hidden bg-black/20 relative">
                  {movie.poster_path ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={`https://image.tmdb.org/t/p/w342${movie.poster_path}`}
                      alt={movie.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[10px] font-bold text-white/20 uppercase p-2 text-center">
                      {movie.title}
                    </div>
                  )}
                </div>
                <div className="space-y-0.5 px-0.5">
                  <h3 className="text-xs font-bold text-white group-hover:text-[#E8FF00] transition-colors leading-tight line-clamp-1">{movie.title}</h3>
                  {movie.vote_average !== undefined && (
                    <span className="text-[9px] text-gray-500 font-semibold">★ {movie.vote_average.toFixed(1)}</span>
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
          <div className="flex flex-col gap-0.5 border-b border-white/5 pb-2">
            <span className="text-[9px] font-black text-[#E8FF00] uppercase tracking-widest">Followed Creator Shelf</span>
            <h2 className="text-lg font-bold text-white">
              ⭐ Starring <span className="text-[#E8FF00] font-black">{feed.actorName}</span>
            </h2>
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-4">
            {feed.movies.map((movie) => (
              <Link
                key={`actor-${feed.actorName}-${movie.id}`}
                href={movie.isTv ? `/tv/${movie.id}` : `/movie/${movie.id}`}
                className="group flex flex-col gap-2 bg-[#181818] border border-white/5 rounded overflow-hidden p-1.5 hover:border-white/20 transition-all shadow-md"
              >
                <div className="aspect-[2/3] w-full rounded overflow-hidden bg-black/20 relative">
                  {movie.poster_path ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={`https://image.tmdb.org/t/p/w342${movie.poster_path}`}
                      alt={movie.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[10px] font-bold text-white/20 uppercase p-2 text-center">
                      {movie.title}
                    </div>
                  )}
                </div>
                <div className="space-y-0.5 px-0.5">
                  <h3 className="text-xs font-bold text-white group-hover:text-[#E8FF00] transition-colors leading-tight line-clamp-1">{movie.title}</h3>
                  {movie.character && (
                    <span className="text-[9px] text-gray-500 block truncate">as {movie.character}</span>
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
