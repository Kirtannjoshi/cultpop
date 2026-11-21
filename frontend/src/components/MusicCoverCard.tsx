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
      <div className="relative aspect-square w-full rounded-2xl overflow-hidden bg-[#181512] border border-[#3A332B]/80 group-hover:border-[#1ED760]/60 transition-all duration-300 shadow-md group-hover:shadow-[#1ED760]/15">
        
        {/* Cover Art */}
        {coverUrl && !imageError ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={coverUrl}
            alt={item.title}
            onError={() => setImageError(true)}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-4 bg-gradient-to-br from-[#181512] to-[#26201B] text-[#8C857A]">
            <Disc3 size={32} className="animate-spin-slow opacity-40 text-[#1ED760]" />
            <span className="text-[10px] font-bold text-[#F2EDE4] mt-2 line-clamp-2 text-center">
              {item.title}
            </span>
          </div>
        )}

        {/* Ambient Dark Gradient on Hover */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0B0A09]/90 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-200" />

        {/* Rank Badge with Movement */}
        {currentRank !== undefined && (
          <div className="absolute top-2.5 left-2.5 z-20 flex items-center gap-1">
            <div
              className={`w-6 h-6 rounded-lg flex items-center justify-center text-[10px] font-black shadow-lg backdrop-blur-md border ${
                currentRank === 1
                  ? 'bg-amber-400 text-black border-amber-300 shadow-amber-400/40'
                  : currentRank === 2
                  ? 'bg-zinc-200 text-black border-white shadow-white/30'
                  : currentRank === 3
                  ? 'bg-amber-700 text-white border-amber-600 shadow-amber-700/30'
                  : 'bg-black/80 text-zinc-300 border-white/10'
              }`}
            >
              {currentRank}
            </div>

            {/* Movement Pill */}
            {movement === 'up' && (
              <span className="flex items-center text-[9px] font-black text-emerald-400 bg-emerald-950/80 border border-emerald-500/30 rounded-md px-1 py-0.5 shadow-sm">
                ▲{change || ''}
              </span>
            )}
            {movement === 'down' && (
              <span className="flex items-center text-[9px] font-black text-rose-400 bg-rose-950/80 border border-rose-500/30 rounded-md px-1 py-0.5 shadow-sm">
                ▼{change || ''}
              </span>
            )}
            {movement === 'new' && (
              <span className="text-[8px] font-black uppercase text-amber-400 bg-amber-950/80 border border-amber-500/30 rounded-md px-1 py-0.5 shadow-sm">
                NEW
              </span>
            )}
          </div>
        )}

        {/* Equalizer animation when playing */}
        {isPlaying && (
          <div className="absolute inset-0 z-10 flex items-center justify-center pointer-events-none bg-black/40 backdrop-blur-[2px]">
            <div className="flex items-end gap-1 h-6">
              <span className="w-1 bg-[#1ED760] rounded-full animate-[bounce_0.6s_ease-in-out_infinite]" style={{ height: '70%' }} />
              <span className="w-1 bg-[#1ED760] rounded-full animate-[bounce_0.8s_ease-in-out_infinite]" style={{ height: '100%' }} />
              <span className="w-1 bg-[#1ED760] rounded-full animate-[bounce_0.5s_ease-in-out_infinite]" style={{ height: '85%' }} />
              <span className="w-1 bg-[#1ED760] rounded-full animate-[bounce_0.7s_ease-in-out_infinite]" style={{ height: '50%' }} />
            </div>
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
            className="absolute bottom-2.5 left-2.5 z-30 w-8 h-8 rounded-full bg-red-600/90 hover:bg-red-500 text-white flex items-center justify-center shadow-lg transition-all opacity-0 group-hover:opacity-100 hover:scale-110 cursor-pointer"
            title="Watch Official YouTube Video"
          >
            <Video size={13} fill="currentColor" />
          </button>
        )}

        {/* Floating Audio Preview Trigger */}
        {(item.previewUrl || item.sourceIds?.itunes) && onPlayToggle && (
          <button
            onClick={(e) => onPlayToggle(item, e)}
            className={`absolute bottom-2.5 right-2.5 z-30 w-9 h-9 rounded-full flex items-center justify-center transition-all duration-200 shadow-xl cursor-pointer ${
              isPlaying
                ? 'bg-[#1ED760] text-black scale-105 shadow-[#1ED760]/40 opacity-100'
                : 'bg-black/80 hover:bg-[#1ED760] text-white hover:text-black border border-white/20 hover:border-[#1ED760] opacity-90 group-hover:opacity-100 hover:scale-110'
            }`}
            title={isPlaying ? 'Pause 30s Audio' : 'Play 30s Audio Preview'}
            aria-label={isPlaying ? 'Pause Preview' : 'Play Preview'}
          >
            {isPlaying ? (
              <Pause size={14} fill="currentColor" />
            ) : (
              <Play size={14} fill="currentColor" className="ml-0.5" />
            )}
          </button>
        )}

        {/* Bottom dark scrim for WCAG AA text and badge contrast */}
        <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/85 via-black/40 to-transparent pointer-events-none z-10" />

        {/* Views / Stream badge if available */}
        {item.formattedViews && (
          <span className="absolute bottom-2.5 left-2.5 z-20 group-hover:opacity-0 transition-opacity text-[8px] font-black uppercase tracking-wider text-white/95 bg-black/85 px-1.5 py-0.5 rounded border border-white/10 shadow-sm">
            {item.formattedViews}
          </span>
        )}

        {/* Type / Genre Pill on top-right */}
        {item.genre && (
          <span className="absolute top-2.5 right-2.5 z-20 text-[9px] font-black uppercase tracking-wider text-white/95 bg-black/85 px-2 py-0.5 rounded-md border border-white/10 shadow-sm">
            {item.genre.split('/')[0].trim()}
          </span>
        )}
      </div>

      {/* Metadata Below Cover */}
      <Link href={href} className="mt-2.5 focus:outline-none">
        <h4
          className="text-xs font-bold text-[#F2EDE4] group-hover:text-[#1ED760] truncate transition-colors leading-tight"
          title={item.title}
        >
          {item.title}
        </h4>
        <p
          className="text-[11px] text-[#8C857A] truncate mt-0.5 font-medium"
          title={item.artist}
        >
          {item.artist}
        </p>
        <div className="flex items-center gap-2 mt-1 text-[10px] text-[#8C857A]">
          {item.releaseDate && (
            <span>{new Date(item.releaseDate).getFullYear() || item.releaseDate.split('-')[0]}</span>
          )}
          {item.duration && (
            <>
              <span>•</span>
              <span>{item.duration}</span>
            </>
          )}
          {item.isSoundtrack && (
            <>
              <span>•</span>
              <span className="text-purple-400 font-bold">Soundtrack</span>
            </>
          )}
        </div>
      </Link>
    </div>
  );
}
