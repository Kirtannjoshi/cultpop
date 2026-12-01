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
    { id: 'global', label: 'Global' },
    { id: 'us', label: 'United States' },
    { id: 'in', label: 'India' },
    { id: 'gb', label: 'United Kingdom' },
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
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[var(--border-subtle)] pb-6">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium text-[var(--accent)] mb-1">
            <TrendingUp size={15} strokeWidth={1.5} />
            <span>Official charts</span>
          </div>
          <h2 className="text-2xl md:text-3xl font-medium font-display tracking-[-0.02em] text-[var(--text-primary)]">
            {title}
          </h2>
          {subtitle && (
            <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1 max-w-2xl">
              {subtitle}
            </p>
          )}
        </div>

        {/* Status Badges & Refresh */}
        <div className="flex items-center gap-3">
          {(isFallback || isStale) && (
            <div
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[8px] text-xs font-medium bg-[var(--surface)] border border-[var(--border)] text-[var(--text-secondary)]"
              title="Serving cached database rows while upstream is rate-limited or updating"
            >
              <AlertTriangle size={13} strokeWidth={1.5} className="text-[var(--accent)]" />
              <span>Cached snapshot</span>
            </div>
          )}

          {lastUpdated && (
            <div className="flex items-center gap-1.5 text-xs text-[var(--text-muted)] tabular-nums">
              <Clock size={13} strokeWidth={1.5} />
              <span>{formatLastUpdated(lastUpdated)}</span>
            </div>
          )}

          <button
            onClick={handleRefresh}
            disabled={refreshing || loading}
            aria-label="Refresh charts"
            className="h-8 w-8 rounded-[8px] bg-[var(--surface)] border border-[var(--border-subtle)] hover:border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors flex items-center justify-center disabled:opacity-50 cursor-pointer"
            title="Refresh chart rankings"
          >
            <RotateCw size={15} strokeWidth={1.5} className={refreshing ? 'animate-spin text-[var(--accent)]' : ''} />
          </button>
        </div>
      </div>

      {/* ── Filter Controls Row ──────────────────────────────────────────── */}
      <div className="flex flex-wrap items-center justify-between gap-3 py-1">
        {/* Chart Options Tabs */}
        <div className="flex flex-wrap items-center gap-1 p-1 bg-[var(--surface)] rounded-[10px] border border-[var(--border-subtle)]">
          {chartOptions.map((opt) => {
            const isSelected = selectedChart === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSelectedChart(opt.id)}
                className={`h-8 px-3 rounded-[8px] text-xs font-medium transition-colors flex items-center gap-1.5 cursor-pointer ${
                  isSelected
                    ? 'bg-[var(--accent)] text-[var(--accent-foreground)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <span>{opt.icon}</span>
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>

        {/* Region & Time Range & View Toggles */}
        <div className="flex flex-wrap items-center gap-2">
          {regionOptions.length > 0 && (
            <div className="flex items-center gap-1 bg-[var(--surface)] p-1 rounded-[10px] border border-[var(--border-subtle)] text-xs">
              <Globe size={14} strokeWidth={1.5} className="text-[var(--text-muted)] mx-1.5" />
              {regionOptions.map((reg) => {
                const isSelected = selectedRegion === reg.id;
                return (
                  <button
                    key={reg.id}
                    type="button"
                    onClick={() => setSelectedRegion(reg.id)}
                    className={`h-7 px-2.5 rounded-[7px] text-xs font-medium transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[var(--surface-elevated)] text-[var(--text-primary)] border border-[var(--border-subtle)]'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                    title={reg.label}
                  >
                    <span>{reg.label}</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Time Range Filter */}
          <div className="flex items-center gap-1 bg-[var(--surface)] p-1 rounded-[10px] border border-[var(--border-subtle)] text-xs">
            <Calendar size={14} strokeWidth={1.5} className="text-[var(--text-muted)] mx-1.5" />
            {(['daily', 'weekly', 'all-time'] as const).map((range) => {
              const isSelected = selectedTimeRange === range;
              return (
                <button
                  key={range}
                  type="button"
                  onClick={() => setSelectedTimeRange(range)}
                  className={`h-7 px-2.5 rounded-[7px] text-xs font-medium capitalize transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[var(--surface-elevated)] text-[var(--text-primary)] border border-[var(--border-subtle)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <span>{range === 'all-time' ? 'All time' : range}</span>
                </button>
              );
            })}
          </div>

          {/* View Mode Toggle (List vs Grid) */}
          <div className="flex items-center gap-0.5 bg-[var(--surface)] p-1 rounded-[10px] border border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`h-7 w-7 rounded-[7px] flex items-center justify-center transition-colors cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-[var(--surface-elevated)] text-[var(--accent)] border border-[var(--border-subtle)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
              title="Ranked list view"
              aria-label="Ranked list view"
            >
              <List size={15} strokeWidth={1.5} />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`h-7 w-7 rounded-[7px] flex items-center justify-center transition-colors cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-[var(--surface-elevated)] text-[var(--accent)] border border-[var(--border-subtle)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
              title="Cover grid view"
              aria-label="Cover grid view"
            >
              <LayoutGrid size={15} strokeWidth={1.5} />
            </button>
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
        <div className="py-16 text-center border border-[var(--border-subtle)] rounded-[14px] bg-[var(--surface)]">
          <TrendingUp size={28} strokeWidth={1.5} className="text-[var(--text-muted)] mx-auto mb-3" />
          <h3 className="text-base font-medium text-[var(--text-primary)]">No chart data found</h3>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1 max-w-sm mx-auto">
            Try switching the region or time range filter, or refresh to sync
          </p>
          <button
            onClick={handleRefresh}
            className="mt-4 h-9 px-4 rounded-[8px] bg-[var(--accent)] text-[var(--accent-foreground)] text-xs font-medium cursor-pointer"
          >
            Refresh
          </button>
        </div>
      ) : viewMode === 'list' ? (
        <div className="divide-y divide-[var(--border-subtle)] rounded-[14px] border border-[var(--border-subtle)] bg-[var(--surface)] overflow-hidden">
          {items.map((item, idx) => {
            const overallRank = item.rank || (page - 1) * 20 + idx + 1;
            const previewUrl = item.extra?.previewUrl;
            const isPlayingThis = currentlyPlayingUrl === previewUrl && isPlayingAudio;

            return (
              <div
                key={item.id}
                className="group flex items-center justify-between gap-4 p-3.5 hover:bg-[var(--surface-elevated)] transition-colors"
              >
                {/* Left: Rank, Cover, Details */}
                <div className="flex items-center gap-3.5 min-w-0 flex-1">
                  <div className="w-7 text-center shrink-0">
                    <span
                      className={`font-display font-medium tabular-nums text-sm sm:text-base ${
                        overallRank <= 3 ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'
                      }`}
                    >
                      {overallRank}
                    </span>
                  </div>

                  {/* Artwork Cover */}
                  <div className="relative w-12 h-12 sm:w-14 sm:h-14 rounded-[8px] overflow-hidden bg-[var(--surface-elevated)] shrink-0 border border-[var(--border-subtle)]">
                    {item.cover ? (
                      <Image
                        src={item.cover}
                        alt={item.title}
                        fill
                        sizes="56px"
                        className="object-cover"
                        unoptimized
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-[var(--text-muted)]">
                        <Flame size={18} strokeWidth={1.5} />
                      </div>
                    )}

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
                        aria-label={isPlayingThis ? 'Pause preview' : 'Play preview'}
                        className={`absolute inset-0 bg-black/50 flex items-center justify-center text-white transition-opacity cursor-pointer ${
                          isPlayingThis ? 'opacity-100' : 'opacity-80 md:opacity-0 md:group-hover:opacity-100'
                        }`}
                      >
                        {isPlayingThis ? (
                          <Pause size={16} strokeWidth={1.5} fill="currentColor" />
                        ) : (
                          <Play size={16} strokeWidth={1.5} fill="currentColor" className="translate-x-0.5" />
                        )}
                      </button>
                    )}
                  </div>

                  {/* Titles & Creators */}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <h4 className="text-sm font-medium text-[var(--text-primary)] truncate group-hover:text-[var(--accent)] transition-colors">
                        {item.title}
                      </h4>
                      {item.region && item.region !== 'global' && (
                        <span className="hidden sm:inline-block px-1.5 py-0.5 text-[10px] font-mono uppercase rounded bg-[var(--background)] text-[var(--text-muted)] border border-[var(--border-subtle)]">
                          {item.region}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[var(--text-secondary)] truncate mt-0.5">
                      {item.creators.join(', ') || 'Various artists'}
                    </p>
                  </div>
                </div>

                {/* Right: Meta, Release Date, External Link, Quick Log */}
                <div className="flex items-center gap-2.5 shrink-0">
                  {item.extra?.rating && (
                    <div className="hidden md:flex items-center gap-1 text-xs text-[var(--accent)] font-mono tabular-nums">
                      <Star size={13} strokeWidth={1.5} fill="currentColor" />
                      <span>{Number(item.extra.rating).toFixed(1)}</span>
                    </div>
                  )}

                  {item.releaseDate && (
                    <span className="hidden lg:inline text-xs text-[var(--text-muted)] font-mono tabular-nums">
                      {item.releaseDate.slice(0, 4)}
                    </span>
                  )}

                  {onQuickLog && (
                    <button
                      onClick={() => onQuickLog(item)}
                      aria-label="Add to log"
                      className="h-8 w-8 rounded-[8px] bg-[var(--background)] border border-[var(--border-subtle)] hover:border-[var(--accent)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center justify-center transition-colors cursor-pointer"
                      title="Log this entry"
                    >
                      <Plus size={15} strokeWidth={1.5} />
                    </button>
                  )}

                  {(item.extra?.appleUrl || item.extra?.link || item.extra?.storeUrl) && (
                    <a
                      href={item.extra.appleUrl || item.extra.link || item.extra.storeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="h-8 w-8 rounded-[8px] bg-[var(--background)] border border-[var(--border-subtle)] hover:border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center justify-center transition-colors"
                      title="Open on official store"
                    >
                      <ExternalLink size={14} strokeWidth={1.5} />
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
                className="group relative flex flex-col bg-[var(--surface)] rounded-[12px] overflow-hidden border border-[var(--border-subtle)] hover:border-[var(--accent)]/60 transition-colors"
              >
                <div className="relative aspect-square w-full bg-[var(--surface-elevated)] overflow-hidden">
                  {item.cover ? (
                    <Image
                      src={item.cover}
                      alt={item.title}
                      fill
                      sizes="(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 20vw"
                      className="object-cover"
                      unoptimized
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[var(--text-muted)]">
                      <Flame size={24} strokeWidth={1.5} />
                    </div>
                  )}

                  <div
                    className={`absolute top-2 left-2 px-2 py-0.5 rounded-[6px] text-xs font-mono font-medium tabular-nums ${
                      overallRank <= 3
                        ? 'bg-[var(--accent)] text-[var(--accent-foreground)]'
                        : 'bg-black/75 text-white border border-white/10'
                    }`}
                  >
                    #{overallRank}
                  </div>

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
                      className={`absolute bottom-2 right-2 p-2.5 rounded-full bg-[var(--accent)] text-[var(--accent-foreground)] transition-opacity cursor-pointer ${
                        isPlayingThis ? 'opacity-100' : 'opacity-90 md:opacity-0 md:group-hover:opacity-100'
                      }`}
                      aria-label="Play preview"
                    >
                      {isPlayingThis ? (
                        <Pause size={15} strokeWidth={1.5} fill="currentColor" />
                      ) : (
                        <Play size={15} strokeWidth={1.5} fill="currentColor" className="translate-x-0.5" />
                      )}
                    </button>
                  )}
                </div>

                <div className="p-3 flex-1 flex flex-col justify-between">
                  <div>
                    <h4 className="text-xs sm:text-sm font-medium text-[var(--text-primary)] truncate group-hover:text-[var(--accent)] transition-colors">
                      {item.title}
                    </h4>
                    <p className="text-[11px] text-[var(--text-secondary)] truncate mt-0.5">
                      {item.creators.join(', ') || 'Unknown'}
                    </p>
                  </div>

                  <div className="flex items-center justify-between mt-2 pt-2 border-t border-[var(--border-subtle)] text-[10px] text-[var(--text-muted)] font-mono tabular-nums">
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
        <div className="flex items-center justify-between pt-4 border-t border-[var(--border-subtle)] text-xs text-[var(--text-secondary)]">
          <div className="tabular-nums">
            Showing <span className="text-[var(--text-primary)] font-medium">{(page - 1) * 20 + 1}</span> to{' '}
            <span className="text-[var(--text-primary)] font-medium">
              {Math.min(page * 20, total || items.length)}
            </span>{' '}
            of <span className="text-[var(--text-primary)] font-medium">{total || items.length}</span> entries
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
              className="h-9 px-3 rounded-[8px] bg-[var(--surface)] border border-[var(--border-subtle)] hover:border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-40 transition-colors flex items-center gap-1 cursor-pointer"
            >
              <ChevronLeft size={14} strokeWidth={1.5} />
              <span>Previous</span>
            </button>

            <span className="px-2 font-mono text-[var(--text-primary)] text-xs tabular-nums">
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
              className="h-9 px-3 rounded-[8px] bg-[var(--surface)] border border-[var(--border-subtle)] hover:border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-40 transition-colors flex items-center gap-1 cursor-pointer"
            >
              <span>Next</span>
              <ChevronRight size={14} strokeWidth={1.5} />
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
    <div className="divide-y divide-[var(--border-subtle)] rounded-[14px] border border-[var(--border-subtle)] bg-[var(--surface)] overflow-hidden">
      {Array.from({ length: 8 }).map((_, i) => (
        <div key={i} className="flex items-center justify-between gap-4 p-3.5">
          <div className="flex items-center gap-4 flex-1">
            <div className="w-7 h-5 bg-[var(--surface-elevated)] rounded" />
            <div className="w-12 h-12 sm:w-14 sm:h-14 bg-[var(--surface-elevated)] rounded-[8px] shrink-0" />
            <div className="space-y-2 flex-1 max-w-xs">
              <div className="h-4 bg-[var(--surface-elevated)] rounded w-3/4" />
              <div className="h-3 bg-[var(--surface-elevated)]/60 rounded w-1/2" />
            </div>
          </div>
          <div className="w-16 h-4 bg-[var(--surface-elevated)] rounded hidden sm:block" />
        </div>
      ))}
    </div>
  );
}

function CoverGridSkeleton() {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
      {Array.from({ length: 10 }).map((_, i) => (
        <div
          key={i}
          className="bg-[var(--surface)] rounded-[12px] overflow-hidden border border-[var(--border-subtle)] flex flex-col"
        >
          <div className="aspect-square bg-[var(--surface-elevated)] w-full" />
          <div className="p-3 space-y-2">
            <div className="h-3.5 bg-[var(--surface-elevated)] rounded w-4/5" />
            <div className="h-2.5 bg-[var(--surface-elevated)]/60 rounded w-3/5" />
          </div>
        </div>
      ))}
    </div>
  );
}

