'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Gamepad2, Flame, Sparkles, Trophy, Calendar, Play, ExternalLink, Filter, Star } from 'lucide-react';
import { IGDBGameItem } from '@/lib/igdb';
import { VideoPlayer } from './VideoPlayer';

export function GamesHub() {
  const [trending, setTrending] = useState<IGDBGameItem[]>([]);
  const [newReleases, setNewReleases] = useState<IGDBGameItem[]>([]);
  const [masterpieces, setMasterpieces] = useState<IGDBGameItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Genre filter state
  const [selectedGenre, setSelectedGenre] = useState<string>('All');
  const [genreFiltered, setGenreFiltered] = useState<IGDBGameItem[]>([]);

  // YouTube Gameplay Trailer Modal
  const [activeVideoUrl, setActiveVideoUrl] = useState<string | null>(null);
  const [activeVideoTitle, setActiveVideoTitle] = useState<string>('');

  const GENRES = ['All', 'Action', 'Role-playing (RPG)', 'Adventure', 'Hack and slash/Beat \'em up', 'Shooter', 'Simulator'];

  useEffect(() => {
    async function fetchGames() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch('/api/games/discover');
        if (res.ok) {
          const data = await res.json();
          setTrending(data.trending || []);
          setNewReleases(data.newReleases || []);
          setMasterpieces(data.masterpieces || []);
        } else {
          setError('Failed to fetch IGDB games catalog.');
        }
      } catch (err) {
        setError('Failed to load games hub.');
      } finally {
        setLoading(false);
      }
    }
    fetchGames();
  }, []);

  const handleGenreSelect = (genre: string) => {
    setSelectedGenre(genre);
    if (genre === 'All') {
      setGenreFiltered([]);
      return;
    }
    const all = [...trending, ...newReleases, ...masterpieces];
    const filtered = all.filter((g) => g.genres && g.genres.some((gn) => gn.toLowerCase().includes(genre.toLowerCase())));
    setGenreFiltered(filtered);
  };

  const formatDateDisplay = (dateStr?: string) => {
    if (!dateStr) return 'TBA';
    try {
      const d = new Date(dateStr);
      if (Number.isNaN(d.getTime())) return dateStr;
      return d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
    } catch {
      return dateStr;
    }
  };

  const renderGameGrid = (games: IGDBGameItem[]) => (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4 sm:gap-6">
      {games.map((game) => {
        const formattedDate = formatDateDisplay(game.releaseDate);

        return (
          <div
            key={game.id}
            className="group relative rounded-2xl bg-zinc-900/40 border border-white/5 hover:border-white/20 transition-all p-3 flex flex-col justify-between hover:scale-[1.02] transform duration-300 shadow-xl"
          >
            <div>
              <Link href={`/game/${game.id}`} className="block">
                <div className="w-full aspect-[3/4] rounded-xl overflow-hidden bg-zinc-950 relative flex-shrink-0 border border-white/10 shadow-md">
                  {game.coverUrl ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={game.coverUrl}
                      alt={game.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-zinc-700">
                      <Gamepad2 size={40} />
                    </div>
                  )}

                  {/* Rating Badge */}
                  {game.rating && (
                    <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-black/80 backdrop-blur-md border border-white/20 text-[#E8FF00] text-[9px] font-black tracking-wider flex items-center gap-1">
                      <Star size={10} fill="#E8FF00" className="text-[#E8FF00]" /> {game.rating}%
                    </span>
                  )}

                  {/* Trailer Overlay */}
                  {game.trailerVideoId && (
                    <button
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setActiveVideoUrl(`https://www.youtube.com/watch?v=${game.trailerVideoId}`);
                        setActiveVideoTitle(`${game.name} - Official Gameplay Trailer`);
                      }}
                      className="absolute bottom-2 right-2 p-2.5 rounded-full bg-black/70 backdrop-blur-md text-white border border-white/20 hover:bg-black/90 hover:border-[#E8FF00] hover:scale-110 transition-all cursor-pointer z-10"
                      title="Watch Gameplay Trailer"
                    >
                      <Play size={13} fill="white" className="ml-0.5" />
                    </button>
                  )}
                </div>

                <div className="mt-3 min-w-0">
                  <h4 className="font-bold text-white text-xs line-clamp-1 group-hover:text-[#E8FF00] transition-colors" title={game.name}>
                    {game.name}
                  </h4>
                  <p className="text-[10px] text-zinc-400 mt-0.5 truncate">
                    {game.developers[0] || game.publishers[0] || (game.genres[0] ? game.genres[0] : 'Video Game')}
                  </p>
                </div>
              </Link>
            </div>

            <div className="mt-3 pt-2 border-t border-white/5 flex items-center justify-between text-[9px] font-bold text-zinc-500">
              <span className="flex items-center gap-1 text-zinc-400">
                <Calendar size={10} className="text-[#E8FF00]" /> {formattedDate}
              </span>
              {game.platforms[0] && (
                <span className="truncate max-w-[50%] text-zinc-400 text-[8px] uppercase tracking-wider bg-zinc-950 px-1.5 py-0.5 rounded border border-white/5">
                  {game.platforms[0]}
                </span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );

  if (loading) {
    return (
      <div className="w-full max-w-[2000px] mx-auto px-4 sm:px-8 lg:px-16 py-12 space-y-12 animate-pulse">
        <div className="space-y-4">
          <div className="h-6 bg-white/10 rounded w-1/4" />
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="aspect-[3/4] bg-white/10 rounded-2xl" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-8 text-center text-sm text-zinc-500 bg-zinc-900/20 border border-white/5 rounded-2xl">
        {error}
      </div>
    );
  }

  return (
    <div className="w-full max-w-[2000px] mx-auto px-4 sm:px-8 lg:px-16 py-8 space-y-16 animate-fadeIn relative pb-28">
      {/* Page Title */}
      <div className="flex items-center justify-between border-b border-white/5 pb-4">
        <div>
          <span className="text-[10px] font-black uppercase tracking-widest text-[#E8FF00]">Interactive Cinema</span>
          <h1 className="text-2xl sm:text-4xl font-black text-white tracking-tight mt-1">VIDEO GAMES ENGINE</h1>
        </div>
        <div className="flex items-center gap-2">
          <span className="px-3 py-1 rounded-full bg-[#E8FF00]/10 border border-[#E8FF00]/20 text-[#E8FF00] text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5">
            <Sparkles size={12} /> Powered by IGDB
          </span>
        </div>
      </div>

      {/* 1. 🔥 TRENDING & POPULAR GAMES */}
      <div className="space-y-6">
        <div className="flex items-center justify-between border-b border-white/5 pb-4">
          <div className="flex items-center gap-3">
            <Flame className="w-6 h-6 text-orange-500" />
            <div>
              <span className="text-[9px] font-black uppercase tracking-widest text-orange-400">Global Gaming Pulse</span>
              <h2 className="text-lg font-black text-white uppercase tracking-wider">Trending & Popular Games</h2>
            </div>
          </div>
          <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400 bg-zinc-900 px-3 py-1 rounded-full border border-white/10">
            Most Played Right Now
          </span>
        </div>

        {renderGameGrid(trending.slice(0, 12))}
      </div>

      {/* 2. 🕹 NEW GAME RELEASES */}
      <div className="space-y-6">
        <div className="flex items-center justify-between border-b border-white/5 pb-4">
          <div className="flex items-center gap-3">
            <Gamepad2 className="w-6 h-6 text-[#E8FF00]" />
            <div>
              <span className="text-[9px] font-black uppercase tracking-widest text-[#E8FF00]">Fresh Drops</span>
              <h2 className="text-lg font-black text-white uppercase tracking-wider">New Game Releases</h2>
            </div>
          </div>
          <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400 bg-zinc-900 px-3 py-1 rounded-full border border-white/10">
            Recently Premiered
          </span>
        </div>

        {renderGameGrid(newReleases.slice(0, 12))}
      </div>

      {/* 3. 🏆 CINEMATIC MASTERPIECES */}
      <div className="space-y-6">
        <div className="flex items-center justify-between border-b border-white/5 pb-4">
          <div className="flex items-center gap-3">
            <Trophy className="w-6 h-6 text-yellow-400" />
            <div>
              <span className="text-[9px] font-black uppercase tracking-widest text-yellow-400">Hall of Fame</span>
              <h2 className="text-lg font-black text-white uppercase tracking-wider">Cinematic Masterpieces</h2>
            </div>
          </div>
          <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400 bg-zinc-900 px-3 py-1 rounded-full border border-white/10">
            Critically Acclaimed (85+ Rating)
          </span>
        </div>

        {renderGameGrid(masterpieces.slice(0, 12))}
      </div>

      {/* 4. 🎮 EXPLORE BY GENRE */}
      <div className="space-y-6 bg-zinc-900/40 border border-white/10 rounded-3xl p-6 sm:p-8">
        <div className="flex items-center gap-3 border-b border-white/5 pb-4">
          <Filter className="w-6 h-6 text-[#E8FF00]" />
          <div>
            <span className="text-[9px] font-black uppercase tracking-widest text-[#E8FF00]">Genre Navigator</span>
            <h2 className="text-lg font-black text-white uppercase tracking-wider">Explore By Genre</h2>
          </div>
        </div>

        <div className="flex flex-wrap gap-2.5">
          {GENRES.map((genre) => (
            <button
              key={genre}
              onClick={() => handleGenreSelect(genre)}
              className={`px-5 py-2.5 rounded-2xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer border ${
                selectedGenre === genre
                  ? 'bg-[#E8FF00] text-zinc-950 border-[#E8FF00] shadow-[0_0_15px_rgba(232,255,0,0.3)]'
                  : 'bg-zinc-950 text-zinc-300 hover:text-white border-white/10 hover:border-white/20'
              }`}
            >
              {genre}
            </button>
          ))}
        </div>

        {selectedGenre !== 'All' && (
          <div className="pt-4">
            {genreFiltered.length > 0 ? (
              renderGameGrid(genreFiltered)
            ) : (
              <p className="text-xs text-zinc-500 italic">No games found for {selectedGenre}.</p>
            )}
          </div>
        )}
      </div>

      {/* Embedded YouTube Video Modal */}
      {activeVideoUrl && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xl flex items-center justify-center p-4">
          <div className="w-full max-w-4xl bg-zinc-950 border border-white/10 rounded-3xl overflow-hidden shadow-2xl space-y-3">
            <VideoPlayer
              src={activeVideoUrl}
              title={activeVideoTitle}
              onClose={() => setActiveVideoUrl(null)}
              onChangeSource={() => {
                window.open(activeVideoUrl, '_blank');
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
