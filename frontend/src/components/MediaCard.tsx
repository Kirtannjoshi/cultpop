'use client';

import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Film, Tv, Gamepad2, BookOpen, Disc3, User } from 'lucide-react';
import type { MediaItem } from '@/types/media';
import { DARK_BLUR_DATA_URL, getSafePosterUrl, markImageUrlFailed, type ImageSize } from '@/lib/utils/movieImage';
import { UnifiedMediaCard, SkeletonUnifiedMediaCard } from './UnifiedMediaCard';

export type MediaCardVariant = 'poster' | 'square' | 'game';
export type MediaCardKind = 'movie' | 'tv' | 'book' | 'music' | 'album' | 'artist' | 'game' | 'comic';

interface MediaTypeConfig {
  variant: MediaCardVariant;
  aspectClass: string;
  sizes: string;
  imageSize: ImageSize;
  hrefPrefix: string;
  Icon: typeof Film;
}

/**
 * Single source of truth for media card layout and routing.
 * To add a new media type later, add one entry here.
 */
export const MEDIA_CARD_CONFIG: Record<MediaCardKind, MediaTypeConfig> = {
  movie: {
    variant: 'poster',
    aspectClass: 'aspect-[2/3]',
    sizes: '(max-width: 640px) 45vw, (max-width: 1024px) 22vw, 16vw',
    imageSize: 'md',
    hrefPrefix: '/movie/',
    Icon: Film,
  },
  tv: {
    variant: 'poster',
    aspectClass: 'aspect-[2/3]',
    sizes: '(max-width: 640px) 45vw, (max-width: 1024px) 22vw, 16vw',
    imageSize: 'md',
    hrefPrefix: '/tv/',
    Icon: Tv,
  },
  book: {
    variant: 'poster',
    aspectClass: 'aspect-[2/3]',
    sizes: '(max-width: 640px) 45vw, (max-width: 1024px) 22vw, 16vw',
    imageSize: 'md',
    hrefPrefix: '/book/',
    Icon: BookOpen,
  },
  comic: {
    variant: 'poster',
    aspectClass: 'aspect-[2/3]',
    sizes: '(max-width: 640px) 45vw, (max-width: 1024px) 22vw, 16vw',
    imageSize: 'md',
    hrefPrefix: '/comics/',
    Icon: BookOpen,
  },
  music: {
    variant: 'square',
    aspectClass: 'aspect-square',
    sizes: '(max-width: 640px) 45vw, (max-width: 1024px) 22vw, 16vw',
    imageSize: 'md',
    hrefPrefix: '/music/album/',
    Icon: Disc3,
  },
  album: {
    variant: 'square',
    aspectClass: 'aspect-square',
    sizes: '(max-width: 640px) 45vw, (max-width: 1024px) 22vw, 16vw',
    imageSize: 'md',
    hrefPrefix: '/music/album/',
    Icon: Disc3,
  },
  artist: {
    variant: 'square',
    aspectClass: 'aspect-square',
    sizes: '(max-width: 640px) 40vw, (max-width: 1024px) 20vw, 14vw',
    imageSize: 'md',
    hrefPrefix: '/music/artist/',
    Icon: User,
  },
  game: {
    variant: 'game',
    aspectClass: 'aspect-[3/4]',
    sizes: '(max-width: 640px) 45vw, (max-width: 1024px) 22vw, 16vw',
    imageSize: 'md',
    hrefPrefix: '/game/',
    Icon: Gamepad2,
  },
};

export interface MediaCardProps {
  /** Legacy wrapper props (kept compatible with MovieCard and existing shelves) */
  item?: MediaItem;
  movie?: Record<string, unknown>;
  size?: 'sm' | 'md' | 'lg';

  /** Unified card props */
  id?: string | number;
  title?: string;
  mediaType?: MediaCardKind;
  variant?: MediaCardVariant;
  imageUrl?: string | null;
  subtitle?: string | null;
  year?: string | number | null;
  rating?: number | string | null;
  href?: string;
  priority?: boolean;
  isLogged?: boolean;
  badge?: string | null;
  overlay?: React.ReactNode;
  className?: string;
}

const VARIANT_ASPECT: Record<MediaCardVariant, string> = {
  poster: 'aspect-[2/3]',
  square: 'aspect-square',
  game: 'aspect-[3/4]',
};

