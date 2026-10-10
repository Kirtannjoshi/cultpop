'use client';

import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Film, Tv, Gamepad2, BookOpen, Disc3, User, Star, Plus, Check, Eye } from 'lucide-react';
import toast from 'react-hot-toast';
import { API_URL } from '@/lib/config';

import { MediaItem } from '@/types/media';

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

  const [isLoggedState, setIsLoggedState] = useState(!!normalizedItem.isLogged);
  const [inWatchlist, setInWatchlist] = useState(false);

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

  const displayRating = item.rating ? (typeof item.rating === 'number' ? item.rating.toFixed(1) : item.rating) : null;

  const handleQuickLog = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const token = localStorage.getItem('cultpop_token');
    if (!token) {
      window.dispatchEvent(new CustomEvent('open-login-modal'));
      return;
    }

    try {
      if (item.type === 'movie' || item.type === 'tv') {
        const res = await fetch(`${API_URL}/api/diary`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({
            movieId: Number(item.id),
            title: item.title,
            poster_path: item.posterUrl,
            release_date: String(item.releaseYear || '')
          })
        });
        if (res.ok) {
          setIsLoggedState(true);
          toast.success(`Logged "${item.title}"`);
          window.dispatchEvent(new Event('storage'));
        }
      } else {
        // Localstorage fallback for non-movie media types
        const key = item.type === 'album' ? 'watched_albums' : item.type === 'book' ? 'watched_books' : 'watched_games';
        const list = JSON.parse(localStorage.getItem(key) || '[]');
        if (!list.includes(String(item.id))) {
          list.push(String(item.id));
          localStorage.setItem(key, JSON.stringify(list));
        }
        setIsLoggedState(true);
        toast.success(`Logged "${item.title}"`);
        window.dispatchEvent(new Event('storage'));
      }
    } catch (err) {
      toast.error('Failed to log');
    }
  };

  const handleQuickWatchlist = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const token = localStorage.getItem('cultpop_token');
    if (!token) {
      window.dispatchEvent(new CustomEvent('open-login-modal'));
      return;
    }

    try {
      if (item.type === 'movie' || item.type === 'tv') {
        const res = await fetch(`${API_URL}/api/watchlist`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({
            movieId: Number(item.id),
            title: item.title,
            poster_path: item.posterUrl,
            release_date: String(item.releaseYear || ''),
            listType: 'watchlist'
          })
        });
        if (res.ok) {
          setInWatchlist(true);
          toast.success(`Added "${item.title}" to watchlist`);
          window.dispatchEvent(new Event('storage'));
        }
      } else {
        const key = item.type === 'album' ? 'liked_albums' : item.type === 'book' ? 'watchlist_books' : 'watchlist_games';
        const list = JSON.parse(localStorage.getItem(key) || '[]');
        if (!list.includes(String(item.id))) {
          list.push(String(item.id));
          localStorage.setItem(key, JSON.stringify(list));
        }
        setInWatchlist(true);
        toast.success(`Saved "${item.title}"`);
        window.dispatchEvent(new Event('storage'));
      }
    } catch (err) {
      toast.error('Failed to save');
    }
  };

  return (
    <div className="group relative flex flex-col w-full hover-lift">
      <Link href={href} className="block w-full focus:outline-none">
        {/* Poster Image Container */}
        <div
          className={`relative w-full rounded-[12px] border border-[#26262A] bg-[#141416] overflow-hidden ${aspectRatioClass}`}
        >
          {/* Poster Image - Artwork ONLY, NO text overlay */}
          {imageUrl ? (
            item.posterUrl?.startsWith('/') ? (
              <Image
                src={imageUrl}
                alt={item.title}
                fill
                sizes="(max-width: 640px) 50vw, (max-width: 768px) 33vw, 20vw"
                className="object-cover"
                priority={false}
              />
            ) : (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={imageUrl}
                alt={item.title}
                className="h-full w-full object-cover"
              />
            )
          ) : (
            /* Fallback tile when artwork is missing */
            <div className="flex h-full w-full flex-col items-center justify-center p-3 text-center bg-[#141416]">
              <CategoryIcon size={28} className="text-[#A1A1A6] mb-2" />
              <span className="text-xs font-medium text-[#F2F2F0] line-clamp-2">{item.title}</span>
            </div>
          )}

          {/* Logged Status Dot */}
          {isLoggedState && (
            <div className="absolute top-2.5 right-2.5 z-10 w-2.5 h-2.5 rounded-full bg-[#D4F000] border-2 border-[#0B0B0C] shadow-sm" title="Logged" />
          )}

          {/* Quick Actions Hover Overlay */}
          <div className="absolute inset-0 bg-[#0B0B0C]/85 backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-opacity duration-150 p-3 flex flex-col items-center justify-center gap-2 z-20">
            <button
              onClick={handleQuickLog}
              className="w-full py-1.5 px-3 bg-[#D4F000] text-[#0B0B0C] font-semibold text-xs rounded-[8px] hover:bg-[#c2dc00] transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Eye size={13} /> {isLoggedState ? 'Logged' : 'Log'}
            </button>
            <button
              onClick={handleQuickLog}
              className="w-full py-1.5 px-3 bg-[#141416] text-[#F2F2F0] border border-[#26262A] font-medium text-xs rounded-[8px] hover:border-[#D4F000] transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Star size={13} className="text-[#D4F000]" fill="#D4F000" /> Rate
            </button>
            <button
              onClick={handleQuickWatchlist}
              className="w-full py-1.5 px-3 bg-[#141416] text-[#A1A1A6] hover:text-[#F2F2F0] border border-[#26262A] font-medium text-xs rounded-[8px] transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus size={13} /> {inWatchlist ? 'Saved' : 'Watchlist'}
            </button>
          </div>
        </div>

        {/* Title & Subtitle Below Poster Container */}
        <div className="mt-2 flex flex-col">
          <h3 className="text-xs sm:text-sm font-semibold text-[#F2F2F0] line-clamp-1 group-hover:text-[#D4F000] transition-colors">
            {item.title}
          </h3>
          <div className="flex items-center justify-between text-xs text-[#A1A1A6] mt-0.5">
            <span>{item.subtitle || item.releaseYear || ''}</span>
            {displayRating && (
              <span className="flex items-center gap-1 text-[11px]">
                <Star size={11} className="text-[#D4F000]" fill="#D4F000" /> {displayRating}
              </span>
            )}
          </div>
        </div>
      </Link>
    </div>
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
