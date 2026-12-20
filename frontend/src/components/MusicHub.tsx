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
  Eye,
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

  // Spotlight Release Index & Interaction
  const [spotlightIndex, setSpotlightIndex] = useState(0);
  const [heroPaused, setHeroPaused] = useState(false);
  const [heroTouchStartX, setHeroTouchStartX] = useState<number | null>(null);

  // Regional Charts State
  const [selectedRegion, setSelectedRegion] = useState<'global' | 'us' | 'in' | 'gb'>('global');
  const [regionalItems, setRegionalItems] = useState<NormalizedMediaItem[]>([]);
  const [loadingRegional, setLoadingRegional] = useState(false);

  // Followed Artists & Personalized Recommendations State
  const [followedArtists, setFollowedArtists] = useState<FollowedArtist[]>([]);
  const [artistRecItems, setArtistRecItems] = useState<CultPopMusicItem[]>([]);
  const [preferredGenres, setPreferredGenres] = useState<string[]>([]);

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

    const syncTasteSignals = () => {
      const musicFollowed = getLocalFollowedArtists().filter((a) => a.type === 'music');
      setFollowedArtists(musicFollowed);
      try {
        const meta = JSON.parse(localStorage.getItem('cultpop_media_metadata') || '{}');
        const likedIds = new Set<string>([
          ...JSON.parse(localStorage.getItem('liked_albums') || '[]').map(String),
          ...JSON.parse(localStorage.getItem('watched_albums') || '[]').map(String),
        ]);
        const genreCounts = new Map<string, number>();
        Object.entries(meta).forEach(([k, v]: [string, any]) => {
          if (k.startsWith('music_') && v?.genre) {
            const g = String(v.genre).split('/')[0].trim().toLowerCase();
            if (g) genreCounts.set(g, (genreCounts.get(g) || 0) + (likedIds.has(k.replace('music_', '')) ? 3 : 1));
          }
        });
        setPreferredGenres(
          Array.from(genreCounts.entries())
            .sort((a, b) => b[1] - a[1])
            .slice(0, 4)
            .map(([g]) => g)
        );
      } catch {}
    };

    syncTasteSignals();
    syncFollowedArtistsFromBackend().then((synced) => {
      setFollowedArtists(synced.filter((a) => a.type === 'music'));
    });

    const handleFollowUpdate = () => syncTasteSignals();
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

  // Hydrate fresh releases for top followed music artists
  useEffect(() => {
    if (followedArtists.length === 0) {
      setArtistRecItems([]);
      return;
    }
    let cancelled = false;
    const topFollowed = followedArtists.slice(0, 3);
    Promise.all(
      topFollowed.map((fa) =>
        fetch(`/api/music/search?q=${encodeURIComponent(fa.name)}`)
          .then((r) => (r.ok ? r.json() : null))
          .catch(() => null)
      )
    ).then((results) => {
      if (cancelled) return;
      const items: CultPopMusicItem[] = [];
      for (const res of results) {
        const albums = Array.isArray(res?.albums) ? res.albums.slice(0, 4) : [];
        for (const alb of albums) {
          items.push({
            id: String(alb.id || alb.collectionId),
            source: 'itunes',
            type: 'album',
            title: alb.title || alb.collectionName || 'Untitled',
            artist: alb.artistName || 'Artist',
            artwork: alb.artworkUrl || '',
            releaseDate: alb.releaseDate || '',
            releaseDatePrecision: 'day',
            genre: alb.primaryGenreName || 'Music',
            externalUrl: alb.collectionViewUrl || '',
            previewUrl: alb.previewUrl || undefined,
            isSoundtrack: false,
            popularity: 85,
            sourceIds: { itunes: String(alb.id || alb.collectionId) },
          });
        }
      }
      setArtistRecItems(items);
    });
    return () => {
      cancelled = true;
    };
  }, [followedArtists]);

  // Audio Preview Playback Handler (direct previewUrl + server iTunes/Deezer fallback)
  const handlePlayAudio = (item: CultPopMusicItem | { id: string; title: string; artist?: string; artwork?: string; previewUrl?: string; sourceIds?: any }, e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }

    const artistName = 'artist' in item ? item.artist : (item as any).creators?.join(', ') || '';
    const artworkUrl = 'artwork' in item ? item.artwork : (item as any).cover || '';

    if (playingItemId === String(item.id) && isPlaying) {
      if (audioRef.current) {
        audioRef.current.pause();
        setIsPlaying(false);
      }
      return;
    }

    if (audioRef.current) {
      audioRef.current.pause();
    }

    const startAudio = (url: string, titleStr: string, artistStr: string, artStr: string) => {
      const audio = new Audio(url);
      audio.volume = 0.5;
      audio.play().catch(() => {
        setIsPlaying(false);
        toast.error('Audio preview blocked by browser');
      });
      audioRef.current = audio;
      setPlayingItemId(String(item.id));
      setPlayingTrackTitle(titleStr);
      setPlayingTrackArtist(artistStr);
      setPlayingTrackArtwork(artStr);
      setIsPlaying(true);
      audio.onended = () => setIsPlaying(false);
    };

    if (item.previewUrl) {
      startAudio(item.previewUrl, item.title, artistName || '', artworkUrl || '');
      return;
    }

    const params = new URLSearchParams({
      title: item.title,
      artist: artistName || '',
    });
    if (item.sourceIds?.itunes) {
      params.set('itunesId', String(item.sourceIds.itunes));
    }

    fetch(`/api/music/preview?${params.toString()}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((song) => {
        if (song?.previewUrl) {
          startAudio(
            song.previewUrl,
            song.title || item.title,
            artistName || song.artist || '',
            artworkUrl || song.artwork || ''
          );
        } else {
          toast.error('Preview audio not available for this track');
        }
      })
      .catch(() => toast.error('Could not load audio'));
  };

  const rawSpotlight = notableReleases.length > 0 ? notableReleases : newAlbums;
  const withArtwork = rawSpotlight.filter((r) => Boolean(r.artwork));
  const spotlightPool = (withArtwork.length > 0 ? withArtwork : rawSpotlight).slice(0, 6);
  const safeSpotlightIdx = spotlightPool.length > 0 ? spotlightIndex % spotlightPool.length : 0;
  const spotlightItem = spotlightPool[safeSpotlightIdx] || notableReleases[0] || newAlbums[0];
  const isSpotlightPlaying = spotlightItem && playingItemId === spotlightItem.id && isPlaying;
  const upNextSpotlight = spotlightPool
    .map((release, idx) => ({ release, idx }))
    .filter(({ idx }) => idx !== safeSpotlightIdx)
    .slice(0, 2);

  useEffect(() => {
    if (spotlightPool.length <= 1 || heroPaused || isSpotlightPlaying) return;
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    const timer = setInterval(() => {
      setSpotlightIndex((i) => (i + 1) % spotlightPool.length);
    }, 7000);
    return () => clearInterval(timer);
  }, [spotlightPool.length, heroPaused, isSpotlightPlaying]);

  // Curated, deduplicated lists for sections + personalized taste ranking
  const allMusicPool = [
    ...artistRecItems,
    ...notableReleases,
    ...newAlbums,
    ...trending,
    ...newSongs,
    ...youtubeCharts,
  ];
  const uniqueMusicPool = Array.from(new Map(allMusicPool.map((m) => [String(m.id), m])).values());

  const followedArtistNames = new Set(followedArtists.map((a) => a.name.toLowerCase()));
  const genrePrefSet = new Set(preferredGenres);
  const personalizedMusic =
    followedArtistNames.size > 0 || genrePrefSet.size > 0
      ? uniqueMusicPool
          .map((item) => {
            const artistLower = (item.artist || '').toLowerCase();
            const genreLower = (item.genre || '').split('/')[0].trim().toLowerCase();
            const matchesFollowed = Array.from(followedArtistNames).some((name) => artistLower.includes(name));
            const matchesGenre = genrePrefSet.has(genreLower);
            const score = (matchesFollowed ? 60 : 0) + (matchesGenre ? 30 : 0) + (item.popularity || 0) * 0.2;
            return { item, score };
          })
          .filter((x) => x.score >= 30)
          .sort((a, b) => b.score - a.score)
          .map((x) => x.item)
          .slice(0, 12)
      : [];

  const albumReleases = [...(newAlbums.length > 0 ? newAlbums : notableReleases)].sort(
    (a, b) => new Date(b.releaseDate || 0).getTime() - new Date(a.releaseDate || 0).getTime()
  );
  const albumIds = new Set(albumReleases.map((a) => String(a.id)));
  const popularTracks = (trending.length > 0 ? trending : newSongs).filter(
    (item) => !albumIds.has(String(item.id))
  );
  const popularIds = new Set(popularTracks.map((t) => String(t.id)));
  const topStreams = (youtubeCharts.length > 0 ? youtubeCharts : []).filter(
    (item) => !albumIds.has(String(item.id)) && !popularIds.has(String(item.id))
  );

  const REGIONS = [
    { id: 'global' as const, label: 'Global', short: 'Global' },
    { id: 'us' as const, label: 'United States', short: 'US' },
    { id: 'in' as const, label: 'India', short: 'IN' },
    { id: 'gb' as const, label: 'United Kingdom', short: 'UK' },
  ];

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-8 min-h-[260px] lg:min-h-[410px] bg-[var(--surface)] rounded-[16px] border border-[var(--border-subtle)]" />
          <div className="lg:col-span-4 min-h-[220px] lg:min-h-[410px] bg-[var(--surface)] rounded-[16px] border border-[var(--border-subtle)]" />
        </div>
        <div className="space-y-4">
          <div className="h-5 w-36 bg-[var(--surface)] rounded-[6px]" />
          <div className="flex gap-4 overflow-hidden">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="w-44 aspect-square bg-[var(--surface)] rounded-[10px] shrink-0 border border-[var(--border-subtle)]" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  // ═══════════════════════════════════════════════════════════════════════
  // "SEE ALL" FULL VIEW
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
        ? 'Top streams'
        : viewAllSection === 'popular'
        ? 'Trending now'
        : 'New releases';

    const subtitle =
      viewAllSection === 'streams'
        ? 'Most streamed tracks worldwide'
        : viewAllSection === 'popular'
        ? 'Rising tracks across charts'
        : 'Fresh studio albums and EPs';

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

      {/* ── 1. SPOTLIGHT RELEASE — Full-Bleed Editorial Widescreen (matched to Movie Hero) ── */}
      {spotlightItem && (
        <section
          aria-label="Spotlight Album"
          className="relative -mx-4 sm:-mx-6 lg:-mx-8 -mt-6 sm:-mt-8 h-auto min-h-[430px] sm:h-[48vh] sm:min-h-[340px] max-h-[540px] overflow-hidden border-b border-[var(--border-subtle)] bg-[var(--surface-deepest)]"
          onMouseEnter={() => setHeroPaused(true)}
          onMouseLeave={() => setHeroPaused(false)}
          onTouchStart={(e) => setHeroTouchStartX(e.touches[0].clientX)}
          onTouchEnd={(e) => {
            if (heroTouchStartX === null || spotlightPool.length <= 1) return;
            const diff = heroTouchStartX - e.changedTouches[0].clientX;
            if (diff > 45) setSpotlightIndex((i) => (i + 1) % spotlightPool.length);
            else if (diff < -45) setSpotlightIndex((i) => (i - 1 + spotlightPool.length) % spotlightPool.length);
            setHeroTouchStartX(null);
          }}
        >
          {/* Ambient Blurred Artwork Backdrop */}
          {spotlightItem.artwork ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={spotlightItem.artwork.replace('100x100bb', '600x600bb').replace('200x200bb', '600x600bb')}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 w-full h-full object-cover blur-2xl scale-110 opacity-55 pointer-events-none"
            />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-[var(--surface-elevated)] via-[var(--surface)] to-[var(--background)]" />
          )}

          {/* Editorial Scrims */}
          <div className="absolute inset-0 bg-gradient-to-t from-[var(--background)] via-[var(--background)]/55 to-black/25" />
          <div className="absolute inset-0 bg-gradient-to-r from-[var(--background)]/95 via-[var(--background)]/55 to-transparent" />

          {/* Foreground Stage (dedicated crisp mobile stack + desktop full-bleed row) */}
          <div className="relative z-10 h-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 sm:pt-14 flex flex-col justify-end pb-7 sm:pb-9">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-5 sm:gap-6">
              {/* Mobile-only crisp centered 1:1 album cover (zero overlay on cover itself) */}
              <Link
                href={`/music/album/${spotlightItem.sourceIds?.itunes || spotlightItem.sourceIds?.spotify || spotlightItem.id}`}
                className="sm:hidden w-40 h-40 mx-auto rounded-[12px] overflow-hidden border border-white/20 bg-[var(--surface-elevated)] shadow-2xl shrink-0"
              >
                {spotlightItem.artwork ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={spotlightItem.artwork.replace(/\d+x\d+(bb|sr|cc)?\./, '1000x1000bb.')}
                    alt={spotlightItem.title}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-white/60">
                    <Disc3 size={32} strokeWidth={1.5} />
                  </div>
                )}
              </Link>

              <div className="max-w-2xl space-y-2.5 sm:space-y-3 min-w-0 text-center sm:text-left">
                {/* Meta Line */}
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 text-xs text-white/80">
                  {spotlightItem.releaseDate && (
                    <span className="tabular-nums font-medium">{spotlightItem.releaseDate.slice(0, 4)}</span>
                  )}
                  {spotlightItem.genre && (
                    <span className="inline-flex items-center gap-2">
                      <span aria-hidden="true" className="text-white/40">·</span>
                      <span>{spotlightItem.genre}</span>
                    </span>
                  )}
                  <span className="inline-flex items-center gap-2 capitalize">
                    <span aria-hidden="true" className="text-white/40">·</span>
                    <span>{spotlightItem.type}</span>
                  </span>
                  {isSpotlightPlaying && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[5px] bg-[var(--accent)] text-[var(--accent-foreground)] text-[11px] font-medium ml-1">
                      <Volume2 size={11} strokeWidth={1.5} />
                      <span>Playing</span>
                    </span>
                  )}
                </div>

                {/* Title & Artist */}
                <Link
                  href={`/music/album/${spotlightItem.sourceIds?.itunes || spotlightItem.sourceIds?.spotify || spotlightItem.id}`}
                  className="block group space-y-1"
                >
                  <h2 className="text-3xl sm:text-5xl font-medium tracking-[-0.025em] text-white font-display leading-[1.04] line-clamp-2 group-hover:text-white/90 transition-colors">
                    {spotlightItem.title}
                  </h2>
                  <p className="text-sm sm:text-base text-white/80 font-medium truncate">
                    {spotlightItem.artist}
                  </p>
                </Link>

                {/* Compact Actions: Play / Log / Info */}
                <div className="flex items-center justify-center sm:justify-start gap-2 pt-1.5">
                  <button
                    type="button"
                    onClick={() => handlePlayAudio(spotlightItem)}
                    className="h-9 px-4 rounded-[8px] bg-[var(--accent)] hover:bg-[var(--primary-hover)] text-[var(--accent-foreground)] font-medium text-xs sm:text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    {isSpotlightPlaying ? <Pause size={14} strokeWidth={1.5} /> : <Play size={14} strokeWidth={1.5} fill="currentColor" />}
                    <span>{isSpotlightPlaying ? 'Pause' : 'Play'}</span>
                  </button>

                  <button
                    type="button"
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
                    aria-label="Log and rate"
                    title="Log"
                    className="h-9 px-4 rounded-[8px] bg-black/50 backdrop-blur-md hover:bg-black/70 border border-white/20 text-white font-medium text-xs sm:text-sm inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Plus size={15} strokeWidth={1.5} />
                    <span>Log</span>
                  </button>

                  <Link
                    href={`/music/album/${spotlightItem.sourceIds?.itunes || spotlightItem.sourceIds?.spotify || spotlightItem.id}`}
                    aria-label="More info"
                    title="Info"
                    className="h-9 px-3.5 rounded-[8px] bg-black/50 backdrop-blur-md hover:bg-black/70 border border-white/20 text-white inline-flex items-center justify-center gap-1.5 text-xs sm:text-sm font-medium transition-colors"
                  >
                    <Eye size={15} strokeWidth={1.5} />
                    <span className="hidden sm:inline">Info</span>
                  </Link>
                </div>
              </div>

              {/* Framed 1:1 Crisp Album Sleeve (high-res 1000x1000bb, zero overlay, subtle vinyl slide-out on hover/play) */}
              <Link
                href={`/music/album/${spotlightItem.sourceIds?.itunes || spotlightItem.sourceIds?.spotify || spotlightItem.id}`}
                className="group/sleeve hidden sm:block relative w-40 h-40 lg:w-52 lg:h-52 shrink-0"
              >
                {/* Minimal CSS vinyl disc sliding out on hover/play */}
                <span
                  aria-hidden="true"
                  className={`absolute inset-y-2 right-0 w-[88%] rounded-full bg-gradient-to-br from-zinc-900 via-zinc-800 to-black border border-white/10 shadow-xl transition-transform duration-300 ease-out motion-reduce:transition-none ${
                    isSpotlightPlaying
                      ? 'translate-x-10'
                      : 'translate-x-2 group-hover/sleeve:translate-x-8'
                  }`}
                >
                  <span className="absolute inset-0 m-auto w-12 h-12 rounded-full bg-[var(--accent)]/85 border-4 border-zinc-950" />
                </span>
                <div className="relative z-10 w-full h-full rounded-[12px] overflow-hidden border border-white/20 bg-[var(--surface-elevated)] shadow-2xl transition-transform duration-300 ease-out group-hover/sleeve:-translate-y-0.5 motion-reduce:transition-none">
                  {spotlightItem.artwork ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={spotlightItem.artwork.replace(/\d+x\d+(bb|sr|cc)?\./, '1000x1000bb.')}
                      alt={spotlightItem.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-white/60">
                      <Disc3 size={36} strokeWidth={1.5} />
                    </div>
                  )}
                </div>
              </Link>
            </div>

            {/* Bottom Carousel Controls (matched to Movie Hero) */}
            {spotlightPool.length > 1 && (
              <div className="flex items-center justify-between gap-4 mt-5">
                <div className="flex items-center gap-1.5">
                  {spotlightPool.map((c, idx) => (
                    <button
                      key={`${c.id}-${idx}`}
                      type="button"
                      onClick={() => setSpotlightIndex(idx)}
                      aria-label={`Feature ${c.title}`}
                      className={`h-1 rounded-full transition-all cursor-pointer ${
                        idx === safeSpotlightIdx
                          ? 'w-7 bg-[var(--accent)]'
                          : 'w-2 bg-white/30 hover:bg-white/55'
                      }`}
                    />
                  ))}
                </div>
                <div className="hidden sm:flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSpotlightIndex((i) => (i - 1 + spotlightPool.length) % spotlightPool.length)}
                    aria-label="Previous spotlight"
                    className="h-8 w-8 rounded-full bg-black/45 backdrop-blur-md border border-white/15 hover:border-white/40 text-white/80 hover:text-white flex items-center justify-center cursor-pointer transition-colors"
                  >
                    <ChevronLeft size={15} strokeWidth={1.5} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setSpotlightIndex((i) => (i + 1) % spotlightPool.length)}
                    aria-label="Next spotlight"
                    className="h-8 w-8 rounded-full bg-black/45 backdrop-blur-md border border-white/15 hover:border-white/40 text-white/80 hover:text-white flex items-center justify-center cursor-pointer transition-colors"
                  >
                    <ChevronRight size={15} strokeWidth={1.5} />
                  </button>
                </div>
              </div>
            )}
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

      {/* ── 2. LATEST RELEASES ──────────────────────────────────────────── */}
      {albumReleases.length > 0 && (
        <section aria-label="Latest Releases" className="space-y-4">
          <div className="flex items-end justify-between">
            <h2 className="text-lg sm:text-xl font-medium tracking-[-0.01em] text-[var(--text-primary)] font-display">
              Latest releases
            </h2>

            <button
              onClick={() => setViewAllSection('releases')}
              className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--accent)] inline-flex items-center gap-1 transition-colors cursor-pointer"
            >
              <span>See all</span>
              <ChevronRight size={14} strokeWidth={1.5} />
            </button>
          </div>

          <div className="flex gap-4 sm:gap-5 overflow-x-auto scrollbar-hide snap-x snap-mandatory pb-2 -mx-4 px-4 sm:mx-0 sm:px-0">
            {albumReleases.slice(0, 12).map((item, index) => (
              <div key={`${item.id}-${index}`} className="shrink-0 w-40 sm:w-44 md:w-48 snap-start">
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

      {/* ── 2B. RECOMMENDED FOR YOU (from followed artists & taste) ─────── */}
      {personalizedMusic.length > 0 && (
        <section aria-label="Recommended for you" className="space-y-4">
          <div className="flex items-end justify-between">
            <h2 className="text-lg sm:text-xl font-medium tracking-[-0.01em] text-[var(--text-primary)] font-display">
              Recommended for you
            </h2>
          </div>

          <div className="flex gap-4 sm:gap-5 overflow-x-auto scrollbar-hide snap-x snap-mandatory pb-2 -mx-4 px-4 sm:mx-0 sm:px-0">
            {personalizedMusic.map((item, index) => (
              <div key={`rec-${item.id}-${index}`} className="shrink-0 w-40 sm:w-44 md:w-48 snap-start">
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

      {/* ── 3. CHARTS BY REGION (breaks visual rhythm with 2-col leaderboard) ── */}
      <section aria-label="Charts by Region" className="space-y-5 pt-4 border-t border-[var(--border-subtle)]">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="text-lg sm:text-xl font-medium tracking-[-0.01em] text-[var(--text-primary)] font-display">
              Charts by region
            </h2>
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
              const rank = idx + 1;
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

      {/* ── 4. TRENDING NOW (deduplicated) ──────────────────────────────── */}
      {popularTracks.length > 0 && (
        <section aria-label="Trending Now" className="space-y-4">
          <div className="flex items-end justify-between">
            <h2 className="text-lg sm:text-xl font-medium tracking-[-0.01em] text-[var(--text-primary)] font-display">
              Trending now
            </h2>

            <button
              onClick={() => setViewAllSection('popular')}
              className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--accent)] inline-flex items-center gap-1 transition-colors cursor-pointer"
            >
              <span>See all</span>
              <ChevronRight size={14} strokeWidth={1.5} />
            </button>
          </div>

          <div className="flex gap-4 sm:gap-5 overflow-x-auto scrollbar-hide snap-x snap-mandatory pb-2 -mx-4 px-4 sm:mx-0 sm:px-0">
            {popularTracks.slice(0, 12).map((item, index) => (
              <div key={`${item.id}-${index}`} className="shrink-0 w-40 sm:w-44 md:w-48 snap-start">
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

      {/* ── FLOATING AUDIO PREVIEW PLAYER ──────────────────────────────── */}
      {playingItemId && (
        <div className="fixed bottom-16 md:bottom-6 left-4 right-4 max-w-md mx-auto z-40 bg-[var(--surface)] border border-[var(--border)] rounded-[12px] p-3 shadow-[var(--shadow-card)] flex items-center justify-between gap-3">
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
              <div className="w-10 h-10 rounded-[8px] bg-[var(--surface-elevated)] text-[var(--accent)] flex items-center justify-center shrink-0">
                <Music2 size={18} strokeWidth={1.5} />
              </div>
            )}
            <div className="min-w-0">
              <p className="text-[13px] font-medium text-[var(--text-primary)] truncate">{playingTrackTitle}</p>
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