export function MediaCard(props: MediaCardProps) {
  const [failed, setFailed] = useState(false);

  // Backwards-compatible path for existing `{ item }` / `{ movie }` callers
  if (props.item || props.movie) {
    const movie = props.movie as Record<string, any> | undefined;
    const rawPoster = movie?.poster_path
      ? getSafePosterUrl(String(movie.poster_path), 'md')
      : movie?.coverUrl || movie?.artworkUrl;
    const mediaItem: MediaItem = props.item || {
      id: String(movie?.id || ''),
      type: movie?.isTv || movie?.media_type === 'tv' ? 'tv' : movie?.type || 'movie',
      title: movie?.title || movie?.name || 'Untitled',
      year: movie?.release_date
        ? String(movie.release_date).split('-')[0]
        : movie?.year || movie?.firstPublishYear,
      coverUrl: rawPoster || undefined,
      creators: movie?.creators || (movie?.author ? [movie.author] : []),
      externalRating:
        movie?.vote_average || movie?.rating
          ? { source: 'External', value: movie.vote_average || movie.rating }
          : undefined,
    };

    return <UnifiedMediaCard item={mediaItem} size={props.size} />;
  }

  const {
    id = '',
    title = 'Untitled',
    mediaType = 'movie',
    variant,
    imageUrl,
    subtitle,
    year,
    rating,
    href,
    priority = false,
    isLogged = false,
    badge,
    overlay,
    className = '',
  } = props;

  const config = MEDIA_CARD_CONFIG[mediaType] || MEDIA_CARD_CONFIG.movie;
  const aspectClass = variant ? VARIANT_ASPECT[variant] : config.aspectClass;
  const resolvedUrl = getSafePosterUrl(imageUrl, config.imageSize);
  const resolvedHref = href || `${config.hrefPrefix}${id}`;
  const Icon = config.Icon;

  const displayRating =
    typeof rating === 'number'
      ? rating.toFixed(1)
      : typeof rating === 'string' && rating.trim()
        ? rating
        : null;

  return (
    <div className={`group relative flex flex-col w-full ${className}`}>
      <Link
        href={resolvedHref}
        className="block w-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded-[12px]"
      >
        <div
          className={`relative w-full overflow-hidden rounded-[12px] border border-[var(--border-subtle)] group-hover:border-[var(--border)] bg-[var(--surface)] transition-[border-color] duration-150 ${aspectClass}`}
        >
          {resolvedUrl && !failed ? (
            <Image
              src={resolvedUrl}
              alt={title}
              fill
              priority={priority}
              placeholder="blur"
              blurDataURL={DARK_BLUR_DATA_URL}
              sizes={config.sizes}
              className="object-cover"
              onError={() => {
                markImageUrlFailed(resolvedUrl);
                setFailed(true);
              }}
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center p-4 text-center bg-[var(--surface-elevated)]">
              <Icon size={20} strokeWidth={1.5} className="text-[var(--text-muted)] mb-2" />
              <span className="text-xs font-medium text-[var(--text-primary)] line-clamp-2">{title}</span>
              {year && (
                <span className="text-[11px] text-[var(--text-muted)] tabular-nums mt-1">{year}</span>
              )}
            </div>
          )}

          {badge && (
            <div className="absolute top-2 left-2 z-10 px-2 py-0.5 rounded-[5px] bg-black/75 text-[#efe9de] border border-white/10 text-[11px] font-medium tabular-nums">
              {badge}
            </div>
          )}

          {isLogged && (
            <div
              className="absolute top-2.5 right-2.5 z-10 w-2 h-2 rounded-full bg-[var(--accent)] ring-2 ring-[var(--surface)]"
              title="Logged"
            />
          )}

          {overlay}
        </div>

        <div className="mt-2 min-w-0">
          <p className="text-xs sm:text-[13px] font-medium text-[var(--text-primary)] truncate group-hover:text-[var(--accent)] transition-colors">
            {title}
          </p>
          <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-muted)] truncate mt-0.5">
            {subtitle && <span className="truncate">{subtitle}</span>}
            {subtitle && year && <span aria-hidden="true">·</span>}
            {year && <span className="tabular-nums shrink-0">{year}</span>}
            {displayRating && (
              <>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums text-[var(--rating)] shrink-0">★ {displayRating}</span>
              </>
            )}
          </div>
        </div>
      </Link>
    </div>
  );
}

export function MediaCardSkeleton({
  variant = 'poster',
  className = '',
}: {
  variant?: MediaCardVariant;
  className?: string;
}) {
  return (
    <div className={`flex flex-col w-full ${className}`} aria-hidden="true">
      <div
        className={`w-full rounded-[12px] bg-[var(--surface-elevated)] border border-[var(--border-subtle)] animate-pulse ${VARIANT_ASPECT[variant]}`}
      />
      <div className="mt-2 space-y-1.5">
        <div className="h-3.5 w-3/4 rounded bg-[var(--surface-elevated)] animate-pulse" />
        <div className="h-2.5 w-1/2 rounded bg-[var(--surface)] animate-pulse" />
      </div>
    </div>
  );
}

export function SkeletonMediaCard() {
  return <SkeletonUnifiedMediaCard />;
}
