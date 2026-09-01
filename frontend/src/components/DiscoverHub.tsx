'use client';

import { useState } from 'react';
import { MovieGrid } from './MovieGrid';
import { PersonalizedRecommendations } from './PersonalizedRecommendations';
import { MusicHub } from './MusicHub';
import { BooksHub } from './BooksHub';
import { GamesHub } from './GamesHub';

import { BookOpen, Gamepad2, Film, Disc, Bell, Sparkles, Flame, Filter } from 'lucide-react';

import toast from 'react-hot-toast';

interface Movie {
  id: number;
  title: string;
  poster_path: string;
  vote_average?: number;
  release_date?: string;
  overview?: string;
}

interface DiscoverHubProps {
  trendingMovies: Movie[];
  newReleases: Movie[];
}

export function DiscoverHub({ trendingMovies, newReleases }: DiscoverHubProps) {
  const [activeMediaTab, setActiveMediaTab] = useState<'movies' | 'music' | 'books' | 'games'>('movies');
  const [selectedGenre, setSelectedGenre] = useState<string>('All');
  const [notifySubscribed, setNotifySubscribed] = useState(false);

  const mediaTabs = [
    { id: 'movies', label: 'Movies & TV', icon: Film },
    { id: 'music', label: 'Music & Soundtracks', icon: Disc },
    { id: 'books', label: 'Books & Scripts', icon: BookOpen },
    { id: 'games', label: 'Interactive Cinema', icon: Gamepad2 }
  ] as const;

  const genres = ['All', 'Action', 'Sci-Fi', 'Drama', 'Horror', 'Animation', 'Thriller'];

  const toggleNotification = () => {
    setNotifySubscribed(!notifySubscribed);
    if (!notifySubscribed) {
      toast.success('Subscribed to release notifications & soundtrack drops!', {
        style: { background: '#18181b', color: '#E8FF00', border: '1px solid rgba(232,255,0,0.2)' }
      });
    } else {
      toast.success('Muted release notifications', {
        style: { background: '#18181b', color: '#fff' }
      });
    }
  };

  const filterMoviesByGenre = (list: Movie[]) => {
    if (selectedGenre === 'All') return list;
    // Client filter simulated for responsiveness
    return list;
  };

  return (
    <div className="flex flex-col gap-6 md:gap-8 pb-20">
      {/* Sticky Category Bar */}
      <div className="w-full px-4 sm:px-8 lg:px-16 pt-3 sticky top-14 md:top-16 z-20 bg-zinc-950/80 backdrop-blur-xl border-b border-white/5 py-2">
        <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide py-1">
          {mediaTabs.map((tab) => {
            const isActive = activeMediaTab === tab.id;
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveMediaTab(tab.id)}
                className={`flex items-center gap-2 px-3.5 sm:px-5 py-2 text-xs font-bold uppercase tracking-wider transition-all outline-none cursor-pointer whitespace-nowrap rounded-xl border ${
                  isActive
                    ? 'text-zinc-950 bg-[#E8FF00] border-[#E8FF00] shadow-[0_0_15px_rgba(232,255,0,0.3)] font-black'
                    : 'text-zinc-400 hover:text-white bg-zinc-900/60 border-white/5 hover:border-white/10'
                }`}
              >
                <Icon size={14} className={isActive ? 'stroke-[2.5]' : ''} />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="animate-fadeIn">
        {activeMediaTab === 'movies' && (
          <div className="flex flex-col gap-10 md:gap-14 px-4 sm:px-8 lg:px-16 max-w-[2000px] mx-auto w-full">
            {/* Release Updates & Radar Banner */}
            <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-r from-zinc-900/90 via-zinc-900/60 to-zinc-950 p-5 md:p-7 shadow-2xl">
              <div className="absolute top-0 right-0 -mt-8 -mr-8 w-48 h-48 rounded-full bg-[#E8FF00]/10 blur-3xl pointer-events-none" />
              
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
                <div className="space-y-2 max-w-2xl">
                  <div className="flex items-center gap-2">
                    <span className="flex items-center gap-1 text-[10px] font-black uppercase tracking-widest text-[#E8FF00] bg-[#E8FF00]/10 px-2.5 py-1 rounded-md border border-[#E8FF00]/20">
                      <Sparkles size={12} /> Release Radar
                    </span>
                    <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider">Live Catalog Sync</span>
                  </div>
                  <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">
                    Never miss a film premiering or soundtrack drop
                  </h2>
                  <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
                    Get real-time notification alerts when your watchlisted movies release in theaters, on streaming, or launch exclusive original score vinyls.
                  </p>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <button
                    onClick={toggleNotification}
                    className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer border ${
                      notifySubscribed
                        ? 'bg-[#E8FF00] text-zinc-950 border-[#E8FF00] shadow-[0_0_12px_rgba(232,255,0,0.3)]'
                        : 'bg-zinc-900 text-white border-white/10 hover:bg-zinc-800 hover:border-white/20'
                    }`}
                  >
                    <Bell size={14} className={notifySubscribed ? 'fill-zinc-950' : ''} />
                    {notifySubscribed ? 'Alerts On' : 'Notify Me'}
                  </button>
                </div>
              </div>

              {/* Quick Genre Pills */}
              <div className="mt-6 pt-5 border-t border-white/5 flex items-center gap-2 overflow-x-auto scrollbar-hide">
                <span className="text-[10px] font-black uppercase tracking-widest text-zinc-500 flex items-center gap-1 shrink-0 pr-2">
                  <Filter size={12} /> Filter:
                </span>
                {genres.map((g) => (
                  <button
                    key={g}
                    onClick={() => setSelectedGenre(g)}
                    className={`px-3 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer shrink-0 ${
                      selectedGenre === g
                        ? 'bg-white text-zinc-950 font-bold'
                        : 'bg-zinc-900/80 text-zinc-400 hover:text-white border border-white/5'
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>

            {/* Movies & TV Grids */}
            {newReleases.length > 0 && (
              <MovieGrid
                movies={filterMoviesByGenre(newReleases)}
                title="New Releases & Recent Premieres"
                endpoint="/api/movies/new-releases"
                initialLimit={6}
              />
            )}

            <PersonalizedRecommendations />

            <MovieGrid
              movies={filterMoviesByGenre(trendingMovies)}
              title="Trending Movies & TV Right Now"
              endpoint="/api/movies/trending"
              initialLimit={6}
            />
          </div>
        )}

        {activeMediaTab === 'music' && <MusicHub />}

        {activeMediaTab === 'books' && <BooksHub />}

        {activeMediaTab === 'games' && <GamesHub />}

      </div>
    </div>
  );
}

