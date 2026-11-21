'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion } from 'framer-motion';
import {
  TrendingUp,
  LayoutGrid,
  List,
  Globe,
  Calendar,
  Clock,
  AlertTriangle,
  RotateCw,
  ChevronLeft,
  ChevronRight,
  Play,
  Pause,
  ExternalLink,
  Plus,
  Star,
  Check,
  Flame,
  Award,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { NormalizedMediaItem, MediaType } from '@/lib/types/mediaSchema';

interface ChartTab {
  id: string;
  label: string;
  icon?: React.ReactNode;
}

interface RegionOption {
  id: string;
  label: string;
  flag?: string;
}

interface MediaChartsViewProps {
  mediaType: MediaType;
  title: string;
  subtitle?: string;
  chartOptions: ChartTab[];
  defaultChart?: string;
  regionOptions?: RegionOption[];
  defaultRegion?: string;
  onPlayAudio?: (url: string, title: string, artist: string, artwork: string) => void;
  currentlyPlayingUrl?: string | null;
  isPlayingAudio?: boolean;
  onQuickLog?: (item: NormalizedMediaItem) => void;
}

export function MediaChartsView({
  mediaType,
  title,
  subtitle,
  chartOptions,
  defaultChart,
  regionOptions = [
    { id: 'global', label: 'Global', flag: '🌍' },
    { id: 'us', label: 'United States', flag: '🇺🇸' },
    { id: 'in', label: 'India', flag: '🇮🇳' },
    { id: 'gb', label: 'United Kingdom', flag: '🇬🇧' },
  ],
  defaultRegion = 'global',
  onPlayAudio,
  currentlyPlayingUrl,
  isPlayingAudio,
  onQuickLog,
}: MediaChartsViewProps) {
  const [selectedChart, setSelectedChart] = useState<string>(
    defaultChart || chartOptions[0]?.id || 'trending'
  );
  const [selectedRegion, setSelectedRegion] = useState<string>(defaultRegion);
  const [selectedTimeRange, setSelectedTimeRange] = useState<'daily' | 'weekly' | 'all-time'>(
    'weekly'
  );
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');

  const [items, setItems] = useState<NormalizedMediaItem[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [lastUpdated, setLastUpdated] = useState<string>('');
  const [isFallback, setIsFallback] = useState<boolean>(false);
  const [isStale, setIsStale] = useState<boolean>(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Load Charts Data
  const loadCharts = useCallback(
    async (targetPage = 1, showRefreshToast = false) => {
      setLoading(true);
      try {
        const queryParams = new URLSearchParams({
          chart: selectedChart,
          timeRange: selectedTimeRange,
          page: String(targetPage),
          limit: '20',
        });

        if (regionOptions.length > 0 && selectedRegion) {
          queryParams.set('region', selectedRegion);
        }

        const res = await fetch(`/api/${mediaType}/charts?${queryParams.toString()}`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);

        const data = await res.json();
        setItems(data.items || []);
        setTotal(data.total || 0);
        setTotalPages(data.totalPages || 1);
        setPage(data.page || 1);
        setLastUpdated(data.lastUpdated || '');
        setIsFallback(Boolean(data.isFallback));
        setIsStale(Boolean(data.isStale));

        if (showRefreshToast) {
          toast.success('Chart rankings refreshed');
        }
      } catch (err) {
        console.warn(`Failed to fetch ${mediaType} charts:`, err);
        setIsFallback(true);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [mediaType, selectedChart, selectedRegion, selectedTimeRange, regionOptions.length]
  );

  useEffect(() => {
    setPage(1);
    loadCharts(1);
  }, [loadCharts]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadCharts(page, true);
  };

  const formatLastUpdated = (dateString?: string) => {
    if (!dateString) return 'Just now';
    try {
      const date = new Date(dateString);
      const diffMs = Date.now() - date.getTime();
      const diffMins = Math.floor(diffMs / (60 * 1000));
      if (diffMins < 1) return 'Just now';
      if (diffMins < 60) return `${diffMins}m ago`;
      const diffHours = Math.floor(diffMins / 60);
      if (diffHours < 24) return `${diffHours}h ago`;
      return date.toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
      });
    } catch {
      return 'Recently';
    }
  };

  return (
    <div className="w-full space-y-6">
      {/* ── Header & Title Banner ────────────────────────────────────────── */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-white/5 pb-6">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono tracking-widest text-[#E5A93C] uppercase mb-1.5">
            <TrendingUp className="w-3.5 h-3.5" />
            <span>Verified Official Charts</span>
          </div>
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-white">{title}</h2>
          {subtitle && <p className="text-sm text-neutral-400 mt-1 max-w-2xl">{subtitle}</p>}
        </div>

        {/* Status Badges & Refresh */}
        <div className="flex items-center gap-3">
          {/* Stale / Fallback Badge */}
          {(isFallback || isStale) && (
            <div
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-amber-500/10 border border-amber-500/30 text-amber-400"
              title="Serving cached database rows while upstream is rate-limited or updating"
            >
              <AlertTriangle className="w-3 h-3" />
              <span>Cached Snapshot</span>
            </div>
          )}

          {/* Last Updated Timestamp */}
          {lastUpdated && (
            <div className="flex items-center gap-1 text-xs text-neutral-400 font-mono">
              <Clock className="w-3 h-3 text-neutral-500" />
              <span>{formatLastUpdated(lastUpdated)}</span>
            </div>
          )}

          {/* Refresh Button */}
          <button
            onClick={handleRefresh}
            disabled={refreshing || loading}
            aria-label="Refresh Charts"
            className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-neutral-300 hover:text-white transition disabled:opacity-50"
            title="Refresh chart rankings"
          >
            <RotateCw className={`w-4 h-4 ${refreshing ? 'animate-spin text-[#E5A93C]' : ''}`} />
          </button>
        </div>
      </div>

      {/* ── Filter Controls Row ──────────────────────────────────────────── */}
      <div className="flex flex-wrap items-center justify-between gap-4 py-2">
        {/* Chart Options Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-neutral-900/80 rounded-xl border border-white/5">
          {chartOptions.map((opt) => {
            const isSelected = selectedChart === opt.id;
            return (
              <motion.button
                key={opt.id}
                whileTap={{ scale: 0.94 }}
                transition={{ type: 'spring', stiffness: 500, damping: 20 }}
                onClick={() => setSelectedChart(opt.id)}
                className={`relative px-3 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5 ${
                  isSelected
                    ? 'text-black font-semibold'
                    : 'text-neutral-400 hover:text-white hover:bg-white/5'
                }`}
              >
                {isSelected && (
                  <motion.div
                    layoutId={`chartTabIndicator-${mediaType}`}
                    className="absolute inset-0 bg-[#E5A93C] rounded-lg -z-0"
                    transition={{ type: 'spring', stiffness: 450, damping: 30 }}
                  />
                )}
                <span className="relative z-10">{opt.icon}</span>
                <span className="relative z-10">{opt.label}</span>
              </motion.button>
            );
          })}
        </div>

        {/* Region & Time Range & View Toggles */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Region Filter (if applicable) */}
          {regionOptions.length > 0 && (
            <div className="flex items-center gap-1 bg-neutral-900/80 p-1 rounded-lg border border-white/5 text-xs">
              <Globe className="w-3.5 h-3.5 text-neutral-400 mx-1" />
              {regionOptions.map((reg) => {
                const isSelected = selectedRegion === reg.id;
                return (
                  <motion.button
                    key={reg.id}
                    whileTap={{ scale: 0.94 }}
                    transition={{ type: 'spring', stiffness: 500, damping: 20 }}
                    onClick={() => setSelectedRegion(reg.id)}
                    className={`relative px-2 py-1 rounded-md transition-colors ${
                      isSelected
                        ? 'text-white font-medium'
                        : 'text-neutral-400 hover:text-neutral-200'
                    }`}
                    title={reg.label}
                  >
                    {isSelected && (
                      <motion.div
                        layoutId={`regionIndicator-${mediaType}`}
                        className="absolute inset-0 bg-white/10 rounded-md -z-0"
                        transition={{ type: 'spring', stiffness: 450, damping: 30 }}
                      />
                    )}
                    <span className="relative z-10 mr-1">{reg.flag}</span>
                    <span className="relative z-10 hidden sm:inline">{reg.label}</span>
                  </motion.button>
                );
              })}
            </div>
          )}

          {/* Time Range Filter */}
          <div className="flex items-center gap-1 bg-neutral-900/80 p-1 rounded-lg border border-white/5 text-xs">
            <Calendar className="w-3.5 h-3.5 text-neutral-400 mx-1" />
            {(['daily', 'weekly', 'all-time'] as const).map((range) => {
              const isSelected = selectedTimeRange === range;
              return (
                <motion.button
                  key={range}
                  whileTap={{ scale: 0.94 }}
                  transition={{ type: 'spring', stiffness: 500, damping: 20 }}
                  onClick={() => setSelectedTimeRange(range)}
                  className={`relative px-2 py-1 rounded-md capitalize transition-colors ${
                    isSelected
                      ? 'text-white font-medium'
                      : 'text-neutral-400 hover:text-neutral-200'
                  }`}
                >
                  {isSelected && (
                    <motion.div
                      layoutId={`timeRangeIndicator-${mediaType}`}
                      className="absolute inset-0 bg-white/10 rounded-md -z-0"
                      transition={{ type: 'spring', stiffness: 450, damping: 30 }}
                    />
                  )}
                  <span className="relative z-10">{range === 'all-time' ? 'All-Time' : range}</span>
                </motion.button>
              );
            })}
          </div>

          {/* View Mode Toggle (List vs Grid) */}
          <div className="flex items-center gap-0.5 bg-neutral-900/80 p-1 rounded-lg border border-white/5">
            <motion.button
              whileTap={{ scale: 0.9 }}
              transition={{ type: 'spring', stiffness: 500, damping: 20 }}
              onClick={() => setViewMode('list')}
              className={`p-1.5 rounded-md transition-colors relative ${
                viewMode === 'list'
                  ? 'bg-white/15 text-white'
                  : 'text-neutral-400 hover:text-white'
              }`}
              title="Ranked List View"
              aria-label="Ranked List View"
            >
              <List className="w-4 h-4" />
            </motion.button>
            <motion.button
              whileTap={{ scale: 0.9 }}
              transition={{ type: 'spring', stiffness: 500, damping: 20 }}
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-md transition-colors relative ${
                viewMode === 'grid'
                  ? 'bg-white/15 text-white'
                  : 'text-neutral-400 hover:text-white'
              }`}
              title="Cover Grid View"
              aria-label="Cover Grid View"
            >
              <LayoutGrid className="w-4 h-4" />
            </motion.button>
          </div>
        </div>
      </div>

      {/* ── Content Area: Skeletons, Ranked List, or Cover Grid ───────────── */}
      {loading ? (
        viewMode === 'list' ? (
          <RankedListSkeleton />
        ) : (
          <CoverGridSkeleton />
        )
      ) : items.length === 0 ? (
        <div className="py-16 text-center border border-dashed border-white/10 rounded-2xl bg-white/[0.01]">
          <TrendingUp className="w-10 h-10 text-neutral-500 mx-auto mb-3" />
          <h3 className="text-base font-medium text-white">No chart data found</h3>
          <p className="text-sm text-neutral-400 mt-1 max-w-sm mx-auto">
            Try switching the region or time range filter, or refresh to trigger sync.
          </p>
          <button
            onClick={handleRefresh}
            className="mt-4 px-4 py-2 rounded-xl bg-[#E5A93C] text-black text-xs font-semibold hover:brightness-110 transition"
          >
            Refresh Now
          </button>
        </div>
      ) : viewMode === 'list' ? (
        <div className="divide-y divide-white/5 rounded-2xl border border-white/5 bg-neutral-950/80 overflow-hidden shadow-2xl">
          {items.map((item, idx) => {
            const overallRank = item.rank || (page - 1) * 20 + idx + 1;
            const previewUrl = item.extra?.previewUrl;
            const isPlayingThis = currentlyPlayingUrl === previewUrl && isPlayingAudio;

            return (
              <div
                key={item.id}
                className="group flex items-center justify-between gap-4 p-3.5 hover:bg-white/[0.04] transition duration-150"
              >
                {/* Left: Rank, Cover, Details */}
                <div className="flex items-center gap-4 min-w-0 flex-1">
                  {/* Rank Number */}
                  <div className="w-8 text-center flex-shrink-0">
                    <span
                      className={`font-mono font-bold text-sm sm:text-base ${
                        overallRank === 1
                          ? 'text-[#E5A93C] text-lg font-black'
                          : overallRank === 2
                          ? 'text-neutral-300'
                          : overallRank === 3
                          ? 'text-amber-600'
                          : 'text-neutral-400 group-hover:text-neutral-200'
                      }`}
                    >
                      {overallRank}
                    </span>
                  </div>

                  {/* Artwork Cover */}
                  <div className="relative w-12 h-12 sm:w-14 sm:h-14 rounded-lg overflow-hidden bg-neutral-900 flex-shrink-0 border border-white/5 group-hover:border-white/20 transition">
                    {item.cover ? (
                      <Image
                        src={item.cover}
                        alt={item.title}
                        fill
                        sizes="56px"
                        className="object-cover group-hover:scale-105 transition duration-300"
                        unoptimized
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-neutral-800 text-neutral-500">
                        <Flame className="w-5 h-5" />
                      </div>
                    )}

                    {/* Audio Preview Play Overlay (Music) */}
                    {previewUrl && onPlayAudio && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onPlayAudio(
                            previewUrl,
                            item.title,
                            item.creators.join(', '),
                            item.cover
                          );
                        }}
                        aria-label={isPlayingThis ? 'Pause Preview' : 'Play Preview'}
                        className={`absolute inset-0 bg-black/60 flex items-center justify-center transition ${
                          isPlayingThis ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                        }`}
                      >
                        {isPlayingThis ? (
                          <Pause className="w-5 h-5 text-[#E5A93C] fill-current" />
                        ) : (
                          <Play className="w-5 h-5 text-white fill-current translate-x-0.5" />
                        )}
                      </button>
                    )}
                  </div>

                  {/* Titles & Creators */}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <h4 className="text-sm sm:text-base font-semibold text-white truncate group-hover:text-[#E5A93C] transition">
                        {item.title}
                      </h4>
                      {item.region && item.region !== 'global' && (
                        <span className="hidden sm:inline-block px-1.5 py-0.5 text-[10px] font-mono uppercase rounded bg-white/5 text-neutral-400 border border-white/5">
                          {item.region}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-neutral-400 truncate mt-0.5">
                      {item.creators.join(', ') || 'Various Creators'}
                    </p>
                  </div>
                </div>

                {/* Right: Meta, Release Date, External Link, Quick Log */}
                <div className="flex items-center gap-3 flex-shrink-0">
                  {/* Rating / Meta */}
                  {item.extra?.rating && (
                    <div className="hidden md:flex items-center gap-1 text-xs text-amber-400 font-mono">
                      <Star className="w-3.5 h-3.5 fill-current" />
                      <span>{Number(item.extra.rating).toFixed(1)}</span>
                    </div>
                  )}

                  {/* Release Date */}
                  {item.releaseDate && (
                    <span className="hidden lg:inline text-xs text-neutral-400 font-mono">
                      {item.releaseDate.slice(0, 4)}
                    </span>
                  )}

                  {/* Quick Log Button */}
                  {onQuickLog && (
                    <button
                      onClick={() => onQuickLog(item)}
                      aria-label="Add to Log"
                      className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-neutral-300 hover:text-white transition"
                      title="Log this entry"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  )}

                  {/* External Store/Source Link */}
                  {(item.extra?.appleUrl ||
                    item.extra?.link ||
                    item.extra?.storeUrl) && (
                    <a
                      href={item.extra.appleUrl || item.extra.link || item.extra.storeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-white/5 transition"
                      title="Open on official store"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Cover Grid View */
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {items.map((item, idx) => {
            const overallRank = item.rank || (page - 1) * 20 + idx + 1;
            const previewUrl = item.extra?.previewUrl;
            const isPlayingThis = currentlyPlayingUrl === previewUrl && isPlayingAudio;

            return (
              <div
                key={item.id}
                className="group relative flex flex-col bg-neutral-950/60 rounded-xl overflow-hidden border border-white/5 hover:border-white/20 transition duration-200"
              >
                {/* Cover Container */}
                <div className="relative aspect-square w-full bg-neutral-900 overflow-hidden">
                  {item.cover ? (
                    <Image
                      src={item.cover}
                      alt={item.title}
                      fill
                      sizes="(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 20vw"
                      className="object-cover group-hover:scale-105 transition duration-300"
                      unoptimized
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-neutral-600">
                      <Flame className="w-8 h-8" />
                    </div>
                  )}

                  {/* Rank Badge */}
                  <div
                    className={`absolute top-2 left-2 px-2 py-0.5 rounded-md text-xs font-mono font-bold shadow-md ${
                      overallRank === 1
                        ? 'bg-[#E5A93C] text-black font-black'
                        : overallRank === 2
                        ? 'bg-neutral-200 text-black'
                        : overallRank === 3
                        ? 'bg-amber-700 text-white'
                        : 'bg-black/85 text-white border border-white/10'
                    }`}
                  >
                    #{overallRank}
                  </div>

                  {/* Play Button Overlay (Music) */}
                  {previewUrl && onPlayAudio && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onPlayAudio(
                          previewUrl,
                          item.title,
                          item.creators.join(', '),
                          item.cover
                        );
                      }}
                      className={`absolute bottom-2 right-2 p-2.5 rounded-full bg-[#E5A93C] text-black shadow-lg transition ${
                        isPlayingThis ? 'opacity-100 scale-100' : 'opacity-0 scale-90 group-hover:opacity-100 group-hover:scale-100'
                      }`}
                      aria-label="Play Preview"
                    >
                      {isPlayingThis ? (
                        <Pause className="w-4 h-4 fill-current" />
                      ) : (
                        <Play className="w-4 h-4 fill-current translate-x-0.5" />
                      )}
                    </button>
                  )}
                </div>

                {/* Details */}
                <div className="p-3 flex-1 flex flex-col justify-between">
                  <div>
                    <h4 className="text-xs sm:text-sm font-semibold text-white truncate group-hover:text-[#E5A93C] transition">
                      {item.title}
                    </h4>
                    <p className="text-[11px] text-neutral-400 truncate mt-0.5">
                      {item.creators.join(', ') || 'Unknown'}
                    </p>
                  </div>

                  <div className="flex items-center justify-between mt-2 pt-2 border-t border-white/5 text-[10px] text-neutral-500 font-mono">
                    <span>{item.source.toUpperCase()}</span>
                    {item.releaseDate && <span>{item.releaseDate.slice(0, 4)}</span>}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ── Pagination Controls ──────────────────────────────────────────── */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-4 border-t border-white/5 text-xs text-neutral-400">
          <div>
            Showing <span className="text-white font-medium">{(page - 1) * 20 + 1}</span> to{' '}
            <span className="text-white font-medium">
              {Math.min(page * 20, total || items.length)}
            </span>{' '}
            of <span className="text-white font-medium">{total || items.length}</span> ranked entries
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                if (page > 1) {
                  setPage(page - 1);
                  loadCharts(page - 1);
                }
              }}
              disabled={page <= 1 || loading}
              className="px-3.5 py-2 min-h-[44px] rounded-lg bg-neutral-900 border border-white/5 hover:bg-white/10 text-neutral-300 disabled:opacity-40 transition flex items-center gap-1 active:scale-95"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Previous</span>
            </button>

            <span className="px-2 font-mono text-white text-xs">
              {page} / {totalPages}
            </span>

            <button
              onClick={() => {
                if (page < totalPages) {
                  setPage(page + 1);
                  loadCharts(page + 1);
                }
              }}
              disabled={page >= totalPages || loading}
              className="px-3.5 py-2 min-h-[44px] rounded-lg bg-neutral-900 border border-white/5 hover:bg-white/10 text-neutral-300 disabled:opacity-40 transition flex items-center gap-1 active:scale-95"
            >
              <span>Next</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Skeleton Loaders ─────────────────────────────────────────────────────────

function RankedListSkeleton() {
  return (
    <div className="divide-y divide-white/5 rounded-2xl border border-white/5 bg-neutral-950/40 overflow-hidden animate-pulse">
      {Array.from({ length: 8 }).map((_, i) => (
        <div key={i} className="flex items-center justify-between gap-4 p-3.5">
          <div className="flex items-center gap-4 flex-1">
            <div className="w-8 h-5 bg-white/5 rounded" />
            <div className="w-12 h-12 sm:w-14 sm:h-14 bg-white/5 rounded-lg flex-shrink-0" />
            <div className="space-y-2 flex-1 max-w-xs">
              <div className="h-4 bg-white/10 rounded w-3/4" />
              <div className="h-3 bg-white/5 rounded w-1/2" />
            </div>
          </div>
          <div className="w-16 h-4 bg-white/5 rounded hidden sm:block" />
        </div>
      ))}
    </div>
  );
}

function CoverGridSkeleton() {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 animate-pulse">
      {Array.from({ length: 10 }).map((_, i) => (
        <div
          key={i}
          className="bg-neutral-950/40 rounded-xl overflow-hidden border border-white/5 flex flex-col"
        >
          <div className="aspect-square bg-white/5 w-full" />
          <div className="p-3 space-y-2">
            <div className="h-3.5 bg-white/10 rounded w-4/5" />
            <div className="h-2.5 bg-white/5 rounded w-3/5" />
          </div>
        </div>
      ))}
    </div>
  );
}

