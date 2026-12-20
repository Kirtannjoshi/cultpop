'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Film, Tv, Gamepad2, BookOpen, Disc3, User, Star, Plus, Eye } from 'lucide-react';
import toast from 'react-hot-toast';

import { MediaItem, MediaType } from '@/types/media';
import { trackingService } from '@/lib/services/trackingService';
import { QuickLogModal } from '@/components/QuickLogModal';
import { getSafePosterUrl, markImageUrlFailed } from '@/lib/utils/movieImage';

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

export function UnifiedMediaCard({ item }: { item: MediaItem | UnifiedMediaItem; size?: 'sm' | 'md' | 'lg' }) {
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

  // Compute safe image URL
  const imageUrl = getSafePosterUrl(normalizedItem.posterUrl);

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

  const displayRating = normalizedItem.rating
    ? typeof normalizedItem.rating === 'number'
      ? normalizedItem.rating.toFixed(1)
      : normalizedItem.rating
    : null;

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
      <div className="group relative flex flex-col w-full">
        <Link href={href} className="block w-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded-[12px]">
          {/* Poster Image Container */}
          <div
            className={`relative w-full rounded-[12px] border border-[var(--border-subtle)] group-hover:border-[var(--border)] bg-[var(--surface)] overflow-hidden transition-[border-color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] ${aspectRatioClass}`}
          >
            {/* Poster Image */}
            {imageUrl && !imageError ? (
              normalizedItem.posterUrl?.startsWith('/') ? (
                <Image
                  src={imageUrl}
                  alt={normalizedItem.title}
                  fill
                  sizes="(max-width: 640px) 50vw, (max-width: 768px) 33vw, 20vw"
                  className="object-cover"
                  priority={false}
                  onError={() => {
                    markImageUrlFailed(imageUrl);
                    setImageError(true);
                  }}
                />
              ) : (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={imageUrl}
                  alt={normalizedItem.title}
                  className="h-full w-full object-cover"
                  onError={() => {
                    markImageUrlFailed(imageUrl);
                    setImageError(true);
                  }}
                />
              )
            ) : (
              /* Fallback tile when artwork is missing or fails to load */
              <div className="flex h-full w-full flex-col items-center justify-center p-4 text-center bg-[var(--surface-elevated)]">
                <CategoryIcon size={20} strokeWidth={1.5} className="text-[var(--text-muted)] mb-2" />
                <span className="text-xs font-medium text-[var(--text-primary)] line-clamp-2">{normalizedItem.title}</span>
                {normalizedItem.releaseYear && (
                  <span className="text-xs text-[var(--text-muted)] tabular-nums mt-1">
                    {normalizedItem.releaseYear}
                  </span>
                )}
              </div>
            )}

            {/* Signature detail: 6px ember-red Logged Status Dot */}
            {isLoggedState && (
              <div
                className="absolute top-2.5 right-2.5 z-10 w-2 h-2 rounded-full bg-[var(--accent)] ring-2 ring-[var(--surface)]"
                title="Logged"
              />
            )}

            {/* Quick Actions Hover Overlay */}
            <div className="absolute inset-0 bg-black/75 opacity-0 group-hover:opacity-100 transition-opacity duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] p-3 flex flex-col items-center justify-end gap-2 z-20">
              <button
                type="button"
                onClick={handleOpenModal}
                className="w-full h-8 px-3 bg-[var(--accent)] hover:bg-[var(--primary-hover)] text-white font-medium text-xs rounded-[8px] transition-colors duration-150 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Eye size={14} strokeWidth={1.5} />
                <span>{isLoggedState ? 'Logged' : 'Log'}</span>
              </button>
              <button
                type="button"
                onClick={handleOpenModal}
                className="w-full h-8 px-3 bg-[var(--surface)] text-[var(--text-primary)] border border-[var(--border)] font-medium text-xs rounded-[8px] hover:bg-[var(--surface-elevated)] transition-colors duration-150 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Star size={14} strokeWidth={1.5} className="text-[var(--rating)]" fill="currentColor" />
                <span>Rate</span>
              </button>
              <button
                type="button"
                onClick={handleQuickWatchlist}
                className={`w-full h-8 px-3 border font-medium text-xs rounded-[8px] transition-colors duration-150 flex items-center justify-center gap-1.5 cursor-pointer ${
                  inWatchlist
                    ? 'bg-[var(--accent)]/15 text-[var(--accent)] border-[var(--accent)]/40'
                    : 'bg-[var(--surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border-[var(--border)]'
                }`}
              >
                <Plus size={14} strokeWidth={1.5} />
                <span>{inWatchlist ? 'In backlog' : 'Backlog'}</span>
              </button>
            </div>
          </div>

          {/* Title & Subtitle Below Poster Container */}
          <div className="mt-2 flex flex-col">
            <h3 className="text-sm font-medium text-[var(--text-primary)] line-clamp-1 group-hover:text-[var(--accent)] transition-colors duration-150">
              {normalizedItem.title}
            </h3>
            <div className="flex items-center justify-between text-xs text-[var(--text-muted)] mt-0.5 gap-2">
              <span className="truncate">{normalizedItem.subtitle || normalizedItem.releaseYear || ''}</span>
              {displayRating && (
                <span className="flex items-center gap-1 text-xs tabular-nums text-[var(--text-secondary)] shrink-0">
                  <Star size={12} strokeWidth={1.5} className="text-[var(--rating)]" fill="currentColor" />
                  <span>{displayRating}</span>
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
    <div className="flex flex-col w-full">
      <div
        className={`w-full rounded-[12px] border border-[var(--border-subtle)] bg-[var(--surface)] ${
          isSquare ? 'aspect-square' : 'aspect-[2/3]'
        }`}
      />
      <div className="h-3.5 w-3/4 bg-[var(--surface)] rounded-[4px] mt-2" />
      <div className="h-3 w-1/2 bg-[var(--surface)] rounded-[4px] mt-1.5" />
    </div>
  );
}
