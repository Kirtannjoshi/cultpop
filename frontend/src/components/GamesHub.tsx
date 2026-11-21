'use client';

import { useState, useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  Gamepad2,
  Sparkles,
  Play,
  Star,
  Monitor,
  Check,
  Plus,
  Search,
  ChevronRight,
  ChevronLeft,
  Flame,
  Trophy,
  Gift,
  Compass,
  ExternalLink,
  Filter,
  RotateCcw,
  Tag,
  Clock,
  Layers,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { IGDBGameItem } from '@/lib/igdb';
import { isCuratedExclusive } from '@/lib/config/curatedGames';
import { VideoPlayer } from './VideoPlayer';
import { QuickLogModal } from './QuickLogModal';

interface GameCarouselProps {
  title: string;
  subtitle: string;
  badge: {
    icon: React.ReactNode;
    label: string;
    color: string;
  };
  games: IGDBGameItem[];
  backlogMap: Record<string | number, boolean>;
  onToggleBacklog: (game: IGDBGameItem, e: React.MouseEvent) => void;
  onQuickLog: (game: IGDBGameItem) => void;
  showRank?: boolean;
  isEpicFree?: boolean;
  isPs5?: boolean;
}

function GameCarousel({
  title,
  subtitle,
  badge,
  games,
  backlogMap,
  onToggleBacklog,
  onQuickLog,
  showRank = false,
  isEpicFree = false,
  isPs5 = false,
}: GameCarouselProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  const scroll = (direction: 'left' | 'right') => {
    if (containerRef.current) {
      const scrollAmount = direction === 'left' ? -500 : 500;
      containerRef.current.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    }
  };

  if (!games || games.length === 0) return null;

  return (
    <section className="space-y-4">
      {/* Section Header with Controls */}
      <div className="flex items-end justify-between border-b border-[#241F1A] pb-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono uppercase tracking-widest font-bold border ${badge.color}`}
            >
              {badge.icon}
              {badge.label}
            </span>
            <span className="text-xs font-mono text-[#9E968B]">({games.length} titles)</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black font-display tracking-tight text-[#F4EFEA]">
            {title}
          </h2>
          <p className="text-xs text-[#9E968B] max-w-xl">{subtitle}</p>
        </div>

        {/* Desktop Carousel Navigation Arrows */}
        <div className="hidden sm:flex items-center gap-2 pb-1">
          <button
            onClick={() => scroll('left')}
            className="p-2 rounded-xl bg-[#141210] hover:bg-[#1C1916] border border-[#241F1A] text-[#9E968B] hover:text-[#F4EFEA] transition-colors cursor-pointer"
            aria-label="Scroll left"
          >
            <ChevronLeft size={16} />
          </button>
          <button
            onClick={() => scroll('right')}
            className="p-2 rounded-xl bg-[#141210] hover:bg-[#1C1916] border border-[#241F1A] text-[#9E968B] hover:text-[#F4EFEA] transition-colors cursor-pointer"
            aria-label="Scroll right"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      {/* Snap Carousel */}
      <div
        ref={containerRef}
        className="flex gap-4 overflow-x-auto scrollbar-hide snap-x scroll-smooth pb-3 pt-1 -mx-4 px-4 sm:mx-0 sm:px-0"
      >
        {games.map((game, index) => {
          const inBacklog = !!backlogMap[game.id];
          const isExclusive = isCuratedExclusive(game.id);

          return (
            <motion.div
              key={game.id}
              whileTap={{ scale: 0.96 }}
              className="snap-start flex-none w-[170px] sm:w-[195px] md:w-[215px] flex flex-col justify-between bg-[#141210] border border-[#241F1A] hover:border-[#FF4B2B]/50 rounded-2xl overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-xl shadow-md group"
            >
              <div>
                {/* Clickable Image & Header Link */}
                <Link href={`/game/${game.id}`} className="block focus:outline-none relative">
                  {/* Game Box Art (3:4 ratio) */}
                  <div className="aspect-[3/4] w-full bg-[#0E0C0A] relative overflow-hidden">
                    {game.coverUrl ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={game.coverUrl}
                        alt={game.name}
                        loading="lazy"
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center p-3 text-[#9E968B]">
                        <Gamepad2 size={32} />
                        <span className="text-[10px] text-center mt-2 font-bold">{game.name}</span>
                      </div>
                    )}

                    {/* WCAG AA Dark Scrim */}
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0B0A09] via-transparent to-black/40" />

                    {/* Top Badges */}
                    <div className="absolute top-2 left-2 right-2 flex items-center justify-between gap-1 z-10">
                      {showRank && (
                        <span className="px-2 py-0.5 rounded-md bg-[#0B0A09]/90 text-white font-mono text-[10px] font-black border border-white/10 shadow-sm">
                          #{String(index + 1).padStart(2, '0')}
                        </span>
                      )}

                      {isEpicFree && (
                        <span className="px-2 py-0.5 rounded-md bg-emerald-500 text-black font-mono text-[10px] font-black uppercase tracking-wider shadow-md">
                          FREE
                        </span>
                      )}

                      {isPs5 && (
                        <span className="px-2 py-0.5 rounded-md bg-blue-600/90 text-white font-mono text-[9px] font-bold uppercase tracking-wider">
                          PS5
                        </span>
                      )}

                      {game.rating && (
                        <span className="ml-auto px-1.5 py-0.5 rounded-md bg-black/85 text-amber-400 text-[10px] font-bold border border-white/10 flex items-center gap-0.5 font-mono shadow-sm">
                          <Star size={9} fill="currentColor" /> {game.rating}%
                        </span>
                      )}
                    </div>

                    {/* Curated Exclusive Pill */}
                    {isExclusive && (
                      <div className="absolute bottom-2 left-2 z-10">
                        <span className="px-2 py-0.5 rounded-md bg-[#FF4B2B] text-black font-mono text-[9px] font-extrabold uppercase tracking-wider shadow-sm">
                          Exclusive
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Title & Studio Info */}
                  <div className="p-3 space-y-1">
                    <h3
                      className="text-xs font-bold text-[#F4EFEA] group-hover:text-[#FF4B2B] truncate transition-colors"
                      title={game.name}
                    >
                      {game.name}
                    </h3>
                    <p className="text-[10px] text-[#9E968B] truncate">
                      {game.developers?.[0] || game.publishers?.[0] || 'Studio'}
                    </p>
                    <div className="flex items-center justify-between text-[10px] text-[#9E968B] pt-0.5 font-mono">
                      <span>
                        {game.releaseYear ||
                          (game.releaseDate ? game.releaseDate.split('-')[0] : '2024')}
                      </span>
                      <span className="text-[#C2BCB2] font-sans truncate max-w-[90px] text-right">
                        {game.genres?.[0] || 'Game'}
                      </span>
                    </div>
                  </div>
                </Link>
              </div>

              {/* Action Cluster: Quick Log + Backlog Toggle + Storefront Link */}
              <div className="px-3 pb-3 pt-0 flex items-center gap-1.5 border-t border-[#1C1916]">
                <button
                  onClick={() => onQuickLog(game)}
                  className="p-1.5 rounded-lg bg-[#1C1916] hover:bg-[#241F1A] border border-[#241F1A] text-[#9E968B] hover:text-amber-400 transition-colors cursor-pointer"
                  title="Quick Log & Rate"
                >
                  <Star size={13} />
                </button>

                <button
                  onClick={(e) => onToggleBacklog(game, e)}
                  className={`flex-1 py-1.5 px-2 rounded-lg border text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-1 ${
                    inBacklog
                      ? 'bg-[#FF4B2B]/15 border-[#FF4B2B]/40 text-[#FF4B2B]'
                      : 'bg-[#1C1916] border-[#241F1A] text-[#9E968B] hover:text-[#F4EFEA] hover:bg-[#241F1A]'
                  }`}
                  title={inBacklog ? 'In Backlog' : 'Add to Backlog'}
                >
                  {inBacklog ? <Check size={11} /> : <Plus size={11} />}
                  <span>{inBacklog ? 'Backlogged' : 'Backlog'}</span>
                </button>

                {isEpicFree && game.stores?.epic ? (
                  <a
                    href={game.stores.epic}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-1.5 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 transition-colors"
                    title="Claim on Epic Games"
                  >
                    <ExternalLink size={12} />
                  </a>
                ) : game.stores?.steam ? (
                  <a
                    href={game.stores.steam}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-1.5 rounded-lg bg-[#1C1916] hover:bg-[#241F1A] border border-[#241F1A] text-[#9E968B] hover:text-[#F4EFEA] transition-colors"
                    title="View on Steam"
                  >
                    <ExternalLink size={12} />
                  </a>
                ) : null}
              </div>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
}

export function GamesHub() {
  const [trending, setTrending] = useState<IGDBGameItem[]>([]);
  const [topSellers, setTopSellers] = useState<IGDBGameItem[]>([]);
  const [epicFree, setEpicFree] = useState<IGDBGameItem[]>([]);
  const [ps5NewReleases, setPs5NewReleases] = useState<IGDBGameItem[]>([]);
  const [explorerGames, setExplorerGames] = useState<IGDBGameItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Spotlight State
  const [spotlightIndex, setSpotlightIndex] = useState(0);
  const [activeThumbIndex, setActiveThumbIndex] = useState(0);

  // Explorer Filters State
  const [selectedPlatform, setSelectedPlatform] = useState<string>('All');
  const [selectedGenre, setSelectedGenre] = useState<string>('All');
  const [selectedYear, setSelectedYear] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'rating' | 'newest' | 'name'>('rating');
  const [visibleCount, setVisibleCount] = useState(18);

  // Trailer Modal State
  const [activeVideoUrl, setActiveVideoUrl] = useState<string | null>(null);
  const [activeVideoTitle, setActiveVideoTitle] = useState<string>('');

  // User Backlog state
  const [backlogMap, setBacklogMap] = useState<Record<string | number, boolean>>({});

  // Quick Log Modal State
  const [isQuickLogOpen, setIsQuickLogOpen] = useState(false);
  const [quickLogItem, setQuickLogItem] = useState<{
    id: string | number;
    title: string;
    type: 'game';
    posterUrl?: string | null;
    releaseYear?: string | number | null;
    subtitle?: string | null;
  } | null>(null);

  const PLATFORMS = [
    'All',
    'PlayStation 5',
    'PC',
    'Xbox Series X|S',
    'Nintendo Switch',
    'Exclusives Only',
  ];

  const GENRES = [
    'All',
    'Action',
    'Role-playing (RPG)',
    'Adventure',
    'Shooter',
    'Strategy',
    'Indie',
    'Survival horror',
    'Sci-Fi',
    'Platform',
  ];

  const YEARS = ['All', '2026 / Upcoming', '2025', '2024', '2023', 'Classics (≤2022)'];

  useEffect(() => {
    // Load local backlog map
    try {
      const stored = localStorage.getItem('watchlist_games');
      if (stored) {
        const arr = JSON.parse(stored);
        const map: Record<string | number, boolean> = {};
        for (const id of arr) map[id] = true;
        setBacklogMap(map);
      }
    } catch {}

    async function fetchGames() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch('/api/games/discover');
        if (res.ok) {
          const data = await res.json();
          setTrending(data.trending || []);
          setTopSellers(data.topSellers || []);
          setEpicFree(data.epicFree || []);
          setPs5NewReleases(data.ps5NewReleases || []);
          setExplorerGames(data.explorerGames || []);
        } else {
          setError('Could not load gaming catalog.');
        }
      } catch (err) {
        console.warn('Games catalog fetch error:', err);
        setError('Could not connect to gaming catalog.');
      } finally {
        setLoading(false);
      }
    }
    fetchGames();
  }, []);

  // Spotlight items pool
  const spotlightPool = useMemo(() => {
    const pool = [...topSellers, ...ps5NewReleases, ...trending];
    const seen = new Set();
    const deduped: IGDBGameItem[] = [];
    for (const g of pool) {
      if (!seen.has(g.id)) {
        seen.add(g.id);
        deduped.push(g);
      }
    }
    return deduped.slice(0, 8);
  }, [topSellers, ps5NewReleases, trending]);

  const currentSpotlight = spotlightPool[spotlightIndex] || null;

  const currentScreenshots = currentSpotlight
    ? [
        currentSpotlight.artworkUrl || currentSpotlight.coverUrl || '',
        ...(currentSpotlight.screenshots || []).slice(0, 4),
      ].filter(Boolean)
    : [];

  const handleToggleBacklog = async (game: IGDBGameItem, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    const isCurrentlyIn = !!backlogMap[game.id];
    const list = JSON.parse(localStorage.getItem('watchlist_games') || '[]');
    let updated: (number | string)[];

    if (isCurrentlyIn) {
      updated = list.filter((id: any) => id !== game.id);
      toast.success(`Removed "${game.name}" from Backlog`);
    } else {
      updated = [...list, game.id];
      const metaStore = JSON.parse(localStorage.getItem('cultpop_media_metadata') || '{}');
      metaStore[String(game.id)] = {
        id: game.id,
        title: game.name,
        posterUrl: game.coverUrl,
        releaseYear:
          game.releaseYear || (game.releaseDate ? game.releaseDate.split('-')[0] : null),
        subtitle: game.developers?.[0] || 'Video Game',
        type: 'game',
      };
      localStorage.setItem('cultpop_media_metadata', JSON.stringify(metaStore));
      toast.success(`Added "${game.name}" to Backlog`);
    }

    localStorage.setItem('watchlist_games', JSON.stringify(updated));
    setBacklogMap((prev) => ({ ...prev, [game.id]: !isCurrentlyIn }));
    window.dispatchEvent(new Event('storage'));
  };

  const handleQuickLog = (game: IGDBGameItem) => {
    setQuickLogItem({
      id: game.id,
      title: game.name,
      type: 'game',
      posterUrl: game.coverUrl || null,
      releaseYear:
        game.releaseYear || (game.releaseDate ? game.releaseDate.split('-')[0] : null),
      subtitle: game.developers?.[0] || game.publishers?.[0] || 'Video Game',
    });
    setIsQuickLogOpen(true);
  };

  // Filtered & Sorted Game Explorer
  const filteredExplorerGames = useMemo(() => {
    let list = [...explorerGames];

    // 1. Search filter
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (g) =>
          g.name.toLowerCase().includes(q) ||
          g.developers?.some((d) => d.toLowerCase().includes(q)) ||
          g.publishers?.some((p) => p.toLowerCase().includes(q)) ||
          g.genres?.some((gn) => gn.toLowerCase().includes(q))
      );
    }

    // 2. Platform filter
    if (selectedPlatform === 'Exclusives Only') {
      list = list.filter((g) => isCuratedExclusive(g.id));
    } else if (selectedPlatform !== 'All') {
      list = list.filter((g) =>
        g.platforms?.some((p) => p.toLowerCase().includes(selectedPlatform.toLowerCase()))
      );
    }

    // 3. Genre filter
    if (selectedGenre !== 'All') {
      list = list.filter((g) =>
        g.genres?.some((gn) => gn.toLowerCase().includes(selectedGenre.toLowerCase()))
      );
    }

    // 4. Year filter
    if (selectedYear === '2026 / Upcoming') {
      list = list.filter(
        (g) =>
          g.releaseYear === '2026' || (g.releaseDate && g.releaseDate.startsWith('2026'))
      );
    } else if (selectedYear === '2025') {
      list = list.filter(
        (g) =>
          g.releaseYear === '2025' || (g.releaseDate && g.releaseDate.startsWith('2025'))
      );
    } else if (selectedYear === '2024') {
      list = list.filter(
        (g) =>
          g.releaseYear === '2024' || (g.releaseDate && g.releaseDate.startsWith('2024'))
      );
    } else if (selectedYear === '2023') {
      list = list.filter(
        (g) =>
          g.releaseYear === '2023' || (g.releaseDate && g.releaseDate.startsWith('2023'))
      );
    } else if (selectedYear === 'Classics (≤2022)') {
      list = list.filter((g) => {
        const yr = Number(
          g.releaseYear || (g.releaseDate ? g.releaseDate.split('-')[0] : 2022)
        );
        return yr <= 2022;
      });
    }

    // 5. Sort By
    if (sortBy === 'rating') {
      list.sort(
        (a, b) => (b.rating || b.totalRating || 0) - (a.rating || a.totalRating || 0)
      );
    } else if (sortBy === 'newest') {
      list.sort((a, b) => {
        const dateA = a.releaseDate ? new Date(a.releaseDate).getTime() : 0;
        const dateB = b.releaseDate ? new Date(b.releaseDate).getTime() : 0;
        return dateB - dateA;
      });
    } else if (sortBy === 'name') {
      list.sort((a, b) => a.name.localeCompare(b.name));
    }

    return list;
  }, [explorerGames, searchQuery, selectedPlatform, selectedGenre, selectedYear, sortBy]);

  const visibleExplorerGames = useMemo(() => {
    return filteredExplorerGames.slice(0, visibleCount);
  }, [filteredExplorerGames, visibleCount]);

  const resetFilters = () => {
    setSelectedPlatform('All');
    setSelectedGenre('All');
    setSelectedYear('All');
    setSearchQuery('');
    setSortBy('rating');
    setVisibleCount(18);
  };

  if (loading) {
    return (
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-pulse">
        <div className="h-8 bg-[#181512] rounded-xl w-48" />
        <div className="h-[420px] bg-[#181512] rounded-3xl" />
        <div className="space-y-4">
          <div className="h-6 bg-[#181512] rounded-lg w-64" />
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-4">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="aspect-[3/4] bg-[#181512] rounded-2xl" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-16 animate-fadeIn relative pb-28 text-[#F2EDE4]">
      {/* Editorial Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#241F1A] pb-5">
        <div className="space-y-1">
          <span className="text-[10px] font-mono uppercase tracking-widest text-[#9E968B]">
            Interactive Media
          </span>
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight font-display text-[#F4EFEA]">
            Games
          </h1>
          <p className="text-xs text-[#9E968B] max-w-xl">
            Live store top sellers, Steam trending titles, PlayStation 5 premieres, and free
            promotions curated across gaming culture.
          </p>
        </div>
      </div>

      {/* 🎮 EDITORIAL WIDESCREEN CINEMATIC SPOTLIGHT */}
      {currentSpotlight && (
        <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-[#0E0C0A] shadow-2xl group">
          {/* Background High-Res Artwork/Screenshot */}
          <div className="absolute inset-0 z-0 overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={
                currentScreenshots[activeThumbIndex] ||
                currentSpotlight.artworkUrl ||
                currentSpotlight.coverUrl
              }
              alt={currentSpotlight.name}
              className="w-full h-full object-cover object-center filter brightness-[0.55] contrast-[1.08] transition-transform duration-1000 group-hover:scale-102"
            />
            {/* Layered Obsidian Overlays */}
            <div className="absolute inset-0 bg-gradient-to-t from-[#0B0A09] via-[#0B0A09]/70 to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-r from-[#0B0A09] via-[#0B0A09]/65 to-transparent hidden md:block" />
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-transparent via-[#0B0A09]/30 to-[#0B0A09]/80" />
          </div>

          {/* Foreground Editorial Content */}
          <div className="relative z-10 p-6 sm:p-8 lg:p-12 min-h-[440px] sm:min-h-[500px] flex flex-col justify-between">
            {/* Top Bar: Kicker + Rating Badge + Minimalist Carousel Switchers */}
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#141210]/90 backdrop-blur-md border border-white/10 text-[#FF4B2B] text-[10px] font-mono uppercase tracking-widest font-bold">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#FF4B2B] animate-pulse" />
                  Spotlight Game
                </span>
                {currentSpotlight.rating && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#141210]/90 backdrop-blur-md border border-white/10 text-amber-400 font-mono text-xs font-bold">
                    <Star size={12} fill="currentColor" /> {currentSpotlight.rating}% Score
                  </span>
                )}
                {isCuratedExclusive(currentSpotlight.id) && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FF4B2B]/20 text-[#FF4B2B] border border-[#FF4B2B]/40 font-mono text-[10px] font-extrabold uppercase tracking-wider">
                    Curated Exclusive
                  </span>
                )}
              </div>

              {/* Minimalist Carousel Controls */}
              {spotlightPool.length > 1 && (
                <div className="flex items-center gap-2 bg-[#141210]/90 backdrop-blur-md px-3 py-1.5 rounded-full border border-white/10">
                  <span className="text-[11px] font-mono text-[#9E968B] pr-1">
                    0{spotlightIndex + 1} / 0{spotlightPool.length}
                  </span>
                  <button
                    onClick={() => {
                      setSpotlightIndex((prev) =>
                        prev > 0 ? prev - 1 : spotlightPool.length - 1
                      );
                      setActiveThumbIndex(0);
                    }}
                    className="p-1 rounded-full hover:bg-white/10 text-[#9E968B] hover:text-[#F4EFEA] transition-colors cursor-pointer"
                    title="Previous spotlight"
                  >
                    <ChevronLeft size={14} />
                  </button>
                  <button
                    onClick={() => {
                      setSpotlightIndex((prev) =>
                        prev < spotlightPool.length - 1 ? prev + 1 : 0
                      );
                      setActiveThumbIndex(0);
                    }}
                    className="p-1 rounded-full hover:bg-white/10 text-[#9E968B] hover:text-[#F4EFEA] transition-colors cursor-pointer"
                    title="Next spotlight"
                  >
                    <ChevronRight size={14} />
                  </button>
                </div>
              )}
            </div>

            {/* Main Center-Bottom Body */}
            <div className="space-y-4 max-w-3xl pt-14 sm:pt-20">
              {/* Studio & Release Meta */}
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#9E968B] font-mono">
                <span className="text-[#F4EFEA] font-medium font-sans">
                  {currentSpotlight.developers?.[0] ||
                    currentSpotlight.publishers?.[0] ||
                    'Verified Studio'}
                </span>
                <span>•</span>
                <span>
                  {currentSpotlight.releaseYear ||
                    (currentSpotlight.releaseDate
                      ? currentSpotlight.releaseDate.split('-')[0]
                      : '2024')}
                </span>
                {currentSpotlight.platforms?.[0] && (
                  <>
                    <span>•</span>
                    <span className="text-[#C2BCB2]">
                      {currentSpotlight.platforms.slice(0, 2).join(' / ')}
                    </span>
                  </>
                )}
              </div>

              {/* Large Display Title */}
              <h2 className="text-3xl sm:text-4xl md:text-5xl font-black font-display tracking-tight text-[#F4EFEA] leading-tight">
                {currentSpotlight.name}
              </h2>

              {/* Synopsis with High Contrast */}
              <p className="text-xs sm:text-sm text-[#E6E1DA] line-clamp-2 sm:line-clamp-3 leading-relaxed max-w-2xl font-normal drop-shadow-sm">
                {currentSpotlight.summary || currentSpotlight.storyline}
              </p>

              {/* Genre Chips */}
              {currentSpotlight.genres && currentSpotlight.genres.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {currentSpotlight.genres.slice(0, 3).map((genre, idx) => (
                    <span
                      key={idx}
                      className="px-2.5 py-0.5 rounded-lg bg-[#141210]/80 backdrop-blur-md border border-[#241F1A] text-[#C2BCB2] text-[11px]"
                    >
                      {genre}
                    </span>
                  ))}
                </div>
              )}

              {/* Action Cluster: Hub Link + Quick Log + Backlog + Trailer */}
              <div className="flex flex-wrap items-center gap-3 pt-3">
                <Link
                  href={`/game/${currentSpotlight.id}`}
                  className="px-6 py-3 rounded-xl bg-[#FF4B2B] hover:bg-[#ff5d40] text-black font-extrabold text-xs uppercase tracking-wider flex items-center gap-2 shadow-lg hover:shadow-[#FF4B2B]/20 transition-all cursor-pointer active:scale-95"
                >
                  <span>Explore Game Hub</span>
                  <ChevronRight size={14} />
                </Link>

                <button
                  onClick={() => handleQuickLog(currentSpotlight)}
                  className="px-4 py-3 rounded-xl bg-[#141210]/90 hover:bg-[#1E1B17] border border-[#241F1A] hover:border-[#38312B] text-[#F4EFEA] font-bold text-xs uppercase tracking-wider flex items-center gap-2 backdrop-blur-md transition-all cursor-pointer"
                >
                  <Star size={14} className="text-amber-400" />
                  <span>Log & Rate</span>
                </button>

                <button
                  onClick={(e) => handleToggleBacklog(currentSpotlight, e)}
                  className={`p-3 rounded-xl border backdrop-blur-md transition-all cursor-pointer flex items-center gap-2 text-xs font-bold uppercase tracking-wider ${
                    backlogMap[currentSpotlight.id]
                      ? 'bg-[#FF4B2B]/20 border-[#FF4B2B] text-[#FF4B2B]'
                      : 'bg-[#141210]/90 hover:bg-[#1E1B17] border-[#241F1A] text-[#9E968B] hover:text-[#F4EFEA]'
                  }`}
                  title={backlogMap[currentSpotlight.id] ? 'In Backlog' : 'Add to Backlog'}
                >
                  {backlogMap[currentSpotlight.id] ? <Check size={15} /> : <Plus size={15} />}
                  <span className="hidden sm:inline">
                    {backlogMap[currentSpotlight.id] ? 'In Backlog' : 'Backlog'}
                  </span>
                </button>

                {currentSpotlight.trailerVideoId && (
                  <button
                    onClick={() => {
                      setActiveVideoUrl(
                        `https://www.youtube.com/watch?v=${currentSpotlight.trailerVideoId}`
                      );
                      setActiveVideoTitle(`${currentSpotlight.name} Official Trailer`);
                    }}
                    className="px-4 py-3 rounded-xl bg-black/60 hover:bg-black/90 text-[#F4EFEA] border border-white/10 hover:border-white/20 text-xs font-bold uppercase tracking-wider flex items-center gap-2 backdrop-blur-md transition-all cursor-pointer"
                  >
                    <Play size={13} fill="currentColor" />
                    <span>Watch Trailer</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════ */}
      {/* 1. 🔥 TRENDING ON STEAM                                 */}
      {/* ═══════════════════════════════════════════════════════ */}
      <GameCarousel
        title="Trending on Steam"
        subtitle="Hot community hits, top played games, and trending titles on PC."
        badge={{
          icon: <Flame size={12} className="text-[#FF4B2B]" />,
          label: 'Steam Trending',
          color: 'bg-[#FF4B2B]/10 border-[#FF4B2B]/30 text-[#FF4B2B]',
        }}
        games={trending}
        backlogMap={backlogMap}
        onToggleBacklog={handleToggleBacklog}
        onQuickLog={handleQuickLog}
      />

      {/* ═══════════════════════════════════════════════════════ */}
      {/* 2. 🏆 GLOBAL TOP SELLERS                                */}
      {/* ═══════════════════════════════════════════════════════ */}
      <GameCarousel
        title="Global Top Sellers"
        subtitle="The highest grossing and most acquired titles across major platforms."
        badge={{
          icon: <Trophy size={12} className="text-amber-400" />,
          label: 'Top Sellers',
          color: 'bg-amber-400/10 border-amber-400/30 text-amber-400',
        }}
        games={topSellers}
        backlogMap={backlogMap}
        onToggleBacklog={handleToggleBacklog}
        onQuickLog={handleQuickLog}
        showRank={true}
      />

      {/* ═══════════════════════════════════════════════════════ */}
      {/* 3. 🎁 FREE ON EPIC GAMES STORE                         */}
      {/* ═══════════════════════════════════════════════════════ */}
      {epicFree.length > 0 && (
        <GameCarousel
          title="Free on Epic Games"
          subtitle="Featured weekly free games and promotions available to claim and keep forever."
          badge={{
            icon: <Gift size={12} className="text-emerald-400" />,
            label: 'Epic Free Games',
            color: 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400',
          }}
          games={epicFree}
          backlogMap={backlogMap}
          onToggleBacklog={handleToggleBacklog}
          onQuickLog={handleQuickLog}
          isEpicFree={true}
        />
      )}

      {/* ═══════════════════════════════════════════════════════ */}
      {/* 4. 🎮 NEW ON PLAYSTATION 5 (LAST 60 DAYS)              */}
      {/* ═══════════════════════════════════════════════════════ */}
      <GameCarousel
        title="New on PlayStation 5"
        subtitle="Recent console premieres released in the last 60 days on PS5, sorted by release date."
        badge={{
          icon: <Gamepad2 size={12} className="text-blue-400" />,
          label: 'PlayStation 5',
          color: 'bg-blue-500/10 border-blue-500/30 text-blue-400',
        }}
        games={ps5NewReleases}
        backlogMap={backlogMap}
        onToggleBacklog={handleToggleBacklog}
        onQuickLog={handleQuickLog}
        isPs5={true}
      />

      {/* ═══════════════════════════════════════════════════════ */}
      {/* 5. 🧭 CULTPOP GAME EXPLORER (FILTERS & PAGINATION)      */}
      {/* ═══════════════════════════════════════════════════════ */}
      <section className="space-y-6 pt-6 border-t border-[#241F1A]">
        {/* Explorer Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono uppercase tracking-widest font-bold border bg-[#FF4B2B]/10 border-[#FF4B2B]/30 text-[#FF4B2B]">
                <Compass size={12} />
                Game Catalog
              </span>
              <span className="text-xs font-mono text-[#9E968B]">
                Showing {visibleExplorerGames.length} of {filteredExplorerGames.length} titles
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black font-display tracking-tight text-[#F4EFEA]">
              Game Explorer
            </h2>
            <p className="text-xs text-[#9E968B] max-w-xl">
              Filter by gaming platform, genre taxonomy, or release year with instant client-side
              filtering and pagination.
            </p>
          </div>

          {/* Search Input & Sort Dropdown */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative min-w-[220px]">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search titles or studios..."
                className="w-full bg-[#141210] border border-[#241F1A] focus:border-[#FF4B2B] rounded-xl pl-9 pr-4 py-2 text-xs text-[#F4EFEA] placeholder-[#9E968B] outline-none transition-colors"
              />
              <Search size={14} className="absolute left-3 top-2.5 text-[#9E968B]" />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-2.5 text-[#9E968B] hover:text-white text-xs cursor-pointer"
                >
                  ✕
                </button>
              )}
            </div>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="bg-[#141210] border border-[#241F1A] text-xs font-mono text-[#F4EFEA] rounded-xl px-3 py-2 outline-none cursor-pointer"
            >
              <option value="rating">Sort: Highest Rated</option>
              <option value="newest">Sort: Newest First</option>
              <option value="name">Sort: Title (A-Z)</option>
            </select>
          </div>
        </div>

        {/* Filter Controls Panel */}
        <div className="bg-[#141210] border border-[#241F1A] rounded-2xl p-4 space-y-3">
          {/* Platforms */}
          <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide py-0.5">
            <span className="text-[10px] font-mono uppercase tracking-wider text-[#9E968B] whitespace-nowrap min-w-[65px]">
              Platform:
            </span>
            <div className="flex items-center gap-1.5 flex-nowrap">
              {PLATFORMS.map((platform) => (
                <button
                  key={platform}
                  onClick={() => setSelectedPlatform(platform)}
                  className={`px-3 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer whitespace-nowrap ${
                    selectedPlatform === platform
                      ? 'bg-[#FF4B2B] text-black font-extrabold shadow-sm'
                      : 'bg-[#1C1916] text-[#9E968B] hover:text-[#F4EFEA] border border-[#241F1A]'
                  }`}
                >
                  {platform}
                </button>
              ))}
            </div>
          </div>

          {/* Genres */}
          <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide py-0.5">
            <span className="text-[10px] font-mono uppercase tracking-wider text-[#9E968B] whitespace-nowrap min-w-[65px]">
              Genre:
            </span>
            <div className="flex items-center gap-1.5 flex-nowrap">
              {GENRES.map((genre) => (
                <button
                  key={genre}
                  onClick={() => setSelectedGenre(genre)}
                  className={`px-3 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer whitespace-nowrap ${
                    selectedGenre === genre
                      ? 'bg-[#F4EFEA] text-black font-extrabold'
                      : 'bg-[#1C1916] text-[#9E968B] hover:text-[#F4EFEA] border border-[#241F1A]'
                  }`}
                >
                  {genre}
                </button>
              ))}
            </div>
          </div>

          {/* Release Years */}
          <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide py-0.5">
            <span className="text-[10px] font-mono uppercase tracking-wider text-[#9E968B] whitespace-nowrap min-w-[65px]">
              Era:
            </span>
            <div className="flex items-center gap-1.5 flex-nowrap">
              {YEARS.map((year) => (
                <button
                  key={year}
                  onClick={() => setSelectedYear(year)}
                  className={`px-3 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer whitespace-nowrap ${
                    selectedYear === year
                      ? 'bg-[#F4EFEA] text-black font-extrabold'
                      : 'bg-[#1C1916] text-[#9E968B] hover:text-[#F4EFEA] border border-[#241F1A]'
                  }`}
                >
                  {year}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Explorer Games Grid */}
        {visibleExplorerGames.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
            {visibleExplorerGames.map((game) => {
              const inBacklog = !!backlogMap[game.id];
              const isExclusive = isCuratedExclusive(game.id);

              return (
                <motion.div
                  key={game.id}
                  whileTap={{ scale: 0.96 }}
                  className="flex flex-col justify-between bg-[#141210] border border-[#241F1A] hover:border-[#FF4B2B]/40 rounded-2xl overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-xl shadow-md group"
                >
                  <div>
                    <Link href={`/game/${game.id}`} className="block focus:outline-none">
                      {/* Box Art */}
                      <div className="aspect-[3/4] w-full bg-[#0E0C0A] relative overflow-hidden">
                        {game.coverUrl ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={game.coverUrl}
                            alt={game.name}
                            loading="lazy"
                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                        ) : (
                          <div className="w-full h-full flex flex-col items-center justify-center p-3 text-[#9E968B]">
                            <Gamepad2 size={28} />
                            <span className="text-[10px] text-center mt-2 font-bold">
                              {game.name}
                            </span>
                          </div>
                        )}

                        {/* WCAG AA Scrim */}
                        <div className="absolute inset-0 bg-gradient-to-t from-[#0B0A09] via-transparent to-black/30" />

                        {/* Rating Badge */}
                        {game.rating && (
                          <div className="absolute top-2 right-2 z-10 px-1.5 py-0.5 rounded-md bg-black/85 text-amber-400 text-[10px] font-bold border border-white/10 flex items-center gap-0.5 shadow-sm font-mono">
                            <Star size={9} fill="currentColor" /> {game.rating}%
                          </div>
                        )}

                        {/* Exclusive Tag */}
                        {isExclusive && (
                          <div className="absolute top-2 left-2 z-10">
                            <span className="px-1.5 py-0.5 rounded-md bg-[#FF4B2B] text-black font-mono text-[9px] font-black uppercase">
                              Exclusive
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Metadata */}
                      <div className="p-3 space-y-1">
                        <h3
                          className="text-xs font-bold text-[#F4EFEA] group-hover:text-[#FF4B2B] truncate transition-colors"
                          title={game.name}
                        >
                          {game.name}
                        </h3>
                        <p className="text-[10px] text-[#9E968B] truncate">
                          {game.developers?.[0] || game.publishers?.[0] || 'Studio'}
                        </p>
                        <div className="flex items-center justify-between text-[10px] text-[#9E968B] pt-0.5 font-mono">
                          <span>
                            {game.releaseYear ||
                              (game.releaseDate ? game.releaseDate.split('-')[0] : '2024')}
                          </span>
                          <span className="text-[#C2BCB2] font-sans truncate max-w-[85px] text-right">
                            {game.genres?.[0] || 'Game'}
                          </span>
                        </div>
                      </div>
                    </Link>
                  </div>

                  {/* Actions */}
                  <div className="px-3 pb-3 pt-0 flex items-center gap-1.5 border-t border-[#1C1916]">
                    <button
                      onClick={() => handleQuickLog(game)}
                      className="p-1.5 rounded-lg bg-[#1C1916] hover:bg-[#241F1A] border border-[#241F1A] text-[#9E968B] hover:text-amber-400 transition-colors cursor-pointer"
                      title="Quick Log"
                    >
                      <Star size={13} />
                    </button>

                    <button
                      onClick={(e) => handleToggleBacklog(game, e)}
                      className={`flex-1 py-1.5 px-2 rounded-lg border text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-1 ${
                        inBacklog
                          ? 'bg-[#FF4B2B]/15 border-[#FF4B2B]/40 text-[#FF4B2B]'
                          : 'bg-[#1C1916] border-[#241F1A] text-[#9E968B] hover:text-[#F4EFEA] hover:bg-[#241F1A]'
                      }`}
                      title={inBacklog ? 'In Backlog' : 'Add to Backlog'}
                    >
                      {inBacklog ? <Check size={11} /> : <Plus size={11} />}
                      <span>{inBacklog ? 'In Backlog' : 'Backlog'}</span>
                    </button>
                  </div>
                </motion.div>
              );
            })}
          </div>
        ) : (
          <div className="py-16 text-center text-xs text-[#9E968B] bg-[#141210] rounded-2xl border border-[#241F1A] space-y-3">
            <p>No games found matching your current filter criteria.</p>
            <button
              onClick={resetFilters}
              className="px-4 py-2 rounded-xl bg-[#1C1916] hover:bg-[#241F1A] border border-[#241F1A] text-xs font-bold text-[#F4EFEA] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw size={13} />
              <span>Reset Filters</span>
            </button>
          </div>
        )}

        {/* Pagination / Load More */}
        {visibleCount < filteredExplorerGames.length && (
          <div className="pt-4 flex justify-center">
            <button
              onClick={() => setVisibleCount((prev) => prev + 18)}
              className="px-8 py-3 rounded-xl bg-[#1C1916] hover:bg-[#241F1A] border border-[#241F1A] hover:border-[#38312B] text-xs font-extrabold uppercase tracking-wider text-[#F4EFEA] transition-all cursor-pointer shadow-md hover:shadow-lg flex items-center gap-2"
            >
              <span>
                Load More Games ({filteredExplorerGames.length - visibleCount} remaining)
              </span>
              <ChevronRight size={14} />
            </button>
          </div>
        )}
      </section>

      {/* ═══════════════════════════════════════════════════════ */}
      {/* 🎬 GAMEPLAY TRAILER LIGHTBOX MODAL                      */}
      {/* ═══════════════════════════════════════════════════════ */}
      {activeVideoUrl &&
        typeof document !== 'undefined' &&
        createPortal(
          <div className="fixed inset-0 z-[100] overflow-y-auto" role="dialog" aria-modal="true">
            <div
              className="fixed inset-0 bg-black/85 backdrop-blur-xl transition-opacity"
              onClick={() => setActiveVideoUrl(null)}
            />
            <div className="flex min-h-full items-center justify-center p-3 sm:p-4">
              <div
                className="relative w-full max-w-4xl bg-[#161311] border border-white/10 rounded-3xl overflow-hidden shadow-2xl space-y-3 my-auto animate-fadeIn"
                onClick={(e) => e.stopPropagation()}
              >
                <VideoPlayer
                  src={activeVideoUrl}
                  title={activeVideoTitle}
                  onClose={() => setActiveVideoUrl(null)}
                  onChangeSource={() => {
                    window.open(activeVideoUrl, '_blank');
                  }}
                />
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* ═══════════════════════════════════════════════════════ */}
      {/* ⭐ QUICK LOG MODAL                                     */}
      {/* ═══════════════════════════════════════════════════════ */}
      <QuickLogModal
        isOpen={isQuickLogOpen}
        onClose={() => {
          setIsQuickLogOpen(false);
          setQuickLogItem(null);
        }}
        item={quickLogItem}
      />
    </div>
  );
}