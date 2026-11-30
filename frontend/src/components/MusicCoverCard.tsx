'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Play, Pause, Disc3, Video, Sparkles, TrendingUp, TrendingDown, Minus } from 'lucide-react';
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
  size = 'md',
}: MusicCoverCardProps) {
  const [imageError, setImageError] = useState(false);

  const albumId = item.sourceIds.itunes || item.sourceIds.spotify || item.id;
  const href = `/music/album/${albumId}`;

  // Get high-res cover
  const coverUrl = item.artwork
    ? item.artwork.replace('100x100bb', '600x600bb').replace('200x200bb', '600x600bb')
    : null;

  const currentRank = rank !== undefined ? rank : item.rank;
  const movement = item.rankMovement;
  const change = item.rankChange;

  return (
    <div className="group relative flex flex-col w-full select-none">
      {/* Vinyl record container */}
      <div className="relative aspect-square w-full rounded-[12px] overflow-hidden bg-[var(--surface)] border border-[var(--border-subtle)] group-hover:border-[var(--accent)] transition-[border-color] duration-150 shadow-[var(--shadow-card)]">
        
        {/* Cover Art */}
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
            <Disc3 size={28} strokeWidth={1.5} className="text-[var(--text-muted)]" />
            <span className="text-xs font-medium text-[var(--text-primary)] mt-2 line-clamp-2 text-center">
              {item.title}
            </span>
          </div>
        )}

        {/* Ambient Dark Gradient on Hover */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-150" />

        {/* Rank Badge with Movement */}
        {currentRank !== undefined && (
          <div className="absolute top-2 left-2 z-20 flex items-center gap-1">
            <div
              className={`h-6 min-w-6 px-1.5 rounded-[6px] flex items-center justify-center text-[11px] font-medium tabular-nums border ${
                currentRank <= 3
                  ? 'bg-[var(--accent)] text-[var(--accent-foreground)] border-[var(--accent)]'
                  : 'bg-black/75 text-white border-white/15'
              }`}
            >
              {currentRank}
            </div>

            {movement === 'up' && (
              <span className="flex items-center text-[10px] font-medium tabular-nums text-[var(--success)] bg-black/75 border border-white/15 rounded-[6px] px-1 py-0.5">
                ▲{change || ''}
              </span>
            )}
            {movement === 'down' && (
              <span className="flex items-center text-[10px] font-medium tabular-nums text-[var(--error)] bg-black/75 border border-white/15 rounded-[6px] px-1 py-0.5">
                ▼{change || ''}
              </span>
            )}
            {movement === 'new' && (
              <span className="text-[10px] font-medium text-[var(--rating)] bg-black/75 border border-white/15 rounded-[6px] px-1.5 py-0.5">
                New
              </span>
            )}
          </div>
        )}

        {/* Playing indicator */}
        {isPlaying && (
          <div className="absolute inset-0 z-10 flex items-center justify-center pointer-events-none bg-black/35">
            <span className="px-2.5 py-1 rounded-[6px] bg-[var(--accent)] text-[var(--accent-foreground)] text-[11px] font-medium">
              Playing
            </span>
          </div>
        )}

        {/* Video Trigger button if YouTube source */}
        {item.sourceIds?.youtube && onVideoPlay && (
          <button
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onVideoPlay(`https://www.youtube.com/watch?v=${item.sourceIds.youtube}`, item.title);
            }}
            className="absolute bottom-2.5 left-2.5 z-30 w-8 h-8 rounded-full bg-black/80 hover:bg-[var(--accent)] text-white hover:text-[var(--accent-foreground)] flex items-center justify-center transition-colors opacity-0 group-hover:opacity-100 cursor-pointer"
            title="Watch official YouTube video"
            aria-label="Watch official YouTube video"
          >
            <Video size={13} strokeWidth={1.5} />
          </button>
        )}

        {/* Floating Audio Preview Trigger */}
        {(item.previewUrl || item.sourceIds?.itunes) && onPlayToggle && (
          <button
            onClick={(e) => onPlayToggle(item, e)}
            className={`absolute bottom-2.5 right-2.5 z-30 w-9 h-9 rounded-full flex items-center justify-center transition-colors duration-150 cursor-pointer ${
              isPlaying
                ? 'bg-[var(--accent)] text-[var(--accent-foreground)] opacity-100'
                : 'bg-black/80 hover:bg-[var(--accent)] text-white hover:text-[var(--accent-foreground)] border border-white/20 opacity-90 group-hover:opacity-100'
            }`}
            title={isPlaying ? 'Pause 30s audio' : 'Play 30s audio preview'}
            aria-label={isPlaying ? 'Pause preview' : 'Play preview'}
          >
            {isPlaying ? (
              <Pause size={14} strokeWidth={1.5} fill="currentColor" />
            ) : (
              <Play size={14} strokeWidth={1.5} fill="currentColor" className="ml-0.5" />
            )}
          </button>
        )}

        {/* Bottom dark scrim for WCAG AA text and badge contrast */}
        <div className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/80 via-black/30 to-transparent pointer-events-none z-10" />

        {/* Views / Stream badge if available */}
        {item.formattedViews && (
          <span className="absolute bottom-2 left-2 z-20 group-hover:opacity-0 transition-opacity text-[10px] font-medium tabular-nums text-white bg-black/75 px-1.5 py-0.5 rounded-[4px] border border-white/15">
            {item.formattedViews}
          </span>
        )}

        {/* Type / Genre Pill on top-right */}
        {item.genre && (
          <span className="absolute top-2 right-2 z-20 text-[10px] font-medium text-white bg-black/75 px-2 py-0.5 rounded-[6px] border border-white/15">
            {item.genre.split('/')[0].trim()}
          </span>
        )}
      </div>

      {/* Metadata Below Cover */}
      <Link href={href} className="mt-2 focus:outline-none">
        <h4
          className="text-xs font-medium text-[var(--text-primary)] group-hover:text-[var(--accent)] truncate transition-colors leading-tight"
          title={item.title}
        >
          {item.title}
        </h4>
        <p
          className="text-xs text-[var(--text-secondary)] truncate mt-0.5"
          title={item.artist}
        >
          {item.artist}
        </p>
        <div className="flex items-center gap-1.5 mt-0.5 text-[11px] text-[var(--text-muted)] tabular-nums">
          {item.releaseDate && (
            <span>{new Date(item.releaseDate).getFullYear() || item.releaseDate.split('-')[0]}</span>
          )}
          {item.duration && (
            <>
              <span>·</span>
              <span>{item.duration}</span>
            </>
          )}
          {item.isSoundtrack && (
            <>
              <span>·</span>
              <span className="text-[var(--accent)] font-medium">Soundtrack</span>
            </>
          )}
        </div>
      </Link>
    </div>
  );
}
