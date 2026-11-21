'use client';

import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Gamepad2,
  Check,
  Heart,
  Plus,
  Bookmark,
  ExternalLink,
  Play,
  Disc,
  Star,
  Trophy,
  Film,
  Calendar,
  Monitor,
  ShoppingCart,
  Globe,
  Share2
} from 'lucide-react';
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
    try {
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

      const storedCols = JSON.parse(localStorage.getItem('collections') || '[]');
      setCollections(storedCols);
    } catch {}
  }, [game.id]);

  const handlePlayedToggle = () => {
    const list = JSON.parse(localStorage.getItem('watched_games') || '[]');
    let updated;
    if (isPlayed) {
      updated = list.filter((id: number) => id !== game.id);
      toast.success('Removed game from played list');
    } else {
      updated = [...list, game.id];
      const metaStore = JSON.parse(localStorage.getItem('cultpop_media_metadata') || '{}');
      metaStore[String(game.id)] = {
        id: game.id,
        title: game.name,
        posterUrl: game.coverUrl,
        releaseYear: game.releaseYear || (game.releaseDate ? game.releaseDate.split('-')[0] : null),
        subtitle: game.developers[0] || game.publishers[0] || null,
        type: 'game'
      };
      localStorage.setItem('cultpop_media_metadata', JSON.stringify(metaStore));
      toast.success('Marked game as played!');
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
      toast.success('Removed game from favorites');
    } else {
      updated = [...list, game.id];
      toast.success('Added game to favorites!');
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
      toast.success('Removed from backlog');
    } else {
      updated = [...list, game.id];
      toast.success('Added to game backlog!');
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
    toast.success(`Rated ${game.name} ${stars}/5 Stars!`);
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

  const handleBack = () => {
    if (typeof window !== 'undefined' && window.history.length > 1) {
      router.back();
    } else {
      router.push('/games');
    }
  };

  const backdropImage = game.artworkUrl || game.screenshots[0] || game.coverUrl;
  const hasStorefronts = game.stores && Object.values(game.stores).some(Boolean);

  return (
    <div className="min-h-screen bg-[#0A0908] text-[#F4EFEA] relative pb-28">
      {/* Cinematic Ambient Backdrop */}
      <div className="absolute top-0 left-0 w-full h-[60vh] md:h-[75vh] pointer-events-none overflow-hidden z-0 opacity-20">
        {backdropImage && (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={backdropImage}
            alt="backdrop game"
            className="w-full h-full object-cover blur-[80px] scale-125"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0A0908] via-[#0A0908]/80 to-transparent" />
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 md:pt-20 relative z-10 space-y-10">
        
        {/* Navigation Breadcrumb */}
        <div className="flex items-center justify-between">
          <button
            onClick={handleBack}
            className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#141210] hover:bg-[#1E1B17] border border-[#241F1A] text-xs font-semibold text-[#9E968B] hover:text-[#F4EFEA] transition-all cursor-pointer outline-none active:scale-95"
          >
            ← Back to Games
          </button>

          <button
            onClick={() => {
              if (navigator.share) {
                navigator.share({ title: game.name, url: window.location.href });
              } else {
                navigator.clipboard.writeText(window.location.href);
                toast.success('Link copied to clipboard!');
              }
            }}
            className="p-2 rounded-xl bg-[#141210] border border-[#241F1A] text-[#9E968B] hover:text-[#F4EFEA] transition-colors cursor-pointer"
            title="Share"
          >
            <Share2 size={15} />
          </button>
        </div>

        {/* Hero Section */}
        <div className="flex flex-col md:flex-row items-center md:items-end gap-6 md:gap-10">
          
          {/* Game Cover Poster (3:4 aspect ratio) */}
          <div className="w-48 sm:w-56 aspect-[3/4] rounded-2xl overflow-hidden bg-[#141210] border border-[#241F1A] shadow-2xl shrink-0 relative group">
            {game.coverUrl ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={game.coverUrl}
                alt={game.name}
                className="w-full h-full object-cover group-hover:scale-104 transition-transform duration-500"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center bg-[#141210]">
                <Gamepad2 className="w-12 h-12 text-[#8B5CF6]/60 mb-2" />
                <span className="text-xs font-bold text-[#9E968B] uppercase">{game.name}</span>
              </div>
            )}
          </div>

          {/* Title & Metadata */}
          <div className="flex-1 text-center md:text-left space-y-3">
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
              <span className="text-[10px] font-bold uppercase tracking-widest text-[#8B5CF6] bg-[#8B5CF6]/10 px-2.5 py-0.5 rounded-full border border-[#8B5CF6]/20">
                Interactive Title
              </span>
              {game.rating && (
                <span className="text-[11px] font-bold text-amber-400 bg-amber-400/10 px-2.5 py-0.5 rounded-full border border-amber-400/20 flex items-center gap-1 font-mono">
                  <Star size={11} fill="currentColor" /> {game.rating}% Score
                </span>
              )}
              {game.aggregatedRating && (
                <span className="text-[11px] font-bold text-emerald-400 bg-emerald-400/10 px-2.5 py-0.5 rounded-full border border-emerald-400/20 flex items-center gap-1 font-mono">
                  <Trophy size={11} /> {game.aggregatedRating}% Critic
                </span>
              )}
            </div>

            <h1 className="text-3xl sm:text-5xl font-extrabold text-[#F4EFEA] font-display tracking-tight leading-tight mt-1">
              {game.name}
            </h1>

            <div className="flex flex-wrap items-center justify-center md:justify-start gap-2 text-sm text-[#9E968B]">
              {game.developers.length > 0 && (
                <>
                  <span className="font-medium text-[#9E968B]">Developer:</span>
                  <span className="font-semibold text-[#F4EFEA]">{game.developers.join(', ')}</span>
                </>
              )}
              {game.publishers.length > 0 && (
                <>
                  <span className="text-[#241F1A]">•</span>
                  <span className="font-medium text-[#9E968B]">Publisher:</span>
                  <span className="font-semibold text-[#F4EFEA]">{game.publishers.join(', ')}</span>
                </>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-center md:justify-start gap-3 text-xs text-[#9E968B] font-mono pt-1">
              {game.releaseDate && (
                <span className="flex items-center gap-1.5">
                  <Calendar size={13} className="text-[#8B5CF6]" /> Released: {game.releaseDate}
                </span>
              )}
            </div>

            {/* Platforms */}
            {game.platforms.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1.5 justify-center md:justify-start">
                {game.platforms.map((plat) => (
                  <span
                    key={plat}
                    className="px-2.5 py-1 bg-[#141210] border border-[#241F1A] text-[10px] font-medium text-[#9E968B] rounded-lg"
                  >
                    {plat}
                  </span>
                ))}
              </div>
            )}

            {/* Letterboxd-Style Action Dock */}
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-2 pt-3">
              <button
                onClick={handlePlayedToggle}
                className={`px-4 py-2 font-bold text-xs rounded-xl transition-all flex items-center gap-1.5 cursor-pointer active:scale-95 shadow-sm ${
                  isPlayed
                    ? 'bg-[#8B5CF6] text-black border border-[#8B5CF6]'
                    : 'bg-[#141210] text-[#F4EFEA] border border-[#241F1A] hover:border-[#8B5CF6]'
                }`}
              >
                <Check size={14} /> {isPlayed ? 'Played' : 'Log Played'}
              </button>

              <button
                onClick={handleLikeToggle}
                className={`px-4 py-2 font-bold text-xs rounded-xl transition-all flex items-center gap-1.5 cursor-pointer active:scale-95 shadow-sm ${
                  isLiked
                    ? 'bg-rose-500/20 text-rose-400 border border-rose-500/40'
                    : 'bg-[#141210] text-[#9E968B] hover:text-[#F4EFEA] border border-[#241F1A] hover:border-rose-400'
                }`}
              >
                <Heart size={14} className={isLiked ? 'fill-rose-500 text-rose-500' : ''} /> {isLiked ? 'Liked' : 'Like'}
              </button>

              <button
                onClick={handleWatchlistToggle}
                className={`px-4 py-2 font-bold text-xs rounded-xl transition-all flex items-center gap-1.5 cursor-pointer active:scale-95 shadow-sm ${
                  isWatchlist
                    ? 'bg-[#8B5CF6]/20 text-[#8B5CF6] border border-[#8B5CF6]'
                    : 'bg-[#141210] text-[#F4EFEA] border border-[#241F1A] hover:border-[#8B5CF6]'
                }`}
              >
                <Plus size={14} /> {isWatchlist ? 'In Backlog' : 'Backlog'}
              </button>

              {/* Star Rating Selector */}
              <div className="flex items-center gap-1 px-3 py-1.5 bg-[#141210] border border-[#241F1A] rounded-xl">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    onClick={() => handleRateGame(star)}
                    className="p-0.5 text-[#9E968B] hover:text-amber-400 transition-colors cursor-pointer"
                    title={`Rate ${star} star`}
                  >
                    <Star
                      size={14}
                      className={userRating && userRating >= star ? 'fill-amber-400 text-amber-400' : ''}
                    />
                  </button>
                ))}
              </div>

              {/* Collections Bookmark Popover */}
              <div className="relative">
                <button
                  onClick={() => setShowColPopover(!showColPopover)}
                  className="p-2.5 rounded-xl bg-[#141210] hover:bg-[#1E1B17] border border-[#241F1A] text-[#9E968B] hover:text-[#F4EFEA] hover:border-[#8B5CF6] transition-all cursor-pointer shadow-sm"
                  title="Add to Collection"
                >
                  <Bookmark size={15} />
                </button>

                {showColPopover && (
                  <div className="absolute left-0 bottom-full mb-2 w-56 bg-[#161311] border border-[#241F1A] rounded-xl p-3 shadow-2xl z-30">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-[#9E968B] block mb-2">Save to List</span>
                    <div className="max-h-36 overflow-y-auto space-y-1 scrollbar-hide">
                      {collections.length > 0 ? (
                        collections.map((col) => (
                          <button
                            key={col._id}
                            onClick={() => {
                              handleAddToCollection(col._id);
                              setShowColPopover(false);
                            }}
                            className="w-full text-left px-2 py-1.5 text-xs text-[#9E968B] hover:text-[#F4EFEA] hover:bg-white/5 rounded-lg transition-colors cursor-pointer"
                          >
                            {col.name}
                          </button>
                        ))
                      ) : (
                        <span className="text-[10px] text-[#9E968B] block px-2">No collections yet.</span>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* VERIFIED STOREFRONTS DOCK */}
        {hasStorefronts && (
          <div className="bg-[#141210] border border-[#241F1A] rounded-2xl p-5 sm:p-6 space-y-3.5 shadow-lg">
            <div className="flex items-center gap-2">
              <ShoppingCart className="w-4 h-4 text-[#8B5CF6]" />
              <h3 className="text-xs font-bold uppercase tracking-widest text-[#F4EFEA]">Verified Storefronts & Platforms</h3>
            </div>

            <div className="flex flex-wrap gap-2.5">
              {game.stores.steam && (
                <a
                  href={game.stores.steam}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#1C1815] hover:bg-[#26201B] border border-[#241F1A] hover:border-blue-400 text-blue-300 font-bold text-xs tracking-wider transition-all cursor-pointer"
                >
                  Steam <ExternalLink size={11} />
                </a>
              )}

              {game.stores.epic && (
                <a
                  href={game.stores.epic}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#1C1815] hover:bg-[#26201B] border border-[#241F1A] hover:border-white/40 text-[#F4EFEA] font-bold text-xs tracking-wider transition-all cursor-pointer"
                >
                  Epic Games <ExternalLink size={11} />
                </a>
              )}

              {game.stores.playstation && (
                <a
                  href={game.stores.playstation}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#1C1815] hover:bg-[#26201B] border border-[#241F1A] hover:border-indigo-400 text-indigo-300 font-bold text-xs tracking-wider transition-all cursor-pointer"
                >
                  PlayStation <ExternalLink size={11} />
                </a>
              )}

              {game.stores.xbox && (
                <a
                  href={game.stores.xbox}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#1C1815] hover:bg-[#26201B] border border-[#241F1A] hover:border-emerald-400 text-emerald-300 font-bold text-xs tracking-wider transition-all cursor-pointer"
                >
                  Xbox Store <ExternalLink size={11} />
                </a>
              )}

              {game.stores.nintendo && (
                <a
                  href={game.stores.nintendo}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#1C1815] hover:bg-[#26201B] border border-[#241F1A] hover:border-red-400 text-red-300 font-bold text-xs tracking-wider transition-all cursor-pointer"
                >
                  Nintendo eShop <ExternalLink size={11} />
                </a>
              )}

              {game.stores.gog && (
                <a
                  href={game.stores.gog}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#1C1815] hover:bg-[#26201B] border border-[#241F1A] hover:border-purple-400 text-purple-300 font-bold text-xs tracking-wider transition-all cursor-pointer"
                >
                  GOG.com <ExternalLink size={11} />
                </a>
              )}

              {game.stores.official && (
                <a
                  href={game.stores.official}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#1C1815] hover:bg-[#26201B] border border-[#241F1A] hover:border-white/40 text-[#9E968B] hover:text-[#F4EFEA] font-bold text-xs tracking-wider transition-all cursor-pointer"
                >
                  <Globe size={12} /> Official Website <ExternalLink size={11} />
                </a>
              )}
            </div>
          </div>
        )}

        {/* Narrative & Synopsis */}
        <div className="bg-[#141210] border border-[#241F1A] rounded-2xl p-6 md:p-8 space-y-3 shadow-lg">
          <h3 className="text-xs font-bold uppercase tracking-widest text-[#9E968B]">Synopsis & Overview</h3>
          <p className="text-[#D8D0C5] text-sm md:text-base leading-relaxed">
            {game.summary || game.storyline || 'No detailed overview available for this title.'}
          </p>
        </div>

        {/* Gameplay Trailers */}
        {game.videos.length > 0 && (
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-widest text-[#9E968B] flex items-center gap-2">
              <Play size={13} className="text-[#8B5CF6]" /> Official Trailers & Gameplay
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {game.videos.map((vid, idx) => (
                <div
                  key={vid.videoId}
                  onClick={() => setActiveVideoIndex(idx)}
                  className="bg-[#141210] border border-[#241F1A] hover:border-[#8B5CF6] rounded-xl p-3.5 flex items-center justify-between hover:bg-[#1E1B17] transition-all cursor-pointer group shadow-sm active:scale-98"
                >
                  <div className="space-y-0.5 min-w-0 pr-3">
                    <span className="text-[9px] font-bold text-[#8B5CF6] uppercase tracking-wider">
                      Trailer
                    </span>
                    <h5 className="text-xs font-semibold text-[#F4EFEA] group-hover:text-[#8B5CF6] transition-colors truncate">
                      {vid.name || `Official Video ${idx + 1}`}
                    </h5>
                  </div>
                  <div className="p-2 rounded-lg bg-[#8B5CF6] text-black shrink-0 shadow-sm">
                    <Play size={12} fill="currentColor" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Embedded Gameplay Video Lightbox */}
        {activeVideoIndex !== null && game.videos[activeVideoIndex] && (
          <div className="rounded-2xl overflow-hidden shadow-2xl border border-[#241F1A] animate-fadeIn">
            <VideoPlayer
              src={`https://www.youtube.com/watch?v=${game.videos[activeVideoIndex].videoId}`}
              title={game.videos[activeVideoIndex].name || `${game.name} - Official Video`}
              onClose={() => setActiveVideoIndex(null)}
              onChangeSource={() => {
                window.open(`https://www.youtube.com/watch?v=${game.videos[activeVideoIndex].videoId}`, '_blank');
              }}
            />
          </div>
        )}

        {/* Original Game Soundtrack Companion */}
        <div className="bg-[#141210] border border-[#241F1A] rounded-2xl p-5 sm:p-6 space-y-4 shadow-lg">
          <div className="flex items-center justify-between border-b border-[#241F1A] pb-3">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-[#8B5CF6]/10 text-[#8B5CF6] border border-[#8B5CF6]/20">
                <Disc size={18} />
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-[#8B5CF6]">Audio Score</span>
                <h3 className="text-base font-bold text-[#F4EFEA]">Original Game Soundtrack</h3>
              </div>
            </div>
            {soundtrack && soundtrack.collectionViewUrl && (
              <a
                href={soundtrack.collectionViewUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-1.5 rounded-xl bg-[#8B5CF6] hover:bg-[#9d74f8] text-black font-bold text-xs uppercase tracking-wider transition-colors flex items-center gap-1.5"
              >
                Apple Music <ExternalLink size={11} />
              </a>
            )}
          </div>

          {soundtrack ? (
            <div className="flex items-center gap-3.5 bg-[#0F0D0B] p-3.5 rounded-xl border border-[#241F1A]">
              {soundtrack.artworkUrl && (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img src={soundtrack.artworkUrl} alt={soundtrack.albumName} className="w-14 h-14 rounded-lg object-cover shadow-sm" />
              )}
              <div className="min-w-0">
                <h4 className="font-bold text-sm text-[#F4EFEA] truncate">{soundtrack.albumName}</h4>
                <p className="text-xs text-[#9E968B] truncate mt-0.5">{soundtrack.artistName}</p>
              </div>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#0F0D0B] p-3.5 rounded-xl border border-[#241F1A]">
              <p className="text-xs text-[#9E968B]">Search CultPop Music Hub for official scores & OST releases from {game.name}.</p>
              <Link
                href="/music"
                className="px-3.5 py-1.5 rounded-xl bg-[#1E1B17] hover:bg-[#26201B] border border-[#241F1A] text-[#F4EFEA] font-bold text-xs uppercase tracking-wider transition-colors shrink-0 text-center"
              >
                Music Hub →
              </Link>
            </div>
          )}
        </div>

        {/* Screenshots Gallery */}
        {game.screenshots.length > 0 && (
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-widest text-[#9E968B] flex items-center gap-2">
              <Film size={13} className="text-[#8B5CF6]" /> 1080p Gameplay Captures
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {game.screenshots.map((ss, idx) => (
                <div
                  key={idx}
                  onClick={() => setSelectedScreenshot(ss)}
                  className="aspect-video rounded-xl overflow-hidden bg-[#141210] border border-[#241F1A] relative group cursor-pointer hover:border-[#8B5CF6]/50 transition-all shadow-md"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={ss} alt={`Screenshot ${idx + 1}`} loading="lazy" className="w-full h-full object-cover group-hover:scale-104 transition-transform duration-500" />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Fullscreen Screenshot Modal */}
        {selectedScreenshot && typeof document !== 'undefined' && createPortal(
          <div className="fixed inset-0 z-[100] overflow-y-auto" role="dialog" aria-modal="true">
            <div className="fixed inset-0 bg-black/90 backdrop-blur-2xl transition-opacity" onClick={() => setSelectedScreenshot(null)} />
            <div className="flex min-h-full items-center justify-center p-3 sm:p-4">
              <div className="relative max-w-5xl w-full aspect-video rounded-2xl overflow-hidden border border-white/20 shadow-2xl my-auto animate-fadeIn" onClick={(e) => e.stopPropagation()}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={selectedScreenshot} alt="Fullscreen screenshot" className="w-full h-full object-contain" />
                <button
                  onClick={() => setSelectedScreenshot(null)}
                  className="absolute top-4 right-4 p-2 rounded-full bg-black/70 text-white hover:bg-white/20 transition-colors cursor-pointer"
                >
                  ✕
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

        {/* Similar Games */}
        {game.similarGames.length > 0 && (
          <div className="space-y-3 pt-6 border-t border-[#241F1A]">
            <h3 className="text-xs font-bold uppercase tracking-widest text-[#9E968B]">Similar Titles</h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
              {game.similarGames.slice(0, 6).map((sg) => (
                <Link key={sg.id} href={`/game/${sg.id}`} className="group block space-y-1.5">
                  <div className="aspect-[3/4] rounded-xl overflow-hidden bg-[#141210] border border-[#241F1A] relative group-hover:border-[#8B5CF6]/50 transition-colors">
                    {sg.coverUrl ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img src={sg.coverUrl} alt={sg.name} loading="lazy" className="w-full h-full object-cover group-hover:scale-104 transition-transform" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-[#9E968B]">
                        <Gamepad2 size={24} />
                      </div>
                    )}
                  </div>
                  <h5 className="font-bold text-xs text-[#F4EFEA] line-clamp-1 group-hover:text-[#8B5CF6] transition-colors">{sg.name}</h5>
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Franchise Cross-Media Ecosystem */}
        <FranchiseEcosystem title={game.name} currentType="game" currentId={game.id} />
      </div>
    </div>
  );
}
