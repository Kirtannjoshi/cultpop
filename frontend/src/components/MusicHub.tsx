'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  Disc,
  TrendingUp,
  Play,
  Pause,
  ExternalLink,
  Music2,
  Flame,
  Sparkles,
  ChevronRight,
  ChevronLeft,
  Globe,
  Star,
  ArrowLeft,
  Plus,
  Check,
  Disc3,
  Volume2
} from 'lucide-react';
import toast from 'react-hot-toast';
import { CultPopMusicItem } from '@/lib/services/musicReleaseService';
import { NormalizedMediaItem } from '@/lib/types/mediaSchema';
import { MusicCoverCard } from './MusicCoverCard';
import { QuickLogModal } from './QuickLogModal';

type ViewAllType = 'streams' | 'popular' | 'releases' | null;

export function MusicHub() {
  const [notableReleases, setNotableReleases] = useState<CultPopMusicItem[]>([]);
  const [newSongs, setNewSongs] = useState<CultPopMusicItem[]>([]);
  const [newAlbums, setNewAlbums] = useState<CultPopMusicItem[]>([]);
  const [trending, setTrending] = useState<CultPopMusicItem[]>([]);
  const [youtubeCharts, setYoutubeCharts] = useState<CultPopMusicItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Spotlight Release Index
  const [spotlightIndex, setSpotlightIndex] = useState(0);

  // Regional Charts State
  const [selectedRegion, setSelectedRegion] = useState<'global' | 'us' | 'in' | 'gb'>('global');
  const [regionalItems, setRegionalItems] = useState<NormalizedMediaItem[]>([]);
  const [loadingRegional, setLoadingRegional] = useState(false);

  // "See all" expanded view mode
  const [viewAllSection, setViewAllSection] = useState<ViewAllType>(null);

  // Quick Log Modal State
  const [isQuickLogOpen, setIsQuickLogOpen] = useState(false);
  const [quickLogItem, setQuickLogItem] = useState<{
    id: string | number;
    title: string;
    type: 'music';
    posterUrl?: string | null;
    releaseYear?: string | number | null;
    subtitle?: string | null;
  } | null>(null);

  // Audio Preview Player State
  const [playingItemId, setPlayingItemId] = useState<string | null>(null);
  const [playingTrackTitle, setPlayingTrackTitle] = useState<string>('');
  const [playingTrackArtist, setPlayingTrackArtist] = useState<string>('');
  const [playingTrackArtwork, setPlayingTrackArtwork] = useState<string>('');
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Fetch Discover Catalog
  useEffect(() => {
    async function fetchMusicCatalog() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch('/api/music/discover');
        if (res.ok) {
          const data = await res.json();
          setNotableReleases(data.notableReleases || data.newAlbums || []);
          setNewSongs(data.newSongs || []);
          setNewAlbums(data.newAlbums || []);
          setTrending(data.trending || []);
          setYoutubeCharts(data.youtubeCharts || []);
        } else {
          setError('Failed to fetch music releases.');
        }
      } catch {
        setError('Failed to connect to music catalog.');
      } finally {
        setLoading(false);
      }
    }

    fetchMusicCatalog();

    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
      }
    };
  }, []);

  // Fetch Regional Charts when region changes
  const loadRegionalCharts = useCallback(async (region: string) => {
    setLoadingRegional(true);
    try {
      const res = await fetch(`/api/music/charts?chart=top-songs&region=${region}&limit=10`);
      if (res.ok) {
        const data = await res.json();
        setRegionalItems(data.items || []);
      }
    } catch {
      // ignore
    } finally {
      setLoadingRegional(false);
    }
  }, []);

  useEffect(() => {
    loadRegionalCharts(selectedRegion);
  }, [selectedRegion, loadRegionalCharts]);

  // Audio Preview Playback Handler
  const handlePlayAudio = (item: CultPopMusicItem | { id: string; title: string; artist?: string; artwork?: string; previewUrl?: string; sourceIds?: any }, e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }

    const artistName = 'artist' in item ? item.artist : (item as any).creators?.join(', ') || '';
    const artworkUrl = 'artwork' in item ? item.artwork : (item as any).cover || '';

    if (playingItemId === item.id && isPlaying) {
      if (audioRef.current) {
        audioRef.current.pause();
        setIsPlaying(false);
      }
      return;
    }

    if (audioRef.current) {
      audioRef.current.pause();
    }

    if (item.previewUrl) {
      const audio = new Audio(item.previewUrl);
      audio.volume = 0.5;
      audio.play();
      audioRef.current = audio;
      setPlayingItemId(String(item.id));
      setPlayingTrackTitle(item.title);
      setPlayingTrackArtist(artistName || '');
      setPlayingTrackArtwork(artworkUrl || '');
      setIsPlaying(true);
      audio.onended = () => setIsPlaying(false);
    } else if (item.sourceIds?.itunes) {
      fetch(`https://itunes.apple.com/lookup?id=${item.sourceIds.itunes}&entity=song&limit=1`)
        .then((res) => res.json())
        .then((data) => {
          const song = data.results?.find((r: any) => r.wrapperType === 'track');
          if (song?.previewUrl) {
            const audio = new Audio(song.previewUrl);
            audio.volume = 0.5;
            audio.play();
            audioRef.current = audio;
            setPlayingItemId(String(item.id));
            setPlayingTrackTitle(song.trackName || item.title);
            setPlayingTrackArtist(artistName || song.artistName || '');
            setPlayingTrackArtwork(artworkUrl || song.artworkUrl100 || '');
            setIsPlaying(true);
            audio.onended = () => setIsPlaying(false);
          } else {
            toast.error('Preview audio not available');
          }
        })
        .catch(() => toast.error('Could not load audio'));
    } else {
      toast.error('Audio preview not available for this release');
    }
  };

  const spotlightPool = notableReleases.length > 0 ? notableReleases.slice(0, 6) : newAlbums.slice(0, 6);
  const spotlightItem = spotlightPool[spotlightIndex] || notableReleases[0] || newAlbums[0];
  const isSpotlightPlaying = spotlightItem && playingItemId === spotlightItem.id && isPlaying;

  // Curated lists for sections
  const topStreams = youtubeCharts.length > 0 ? youtubeCharts : trending.length > 0 ? trending : notableReleases;
  const popularTracks = trending.length > 0 ? trending : newSongs;
  const albumReleases = newAlbums.length > 0 ? newAlbums : notableReleases;

  const REGIONS = [
    { id: 'global' as const, label: 'Global', flag: '🌍' },
    { id: 'us' as const, label: 'United States', flag: '🇺🇸' },
    { id: 'in' as const, label: 'India', flag: '🇮🇳' },
    { id: 'gb' as const, label: 'United Kingdom', flag: '🇬🇧' },
  ];

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-12 animate-pulse">
        <div className="h-72 w-full bg-white/5 rounded-3xl border border-white/10" />
        <div className="space-y-4">
          <div className="h-6 w-48 bg-white/5 rounded-lg" />
          <div className="flex gap-4 overflow-hidden">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="w-48 aspect-square bg-white/5 rounded-2xl shrink-0 border border-white/5" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  // ═══════════════════════════════════════════════════════════════════════
  // "SEE ALL" FULL VIEW OVERLAY (Calm, Focused, Uncluttered)
  // ═══════════════════════════════════════════════════════════════════════
  if (viewAllSection) {
    const listToRender =
      viewAllSection === 'streams'
        ? topStreams
        : viewAllSection === 'popular'
        ? popularTracks
        : albumReleases;

    const title =
      viewAllSection === 'streams'
        ? 'Top Streams'
        : viewAllSection === 'popular'
        ? 'Popular Right Now'
        : 'New Releases';

    const subtitle =
      viewAllSection === 'streams'
        ? 'Most streamed tracks worldwide across charts'
        : viewAllSection === 'popular'
        ? 'Trending viral tracks and rising hits'
        : 'Fresh studio albums, LPs, and new releases';

    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-fadeIn">
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <button
            onClick={() => setViewAllSection(null)}
            className="flex items-center gap-2 text-xs font-bold text-neutral-400 hover:text-white transition cursor-pointer"
          >
            <ArrowLeft size={16} />
            <span>Back to Music Hub</span>
          </button>
          <span className="text-xs text-neutral-500 font-mono">
            {listToRender.length} Titles
          </span>
        </div>

        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-[#F4EFEA] font-display">
            {title}
          </h1>
          <p className="text-xs sm:text-sm text-neutral-400 mt-1">
            {subtitle}
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4 sm:gap-6">
          {listToRender.map((item, idx) => (
            <div key={`${item.id}-${idx}`} className="w-full">
              <MusicCoverCard
                item={item}
                rank={idx + 1}
                isPlaying={playingItemId === String(item.id) && isPlaying}
                onPlayToggle={handlePlayAudio}
              />
            </div>
          ))}
        </div>
      </div>
    );
  }

  // ═══════════════════════════════════════════════════════════════════════
  // SPOTIFY / APPLE MUSIC STYLE CURATED HUB
  // ═══════════════════════════════════════════════════════════════════════
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-12 sm:space-y-16 pb-28 animate-fadeIn">

      {/* ── 1. SPOTLIGHT VINYL RELEASE ─────────────────────────────────── */}
      {spotlightItem && (
        <section aria-label="Spotlight Album" className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-white/5 via-white/[0.02] to-transparent border border-white/10 p-6 sm:p-8 lg:p-10 shadow-2xl backdrop-blur-xl group">
          <div className="absolute top-0 right-1/4 w-96 h-96 bg-[#1ED760]/10 rounded-full blur-[100px] pointer-events-none" />

          <div className="relative z-10 flex flex-col lg:flex-row items-center justify-between gap-8 lg:gap-12">
            {/* Interactive Vinyl Sleeve Presentation */}
            <div className="flex flex-col sm:flex-row items-center gap-6 sm:gap-8 text-center sm:text-left w-full lg:w-auto">
              {/* Vinyl Disc & Jacket */}
              <div className="relative shrink-0 flex items-center justify-center">
                {/* Vinyl Disc that slides out on play/hover */}
                <div
                  className={`absolute -right-6 sm:-right-8 w-36 h-36 sm:w-44 sm:h-44 rounded-full bg-[#0E0D0C] border-2 border-white/10 shadow-2xl flex items-center justify-center transition-all duration-700 pointer-events-none ${
                    isSpotlightPlaying
                      ? 'translate-x-10 sm:translate-x-14 rotate-45'
                      : 'group-hover:translate-x-6'
                  }`}
                >
                  <div className="w-32 h-32 sm:w-40 sm:h-40 rounded-full border border-white/5 flex items-center justify-center">
                    <div className="w-24 h-24 sm:w-32 sm:h-32 rounded-full border border-white/5 flex items-center justify-center">
                      <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full border border-white/10 flex items-center justify-center">
                        <div
                          className={`w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-[#1ED760] flex items-center justify-center shadow-inner ${
                            isSpotlightPlaying ? 'animate-spin' : ''
                          }`}
                          style={{ animationDuration: '4s' }}
                        >
                          <div className="w-3 h-3 rounded-full bg-[#0B0A09] border border-white/20" />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Album Jacket */}
                <div className="relative z-10 w-36 h-36 sm:w-44 sm:h-44 rounded-2xl overflow-hidden shadow-2xl border border-white/15 bg-[#141210]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={spotlightItem.artwork ? spotlightItem.artwork.replace('100x100bb', '600x600bb') : ''}
                    alt={spotlightItem.title}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-104"
                  />
                  <button
                    onClick={() => handlePlayAudio(spotlightItem)}
                    className="absolute inset-0 bg-black/40 hover:bg-black/60 flex items-center justify-center transition-all cursor-pointer text-white"
                    title={isSpotlightPlaying ? 'Pause Audio' : 'Play 30s Preview'}
                  >
                    <div className="w-12 h-12 rounded-full bg-[#1ED760] text-black flex items-center justify-center shadow-2xl hover:scale-110 transition-transform">
                      {isSpotlightPlaying ? (
                        <Pause size={20} fill="currentColor" />
                      ) : (
                        <Play size={20} fill="currentColor" className="ml-0.5" />
                      )}
                    </div>
                  </button>
                </div>
              </div>

              {/* Release Info */}
              <div className="space-y-2.5 max-w-xl">
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 text-xs">
                  <span className="px-2.5 py-0.5 rounded-full bg-[#1ED760]/10 border border-[#1ED760]/20 text-[#1ED760] font-bold text-[10px] uppercase tracking-widest flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#1ED760] animate-pulse" />
                    Spotlight Release
                  </span>
                  <span className="text-[#8C857A] capitalize text-xs">• {spotlightItem.type}</span>
                  {spotlightItem.genre && (
                    <span className="text-[#8C857A] text-xs">• {spotlightItem.genre}</span>
                  )}
                </div>

                <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black text-[#F4EFEA] leading-tight font-display tracking-tight">
                  {spotlightItem.title}
                </h2>

                <p className="text-sm sm:text-base text-neutral-300 font-medium">
                  {spotlightItem.artist}
                </p>

                {isSpotlightPlaying && (
                  <div className="flex items-center gap-1.5 pt-1 text-xs text-[#1ED760] font-mono">
                    <div className="flex items-end gap-1 h-4">
                      <span className="w-1 bg-[#1ED760] h-4 animate-pulse rounded-full" />
                      <span className="w-1 bg-[#1ED760] h-2.5 animate-pulse delay-75 rounded-full" />
                      <span className="w-1 bg-[#1ED760] h-3.5 animate-pulse delay-150 rounded-full" />
                      <span className="w-1 bg-[#1ED760] h-2 animate-pulse delay-100 rounded-full" />
                    </div>
                    <span className="text-[11px] font-bold uppercase tracking-wider pl-1">Playing 30s Audio Preview</span>
                  </div>
                )}
              </div>
            </div>

            {/* Carousel Switcher & Action Buttons */}
            <div className="flex flex-col items-center lg:items-end gap-4 shrink-0 w-full lg:w-auto">
              {spotlightPool.length > 1 && (
                <div className="flex items-center gap-2 bg-white/5 px-3 py-1.5 rounded-full border border-white/10">
                  <span className="text-[11px] font-mono text-[#8C857A] pr-1">
                    0{spotlightIndex + 1} / 0{spotlightPool.length}
                  </span>
                  <button
                    onClick={() => setSpotlightIndex((prev) => (prev > 0 ? prev - 1 : spotlightPool.length - 1))}
                    className="p-1 rounded-full hover:bg-white/10 text-neutral-400 hover:text-white transition cursor-pointer"
                    title="Previous release"
                    aria-label="Previous release"
                  >
                    <ChevronLeft size={14} />
                  </button>
                  <button
                    onClick={() => setSpotlightIndex((prev) => (prev < spotlightPool.length - 1 ? prev + 1 : 0))}
                    className="p-1 rounded-full hover:bg-white/10 text-neutral-400 hover:text-white transition cursor-pointer"
                    title="Next release"
                    aria-label="Next release"
                  >
                    <ChevronRight size={14} />
                  </button>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-center gap-2.5">
                <button
                  onClick={() => handlePlayAudio(spotlightItem)}
                  className="px-5 py-2.5 rounded-xl bg-[#1ED760] hover:bg-[#20e266] text-black font-extrabold text-xs uppercase tracking-wider flex items-center gap-2 shadow-lg transition active:scale-95 cursor-pointer"
                >
                  {isSpotlightPlaying ? <Pause size={15} fill="currentColor" /> : <Play size={15} fill="currentColor" />}
                  <span>{isSpotlightPlaying ? 'Pause Audio' : 'Play Preview'}</span>
                </button>

                <button
                  onClick={() => {
                    setQuickLogItem({
                      id: spotlightItem.id,
                      title: spotlightItem.title,
                      type: 'music',
                      posterUrl: spotlightItem.artwork || null,
                      releaseYear: spotlightItem.releaseDate ? spotlightItem.releaseDate.split('-')[0] : null,
                      subtitle: spotlightItem.artist,
                    });
                    setIsQuickLogOpen(true);
                  }}
                  className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 transition cursor-pointer active:scale-95"
                >
                  <Star size={13} className="text-amber-400" />
                  <span>Log</span>
                </button>

                <Link
                  href={`/music/album/${spotlightItem.sourceIds?.itunes || spotlightItem.sourceIds?.spotify || spotlightItem.id}`}
                  className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-white font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 transition border border-white/10"
                >
                  <span>Details</span>
                  <ChevronRight size={14} />
                </Link>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ── 2. TOP STREAMS (Horizontal Scroll Carousel with Snap) ─────── */}
      {topStreams.length > 0 && (
        <section aria-label="Top Streams" className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-1.5 h-6 bg-[#FF4B2B] rounded-full" />
              <div>
                <span className="text-[10px] font-black uppercase tracking-widest text-[#FF4B2B] block">
                  Most Played Worldwide
                </span>
                <h2 className="text-lg sm:text-2xl font-black tracking-tight text-[#F4EFEA] font-display">
                  Top Streams
                </h2>
              </div>
            </div>

            <button
              onClick={() => setViewAllSection('streams')}
              className="text-xs font-bold text-neutral-400 hover:text-[#FF4B2B] flex items-center gap-1 transition cursor-pointer"
            >
              <span>See all</span>
              <ChevronRight size={14} />
            </button>
          </div>

          {/* Horizontal Snap Rail with Big Cover Art */}
          <div className="flex gap-4 sm:gap-6 overflow-x-auto scrollbar-hide snap-x snap-mandatory pb-4 -mx-4 px-4 sm:mx-0 sm:px-0">
            {topStreams.slice(0, 12).map((item, index) => (
              <div key={`${item.id}-${index}`} className="shrink-0 w-40 sm:w-48 md:w-52 snap-start">
                <MusicCoverCard
                  item={item}
                  rank={index + 1}
                  isPlaying={playingItemId === String(item.id) && isPlaying}
                  onPlayToggle={handlePlayAudio}
                />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ── 3. POPULAR RIGHT NOW (Horizontal Scroll Carousel with Snap) ── */}
      {popularTracks.length > 0 && (
        <section aria-label="Popular Right Now" className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-1.5 h-6 bg-[#1ED760] rounded-full" />
              <div>
                <span className="text-[10px] font-black uppercase tracking-widest text-[#1ED760] block">
                  Viral & Rising Hits
                </span>
                <h2 className="text-lg sm:text-2xl font-black tracking-tight text-[#F4EFEA] font-display">
                  Popular Right Now
                </h2>
              </div>
            </div>

            <button
              onClick={() => setViewAllSection('popular')}
              className="text-xs font-bold text-neutral-400 hover:text-[#1ED760] flex items-center gap-1 transition cursor-pointer"
            >
              <span>See all</span>
              <ChevronRight size={14} />
            </button>
          </div>

          <div className="flex gap-4 sm:gap-6 overflow-x-auto scrollbar-hide snap-x snap-mandatory pb-4 -mx-4 px-4 sm:mx-0 sm:px-0">
            {popularTracks.slice(0, 12).map((item, index) => (
              <div key={`${item.id}-${index}`} className="shrink-0 w-40 sm:w-48 md:w-52 snap-start">
                <MusicCoverCard
                  item={item}
                  isPlaying={playingItemId === String(item.id) && isPlaying}
                  onPlayToggle={handlePlayAudio}
                />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ── 4. NEW RELEASES (Horizontal Scroll Carousel with Snap) ────── */}
      {albumReleases.length > 0 && (
        <section aria-label="New Releases" className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-1.5 h-6 bg-[#FF8000] rounded-full" />
              <div>
                <span className="text-[10px] font-black uppercase tracking-widest text-[#FF8000] block">
                  Studio Albums & EPs
                </span>
                <h2 className="text-lg sm:text-2xl font-black tracking-tight text-[#F4EFEA] font-display">
                  New Releases
                </h2>
              </div>
            </div>

            <button
              onClick={() => setViewAllSection('releases')}
              className="text-xs font-bold text-neutral-400 hover:text-[#FF8000] flex items-center gap-1 transition cursor-pointer"
            >
              <span>See all</span>
              <ChevronRight size={14} />
            </button>
          </div>

          <div className="flex gap-4 sm:gap-6 overflow-x-auto scrollbar-hide snap-x snap-mandatory pb-4 -mx-4 px-4 sm:mx-0 sm:px-0">
            {albumReleases.slice(0, 12).map((item, index) => (
              <div key={`${item.id}-${index}`} className="shrink-0 w-40 sm:w-48 md:w-52 snap-start">
                <MusicCoverCard
                  item={item}
                  isPlaying={playingItemId === String(item.id) && isPlaying}
                  onPlayToggle={handlePlayAudio}
                />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ── 5. CHARTS BY REGION (Ranked List Layout) ──────────────────── */}
      <section aria-label="Charts by Region" className="space-y-6 pt-4 border-t border-white/5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-1.5 h-6 bg-[#8B5CF6] rounded-full" />
            <div>
              <span className="text-[10px] font-black uppercase tracking-widest text-[#8B5CF6] block">
                Official Leaderboard
              </span>
              <h2 className="text-lg sm:text-2xl font-black tracking-tight text-[#F4EFEA] font-display">
                Charts by Region
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Region Tabs */}
            <div className="flex items-center gap-1 bg-white/5 p-1 rounded-xl border border-white/10">
              {REGIONS.map((reg) => (
                <button
                  key={reg.id}
                  onClick={() => setSelectedRegion(reg.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                    selectedRegion === reg.id
                      ? 'bg-white/15 text-white font-black shadow-sm'
                      : 'text-neutral-400 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <span>{reg.flag}</span>
                  <span className="hidden sm:inline">{reg.label}</span>
                </button>
              ))}
            </div>

            {/* Direct Link to Full Charts Page */}
            <Link
              href={`/music/charts?chart=top-songs&region=${selectedRegion}`}
              className="text-xs font-bold text-neutral-400 hover:text-white px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 transition flex items-center gap-1 shrink-0"
            >
              <span>Full Charts</span>
              <ChevronRight size={13} />
            </Link>
          </div>
        </div>

        {/* Ranked Track List (Spotify / Apple Music 2-Column Grid) */}
        {loadingRegional ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 animate-pulse">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <div key={i} className="h-16 bg-white/5 rounded-xl border border-white/5" />
            ))}
          </div>
        ) : regionalItems.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {regionalItems.slice(0, 10).map((track, idx) => {
              const rank = track.rank || idx + 1;
              const isThisPlaying = playingItemId === String(track.id) && isPlaying;
              const artistText = track.creators?.join(', ') || 'Artist';

              return (
                <div
                  key={track.id}
                  className="flex items-center justify-between p-2.5 sm:p-3 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 hover:border-white/20 transition-all duration-200 group"
                >
                  <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                    {/* Rank Number */}
                    <span
                      className={`w-7 text-center font-display font-black text-sm sm:text-base shrink-0 ${
                        rank === 1
                          ? 'text-amber-400'
                          : rank === 2
                          ? 'text-zinc-200'
                          : rank === 3
                          ? 'text-amber-600'
                          : 'text-neutral-500'
                      }`}
                    >
                      {rank < 10 ? `0${rank}` : rank}
                    </span>

                    {/* Artwork + Play button */}
                    <div className="relative w-12 h-12 rounded-xl overflow-hidden bg-black shrink-0 border border-white/10">
                      {track.cover ? (
                        <Image
                          src={track.cover}
                          alt={track.title}
                          fill
                          sizes="48px"
                          className="object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-neutral-600">
                          <Music2 size={18} />
                        </div>
                      )}
                      <button
                        onClick={() =>
                          handlePlayAudio({
                            id: track.id,
                            title: track.title,
                            artist: artistText,
                            artwork: track.cover,
                            previewUrl: track.extra?.previewUrl,
                            sourceIds: track.extra?.sourceIds || {},
                          })
                        }
                        className="absolute inset-0 bg-black/40 hover:bg-black/60 flex items-center justify-center text-white opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                        title={isThisPlaying ? 'Pause' : 'Play Preview'}
                        aria-label={isThisPlaying ? 'Pause' : 'Play Preview'}
                      >
                        {isThisPlaying ? (
                          <Pause size={16} fill="currentColor" />
                        ) : (
                          <Play size={16} fill="currentColor" className="ml-0.5" />
                        )}
                      </button>
                    </div>

                    {/* Metadata */}
                    <div className="min-w-0 pr-2">
                      <h4 className="text-xs sm:text-sm font-bold text-[#F4EFEA] group-hover:text-white truncate">
                        {track.title}
                      </h4>
                      <p className="text-[11px] text-neutral-400 truncate mt-0.5">
                        {artistText}
                      </p>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={() => {
                        setQuickLogItem({
                          id: track.id,
                          title: track.title,
                          type: 'music',
                          posterUrl: track.cover || null,
                          releaseYear: track.releaseDate ? track.releaseDate.split('-')[0] : null,
                          subtitle: artistText,
                        });
                        setIsQuickLogOpen(true);
                      }}
                      className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-neutral-400 hover:text-amber-400 transition cursor-pointer"
                      title="Quick Log"
                      aria-label="Quick Log"
                    >
                      <Star size={13} />
                    </button>

                    <Link
                      href={`/music/album/${track.extra?.collectionId || track.id}`}
                      className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-neutral-400 hover:text-white transition"
                      title="Album Details"
                    >
                      <ChevronRight size={14} />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="p-8 text-center rounded-2xl bg-white/5 border border-white/10 text-xs text-neutral-500">
            No regional chart data currently synced for this territory.
          </div>
        )}
      </section>

      {/* ── FLOATING AUDIO PREVIEW PLAYER ──────────────────────────────── */}
      {playingItemId && (
        <div className="fixed bottom-16 md:bottom-6 left-4 right-4 max-w-md mx-auto z-40 bg-[#141210]/95 border border-[#1ED760]/40 rounded-2xl p-3.5 shadow-2xl backdrop-blur-2xl animate-fadeIn flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            {playingTrackArtwork ? (
              <div className="relative w-10 h-10 rounded-xl overflow-hidden shrink-0 border border-white/10">
                <Image
                  src={playingTrackArtwork}
                  alt={playingTrackTitle}
                  fill
                  sizes="40px"
                  className="object-cover"
                />
              </div>
            ) : (
              <div className="p-2.5 rounded-xl bg-[#1ED760]/15 text-[#1ED760] shrink-0">
                <Music2 size={18} className="animate-pulse" />
              </div>
            )}
            <div className="min-w-0">
              <span className="text-[9px] font-black uppercase tracking-widest text-[#1ED760] block">
                Preview Streaming
              </span>
              <p className="text-xs font-bold text-[#F2EDE4] truncate">{playingTrackTitle}</p>
              <p className="text-[10px] text-neutral-400 truncate">{playingTrackArtist}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => {
                if (audioRef.current) {
                  if (isPlaying) {
                    audioRef.current.pause();
                    setIsPlaying(false);
                  } else {
                    audioRef.current.play();
                    setIsPlaying(true);
                  }
                }
              }}
              className="p-2 rounded-full bg-[#1ED760] text-black hover:scale-105 transition cursor-pointer"
              title={isPlaying ? 'Pause' : 'Play'}
            >
              {isPlaying ? <Pause size={14} fill="currentColor" /> : <Play size={14} fill="currentColor" className="ml-0.5" />}
            </button>

            <button
              onClick={() => {
                if (audioRef.current) {
                  audioRef.current.pause();
                  setIsPlaying(false);
                }
                setPlayingItemId(null);
              }}
              className="p-1.5 rounded-full hover:bg-white/10 text-neutral-400 hover:text-white transition cursor-pointer"
              title="Close player"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* Quick Log Modal Portal */}
      {isQuickLogOpen && quickLogItem && (
        <QuickLogModal
          isOpen={isQuickLogOpen}
          onClose={() => setIsQuickLogOpen(false)}
          item={quickLogItem}
        />
      )}

    </div>
  );
}
