'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Gamepad2, Check, Heart, Plus, Bookmark, ExternalLink, Play, Disc, Star, Trophy, Film, Calendar, Monitor, ShoppingCart, Globe } from 'lucide-react';
import toast from 'react-hot-toast';
import { IGDBGameItem } from '@/lib/igdb';
import { VideoPlayer } from './VideoPlayer';
import { FranchiseEcosystem } from './FranchiseEcosystem';

interface Collection {
  _id: string;
  name: string;
}

export function GameDetailView({
  game,
  soundtrack,
}: {
  game: IGDBGameItem;
  soundtrack?: {
    collectionId: number;
    albumName: string;
    artistName: string;
    artworkUrl?: string;
    collectionViewUrl?: string;
  } | null;
}) {
  const router = useRouter();
  const [isPlayed, setIsPlayed] = useState(false);
  const [isLiked, setIsLiked] = useState(false);
  const [isWatchlist, setIsWatchlist] = useState(false);
  const [userRating, setUserRating] = useState<number | null>(null);

  // Video trailer modal state
  const [activeVideoIndex, setActiveVideoIndex] = useState<number | null>(null);

  const [collections, setCollections] = useState<Collection[]>([]);
  const [showColPopover, setShowColPopover] = useState(false);
  const [selectedScreenshot, setSelectedScreenshot] = useState<string | null>(null);

  useEffect(() => {
    // Sync state with localstorage
    const played = JSON.parse(localStorage.getItem('watched_games') || '[]');
    setIsPlayed(played.includes(game.id));

    const liked = JSON.parse(localStorage.getItem('liked_games') || '[]');
    setIsLiked(liked.includes(game.id));

    const wl = JSON.parse(localStorage.getItem('watchlist_games') || '[]');
    setIsWatchlist(wl.includes(game.id));

    const ratingsMap = JSON.parse(localStorage.getItem('rated_games') || '{}');
    if (ratingsMap[game.id]) {
      setUserRating(ratingsMap[game.id]);
    }

    // Load custom collections
    const storedCols = JSON.parse(localStorage.getItem('collections') || '[]');
    setCollections(storedCols);
  }, [game.id]);

  const handlePlayedToggle = () => {
    const list = JSON.parse(localStorage.getItem('watched_games') || '[]');
    let updated;
    if (isPlayed) {
      updated = list.filter((id: number) => id !== game.id);
      toast.success('Removed game from played list', { style: { background: '#18181b', color: '#fff' } });
    } else {
      updated = [...list, game.id];
      toast.success('Marked game as played!', { style: { background: '#18181b', color: '#E8FF00' } });
    }
    localStorage.setItem('watched_games', JSON.stringify(updated));
    setIsPlayed(!isPlayed);
    window.dispatchEvent(new Event('storage'));
  };

  const handleLikeToggle = () => {
    const list = JSON.parse(localStorage.getItem('liked_games') || '[]');
    let updated;
    if (isLiked) {
      updated = list.filter((id: number) => id !== game.id);
      toast.success('Removed game from favorites', { style: { background: '#18181b', color: '#fff' } });
    } else {
      updated = [...list, game.id];
      toast.success('Added game to favorites!', { style: { background: '#18181b', color: '#E8FF00' } });
    }
    localStorage.setItem('liked_games', JSON.stringify(updated));
    setIsLiked(!isLiked);
    window.dispatchEvent(new Event('storage'));
  };

  const handleWatchlistToggle = () => {
    const list = JSON.parse(localStorage.getItem('watchlist_games') || '[]');
    let updated;
    if (isWatchlist) {
      updated = list.filter((id: number) => id !== game.id);
      toast.success('Removed from backlog', { style: { background: '#18181b', color: '#fff' } });
    } else {
      updated = [...list, game.id];
      toast.success('Added to game backlog!', { style: { background: '#18181b', color: '#E8FF00' } });
    }
    localStorage.setItem('watchlist_games', JSON.stringify(updated));
    setIsWatchlist(!isWatchlist);
    window.dispatchEvent(new Event('storage'));
  };

  const handleRateGame = (stars: number) => {
    const ratingsMap = JSON.parse(localStorage.getItem('rated_games') || '{}');
    ratingsMap[game.id] = stars;
    localStorage.setItem('rated_games', JSON.stringify(ratingsMap));
    setUserRating(stars);
    toast.success(`Rated ${game.name} ${stars}/5 Stars!`, {
      style: { background: '#18181b', color: '#E8FF00', border: '1px solid rgba(232,255,0,0.2)' }
    });
    window.dispatchEvent(new Event('storage'));
  };

  const handleAddToCollection = (colId: string) => {
    const storedCols = JSON.parse(localStorage.getItem('collections') || '[]');
    const updated = storedCols.map((col: any) => {
      if (col._id === colId) {
        const items = col.items || [];
        if (items.some((item: any) => item.id === game.id)) {
          toast.error('Game already in this collection');
          return col;
        }
        toast.success(`Added to ${col.name}`);
        return {
          ...col,
          items: [...items, { id: game.id, title: game.name, type: 'game', coverUrl: game.coverUrl }]
        };
      }
      return col;
    });
    localStorage.setItem('collections', JSON.stringify(updated));
    setCollections(updated);
    window.dispatchEvent(new Event('storage'));
  };

  const backdropImage = game.artworkUrl || game.screenshots[0] || game.coverUrl;
  const hasStorefronts = game.stores && (
    game.stores.steam || game.stores.epic || game.stores.playstation || game.stores.xbox || game.stores.gog || game.stores.nintendo || game.stores.official
  );

  return (
    <div className="min-h-screen bg-zinc-950 text-white relative pb-28">
      {/* Ambient Backdrop Banner */}
      <div className="absolute top-0 left-0 w-full h-[65vh] md:h-[80vh] pointer-events-none overflow-hidden z-0 opacity-25">
        {backdropImage && (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={backdropImage}
            alt="backdrop game"
            className="w-full h-full object-cover blur-[80px] scale-125"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/80 to-transparent" />
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-8 lg:px-12 pt-20 md:pt-24 relative z-10 space-y-10">
        {/* Back button */}
        <button
          onClick={() => router.back()}
          className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-zinc-400 hover:text-white group transition-colors cursor-pointer outline-none"
        >
          <span className="group-hover:-translate-x-1 transition-transform">←</span> Back
        </button>

        {/* Hero Section */}
        <div className="flex flex-col md:flex-row items-center md:items-end gap-8 md:gap-12">
          {/* Game Cover Artwork */}
          <div className="w-48 sm:w-60 aspect-[3/4] rounded-2xl overflow-hidden bg-zinc-900 border border-white/10 shadow-2xl shrink-0 relative group">
            {game.coverUrl ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={game.coverUrl}
                alt={game.name}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center bg-zinc-900">
                <Gamepad2 className="w-12 h-12 text-[#E8FF00]/60 mb-2" />
                <span className="text-xs font-bold text-zinc-400 uppercase">{game.name}</span>
              </div>
            )}
          </div>

          {/* Title & Metadata Block */}
          <div className="flex-1 text-center md:text-left space-y-3">
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
              <span className="text-[10px] font-black uppercase tracking-widest text-[#E8FF00] bg-[#E8FF00]/10 px-3 py-1 rounded-md border border-[#E8FF00]/20">
                Interactive Cinema
              </span>
              {game.rating && (
                <span className="text-[10px] font-black uppercase tracking-widest text-amber-400 bg-amber-400/10 px-3 py-1 rounded-md border border-amber-400/20 flex items-center gap-1">
                  <Star size={11} fill="#fbbf24" /> {game.rating}% IGDB Score
                </span>
              )}
              {game.aggregatedRating && (
                <span className="text-[10px] font-black uppercase tracking-widest text-emerald-400 bg-emerald-400/10 px-3 py-1 rounded-md border border-emerald-400/20 flex items-center gap-1">
                  <Trophy size={11} /> {game.aggregatedRating}% Critic Score
                </span>
              )}
              {game.totalRating && (
                <span className="text-[10px] font-black uppercase tracking-widest text-purple-400 bg-purple-400/10 px-3 py-1 rounded-md border border-purple-400/20 flex items-center gap-1">
                  Total Rating: {game.totalRating}%
                </span>
              )}
            </div>

            <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight leading-tight mt-2">
              {game.name}
            </h1>

            <div className="flex flex-wrap items-center justify-center md:justify-start gap-2 text-sm text-zinc-300">
              {game.developers.length > 0 && (
                <>
                  <span className="font-medium text-zinc-500">Developer:</span>
                  <span className="font-bold text-white">{game.developers.join(', ')}</span>
                </>
              )}
              {game.publishers.length > 0 && (
                <>
                  <span className="text-zinc-600">•</span>
                  <span className="font-medium text-zinc-500">Publisher:</span>
                  <span className="font-bold text-white">{game.publishers.join(', ')}</span>
                </>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-center md:justify-start gap-3 text-xs text-zinc-400 pt-1">
              {game.releaseDate && (
                <span className="flex items-center gap-1">
                  <Calendar size={12} className="text-[#E8FF00]" /> Released: {game.releaseDate}
                </span>
              )}
            </div>

            {game.platforms.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-2 justify-center md:justify-start">
                {game.platforms.map((plat) => {
                  const pLower = plat.toLowerCase();
                  let colorClass = 'bg-zinc-900 border-white/10 text-zinc-300';
                  let icon = <Monitor size={11} className="text-[#E8FF00]" />;

                  if (pLower.includes('playstation') || pLower.includes('ps5') || pLower.includes('ps4')) {
                    colorClass = 'bg-indigo-950/80 border-indigo-500/30 text-indigo-300';
                    icon = (
                      <svg className="w-3 h-3 fill-indigo-400" viewBox="0 0 24 24">
                        <path d="M23.669 17.29c-.067-.584-.662-1.109-1.636-1.527-1.168-.501-2.736-.838-4.475-.989v-2.18c0-.79-.172-1.428-.517-1.916-.345-.487-.847-.731-1.506-.731-.497 0-.952.148-1.365.444-.413.296-.732.709-.957 1.239v.032l-2.032-1.487c.725-1.242 1.666-2.19 2.823-2.844 1.157-.654 2.451-.981 3.882-.981 1.761 0 3.197.476 4.308 1.428 1.111.952 1.667 2.222 1.667 3.81 0 1.151-.271 2.227-.813 3.228-.542 1.001-1.353 1.825-2.433 2.474zM.331 17.29c.067-.584.662-1.109 1.636-1.527 1.168-.501 2.736-.838 4.475-.989v-2.18c0-.79.172-1.428.517-1.916.345-.487.847-.731 1.506-.731.497 0 .952.148 1.365.444.413.296.732.709.957 1.239v.032l2.032-1.487c-.725-1.242-1.666-2.19-2.823-2.844-1.157-.654-2.451-.981-3.882-.981-1.761 0-3.197.476-4.308 1.428C.612 8.878.056 10.148.056 11.736c0 1.151.271 2.227.813 3.228.542 1.001 1.353 1.825 2.433 2.474z" />
                      </svg>
                    );
                  } else if (pLower.includes('xbox')) {
                    colorClass = 'bg-emerald-950/80 border-emerald-500/30 text-emerald-300';
                    icon = (
                      <svg className="w-3 h-3 fill-emerald-400" viewBox="0 0 24 24">
                        <path d="M4.646 2.502c2.091-1.378 4.606-2.022 7.354-2.022 2.748 0 5.263.644 7.354 2.022.428.282.809.605 1.144.97-.611.536-1.423 1.189-2.438 1.958-2.614 1.979-5.613 3.593-6.06 3.834-.447-.241-3.446-1.855-6.06-3.834-1.015-.769-1.827-1.422-2.438-1.958.335-.365.716-.688 1.144-.97z" />
                      </svg>
                    );
                  } else if (pLower.includes('nintendo') || pLower.includes('switch')) {
                    colorClass = 'bg-red-950/80 border-red-500/30 text-red-300';
                    icon = (
                      <svg className="w-3 h-3 fill-red-400" viewBox="0 0 24 24">
                        <path d="M7.4 0H0v24h7.4A4.6 4.6 0 0 0 12 19.4V4.6A4.6 4.6 0 0 0 7.4 0zM16.6 0H24v24h-7.4a4.6 4.6 0 0 1-4.6-4.6V4.6A4.6 4.6 0 0 1 16.6 0z" />
                      </svg>
                    );
                  } else if (pLower.includes('pc') || pLower.includes('steam') || pLower.includes('windows')) {
                    colorClass = 'bg-blue-950/80 border-blue-500/30 text-blue-300';
                    icon = (
                      <svg className="w-3 h-3 fill-blue-400" viewBox="0 0 24 24">
                        <path d="M11.979 0C5.678 0 .511 4.86.022 11.037l6.432 2.658c.545-.757 1.428-1.252 2.427-1.252.327 0 .638.056.93.153l3.31-4.764v-.069c0-2.477 2.008-4.484 4.484-4.484s4.484 2.008 4.484 4.484-2.008 4.484-4.484 4.484c-.114 0-.224-.01-.336-.017l-4.708 3.367c.038.228.063.46.063.697 0 2.302-1.866 4.168-4.168 4.168-1.921 0-3.535-1.303-4.004-3.076L.085 15.397C1.042 20.354 5.922 24 11.979 24c6.627 0 12-5.373 12-12s-5.373-12-12-12z" />
                      </svg>
                    );
                  }

                  return (
                    <span
                      key={plat}
                      className={`px-3 py-1 border text-[10px] font-black uppercase tracking-wider rounded-xl flex items-center gap-1.5 shadow-md ${colorClass}`}
                    >
                      {icon}
                      <span>{plat}</span>
                    </span>
                  );
                })}
              </div>
            )}

            {/* Persistent Action Bar directly under title */}
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-2.5 pt-3">
              <button
                onClick={handlePlayedToggle}
                className={`px-4 py-2 font-semibold text-xs rounded-[8px] transition-colors flex items-center gap-1.5 cursor-pointer ${
                  isPlayed ? 'bg-[#D4F000] text-[#0B0B0C]' : 'bg-[#141416] text-[#F2F2F0] border border-[#26262A] hover:border-[#D4F000]'
                }`}
              >
                <Check size={14} /> {isPlayed ? 'Played' : 'Log'}
              </button>

              <button
                onClick={() => handleRateGame(4.5)}
                className="px-4 py-2 bg-[#141416] text-[#F2F2F0] border border-[#26262A] hover:border-[#D4F000] font-medium text-xs rounded-[8px] transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <Star size={14} className="text-[#D4F000]" fill="#D4F000" /> Rate
              </button>

              <button
                onClick={handleWatchlistToggle}
                className={`px-4 py-2 font-medium text-xs rounded-[8px] transition-colors flex items-center gap-1.5 cursor-pointer ${
                  isWatchlist ? 'bg-[#D4F000] text-[#0B0B0C]' : 'bg-[#141416] text-[#F2F2F0] border border-[#26262A] hover:border-[#D4F000]'
                }`}
              >
                <Plus size={14} /> {isWatchlist ? 'In Backlog' : 'Watchlist'}
              </button>

              <button
                onClick={handlePlayedToggle}
                className="px-4 py-2 bg-[#141416] text-[#F2F2F0] border border-[#26262A] hover:border-[#D4F000] font-medium text-xs rounded-[8px] transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                ✎ Review
              </button>

              <div className="relative">
                <button
                  onClick={() => setShowColPopover(!showColPopover)}
                  className="p-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-white/10 text-zinc-400 hover:text-white transition-all cursor-pointer"
                  title="Add to Collection"
                >
                  <Bookmark size={14} />
                </button>

                {showColPopover && (
                  <div className="absolute left-0 bottom-full mb-2 w-56 bg-zinc-950 border border-zinc-800 rounded-xl p-3 shadow-2xl z-30">
                    <span className="text-[10px] font-black uppercase tracking-widest text-zinc-500 block mb-2">Save to Collection</span>
                    <div className="max-h-32 overflow-y-auto space-y-1 scrollbar-hide">
                      {collections.length > 0 ? (
                        collections.map((col) => (
                          <button
                            key={col._id}
                            onClick={() => {
                              handleAddToCollection(col._id);
                              setShowColPopover(false);
                            }}
                            className="w-full text-left px-2 py-1.5 text-xs text-zinc-300 hover:text-white hover:bg-white/5 rounded-lg transition-colors cursor-pointer"
                          >
                            {col.name}
                          </button>
                        ))
                      ) : (
                        <span className="text-[10px] text-zinc-600 block px-2">No collections yet.</span>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* STOREFRONT ACTION BAR */}
        {hasStorefronts && (
          <div className="bg-zinc-900/50 border border-white/10 rounded-2xl p-6 space-y-4 shadow-xl">
            <div className="flex items-center gap-2">
              <ShoppingCart className="w-5 h-5 text-[#E8FF00]" />
              <h3 className="text-xs font-black uppercase tracking-widest text-white">Verified Storefronts & Platforms</h3>
            </div>

            <div className="flex flex-wrap gap-3">
              {game.stores.steam && (
                <a
                  href={game.stores.steam}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-950/80 hover:bg-blue-900 border border-blue-500/30 text-white font-bold text-xs uppercase tracking-wider transition-all cursor-pointer shadow-md hover:border-blue-400"
                >
                  Steam Store <ExternalLink size={12} />
                </a>
              )}

              {game.stores.epic && (
                <a
                  href={game.stores.epic}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-white/20 text-white font-bold text-xs uppercase tracking-wider transition-all cursor-pointer shadow-md hover:border-[#E8FF00]"
                >
                  Epic Games <ExternalLink size={12} />
                </a>
              )}

              {game.stores.playstation && (
                <a
                  href={game.stores.playstation}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-950/80 hover:bg-indigo-900 border border-indigo-500/30 text-white font-bold text-xs uppercase tracking-wider transition-all cursor-pointer shadow-md hover:border-indigo-400"
                >
                  PlayStation Store <ExternalLink size={12} />
                </a>
              )}

              {game.stores.xbox && (
                <a
                  href={game.stores.xbox}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-950/80 hover:bg-emerald-900 border border-emerald-500/30 text-white font-bold text-xs uppercase tracking-wider transition-all cursor-pointer shadow-md hover:border-emerald-400"
                >
                  Xbox Store <ExternalLink size={12} />
                </a>
              )}

              {game.stores.gog && (
                <a
                  href={game.stores.gog}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-purple-950/80 hover:bg-purple-900 border border-purple-500/30 text-white font-bold text-xs uppercase tracking-wider transition-all cursor-pointer shadow-md hover:border-purple-400"
                >
                  GOG.com <ExternalLink size={12} />
                </a>
              )}

              {game.stores.nintendo && (
                <a
                  href={game.stores.nintendo}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-red-950/80 hover:bg-red-900 border border-red-500/30 text-white font-bold text-xs uppercase tracking-wider transition-all cursor-pointer shadow-md hover:border-red-400"
                >
                  Nintendo eShop <ExternalLink size={12} />
                </a>
              )}

              {game.stores.official && (
                <a
                  href={game.stores.official}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-white/10 text-zinc-300 hover:text-white font-bold text-xs uppercase tracking-wider transition-all cursor-pointer"
                >
                  <Globe size={12} /> Official Site <ExternalLink size={12} />
                </a>
              )}
            </div>
          </div>
        )}

        {/* LIVE STREAMS & CREATOR HUB (Twitch, Kick, YouTube Gaming) */}
        <div className="bg-zinc-900/40 border border-white/10 rounded-2xl p-6 space-y-4 shadow-xl">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-base">📡</span>
              <h3 className="text-xs font-black uppercase tracking-widest text-white">Live Streams & Creator Hub</h3>
            </div>
            <span className="text-[9px] font-black uppercase tracking-widest text-[#E8FF00] bg-[#E8FF00]/10 px-2.5 py-0.5 rounded border border-[#E8FF00]/20">
              Live Gaming Feed
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {/* Twitch */}
            <a
              href={`https://www.twitch.tv/directory/category/${encodeURIComponent(game.name.toLowerCase())}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between p-3.5 rounded-xl bg-purple-950/60 hover:bg-purple-900/80 border border-purple-500/30 text-white transition-all cursor-pointer group shadow-lg"
            >
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-purple-600 flex items-center justify-center text-white shadow-md">
                  <svg className="w-4 h-4 fill-white" viewBox="0 0 24 24">
                    <path d="M11.571 4.714h1.715v5.143H11.57zm4.715 0H18v5.143h-1.714zM6 0L1.714 4.286v15.428h5.143V24l4.286-4.286h3.428L22.286 12V0zm14.571 11.143l-3.428 3.428h-3.429l-3 3v-3H6.857V1.714h13.714z" />
                  </svg>
                </div>
                <div>
                  <h4 className="font-extrabold text-xs text-white group-hover:text-purple-300">Twitch Live</h4>
                  <span className="text-[9px] text-zinc-400">Watch Streams</span>
                </div>
              </div>
              <ExternalLink size={12} className="text-zinc-400 group-hover:text-white" />
            </a>

            {/* Kick */}
            <a
              href={`https://kick.com/category/${encodeURIComponent(game.name.toLowerCase())}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between p-3.5 rounded-xl bg-emerald-950/60 hover:bg-emerald-900/80 border border-emerald-500/30 text-white transition-all cursor-pointer group shadow-lg"
            >
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#53FC18] flex items-center justify-center text-black font-black text-sm shadow-md">
                  K
                </div>
                <div>
                  <h4 className="font-extrabold text-xs text-white group-hover:text-emerald-300">Kick Streamers</h4>
                  <span className="text-[9px] text-zinc-400">Live Channels</span>
                </div>
              </div>
              <ExternalLink size={12} className="text-zinc-400 group-hover:text-white" />
            </a>

            {/* YouTube Gaming */}
            <a
              href={`https://www.youtube.com/results?search_query=${encodeURIComponent(game.name + ' live stream gameplay')}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between p-3.5 rounded-xl bg-red-950/60 hover:bg-red-900/80 border border-red-500/30 text-white transition-all cursor-pointer group shadow-lg"
            >
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-red-600 flex items-center justify-center text-white shadow-md">
                  <svg className="w-4 h-4 fill-white" viewBox="0 0 24 24">
                    <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
                  </svg>
                </div>
                <div>
                  <h4 className="font-extrabold text-xs text-white group-hover:text-red-300">YouTube Gaming</h4>
                  <span className="text-[9px] text-zinc-400">Live Broadcasts</span>
                </div>
              </div>
              <ExternalLink size={12} className="text-zinc-400 group-hover:text-white" />
            </a>
          </div>
        </div>

        {/* Gameplay Trailers & Videos Section */}
        {game.videos.length > 0 && (
          <div className="space-y-4">
            <h3 className="text-xs font-black uppercase tracking-widest text-zinc-400 flex items-center gap-2">
              <Play size={14} className="text-[#E8FF00]" /> Gameplay Trailers & Teasers
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {game.videos.map((vid, idx) => (
                <div
                  key={vid.videoId}
                  onClick={() => setActiveVideoIndex(idx)}
                  className="bg-zinc-900/60 border border-white/10 rounded-2xl p-4 flex items-center justify-between hover:border-[#E8FF00] hover:bg-zinc-900 transition-all cursor-pointer group shadow-lg"
                >
                  <div className="space-y-1 min-w-0 pr-3">
                    <span className="text-[9px] font-black text-red-500 uppercase tracking-widest bg-red-500/10 px-2 py-0.5 rounded">
                      YouTube Trailer
                    </span>
                    <h5 className="text-xs font-bold text-white group-hover:text-[#E8FF00] transition-colors truncate">
                      {vid.name || `Gameplay Trailer ${idx + 1}`}
                    </h5>
                  </div>
                  <div className="p-2.5 rounded-full bg-red-600 group-hover:bg-red-500 text-white shrink-0 transition-colors shadow-md">
                    <Play size={14} fill="white" className="ml-0.5" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Embedded Gameplay Video Player Modal */}
        {activeVideoIndex !== null && game.videos[activeVideoIndex] && (
          <div className="rounded-2xl overflow-hidden shadow-2xl border border-white/10 animate-fadeIn">
            <VideoPlayer
              src={`https://www.youtube.com/watch?v=${game.videos[activeVideoIndex].videoId}`}
              title={game.videos[activeVideoIndex].name || `${game.name} - Gameplay Trailer`}
              onClose={() => setActiveVideoIndex(null)}
              onChangeSource={() => {
                window.open(`https://www.youtube.com/watch?v=${game.videos[activeVideoIndex].videoId}`, '_blank');
              }}
            />
          </div>
        )}

        {/* Synopsis & Narrative Block */}
        <div className="bg-zinc-900/30 border border-white/5 rounded-2xl p-6 md:p-8 space-y-3">
          <h3 className="text-xs font-black uppercase tracking-widest text-zinc-500">Overview & Narrative</h3>
          <p className="text-zinc-300 text-sm md:text-base leading-relaxed">
            {game.summary || game.storyline || 'No detailed overview available for this title.'}
          </p>
        </div>

        {/* Official Game Soundtrack Section */}
        <div className="bg-zinc-900/40 border border-white/10 rounded-2xl p-6 md:p-8 space-y-4">
          <div className="flex items-center justify-between border-b border-white/5 pb-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-purple-500/10 text-purple-400 border border-purple-500/20">
                <Disc size={20} />
              </div>
              <div>
                <span className="text-[10px] font-black uppercase tracking-widest text-purple-400">Cinematic Audio Score</span>
                <h3 className="text-lg font-black text-white">Official Game Soundtrack</h3>
              </div>
            </div>
            {soundtrack && soundtrack.collectionViewUrl && (
              <a
                href={soundtrack.collectionViewUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs uppercase tracking-wider transition-colors flex items-center gap-1.5"
              >
                Listen on Apple Music <ExternalLink size={12} />
              </a>
            )}
          </div>

          {soundtrack ? (
            <div className="flex items-center gap-4 bg-zinc-950 p-4 rounded-xl border border-white/5">
              {soundtrack.artworkUrl && (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img src={soundtrack.artworkUrl} alt={soundtrack.albumName} className="w-16 h-16 rounded-lg object-cover" />
              )}
              <div>
                <h4 className="font-bold text-sm text-white">{soundtrack.albumName}</h4>
                <p className="text-xs text-zinc-400 mt-0.5">{soundtrack.artistName}</p>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between bg-zinc-950 p-4 rounded-xl border border-white/5">
              <p className="text-xs text-zinc-400">Search CultPop's Music Hub for official scores & OST releases from {game.name}.</p>
              <Link
                href="/music"
                className="px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white font-bold text-xs uppercase tracking-wider transition-colors shrink-0"
              >
                Explore Music Hub →
              </Link>
            </div>
          )}
        </div>

        {/* Screenshots Gallery */}
        {game.screenshots.length > 0 && (
          <div className="space-y-4">
            <h3 className="text-xs font-black uppercase tracking-widest text-zinc-400 flex items-center gap-2">
              <Film size={14} className="text-[#E8FF00]" /> Gameplay Screenshots
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {game.screenshots.map((ss, idx) => (
                <div
                  key={idx}
                  onClick={() => setSelectedScreenshot(ss)}
                  className="aspect-video rounded-xl overflow-hidden bg-zinc-900 border border-white/10 relative group cursor-pointer hover:border-[#E8FF00]/50 transition-all shadow-lg"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={ss} alt={`Screenshot ${idx + 1}`} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Fullscreen Screenshot Lightbox */}
        {selectedScreenshot && (
          <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-2xl flex items-center justify-center p-4" onClick={() => setSelectedScreenshot(null)}>
            <div className="relative max-w-5xl w-full aspect-video rounded-2xl overflow-hidden border border-white/20 shadow-2xl">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={selectedScreenshot} alt="Fullscreen screenshot" className="w-full h-full object-contain" />
              <button
                onClick={() => setSelectedScreenshot(null)}
                className="absolute top-4 right-4 p-2 rounded-full bg-black/70 text-white hover:bg-white/20 transition-colors"
              >
                ✕
              </button>
            </div>
          </div>
        )}

        {/* Similar Games Grid */}
        {game.similarGames.length > 0 && (
          <div className="space-y-4 pt-6 border-t border-white/5">
            <h3 className="text-xs font-black uppercase tracking-widest text-zinc-400">Similar Games You Might Like</h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-4">
              {game.similarGames.slice(0, 6).map((sg) => (
                <Link key={sg.id} href={`/game/${sg.id}`} className="group block space-y-2">
                  <div className="aspect-[3/4] rounded-xl overflow-hidden bg-zinc-900 border border-white/10 relative">
                    {sg.coverUrl ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img src={sg.coverUrl} alt={sg.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-zinc-700">
                        <Gamepad2 size={24} />
                      </div>
                    )}
                  </div>
                  <h5 className="font-bold text-xs text-white line-clamp-1 group-hover:text-[#E8FF00] transition-colors">{sg.name}</h5>
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Cross-Media Franchise Ecosystem */}
        <FranchiseEcosystem title={game.name} currentType="game" currentId={game.id} />
      </div>
    </div>
  );
}
