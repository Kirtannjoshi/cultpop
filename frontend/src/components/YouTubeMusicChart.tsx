'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import {
  Play,
  Pause,
  Video,
  ExternalLink,
  Flame,
  Radio,
  Search,
  SlidersHorizontal,
  LayoutGrid,
  List,
  Sparkles,
  TrendingUp,
  Eye,
  Disc3,
} from 'lucide-react';
import { CultPopMusicItem } from '@/lib/services/musicReleaseService';
import { deduplicateReleases } from '@/lib/services/releaseFilter';
import { MusicCoverCard } from './MusicCoverCard';

interface YouTubeMusicChartProps {
  youtubeCharts: CultPopMusicItem[];
  spotifyCharts?: {
    globalTop50: CultPopMusicItem[];
    indiaTop50: CultPopMusicItem[];
    viral50: CultPopMusicItem[];
  };
  playingItemId: string | null;
  isPlaying: boolean;
  onPlayToggle: (item: CultPopMusicItem, e: React.MouseEvent) => void;
  onVideoPlay: (videoUrl: string, title: string) => void;
}

type ChartCategory = 'yt-global' | 'yt-videos' | 'spotify-global' | 'spotify-india' | 'spotify-viral';

export function YouTubeMusicChart({
  youtubeCharts,
  spotifyCharts,
  playingItemId,
  isPlaying,
  onPlayToggle,
  onVideoPlay,
}: YouTubeMusicChartProps) {
  const [activeChart, setActiveChart] = useState<ChartCategory>('yt-global');
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');
  const [searchQuery, setSearchQuery] = useState('');
  const [regionFilter, setRegionFilter] = useState<'ALL' | 'IN' | 'US'>('ALL');

  // Determine active item list
  const activeItems = useMemo(() => {
    let list: CultPopMusicItem[] = [];

    if (activeChart === 'yt-global') {
      list = youtubeCharts.length > 0 ? youtubeCharts : [];
    } else if (activeChart === 'yt-videos') {
      list = youtubeCharts.filter((item) => item.sourceIds?.youtube);
    } else if (activeChart === 'spotify-global') {
      list = spotifyCharts?.globalTop50 && spotifyCharts.globalTop50.length > 0 ? spotifyCharts.globalTop50 : youtubeCharts;
    } else if (activeChart === 'spotify-india') {
      list = spotifyCharts?.indiaTop50 && spotifyCharts.indiaTop50.length > 0 ? spotifyCharts.indiaTop50 : youtubeCharts.filter((i) => i.isIndian);
    } else if (activeChart === 'spotify-viral') {
      list = spotifyCharts?.viral50 && spotifyCharts.viral50.length > 0 ? spotifyCharts.viral50 : youtubeCharts;
    }

    if (regionFilter === 'IN') {
      list = list.filter((item) => item.isIndian || item.country === 'IN');
    } else if (regionFilter === 'US') {
      list = list.filter((item) => !item.isIndian || item.country === 'US');
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (item) => item.title.toLowerCase().includes(q) || item.artist.toLowerCase().includes(q)
      );
    }

    return deduplicateReleases(list);
  }, [activeChart, youtubeCharts, spotifyCharts, regionFilter, searchQuery]);

  return (
    <div className="w-full bg-[#110F0D] border border-[#2E2822] rounded-3xl p-5 sm:p-8 space-y-6 shadow-2xl relative overflow-hidden">
      {/* Ambient background glows */}
      <div className="absolute -top-24 -right-24 w-96 h-96 bg-red-600/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-24 -left-24 w-96 h-96 bg-[#1ED760]/10 rounded-full blur-3xl pointer-events-none" />

      {/* Header bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-white/5 pb-6">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse" />
            <span className="text-[10px] font-black uppercase tracking-widest text-red-500">
              Official Leaderboard Engine
            </span>
          </div>
          <h2 className="text-xl sm:text-3xl font-black text-white tracking-tight mt-1 flex items-center gap-3">
            <span>CHARTS & LEADERBOARDS</span>
            <span className="text-xs px-2.5 py-0.5 rounded-md font-bold bg-white/10 text-zinc-300 border border-white/10 hidden sm:inline-block">
              Top 20 — 50
            </span>
          </h2>
          <p className="text-xs text-zinc-400 mt-1">
            Global song rankings, YouTube Music official video views, and Spotify Top 50 stream metrics.
          </p>
        </div>

        {/* View mode toggle & Region pills */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Region filter */}
          <div className="flex items-center bg-black/60 border border-white/10 rounded-xl p-1">
            {[
              { id: 'ALL', label: 'Global' },
              { id: 'IN', label: '🇮🇳 India' },
              { id: 'US', label: '🇺🇸 US' },
            ].map((reg) => (
              <button
                key={reg.id}
                onClick={() => setRegionFilter(reg.id as any)}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  regionFilter === reg.id
                    ? 'bg-zinc-200 text-black shadow-sm font-black'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                {reg.label}
              </button>
            ))}
          </div>

          {/* Table / Grid view switcher */}
          <div className="flex items-center bg-black/60 border border-white/10 rounded-xl p-1">
            <button
              onClick={() => setViewMode('table')}
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                viewMode === 'table' ? 'bg-[#FF4B2B] text-black shadow-sm' : 'text-zinc-400 hover:text-white'
              }`}
              title="Table Leaderboard View"
            >
              <List size={16} />
            </button>
            <button
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                viewMode === 'grid' ? 'bg-[#FF4B2B] text-black shadow-sm' : 'text-zinc-400 hover:text-white'
              }`}
              title="Vinyl Card Grid View"
            >
              <LayoutGrid size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* Sub-Tabs: YouTube & Spotify Hubs */}
      <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide pb-2">
        {[
          { id: 'yt-global', label: '🔴 YouTube Top Songs', color: 'text-red-400', border: 'border-red-500/40' },
          { id: 'yt-videos', label: '🎬 Top Music Videos', color: 'text-red-400', border: 'border-red-500/40' },
          { id: 'spotify-global', label: '🟢 Spotify Top 50 Global', color: 'text-[#1ED760]', border: 'border-[#1ED760]/40' },
          { id: 'spotify-india', label: '🇮🇳 Spotify Top 50 India', color: 'text-[#1ED760]', border: 'border-[#1ED760]/40' },
          { id: 'spotify-viral', label: '⚡ Spotify Viral 50', color: 'text-amber-400', border: 'border-amber-500/40' },
        ].map((tab) => {
          const isActive = activeChart === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveChart(tab.id as ChartCategory)}
              className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all whitespace-nowrap cursor-pointer border ${
                isActive
                  ? `bg-black/90 ${tab.color} ${tab.border} shadow-lg shadow-black/60`
                  : 'bg-black/40 text-zinc-400 hover:text-white border-white/5 hover:border-white/20'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Search within chart */}
      <div className="relative max-w-md">
        <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Filter tracks or artists in chart..."
          className="w-full pl-9 pr-4 py-2 bg-black/60 border border-white/10 rounded-xl text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-[#FF4B2B] transition-colors"
        />
        {searchQuery && (
          <button
            onClick={() => setSearchQuery('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-zinc-500 hover:text-white"
          >
            ✕
          </button>
        )}
      </div>

      {/* Table Leaderboard View (exact charts.youtube.com / spotify charts format) */}
      {viewMode === 'table' ? (
        <div className="w-full overflow-x-auto rounded-2xl border border-white/5 bg-black/40">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-white/10 text-zinc-500 font-bold uppercase tracking-wider text-[10px]">
                <th className="py-3 px-3 sm:px-4 w-12 text-center">#</th>
                <th className="py-3 px-2 w-14 text-center">Trend</th>
                <th className="py-3 px-4">Track & Artist</th>
                <th className="py-3 px-4 hidden md:table-cell">Peak / Wks</th>
                <th className="py-3 px-4 text-right">Streams / Views</th>
                <th className="py-3 px-4 text-center hidden sm:table-cell">Time</th>
                <th className="py-3 px-4 text-center w-28">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {activeItems.map((item, index) => {
                const rankNum = item.rank || index + 1;
                const isThisPlaying = playingItemId === item.id && isPlaying;
                const albumId = item.sourceIds.itunes || item.sourceIds.spotify || item.id;

                return (
                  <tr
                    key={`${item.id}-${index}`}
                    className={`group transition-colors ${
                      isThisPlaying ? 'bg-[#FF4B2B]/10' : 'hover:bg-white/[0.04]'
                    }`}
                  >
                    {/* Rank Number */}
                    <td className="py-3.5 px-3 sm:px-4 text-center">
                      <div
                        className={`w-7 h-7 mx-auto rounded-lg flex items-center justify-center font-black text-xs ${
                          rankNum === 1
                            ? 'bg-amber-400 text-black shadow-md shadow-amber-400/30'
                            : rankNum === 2
                            ? 'bg-zinc-200 text-black shadow-sm'
                            : rankNum === 3
                            ? 'bg-amber-700 text-white shadow-sm'
                            : 'text-zinc-400 font-mono'
                        }`}
                      >
                        {rankNum}
                      </div>
                    </td>

                    {/* Trend Movement */}
                    <td className="py-3.5 px-2 text-center">
                      {item.rankMovement === 'up' && (
                        <span className="inline-flex items-center gap-0.5 text-[10px] font-black text-emerald-400 bg-emerald-950/60 border border-emerald-500/20 px-1.5 py-0.5 rounded">
                          ▲ {item.rankChange || ''}
                        </span>
                      )}
                      {item.rankMovement === 'down' && (
                        <span className="inline-flex items-center gap-0.5 text-[10px] font-black text-rose-400 bg-rose-950/60 border border-rose-500/20 px-1.5 py-0.5 rounded">
                          ▼ {item.rankChange || ''}
                        </span>
                      )}
                      {item.rankMovement === 'new' && (
                        <span className="inline-block text-[8px] font-black text-amber-400 bg-amber-950/80 border border-amber-500/30 px-1.5 py-0.5 rounded uppercase">
                          NEW
                        </span>
                      )}
                      {(!item.rankMovement || item.rankMovement === 'same') && (
                        <span className="text-zinc-600 font-mono text-xs">━</span>
                      )}
                    </td>

                    {/* Artwork + Title + Artist */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3 min-w-0">
                        {/* Artwork with quick-play hover */}
                        <div className="relative w-12 h-12 rounded-xl overflow-hidden bg-zinc-900 border border-white/10 shrink-0 group/cover">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={item.artwork}
                            alt={item.title}
                            className="w-full h-full object-cover transition-transform group-hover/cover:scale-105"
                          />
                          <button
                            onClick={(e) => onPlayToggle(item, e)}
                            className="absolute inset-0 bg-black/60 flex items-center justify-center opacity-0 group-hover/cover:opacity-100 transition-opacity cursor-pointer text-white"
                          >
                            {isThisPlaying ? (
                              <Pause size={16} fill="currentColor" />
                            ) : (
                              <Play size={16} fill="currentColor" className="ml-0.5" />
                            )}
                          </button>
                        </div>

                        <div className="min-w-0 flex-1">
                          <Link
                            href={`/music/album/${albumId}`}
                            className="font-bold text-white hover:text-[#1ED760] transition-colors truncate block leading-snug"
                            title={item.title}
                          >
                            {item.title}
                          </Link>
                          <p className="text-[11px] text-zinc-400 truncate mt-0.5" title={item.artist}>
                            {item.artist}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* Peak & Weeks on Chart */}
                    <td className="py-3.5 px-4 text-zinc-400 font-mono text-[11px] hidden md:table-cell">
                      <span>Peak #{item.peakRank || rankNum}</span>
                      <span className="text-zinc-600 mx-1.5">•</span>
                      <span>{item.weeksOnChart || 1} wks</span>
                    </td>

                    {/* Streams / View Counter */}
                    <td className="py-3.5 px-4 text-right">
                      <span className="font-bold text-white font-mono">
                        {item.formattedViews || `${Math.round((item.popularity || 75) * 1.4)}M streams`}
                      </span>
                    </td>

                    {/* Duration */}
                    <td className="py-3.5 px-4 text-center text-zinc-400 font-mono text-[11px] hidden sm:table-cell">
                      {item.duration || '3:15'}
                    </td>

                    {/* Action buttons */}
                    <td className="py-3.5 px-4 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        {/* 30s Audio Preview */}
                        <button
                          onClick={(e) => onPlayToggle(item, e)}
                          className={`p-2 rounded-xl transition-all cursor-pointer ${
                            isThisPlaying
                              ? 'bg-[#1ED760] text-black shadow-md shadow-[#1ED760]/40'
                              : 'bg-white/5 hover:bg-white/10 text-zinc-300 hover:text-white'
                          }`}
                          title={isThisPlaying ? 'Pause Preview' : 'Play 30s Preview'}
                        >
                          {isThisPlaying ? <Pause size={13} fill="currentColor" /> : <Play size={13} fill="currentColor" />}
                        </button>

                        {/* Watch Official Video Trigger */}
                        {item.sourceIds?.youtube && (
                          <button
                            onClick={() => {
                              onVideoPlay(`https://www.youtube.com/watch?v=${item.sourceIds.youtube}`, item.title);
                            }}
                            className="p-2 rounded-xl bg-red-600/10 hover:bg-red-600/30 text-red-500 transition-colors cursor-pointer"
                            title="Watch Official YouTube Video"
                          >
                            <Video size={13} fill="currentColor" />
                          </button>
                        )}

                        {/* External Link */}
                        {item.externalUrl && (
                          <a
                            href={item.externalUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-400 hover:text-white transition-colors"
                            title="Listen on official platform"
                          >
                            <ExternalLink size={13} />
                          </a>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        /* Vinyl Card Grid View */
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4 sm:gap-5">
          {activeItems.map((item, index) => {
            const isThisPlaying = playingItemId === item.id && isPlaying;
            return (
              <MusicCoverCard
                key={`${item.id}-${index}`}
                item={item}
                rank={item.rank || index + 1}
                isPlaying={isThisPlaying}
                onPlayToggle={onPlayToggle}
                onVideoPlay={onVideoPlay}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
