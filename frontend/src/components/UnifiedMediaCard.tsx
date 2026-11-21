'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Film, Tv, Gamepad2, BookOpen, Disc3, User, Star, Plus, Check, Eye } from 'lucide-react';
import toast from 'react-hot-toast';
import { API_URL } from '@/lib/config';

import { MediaItem, MediaType } from '@/types/media';
import { trackingService } from '@/lib/services/trackingService';
import { QuickLogModal } from '@/components/QuickLogModal';

export interface UnifiedMediaItem {
  id: string | number;
  title: string;
  type: 'movie' | 'tv' | 'game' | 'book' | 'album' | 'artist' | 'music';
  posterUrl?: string | null;
  releaseYear?: string | number | null;
  rating?: number | string | null;
  subtitle?: string | null;
  isTv?: boolean;
  isLogged?: boolean;
}

export function UnifiedMediaCard({ item, size }: { item: MediaItem | UnifiedMediaItem; size?: 'sm' | 'md' | 'lg' }) {
  // Normalize MediaItem to UnifiedMediaItem properties
  const normalizedItem: UnifiedMediaItem = 'coverUrl' in item || 'creators' in item
    ? {
        id: item.id,
        title: item.title,
        type: item.type === 'music' ? 'album' : (item.type as any),
        posterUrl: item.coverUrl,
        releaseYear: item.year,
        subtitle: (item as MediaItem).creators?.[0] || String(item.year || ''),
        rating: (item as MediaItem).externalRating?.value,
        isTv: item.type === 'tv',
      }
    : (item as UnifiedMediaItem);

  const mappedType: MediaType = normalizedItem.type === 'album' || normalizedItem.type === 'artist' ? 'music' : (normalizedItem.type as MediaType);

  const [isLoggedState, setIsLoggedState] = useState(!!normalizedItem.isLogged);
  const [inWatchlist, setInWatchlist] = useState(false);
  const [showLogModal, setShowLogModal] = useState(false);
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    const syncStatus = () => {
      const status = trackingService.getItemStatus(normalizedItem.id, mappedType);
      setIsLoggedState(status.isLogged);
      setInWatchlist(status.inBacklog);
    };

    syncStatus();
    window.addEventListener('storage', syncStatus);
    window.addEventListener('cultpop_tracking_update', syncStatus);
    return () => {
      window.removeEventListener('storage', syncStatus);
      window.removeEventListener('cultpop_tracking_update', syncStatus);
    };
  }, [normalizedItem.id, mappedType]);

  // Compute image URL
  let imageUrl: string | null = null;
  if (normalizedItem.posterUrl) {
    if (normalizedItem.posterUrl.startsWith('/')) {
      imageUrl = `https://image.tmdb.org/t/p/w500${normalizedItem.posterUrl}`;
    } else {
      imageUrl = normalizedItem.posterUrl;
    }
  }

  // Navigation href
  let href = `/movie/${normalizedItem.id}`;
  if (normalizedItem.type === 'tv' || normalizedItem.isTv) href = `/tv/${normalizedItem.id}`;
  else if (normalizedItem.type === 'game') href = `/game/${normalizedItem.id}`;
  else if (normalizedItem.type === 'book') href = `/book/${normalizedItem.id}`;
  else if (normalizedItem.type === 'album' || normalizedItem.type === 'music') href = `/music/album/${normalizedItem.id}`;
  else if (normalizedItem.type === 'artist') href = `/music/artist/${normalizedItem.id}`;

  // Aspect ratio by media type: 2:3 film/book, 1:1 music, 3:4 games
  let aspectRatioClass = 'aspect-[2/3]';
  if (normalizedItem.type === 'album' || normalizedItem.type === 'music' || normalizedItem.type === 'artist') {
    aspectRatioClass = 'aspect-square';
  } else if (normalizedItem.type === 'game') {
    aspectRatioClass = 'aspect-[3/4]';
  }

  // Type Icon for fallback tile
  const CategoryIcon = {
    movie: Film,
    tv: Tv,
    game: Gamepad2,
    book: BookOpen,
    album: Disc3,
    music: Disc3,
    artist: User,
  }[normalizedItem.type] || Film;

  const displayRating = normalizedItem.rating ? (typeof normalizedItem.rating === 'number' ? normalizedItem.rating.toFixed(1) : normalizedItem.rating) : null;

  const handleOpenModal = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setShowLogModal(true);
  };

  const handleQuickWatchlist = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const added = await trackingService.toggleBacklog({
      id: normalizedItem.id,
      title: normalizedItem.title,
      type: mappedType,
      posterUrl: imageUrl,
      releaseYear: normalizedItem.releaseYear,
      subtitle: normalizedItem.subtitle,
    });
    setInWatchlist(added);
    toast.success(added ? `Saved "${normalizedItem.title}" to backlog` : `Removed "${normalizedItem.title}" from backlog`);
  };

  return (
    <>
      <div className="group relative flex flex-col w-full hover-lift">
        <Link href={href} className="block w-full focus:outline-none">
          {/* Poster Image Container */}
          <div
            className={`relative w-full rounded-[12px] border border-[#26262A] bg-[#141416] overflow-hidden ${aspectRatioClass}`}
          >
            {/* Poster Image - Artwork ONLY, NO text overlay */}
            {imageUrl && !imageError ? (
              normalizedItem.posterUrl?.startsWith('/') ? (
                <Image
                  src={imageUrl}
                  alt={normalizedItem.title}
                  fill
                  sizes="(max-width: 640px) 50vw, (max-width: 768px) 33vw, 20vw"
                  className="object-cover"
                  priority={false}
                  onError={() => setImageError(true)}
                />
              ) : (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={imageUrl}
                  alt={normalizedItem.title}
                  className="h-full w-full object-cover"
                  onError={() => setImageError(true)}
                />
              )
            ) : (
              /* Fallback tile when artwork is missing or fails to load */
              <div className="flex h-full w-full flex-col items-center justify-center p-3 text-center bg-gradient-to-br from-[#1C1814] via-[#141416] to-[#0E0C0A]">
                <CategoryIcon size={26} className="text-[#FF4B2B] opacity-80 mb-2" />
                <span className="text-xs font-semibold text-[#F2F2F0] line-clamp-2 px-1">{normalizedItem.title}</span>
                {normalizedItem.releaseYear && (
                  <span className="text-[10px] text-[#A1A1A6] font-mono mt-1 opacity-70">
                    {normalizedItem.releaseYear}
                  </span>
                )}
              </div>
            )}

            {/* Logged Status Dot */}
            {isLoggedState && (
              <div className="absolute top-2.5 right-2.5 z-10 w-2.5 h-2.5 rounded-full bg-[#FF4B2B] border-2 border-[#0B0B0C] shadow-sm" title="Logged" />
            )}

            {/* Dark scrim overlay for contrast */}
            <div className="absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-black/80 to-transparent pointer-events-none z-10" />

            {/* Quick Actions Hover Overlay */}
            <div className="absolute inset-0 bg-[#0B0B0C]/90 opacity-0 group-hover:opacity-100 transition-opacity duration-150 p-3 flex flex-col items-center justify-center gap-2 z-20">
              <button
                onClick={handleOpenModal}
                className="w-full py-1.5 px-3 bg-[#FF4B2B] text-white font-semibold text-xs rounded-[8px] hover:bg-[#FF6245] transition-colors flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
              >
                <Eye size={13} /> {isLoggedState ? 'Logged' : 'Log'}
              </button>
              <button
                onClick={handleOpenModal}
                className="w-full py-1.5 px-3 bg-[#141416] text-[#F2F2F0] border border-[#26262A] font-medium text-xs rounded-[8px] hover:border-[#FF4B2B] transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Star size={13} className="text-[#FFB800]" fill="#FFB800" /> Rate
              </button>
              <button
                onClick={handleQuickWatchlist}
                className={`w-full py-1.5 px-3 border font-medium text-xs rounded-[8px] transition-colors flex items-center justify-center gap-1.5 cursor-pointer ${
                  inWatchlist
                    ? 'bg-[#FF4B2B]/20 text-[#FF4B2B] border-[#FF4B2B]'
                    : 'bg-[#141416] text-[#A1A1A6] hover:text-[#F2F2F0] border-[#26262A]'
                }`}
              >
                <Plus size={13} /> {inWatchlist ? 'In Backlog' : 'Backlog'}
              </button>
            </div>
          </div>

          {/* Title & Subtitle Below Poster Container */}
          <div className="mt-2 flex flex-col">
            <h3 className="text-xs sm:text-sm font-semibold text-[#F2F2F0] line-clamp-1 group-hover:text-[#FF4B2B] transition-colors">
              {normalizedItem.title}
            </h3>
            <div className="flex items-center justify-between text-xs text-[#A1A1A6] mt-0.5">
              <span>{normalizedItem.subtitle || normalizedItem.releaseYear || ''}</span>
              {displayRating && (
                <span className="flex items-center gap-1 text-[11px]">
                  <Star size={11} className="text-[#FFB800]" fill="#FFB800" /> {displayRating}
                </span>
              )}
            </div>
          </div>
        </Link>
      </div>

      <QuickLogModal
        isOpen={showLogModal}
        onClose={() => setShowLogModal(false)}
        item={{
          id: normalizedItem.id,
          title: normalizedItem.title,
          type: mappedType,
          posterUrl: imageUrl,
          releaseYear: normalizedItem.releaseYear,
          subtitle: normalizedItem.subtitle,
        }}
      />
    </>
  );
}

export function SkeletonUnifiedMediaCard({ isSquare = false }: { isSquare?: boolean }) {
  return (
    <div className="flex flex-col w-full animate-pulse">
      <div
        className={`w-full rounded-[12px] border border-[#26262A] bg-[#141416] ${
          isSquare ? 'aspect-square' : 'aspect-[2/3]'
        }`}
      />
      <div className="h-3 w-3/4 bg-[#141416] rounded mt-2" />
      <div className="h-2.5 w-1/2 bg-[#141416] rounded mt-1" />
    </div>
  );
}
