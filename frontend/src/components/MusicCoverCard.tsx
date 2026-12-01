'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Play, Pause, Disc3, Video } from 'lucide-react';
import { CultPopMusicItem } from '@/lib/services/musicReleaseService';

interface MusicCoverCardProps {
  item: CultPopMusicItem;
  rank?: number;
  isPlaying?: boolean;
  onPlayToggle?: (item: CultPopMusicItem, e: React.MouseEvent) => void;
  onVideoPlay?: (videoUrl: string, title: string) => void;
  size?: 'sm' | 'md' | 'lg';
}

export function MusicCoverCard({
  item,
  rank,
  isPlaying = false,
  onPlayToggle,
  onVideoPlay,
}: MusicCoverCardProps) {
  const [imageError, setImageError] = useState(false);

  const albumId = item.sourceIds.itunes || item.sourceIds.spotify || item.id;
  const href = `/music/album/${albumId}`;

  const coverUrl = item.artwork
    ? item.artwork.replace('100x100bb', '600x600bb').replace('200x200bb', '600x600bb')
    : null;

  const year = item.releaseDate
    ? new Date(item.releaseDate).getFullYear() || item.releaseDate.split('-')[0]
    : null;
  const primaryGenre = item.genre ? item.genre.split('/')[0].trim() : null;

  return (
    <div className="group relative flex flex-col w-full select-none">
      {/* Clean 1:1 Album Artwork */}
      <div className="relative aspect-square w-full rounded-[10px] overflow-hidden bg-[var(--surface)] border border-[var(--border-subtle)] group-hover:border-[var(--accent)]/60 transition-[border-color] duration-150">
        <Link href={href} className="block w-full h-full">
          {coverUrl && !imageError ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={coverUrl}
              alt={item.title}
              onError={() => setImageError(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-4 bg-[var(--surface-elevated)] text-[var(--text-muted)]">
              <Disc3 size={24} strokeWidth={1.5} />
              <span className="text-xs font-medium text-[var(--text-primary)] mt-2 line-clamp-2 text-center">
                {item.title}
              </span>
            </div>
          )}
        </Link>

        {/* Minimal Rank Pill (only when rank prop is passed) */}
        {rank !== undefined && (
          <div
            className={`pointer-events-none absolute top-2 left-2 h-6 min-w-6 px-1.5 rounded-[6px] flex items-center justify-center text-[11px] font-medium tabular-nums ${
              rank <= 3
                ? 'bg-[var(--accent)] text-[var(--accent-foreground)]'
                : 'bg-black/75 text-white border border-white/15'
            }`}
          >
            {rank}
          </div>
        )}

        {/* Video Trigger (only if YouTube source & handler provided) */}
        {item.sourceIds?.youtube && onVideoPlay && (
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onVideoPlay(`https://www.youtube.com/watch?v=${item.sourceIds.youtube}`, item.title);
            }}
            className="absolute bottom-2.5 left-2.5 z-20 w-8 h-8 rounded-full bg-black/75 hover:bg-[var(--accent)] text-white flex items-center justify-center transition-opacity opacity-0 group-hover:opacity-100 cursor-pointer"
            title="Watch video"
            aria-label="Watch video"
          >
            <Video size={14} strokeWidth={1.5} />
          </button>
        )}

        {/* Audio Preview Trigger */}
        {(item.previewUrl || item.sourceIds?.itunes) && onPlayToggle && (
          <button
            type="button"
            onClick={(e) => onPlayToggle(item, e)}
            className={`absolute bottom-2.5 right-2.5 z-20 w-9 h-9 rounded-full flex items-center justify-center transition-[opacity,background-color] duration-150 cursor-pointer ${
              isPlaying
                ? 'bg-[var(--accent)] text-[var(--accent-foreground)] opacity-100'
                : 'bg-black/75 hover:bg-[var(--accent)] text-white border border-white/15 opacity-90 md:opacity-0 md:group-hover:opacity-100'
            }`}
            title={isPlaying ? 'Pause preview' : 'Play preview'}
            aria-label={isPlaying ? 'Pause preview' : 'Play preview'}
          >
            {isPlaying ? (
              <Pause size={14} strokeWidth={1.5} fill="currentColor" />
            ) : (
              <Play size={14} strokeWidth={1.5} fill="currentColor" className="ml-0.5" />
            )}
          </button>
        )}
      </div>

      {/* Metadata Below Cover */}
      <Link href={href} className="mt-2 focus:outline-none">
        <h4
          className="text-xs font-medium text-[var(--text-primary)] group-hover:text-[var(--accent)] truncate transition-colors leading-snug"
          title={item.title}
        >
          {item.title}
        </h4>
        <p className="text-xs text-[var(--text-secondary)] truncate mt-0.5" title={item.artist}>
          {item.artist}
        </p>
        {(year || primaryGenre || item.isSoundtrack) && (
          <div className="flex items-center gap-1.5 mt-0.5 text-[11px] text-[var(--text-muted)] tabular-nums truncate">
            {year && <span>{year}</span>}
            {year && (primaryGenre || item.isSoundtrack) && <span>·</span>}
            {item.isSoundtrack ? (
              <span className="text-[var(--accent)] font-medium">Soundtrack</span>
            ) : primaryGenre ? (
              <span className="truncate">{primaryGenre}</span>
            ) : null}
          </div>
        )}
      </Link>
    </div>
  );
}
