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
  Volume2,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { CultPopMusicItem } from '@/lib/services/musicReleaseService';
import { NormalizedMediaItem } from '@/lib/types/mediaSchema';
import { MusicCoverCard } from './MusicCoverCard';
import { QuickLogModal } from './QuickLogModal';
import {
  FollowedArtist,
  getLocalFollowedArtists,
  syncFollowedArtistsFromBackend,
  FOLLOWED_ARTISTS_EVENT,
} from '@/lib/services/followedArtistsService';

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

  // Followed Artists State
  const [followedArtists, setFollowedArtists] = useState<FollowedArtist[]>([]);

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

    setFollowedArtists(getLocalFollowedArtists().filter((a) => a.type === 'music'));
    syncFollowedArtistsFromBackend().then((synced) => {
      setFollowedArtists(synced.filter((a) => a.type === 'music'));
    });

    const handleFollowUpdate = () => {
      setFollowedArtists(getLocalFollowedArtists().filter((a) => a.type === 'music'));
    };
    window.addEventListener(FOLLOWED_ARTISTS_EVENT, handleFollowUpdate);
    window.addEventListener('storage', handleFollowUpdate);

    return () => {
      window.removeEventListener(FOLLOWED_ARTISTS_EVENT, handleFollowUpdate);
      window.removeEventListener('storage', handleFollowUpdate);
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
    { id: 'global' as const, label: 'Global', short: 'Global' },
    { id: 'us' as const, label: 'United States', short: 'US' },
    { id: 'in' as const, label: 'India', short: 'IN' },
    { id: 'gb' as const, label: 'United Kingdom', short: 'UK' },
  ];

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10">
        <div className="h-64 w-full bg-[var(--surface)] rounded-2xl border border-[var(--border-subtle)]" />
        <div className="space-y-4">
          <div className="h-6 w-44 bg-[var(--surface)] rounded-lg" />
          <div className="flex gap-4 overflow-hidden">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="w-44 aspect-square bg-[var(--surface)] rounded-xl shrink-0 border border-[var(--border-subtle)]" />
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
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-4">
          <button
            onClick={() => setViewAllSection(null)}
            className="flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            <ArrowLeft size={16} strokeWidth={1.5} />
            <span>Back to music hub</span>
          </button>
          <span className="text-xs text-[var(--text-muted)] tabular-nums">
            {listToRender.length} titles
          </span>
        </div>

        <div>
          <h1 className="text-2xl sm:text-3xl font-medium text-[var(--text-primary)] font-display tracking-[-0.02em]">
            {title}
          </h1>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1">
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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-10 sm:space-y-12 pb-24">

      {/* ── 1. SPOTLIGHT VINYL RELEASE ─────────────────────────────────── */}
      {spotlightItem && (
        <section aria-label="Spotlight Album" className="relative overflow-hidden rounded-[16px] bg-[var(--surface)] border border-[var(--border)] p-5 sm:p-7 lg:p-9 shadow-[var(--shadow-card)] group">
          <div className="relative z-10 flex flex-col lg:flex-row items-center justify-between gap-6 lg:gap-10">
            {/* Interactive Vinyl Sleeve Presentation */}
            <div className="flex flex-col sm:flex-row items-center gap-6 sm:gap-8 text-center sm:text-left w-full lg:w-auto">
              {/* Vinyl Disc & Jacket */}
              <div className="relative shrink-0 flex items-center justify-center">
                {/* Vinyl Disc that slides out on play/hover */}
                <div
                  className={`absolute -right-5 sm:-right-7 w-36 h-36 sm:w-44 sm:h-44 rounded-full bg-[#161513] border border-[var(--border)] flex items-center justify-center transition-transform duration-500 pointer-events-none ${
                    isSpotlightPlaying
                      ? 'translate-x-10 sm:translate-x-12 rotate-45'
                      : 'group-hover:translate-x-5'
                  }`}
                >
                  <div className="w-32 h-32 sm:w-40 sm:h-40 rounded-full border border-white/10 flex items-center justify-center">
                    <div className="w-24 h-24 sm:w-32 sm:h-32 rounded-full border border-white/10 flex items-center justify-center">
                      <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full border border-white/15 flex items-center justify-center">
                        <div
                          className={`w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-[var(--accent)] flex items-center justify-center ${
                            isSpotlightPlaying ? 'animate-spin' : ''
                          }`}
                          style={{ animationDuration: '4s' }}
                        >
                          <div className="w-3 h-3 rounded-full bg-[#161513] border border-white/25" />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Album Jacket */}
                <div className="relative z-10 w-36 h-36 sm:w-44 sm:h-44 rounded-[12px] overflow-hidden border border-[var(--border)] bg-[var(--surface-elevated)]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={spotlightItem.artwork ? spotlightItem.artwork.replace('100x100bb', '600x600bb') : ''}
                    alt={spotlightItem.title}
                    className="w-full h-full object-cover"
                  />
                  <button
                    onClick={() => handlePlayAudio(spotlightItem)}
                    className="absolute inset-0 bg-black/35 hover:bg-black/55 flex items-center justify-center transition-colors cursor-pointer text-white"
                    title={isSpotlightPlaying ? 'Pause audio' : 'Play 30s preview'}
                    aria-label={isSpotlightPlaying ? 'Pause audio preview' : 'Play 30s audio preview'}
                  >
                    <div className="w-11 h-11 rounded-full bg-[var(--accent)] text-[var(--accent-foreground)] flex items-center justify-center">
                      {isSpotlightPlaying ? (
                        <Pause size={18} strokeWidth={1.5} fill="currentColor" />
                      ) : (
                        <Play size={18} strokeWidth={1.5} fill="currentColor" className="ml-0.5" />
                      )}
                    </div>
                  </button>
                </div>
              </div>

              {/* Release Info */}
              <div className="space-y-2 max-w-xl">
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 text-xs">
                  <span className="px-2.5 py-0.5 rounded-[6px] bg-[var(--accent-soft)] text-[var(--accent)] font-medium text-xs">
                    Spotlight release
                  </span>
                  <span className="text-[var(--text-muted)] capitalize">· {spotlightItem.type}</span>
                  {spotlightItem.genre && (
                    <span className="text-[var(--text-muted)]">· {spotlightItem.genre}</span>
                  )}
                </div>

                <h2 className="text-2xl sm:text-3xl lg:text-4xl font-medium text-[var(--text-primary)] leading-tight font-display tracking-[-0.02em]">
                  {spotlightItem.title}
                </h2>

                <p className="text-sm sm:text-base text-[var(--text-secondary)] font-medium">
                  {spotlightItem.artist}
                </p>

                {isSpotlightPlaying && (
                  <div className="flex items-center gap-2 pt-1 text-xs text-[var(--accent)] font-medium">
                    <span>Playing 30s preview</span>
                  </div>
                )}
              </div>
            </div>

            {/* Carousel Switcher & Action Buttons */}
            <div className="flex flex-col items-center lg:items-end gap-3 shrink-0 w-full lg:w-auto">
              {spotlightPool.length > 1 && (
                <div className="flex items-center gap-2 bg-[var(--background)] px-3 py-1.5 rounded-full border border-[var(--border-subtle)]">
                  <span className="text-xs tabular-nums text-[var(--text-muted)] pr-1">
                    {spotlightIndex + 1} / {spotlightPool.length}
                  </span>
                  <button
                    onClick={() => setSpotlightIndex((prev) => (prev > 0 ? prev - 1 : spotlightPool.length - 1))}
                    className="p-1 rounded-full hover:bg-[var(--surface-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                    title="Previous release"
                    aria-label="Previous release"
                  >
                    <ChevronLeft size={14} strokeWidth={1.5} />
                  </button>
                  <button
                    onClick={() => setSpotlightIndex((prev) => (prev < spotlightPool.length - 1 ? prev + 1 : 0))}
                    className="p-1 rounded-full hover:bg-[var(--surface-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                    title="Next release"
                    aria-label="Next release"
                  >
                    <ChevronRight size={14} strokeWidth={1.5} />
                  </button>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  onClick={() => handlePlayAudio(spotlightItem)}
                  className="h-9 px-4 rounded-[8px] bg-[var(--accent)] hover:bg-[var(--primary-hover)] text-[var(--accent-foreground)] font-medium text-xs inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  {isSpotlightPlaying ? <Pause size={14} strokeWidth={1.5} /> : <Play size={14} strokeWidth={1.5} />}
                  <span>{isSpotlightPlaying ? 'Pause' : 'Play preview'}</span>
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
                  className="h-9 px-3.5 rounded-[8px] bg-[var(--surface-elevated)] hover:bg-[var(--background)] border border-[var(--border)] text-[var(--text-primary)] font-medium text-xs inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Star size={13} strokeWidth={1.5} className="text-[var(--rating)]" />
                  <span>Log</span>
                </button>

                <Link
                  href={`/music/album/${spotlightItem.sourceIds?.itunes || spotlightItem.sourceIds?.spotify || spotlightItem.id}`}
                  className="h-9 px-3.5 rounded-[8px] bg-[var(--surface-elevated)] hover:bg-[var(--background)] border border-[var(--border)] text-[var(--text-primary)] font-medium text-xs inline-flex items-center gap-1.5 transition-colors"
                >
                  <span>Details</span>
                  <ChevronRight size={14} strokeWidth={1.5} />
                </Link>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ── 1B. FOLLOWED ARTISTS ROW ─────────────────────────────────────── */}
      {followedArtists.length > 0 && (
        <section aria-label="Followed Artists" className="space-y-4">
          <div className="flex items-end justify-between">
            <div>
              <h2 className="text-lg sm:text-xl font-medium tracking-[-0.01em] text-[var(--text-primary)] font-display">
                Your artists
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Quick access to artists you follow
              </p>
            </div>
            <Link
              href="/library?tab=creators"
              className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--accent)] inline-flex items-center gap-1 transition-colors"
            >
              <span>Manage</span>
              <ChevronRight size={14} strokeWidth={1.5} />
            </Link>
          </div>

          <div className="flex gap-3 sm:gap-4 overflow-x-auto scrollbar-hide snap-x snap-mandatory pb-2 -mx-4 px-4 sm:mx-0 sm:px-0">
            {followedArtists.map((artist) => {
              const avatarSrc = artist.avatar || (artist.profile_path ? `https://image.tmdb.org/t/p/w500${artist.profile_path}` : '');
              const initial = artist.name.trim().charAt(0).toUpperCase() || 'A';
              return (
                <Link
                  key={artist.id}
                  href={`/music/artist/${encodeURIComponent(artist.id || artist.name)}`}
                  className="shrink-0 w-28 sm:w-32 snap-start group flex flex-col items-center text-center gap-2 p-3 rounded-xl bg-[var(--surface)] border border-[var(--border-subtle)] hover:border-[var(--accent)]/50 transition-colors"
                >
                  <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full overflow-hidden bg-[var(--surface-elevated)] border border-[var(--border-subtle)] flex items-center justify-center shrink-0">
                    {avatarSrc ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={avatarSrc}
                        alt={artist.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-lg font-medium text-[var(--text-secondary)] font-display">
                        {initial}
                      </span>
                    )}
                  </div>
                  <div className="w-full min-w-0">
                    <p className="text-xs font-medium text-[var(--text-primary)] group-hover:text-[var(--accent)] transition-colors truncate">
                      {artist.name}
                    </p>
                    <p className="text-[11px] text-[var(--text-muted)] truncate">
                      {artist.role || 'Artist'}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* ── 2. TOP STREAMS ──────────────────────────────────────────────── */}
      {topStreams.length > 0 && (
        <section aria-label="Top Streams" className="space-y-4">
          <div className="flex items-end justify-between">
            <div>
              <h2 className="text-lg sm:text-xl font-medium tracking-[-0.01em] text-[var(--text-primary)] font-display">
                Top streams
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">Most played worldwide</p>
            </div>

            <button
              onClick={() => setViewAllSection('streams')}
              className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--accent)] inline-flex items-center gap-1 transition-colors cursor-pointer"
            >
              <span>See all</span>
              <ChevronRight size={14} strokeWidth={1.5} />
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

      {/* ── 3. POPULAR RIGHT NOW ────────────────────────────────────────── */}
      {popularTracks.length > 0 && (
        <section aria-label="Popular Right Now" className="space-y-4">
          <div className="flex items-end justify-between">
            <div>
              <h2 className="text-lg sm:text-xl font-medium tracking-[-0.01em] text-[var(--text-primary)] font-display">
                Popular right now
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">Viral &amp; rising hits</p>
            </div>

            <button
              onClick={() => setViewAllSection('popular')}
              className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--accent)] inline-flex items-center gap-1 transition-colors cursor-pointer"
            >
              <span>See all</span>
              <ChevronRight size={14} strokeWidth={1.5} />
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

      {/* ── 4. NEW RELEASES ─────────────────────────────────────────────── */}
      {albumReleases.length > 0 && (
        <section aria-label="New Releases" className="space-y-4">
          <div className="flex items-end justify-between">
            <div>
              <h2 className="text-lg sm:text-xl font-medium tracking-[-0.01em] text-[var(--text-primary)] font-display">
                New releases
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">Studio albums &amp; EPs</p>
            </div>

            <button
              onClick={() => setViewAllSection('releases')}
              className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--accent)] inline-flex items-center gap-1 transition-colors cursor-pointer"
            >
              <span>See all</span>
              <ChevronRight size={14} strokeWidth={1.5} />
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

      {/* ── 5. CHARTS BY REGION ─────────────────────────────────────────── */}
      <section aria-label="Charts by Region" className="space-y-5 pt-4 border-t border-[var(--border-subtle)]">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="text-lg sm:text-xl font-medium tracking-[-0.01em] text-[var(--text-primary)] font-display">
              Charts by region
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">Official leaderboard</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Region Tabs */}
            <div className="flex items-center gap-1 bg-[var(--surface)] p-1 rounded-[10px] border border-[var(--border-subtle)] h-9">
              {REGIONS.map((reg) => (
                <button
                  key={reg.id}
                  onClick={() => setSelectedRegion(reg.id)}
                  className={`h-7 px-2.5 rounded-[8px] text-xs font-medium transition-colors cursor-pointer flex items-center gap-1.5 ${
                    selectedRegion === reg.id
                      ? 'bg-[var(--surface-elevated)] text-[var(--text-primary)] border border-[var(--border-subtle)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {reg.id === 'global' && <Globe size={13} strokeWidth={1.5} className="text-[var(--text-muted)]" />}
                  <span className="sm:hidden">{reg.short}</span>
                  <span className="hidden sm:inline">{reg.label}</span>
                </button>
              ))}
            </div>

            <Link
              href="/music/concerts"
              className="h-9 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] px-3 rounded-[10px] bg-[var(--surface)] hover:bg-[var(--surface-elevated)] border border-[var(--border-subtle)] transition-colors flex items-center gap-1 shrink-0"
            >
              <span>Concerts</span>
            </Link>

            <Link
              href={`/music/charts?chart=top-songs&region=${selectedRegion}`}
              className="h-9 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] px-3 rounded-[10px] bg-[var(--surface)] hover:bg-[var(--surface-elevated)] border border-[var(--border-subtle)] transition-colors flex items-center gap-1 shrink-0"
            >
              <span>Full charts</span>
              <ChevronRight size={14} strokeWidth={1.5} />
            </Link>
          </div>
        </div>

        {/* Ranked Track List (2-Column Grid) */}
        {loadingRegional ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <div key={i} className="h-16 bg-[var(--surface)] rounded-xl border border-[var(--border-subtle)]" />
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
                  className="flex items-center justify-between p-2.5 sm:p-3 rounded-[12px] bg-[var(--surface)] hover:bg-[var(--surface-elevated)] border border-[var(--border-subtle)] hover:border-[var(--border)] transition-colors group"
                >
                  <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                    {/* Rank Number */}
                    <span
                      className={`w-6 text-center font-display font-medium tabular-nums text-sm shrink-0 ${
                        rank <= 3 ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'
                      }`}
                    >
                      {rank}
                    </span>

                    {/* Artwork + Play button */}
                    <div className="relative w-12 h-12 rounded-[10px] overflow-hidden bg-[var(--surface-elevated)] shrink-0 border border-[var(--border-subtle)]">
                      {track.cover ? (
                        <Image
                          src={track.cover}
                          alt={track.title}
                          fill
                          sizes="48px"
                          className="object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-[var(--text-muted)]">
                          <Music2 size={18} strokeWidth={1.5} />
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
                        className={`absolute inset-0 bg-black/35 hover:bg-black/55 flex items-center justify-center text-white transition-opacity cursor-pointer ${
                          isThisPlaying ? 'opacity-100' : 'opacity-80 md:opacity-0 md:group-hover:opacity-100'
                        }`}
                        title={isThisPlaying ? 'Pause' : 'Play preview'}
                        aria-label={isThisPlaying ? 'Pause' : 'Play preview'}
                      >
                        {isThisPlaying ? (
                          <Pause size={16} strokeWidth={1.5} fill="currentColor" />
                        ) : (
                          <Play size={16} strokeWidth={1.5} fill="currentColor" className="ml-0.5" />
                        )}
                      </button>
                    </div>

                    {/* Metadata */}
                    <div className="min-w-0 pr-2">
                      <h4 className="text-xs sm:text-sm font-medium text-[var(--text-primary)] truncate">
                        {track.title}
                      </h4>
                      <p className="text-xs text-[var(--text-secondary)] truncate mt-0.5">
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
                      className="p-2 rounded-lg bg-[var(--background)] hover:bg-[var(--surface)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--rating)] transition-colors cursor-pointer"
                      title="Quick log"
                      aria-label="Quick log"
                    >
                      <Star size={14} strokeWidth={1.5} />
                    </button>

                    <Link
                      href={`/music/album/${track.extra?.collectionId || track.id}`}
                      className="p-2 rounded-lg bg-[var(--background)] hover:bg-[var(--surface)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
                      title="Album details"
                      aria-label="Album details"
                    >
                      <ChevronRight size={14} strokeWidth={1.5} />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="p-8 text-center rounded-[14px] bg-[var(--surface)] border border-[var(--border-subtle)] text-xs text-[var(--text-muted)]">
            No regional chart data currently synced for this territory.
          </div>
        )}
      </section>

      {/* ── FLOATING AUDIO PREVIEW PLAYER ──────────────────────────────── */}
      {playingItemId && (
        <div className="fixed bottom-16 md:bottom-6 left-4 right-4 max-w-md mx-auto z-40 bg-[var(--surface)] border border-[var(--border)] rounded-[14px] p-3.5 shadow-[var(--shadow-card)] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            {playingTrackArtwork ? (
              <div className="relative w-10 h-10 rounded-[8px] overflow-hidden shrink-0 border border-[var(--border-subtle)]">
                <Image
                  src={playingTrackArtwork}
                  alt={playingTrackTitle}
                  fill
                  sizes="40px"
                  className="object-cover"
                />
              </div>
            ) : (
              <div className="p-2.5 rounded-[8px] bg-[var(--accent-soft)] text-[var(--accent)] shrink-0">
                <Music2 size={18} strokeWidth={1.5} />
              </div>
            )}
            <div className="min-w-0">
              <span className="text-[11px] font-medium text-[var(--accent)] block">
                Preview playing
              </span>
              <p className="text-xs font-medium text-[var(--text-primary)] truncate">{playingTrackTitle}</p>
              <p className="text-[11px] text-[var(--text-secondary)] truncate">{playingTrackArtist}</p>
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
              aria-label={isPlaying ? 'Pause' : 'Play'}
              className="p-2 rounded-full bg-[var(--accent)] text-[var(--accent-foreground)] transition-colors cursor-pointer"
              title={isPlaying ? 'Pause' : 'Play'}
            >
              {isPlaying ? <Pause size={14} strokeWidth={1.5} fill="currentColor" /> : <Play size={14} strokeWidth={1.5} fill="currentColor" className="ml-0.5" />}
            </button>

            <button
              onClick={() => {
                if (audioRef.current) {
                  audioRef.current.pause();
                  setIsPlaying(false);
                }
                setPlayingItemId(null);
              }}
              aria-label="Close audio player"
              className="p-1.5 rounded-full hover:bg-[var(--surface-elevated)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              title="Close player"
            >
              <X size={15} strokeWidth={1.5} />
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
