'use client';

import { useState, useEffect, useRef, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Film,
  Music,
  BookOpen,
  Gamepad2,
  Trash2,
  FolderPlus,
  Star,
  Play,
  Pause,
  Search,
  Check,
  Layers,
  Sparkles,
  Tv,
  Users,
  LayoutGrid,
  List as ListIcon,
  ArrowUpDown,
  Plus,
  ChevronRight,
  MoreVertical
} from 'lucide-react';
import toast from 'react-hot-toast';
import { API_URL } from '@/lib/config';
import { MediaType } from '@/types/media';
import { trackingService, UnifiedCollection } from '@/lib/services/trackingService';
import {
  isBackendToken,
  getGuestWatchlist,
  getGuestDiary,
} from '@/lib/services/guestMediaService';
import { resolveContentBatch } from '@/lib/services/contentResolver';
import { QuickLogModal } from '@/components/QuickLogModal';

interface MovieItem {
  movieId: number;
  title?: string;
  movieTitle?: string;
  poster_path?: string;
  moviePoster?: string;
  vote_average?: number;
  release_date?: string;
}

interface DiaryEntry {
  _id: string;
  movieId: number;
  title?: string;
  movieTitle?: string;
  poster_path?: string;
  moviePoster?: string;
  userRating?: number;
  reviewContent?: string;
  watchedAt: string;
}

interface Track {
  trackId: number;
  trackName: string;
  artistName: string;
  collectionName: string;
  artworkUrl?: string;
  previewUrl: string;
  trackTimeMillis?: number;
}

interface BookItem {
  id: string;
  title: string;
  author: string;
  coverUrl: string | null;
  firstPublishYear: string;
}

interface GameItem {
  id: string | number;
  title: string;
  coverUrl?: string | null;
  releaseYear?: string | number | null;
  subtitle?: string | null;
  userRating?: number | null;
}

interface UniversalActivityItem {
  id: string | number;
  type: MediaType;
  title: string;
  posterUrl?: string | null;
  releaseYear?: string | number | null;
  subtitle?: string | null;
  status: 'completed' | 'backlog';
  userRating?: number | null;
  reviewContent?: string | null;
  loggedAt: string;
}

interface CreatorItem {
  id: string;
  name: string;
  avatar?: string;
  type?: string;
  role?: string;
}

export default function LibraryPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // View Mode: Grid (Letterboxd/Google Library style) vs List (Spotify style)
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  // Sort By: recent, rating, alpha
  const [sortBy, setSortBy] = useState<'recent' | 'rating' | 'alpha'>('recent');

  // Primary Tabs (supports ?tab=shelves from Header Profile Dropdown)
  const [activeTab, setActiveTab] = useState<'all' | 'films' | 'games' | 'music' | 'books' | 'creators' | 'shelves'>('all');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const sp = new URLSearchParams(window.location.search);
      const t = sp.get('tab');
      if (t && ['all', 'films', 'games', 'music', 'books', 'creators', 'shelves'].includes(t)) {
        setActiveTab(t as any);
      }
    }
  }, []);

  // Sub Filters
  const [allSubFilter, setAllSubFilter] = useState<'all' | 'completed' | 'backlog'>('all');
  const [filmsSubTab, setFilmsSubTab] = useState<'watchlist' | 'diary'>('watchlist');
  const [gamesSubTab, setGamesSubTab] = useState<'backlog' | 'played' | 'liked'>('backlog');
  const [musicSubTab, setMusicSubTab] = useState<'albums' | 'listened' | 'songs'>('albums');
  const [booksSubTab, setBooksSubTab] = useState<'tbr' | 'read'>('tbr');

  // Data states
  const [moviesWatchlist, setMoviesWatchlist] = useState<MovieItem[]>([]);
  const [moviesHistory, setMoviesHistory] = useState<DiaryEntry[]>([]);
  const [gamesBacklog, setGamesBacklog] = useState<GameItem[]>([]);
  const [gamesPlayed, setGamesPlayed] = useState<GameItem[]>([]);
  const [gamesLiked, setGamesLiked] = useState<GameItem[]>([]);
  const [musicLikedAlbums, setMusicLikedAlbums] = useState<any[]>([]);
  const [musicListenedAlbums, setMusicListenedAlbums] = useState<any[]>([]);
  const [musicLikedTracks, setMusicLikedTracks] = useState<Track[]>([]);
  const [booksTBR, setBooksTBR] = useState<BookItem[]>([]);
  const [booksRead, setBooksRead] = useState<BookItem[]>([]);
  const [starredCreators, setStarredCreators] = useState<CreatorItem[]>([]);
  const [collections, setCollections] = useState<UnifiedCollection[]>([]);
  const [selectedCol, setSelectedCol] = useState<UnifiedCollection | null>(null);

  // Shelf creation modal state
  const [showCreateCol, setShowCreateCol] = useState(false);
  const [colName, setColName] = useState('');
  const [colDesc, setColDesc] = useState('');

  // QuickLog modal state
  const [editingItem, setEditingItem] = useState<{
    id: string | number;
    title: string;
    type: MediaType;
    posterUrl?: string | null;
    releaseYear?: string | number | null;
    subtitle?: string | null;
  } | null>(null);

  // Audio Playback state
  const [playingTrackId, setPlayingTrackId] = useState<number | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const loadData = async () => {
    setLoading(true);
    const token = typeof window !== 'undefined' ? localStorage.getItem('cultpop_token') : null;

    try {
      let fetchedWatchlist: MovieItem[] = [];
      let fetchedDiary: DiaryEntry[] = [];

      if (isBackendToken(token)) {
        const [wlRes, dyRes] = await Promise.all([
          fetch(`${API_URL}/api/watchlist?listType=watchlist`, {
            headers: { Authorization: `Bearer ${token}` },
          }).catch(() => null),
          fetch(`${API_URL}/api/diary`, {
            headers: { Authorization: `Bearer ${token}` },
          }).catch(() => null),
        ]);

        if (wlRes && wlRes.ok) {
          fetchedWatchlist = await wlRes.json();
        }
        if (dyRes && dyRes.ok) {
          fetchedDiary = await dyRes.json();
        }
      }

      // Cross-device MongoDB sync (works on mobile & desktop via NextAuth cookie)
      try {
        const [syncRes] = await Promise.all([
          fetch('/api/user/sync-data'),
          trackingService.syncUnifiedLogsFromServer(),
        ]);
        if (syncRes.ok) {
          const syncData = await syncRes.json();
          if (Array.isArray(syncData.watchlist)) {
            fetchedWatchlist = [...fetchedWatchlist, ...syncData.watchlist];
          }
          if (Array.isArray(syncData.diary)) {
            const legacyMusicIds: string[] = [];
            const filmDiaries = syncData.diary.filter((entry: any) => {
              const isMusic =
                entry?.mediaType === 'music' ||
                String(entry?.poster_path || '').includes('mzstatic.com') ||
                (Array.isArray(entry?.genres) && entry.genres.some((g: any) => Number(g?.id) === 9999));
              if (isMusic && entry?.movieId) {
                legacyMusicIds.push(String(entry.movieId));
                return false;
              }
              return true;
            });
            fetchedDiary = [...fetchedDiary, ...filmDiaries];
            if (legacyMusicIds.length > 0) {
              const prevWatched = JSON.parse(localStorage.getItem('watched_albums') || '[]').map(String);
              const merged = Array.from(new Set([...prevWatched, ...legacyMusicIds]));
              localStorage.setItem('watched_albums', JSON.stringify(merged));
            }
          }
          if (Array.isArray(syncData.entertainmentLogs)) {
            const musicLogs = syncData.entertainmentLogs.filter((l: any) => l?.mediaType === 'music' && l?.mediaId);
            if (musicLogs.length > 0) {
              const prevWatched = JSON.parse(localStorage.getItem('watched_albums') || '[]').map(String);
              const merged = Array.from(new Set([...prevWatched, ...musicLogs.map((l: any) => String(l.mediaId))]));
              localStorage.setItem('watched_albums', JSON.stringify(merged));
            }
          }
        }
      } catch {}

      // Deduplicate fetched lists by movieId
      const uniqueWl = new Map<number, MovieItem>();
      fetchedWatchlist.forEach((m) => {
        if (m.movieId && !uniqueWl.has(m.movieId)) {
          uniqueWl.set(m.movieId, m);
        }
      });

      const uniqueDy = new Map<number, DiaryEntry>();
      fetchedDiary.forEach((d) => {
        if (d.movieId && !uniqueDy.has(d.movieId)) {
          uniqueDy.set(d.movieId, d);
        }
      });

      // Merge guestMediaService (local guest watchlist & diary)
      getGuestWatchlist().forEach((g) => {
        if (g.movieId && !uniqueWl.has(g.movieId)) {
          uniqueWl.set(g.movieId, {
            movieId: g.movieId,
            title: g.title,
            poster_path: g.poster_path || undefined,
            vote_average: g.vote_average,
            release_date: g.release_date,
          });
        }
      });
      getGuestDiary().forEach((g) => {
        if (g.movieId && !uniqueDy.has(g.movieId)) {
          uniqueDy.set(g.movieId, {
            _id: `guest-${g.movieId}`,
            movieId: g.movieId,
            title: g.title,
            poster_path: g.poster_path || undefined,
            userRating: g.userRating,
            reviewContent: g.reviewContent,
            watchedAt: g.watchedAt || new Date().toISOString(),
          });
        }
      });

      // Merge local storage movies (for offline or local-first logs)
      const localWatchlistIds: (string | number)[] = JSON.parse(localStorage.getItem('watchlist_movies') || '[]');
      const localWatchedIds: (string | number)[] = JSON.parse(localStorage.getItem('watched_movies') || '[]');
      const localRatedMovies = JSON.parse(localStorage.getItem('rated_movies') || '{}');

      localWatchlistIds.forEach((id) => {
        const numId = Number(id);
        if (!isNaN(numId) && !uniqueWl.has(numId) && !uniqueDy.has(numId)) {
          uniqueWl.set(numId, { movieId: numId });
        }
      });

      localWatchedIds.forEach((id) => {
        const numId = Number(id);
        if (!isNaN(numId) && !uniqueDy.has(numId)) {
          uniqueDy.set(numId, {
            _id: `local-${id}`,
            movieId: numId,
            userRating: localRatedMovies[String(id)],
            watchedAt: new Date().toISOString(),
          });
        }
      });

      fetchedWatchlist = Array.from(uniqueWl.values());
      fetchedDiary = Array.from(uniqueDy.values());

      // Hydrate missing movie posters & titles from TMDB API
      const metaStore = typeof window !== 'undefined'
        ? JSON.parse(localStorage.getItem('cultpop_media_metadata') || '{}')
        : {};

      const allMovies = [...fetchedWatchlist, ...fetchedDiary];
      const needsEnrichment = allMovies.filter((m) => {
        const cached = metaStore[String(m.movieId)];
        const hasTitle = m.title || m.movieTitle || cached?.title;
        const hasPoster = m.poster_path || m.moviePoster || cached?.posterUrl;
        return !hasTitle || !hasPoster;
      });

      // Attach cached/DB metadata immediately so UI renders without blocking
      const enrichedWatchlist: MovieItem[] = fetchedWatchlist.map((m) => {
        const cached = metaStore[String(m.movieId)] || {};
        return {
          ...m,
          title: m.title || m.movieTitle || cached.title,
          poster_path: m.poster_path || m.moviePoster || cached.posterUrl,
          release_date: m.release_date || (cached.releaseYear ? String(cached.releaseYear) : undefined),
        };
      });

      const enrichedDiary: DiaryEntry[] = fetchedDiary.map((d) => {
        const cached = metaStore[String(d.movieId)] || {};
        return {
          ...d,
          title: d.title || d.movieTitle || cached.title,
          poster_path: d.poster_path || d.moviePoster || cached.posterUrl,
        };
      });

      setMoviesWatchlist(enrichedWatchlist);
      setMoviesHistory(enrichedDiary);
      setLoading(false);

      // Background non-blocking batch resolution for any missing titles/posters (replaces N+1 waterfall)
      if (needsEnrichment.length > 0) {
        const uniqueIds = Array.from(new Set(needsEnrichment.map((m) => m.movieId))).slice(0, 30);
        resolveContentBatch(uniqueIds.map((id) => ({ id, type: 'movie' }))).then((resolvedMap) => {
          if (Object.keys(resolvedMap).length === 0) return;
          setMoviesWatchlist((prev) =>
            prev.map((m) => {
              const hit = resolvedMap[String(m.movieId)];
              if (!hit) return m;
              return {
                ...m,
                title: m.title || hit.title,
                poster_path: m.poster_path || hit.artworkUrl || undefined,
                release_date: m.release_date || hit.releaseYear || undefined,
              };
            })
          );
          setMoviesHistory((prev) =>
            prev.map((d) => {
              const hit = resolvedMap[String(d.movieId)];
              if (!hit) return d;
              return {
                ...d,
                title: d.title || hit.title,
                poster_path: d.poster_path || hit.artworkUrl || undefined,
              };
            })
          );
        });
      }

      loadMediaStores().catch(() => {});
    } catch (e) {
      console.error('Error loading library:', e);
      setLoading(false);
    }
  };

  const loadMediaStores = async () => {
    const metaStore = JSON.parse(localStorage.getItem('cultpop_media_metadata') || '{}');

    // A. Games
    const ratedGames = JSON.parse(localStorage.getItem('rated_games') || '{}');
    const wlGamesIds = Array.from(new Set(JSON.parse(localStorage.getItem('watchlist_games') || '[]')));
    const playedGamesIds = Array.from(new Set(JSON.parse(localStorage.getItem('watched_games') || '[]')));
    const likedGamesIds = Array.from(new Set(JSON.parse(localStorage.getItem('liked_games') || '[]')));

    // Enrich missing game metadata from IGDB proxy route
    const allGameIds = Array.from(new Set([...wlGamesIds, ...playedGamesIds, ...likedGamesIds]));
    const needsGameEnrichment = allGameIds.filter((id) => !metaStore[String(id)]?.title || !metaStore[String(id)]?.posterUrl);
    if (needsGameEnrichment.length > 0) {
      await Promise.all(
        needsGameEnrichment.slice(0, 15).map(async (id) => {
          try {
            const res = await fetch(`/api/games/${id}`).catch(() => null);
            if (res && res.ok) {
              const data = await res.json();
              if (data && (data.name || data.title)) {
                metaStore[String(id)] = {
                  id,
                  title: data.name || data.title,
                  type: 'game',
                  posterUrl: data.coverUrl || data.posterUrl || null,
                  releaseYear: data.releaseYear || null,
                  subtitle: data.developer || data.subtitle || 'Video Game',
                };
              }
            }
          } catch {}
        })
      );
      if (typeof window !== 'undefined') {
        localStorage.setItem('cultpop_media_metadata', JSON.stringify(metaStore));
      }
    }

    const parseGame = (id: any): GameItem => {
      const meta = metaStore[String(id)];
      return {
        id,
        title: meta?.title || `Game #${id}`,
        coverUrl: meta?.posterUrl || null,
        releaseYear: meta?.releaseYear || null,
        subtitle: meta?.subtitle || null,
        userRating: ratedGames[String(id)] || null,
      };
    };

    setGamesBacklog(wlGamesIds.map(parseGame));
    setGamesPlayed(playedGamesIds.map(parseGame));
    setGamesLiked(likedGamesIds.map(parseGame));

    // B. Collections
    const storedCols = trackingService.getCollections();
    setCollections(storedCols);

    // C. Music
    const likedAlbumIds = Array.from(new Set<string>(JSON.parse(localStorage.getItem('liked_albums') || '[]').map(String)));
    if (likedAlbumIds.length > 0) {
      try {
        const res = await fetch(
          `https://itunes.apple.com/lookup?id=${likedAlbumIds.slice(0, 24).join(',')}&entity=song`
        );
        if (res.ok) {
          const json = await res.json();
          const albums = (json.results || [])
            .filter((item: any) => item.wrapperType === 'collection')
            .map((item: any) => ({
              id: item.collectionId,
              title: item.collectionName,
              artistName: item.artistName,
              artworkUrl: item.artworkUrl100
                ? item.artworkUrl100.replace('100x100bb.jpg', '600x600bb.jpg')
                : null,
            }));
          setMusicLikedAlbums(albums);
        }
      } catch (err) {
        setMusicLikedAlbums(likedAlbumIds.map((id: string) => metaStore[id] || { id, title: `Album #${id}` }));
      }
    } else {
      setMusicLikedAlbums([]);
    }

    const listenedAlbumIds = Array.from(new Set<string>(JSON.parse(localStorage.getItem('watched_albums') || '[]').map(String)));
    if (listenedAlbumIds.length > 0) {
      try {
        const res = await fetch(
          `https://itunes.apple.com/lookup?id=${listenedAlbumIds.slice(0, 24).join(',')}&entity=album`
        );
        if (res.ok) {
          const json = await res.json();
          const fetchedMap = new Map<string, any>();
          (json.results || [])
            .filter((item: any) => item.wrapperType === 'collection')
            .forEach((item: any) => {
              fetchedMap.set(String(item.collectionId), {
                id: item.collectionId,
                title: item.collectionName,
                artistName: item.artistName,
                artworkUrl: item.artworkUrl100
                  ? item.artworkUrl100.replace('100x100bb.jpg', '600x600bb.jpg')
                  : null,
              });
            });
          const albums = listenedAlbumIds.map((id) => fetchedMap.get(id) || metaStore[id] || { id, title: `Album #${id}` });
          setMusicListenedAlbums(albums);
        }
      } catch (err) {
        setMusicListenedAlbums(listenedAlbumIds.map((id: string) => metaStore[id] || { id, title: `Album #${id}` }));
      }
    } else {
      setMusicListenedAlbums([]);
    }

    // Liked tracks
    const likedTrackIds = Array.from(new Set<string>(JSON.parse(localStorage.getItem('liked_tracks') || '[]').map(String)));
    if (likedTrackIds.length > 0) {
      try {
        const res = await fetch(`https://itunes.apple.com/lookup?id=${likedTrackIds.slice(0, 24).join(',')}`);
        if (res.ok) {
          const json = await res.json();
          const tracks = (json.results || [])
            .filter((item: any) => item.wrapperType === 'track')
            .map((item: any) => ({
              trackId: item.trackId,
              trackName: item.trackName,
              artistName: item.artistName,
              collectionName: item.collectionName,
              artworkUrl: item.artworkUrl100 || item.artworkUrl60,
              previewUrl: item.previewUrl,
              trackTimeMillis: item.trackTimeMillis,
            }));
          setMusicLikedTracks(tracks);
        }
      } catch (err) {}
    } else {
      setMusicLikedTracks([]);
    }

    // D. Books
    const tbrBookIds = Array.from(new Set<string>(JSON.parse(localStorage.getItem('watchlist_books') || '[]').map(String)));
    const readBookIds = Array.from(new Set<string>(JSON.parse(localStorage.getItem('watched_books') || '[]').map(String)));

    // Enrich missing book metadata from Google Books / OpenLibrary proxy
    const allBookIds = Array.from(new Set([...tbrBookIds, ...readBookIds]));
    const needsBookEnrichment = allBookIds.filter((id) => !metaStore[id]?.title || !metaStore[id]?.posterUrl);
    if (needsBookEnrichment.length > 0) {
      await Promise.all(
        needsBookEnrichment.slice(0, 15).map(async (id) => {
          try {
            const res = await fetch(`/api/books/${id}`).catch(() => null);
            if (res && res.ok) {
              const data = await res.json();
              if (data && data.title) {
                metaStore[id] = {
                  id,
                  title: data.title,
                  type: 'book',
                  posterUrl: data.coverUrl || data.posterUrl || null,
                  releaseYear: data.firstPublishYear || data.releaseYear || null,
                  subtitle: data.author || data.subtitle || 'Author',
                };
              }
            }
          } catch {}
        })
      );
      if (typeof window !== 'undefined') {
        localStorage.setItem('cultpop_media_metadata', JSON.stringify(metaStore));
      }
    }

    if (tbrBookIds.length > 0) {
      setBooksTBR(
        tbrBookIds.map((id: string) => {
          const meta = metaStore[id];
          return {
            id,
            title: meta?.title || `Book #${id}`,
            author: meta?.subtitle || 'Author',
            coverUrl: meta?.posterUrl || null,
            firstPublishYear: meta?.releaseYear ? String(meta.releaseYear) : '',
          };
        })
      );
    } else {
      setBooksTBR([]);
    }

    if (readBookIds.length > 0) {
      setBooksRead(
        readBookIds.map((id: string) => {
          const meta = metaStore[id];
          return {
            id,
            title: meta?.title || `Book #${id}`,
            author: meta?.subtitle || 'Author',
            coverUrl: meta?.posterUrl || null,
            firstPublishYear: meta?.releaseYear ? String(meta.releaseYear) : '',
          };
        })
      );
    } else {
      setBooksRead([]);
    }

    // E. Creators
    const savedCreatorIds: string[] = Array.from(new Set<string>(JSON.parse(localStorage.getItem('followed_creators') || '[]').map(String)));
    const savedCreatorCards: any[] = JSON.parse(localStorage.getItem('followed_creators_data') || '[]');

    const loadedCreators: CreatorItem[] = savedCreatorIds.map((id) => {
      const found = savedCreatorCards.find((c) => String(c.id) === String(id) || c.name === id);
      if (found) {
        return {
          id: String(found.id || id),
          name: found.name || id,
          avatar: found.avatar,
          type: found.type || 'person',
          role: found.role || (found.type === 'music' ? 'Artist' : found.type === 'author' ? 'Author' : 'Director / Actor'),
        };
      }
      return {
        id: String(id),
        name: id.replace(/-/g, ' '),
        type: 'person',
        role: 'Creator',
      };
    });
    setStarredCreators(loadedCreators);
  };

  const handleToggleCreatorStar = (creator: CreatorItem) => {
    const currentIds: string[] = JSON.parse(localStorage.getItem('followed_creators') || '[]');
    const currentCards: any[] = JSON.parse(localStorage.getItem('followed_creators_data') || '[]');

    let updatedIds: string[];
    let updatedCards: any[];

    if (currentIds.includes(creator.id) || currentIds.includes(creator.name)) {
      updatedIds = currentIds.filter((id) => id !== creator.id && id !== creator.name);
      updatedCards = currentCards.filter((c) => String(c.id) !== creator.id && c.name !== creator.name);
      toast.success(`Unstarred ${creator.name}`);
    } else {
      updatedIds = [...currentIds, creator.id];
      updatedCards = [
        ...currentCards.filter((c) => String(c.id) !== creator.id && c.name !== creator.name),
        creator,
      ];
      toast.success(`Starred ${creator.name}`);
    }

    localStorage.setItem('followed_creators', JSON.stringify(updatedIds));
    localStorage.setItem('followed_creators_data', JSON.stringify(updatedCards));
    window.dispatchEvent(new Event('storage'));
    window.dispatchEvent(new Event('cultpop_tracking_update'));
    loadMediaStores();
  };

  const getCreatorHref = (creator: CreatorItem) => {
    if (creator.type === 'music') return `/music/artist/${encodeURIComponent(creator.name)}`;
    if (creator.type === 'author') return `/author/${encodeURIComponent(creator.name)}`;
    return `/person/${creator.id}`;
  };

  useEffect(() => {
    const saved = localStorage.getItem('cultpop_user');
    if (saved) setUser(JSON.parse(saved));
    loadData();

    const handleSync = () => loadMediaStores();
    window.addEventListener('storage', handleSync);
    window.addEventListener('cultpop_tracking_update', handleSync);
    return () => {
      window.removeEventListener('storage', handleSync);
      window.removeEventListener('cultpop_tracking_update', handleSync);
      if (audioRef.current) audioRef.current.pause();
    };
  }, []);

  // Audio Playback
  const handlePlayAudio = (track: Track) => {
    if (playingTrackId === track.trackId) {
      if (audioRef.current) {
        audioRef.current.pause();
        setPlayingTrackId(null);
      }
    } else {
      if (audioRef.current) audioRef.current.pause();
      const newAudio = new Audio(track.previewUrl);
      newAudio.volume = 0.5;
      newAudio.play().catch(() => toast.error('Audio playback blocked'));
      audioRef.current = newAudio;
      setPlayingTrackId(track.trackId);
      newAudio.onended = () => setPlayingTrackId(null);
    }
  };

  // Shelf Handlers
  const handleCreateShelf = (e: React.FormEvent) => {
    e.preventDefault();
    if (!colName.trim()) return;
    const newCol = trackingService.createCollection(colName.trim(), colDesc.trim());
    setCollections(trackingService.getCollections());
    setColName('');
    setColDesc('');
    setShowCreateCol(false);
    toast.success(`Shelf "${newCol.name}" created`);
  };

  const handleDeleteShelf = (id: string) => {
    if (!confirm('Delete this shelf?')) return;
    trackingService.deleteCollection(id);
    setCollections(trackingService.getCollections());
    if (selectedCol?._id === id) setSelectedCol(null);
    toast.success('Shelf deleted');
  };

  const handleRemoveFromShelf = (colId: string, itemId: string | number) => {
    trackingService.removeItemFromCollection(colId, itemId);
    const updated = trackingService.getCollections();
    setCollections(updated);
    if (selectedCol?._id === colId) {
      setSelectedCol(updated.find((c) => c._id === colId) || null);
    }
    toast.success('Item removed from shelf');
  };

  // Helper to resolve movie metadata across database schema variations & local caches
  const resolveMovie = (m: any) => {
    const metaStore = typeof window !== 'undefined'
      ? JSON.parse(localStorage.getItem('cultpop_media_metadata') || '{}')
      : {};
    const idKey = String(m.movieId || m.id);
    const cached = metaStore[idKey] || {};
    const title =
      m.title ||
      m.movieTitle ||
      cached.title ||
      (m.movieId ? `Film #${m.movieId}` : 'Cinema Title');

    const rawPoster =
      m.poster_path ||
      m.moviePoster ||
      m.posterUrl ||
      cached.posterUrl;

    let posterUrl: string | null = null;
    if (rawPoster) {
      if (rawPoster.startsWith('http')) {
        posterUrl = rawPoster;
      } else {
        const cleanPath = rawPoster.startsWith('/') ? rawPoster : `/${rawPoster}`;
        posterUrl = `https://image.tmdb.org/t/p/w500${cleanPath}`;
      }
    }

    const releaseYear = m.release_date
      ? (String(m.release_date).length >= 4 ? String(m.release_date).substring(0, 4) : String(m.release_date))
      : (cached.releaseYear ? String(cached.releaseYear) : null);

    return { title, posterUrl, releaseYear };
  };

  // Compile Universal Items with strict deduplication (completed takes priority over backlog)
  const universalItems = useMemo((): UniversalActivityItem[] => {
    const itemMap = new Map<string, UniversalActivityItem>();

    // 1. Completed / Logged items (highest priority)
    moviesHistory.forEach((m) => {
      const { title, posterUrl, releaseYear } = resolveMovie(m);
      const key = `movie-${m.movieId}`;
      if (!itemMap.has(key)) {
        itemMap.set(key, {
          id: m.movieId,
          type: 'movie' as MediaType,
          title,
          posterUrl,
          releaseYear,
          userRating: m.userRating,
          reviewContent: m.reviewContent,
          status: 'completed',
          loggedAt: m.watchedAt || new Date().toISOString(),
        });
      }
    });

    gamesPlayed.forEach((g) => {
      const key = `game-${g.id}`;
      if (!itemMap.has(key)) {
        itemMap.set(key, {
          id: g.id,
          type: 'game' as MediaType,
          title: g.title,
          posterUrl: g.coverUrl,
          releaseYear: g.releaseYear,
          userRating: g.userRating,
          status: 'completed',
          loggedAt: new Date().toISOString(),
        });
      }
    });

    musicListenedAlbums.forEach((a) => {
      const key = `music-${a.id}`;
      if (!itemMap.has(key)) {
        itemMap.set(key, {
          id: a.id,
          type: 'music' as MediaType,
          title: a.title,
          posterUrl: a.artworkUrl,
          subtitle: a.artistName,
          status: 'completed',
          loggedAt: new Date().toISOString(),
        });
      }
    });

    booksRead.forEach((b) => {
      const key = `book-${b.id}`;
      if (!itemMap.has(key)) {
        itemMap.set(key, {
          id: b.id,
          type: 'book' as MediaType,
          title: b.title,
          posterUrl: b.coverUrl,
          subtitle: b.author,
          status: 'completed',
          loggedAt: new Date().toISOString(),
        });
      }
    });

    // 2. Backlog / Watchlist items (only added if not already logged/completed)
    moviesWatchlist.forEach((m) => {
      const key = `movie-${m.movieId}`;
      if (!itemMap.has(key)) {
        const { title, posterUrl, releaseYear } = resolveMovie(m);
        itemMap.set(key, {
          id: m.movieId,
          type: 'movie' as MediaType,
          title,
          posterUrl,
          releaseYear,
          status: 'backlog',
          loggedAt: m.release_date || new Date().toISOString(),
        });
      }
    });

    gamesBacklog.forEach((g) => {
      const key = `game-${g.id}`;
      if (!itemMap.has(key)) {
        itemMap.set(key, {
          id: g.id,
          type: 'game' as MediaType,
          title: g.title,
          posterUrl: g.coverUrl,
          status: 'backlog',
          loggedAt: new Date().toISOString(),
        });
      }
    });

    booksTBR.forEach((b) => {
      const key = `book-${b.id}`;
      if (!itemMap.has(key)) {
        itemMap.set(key, {
          id: b.id,
          type: 'book' as MediaType,
          title: b.title,
          posterUrl: b.coverUrl,
          subtitle: b.author,
          status: 'backlog',
          loggedAt: new Date().toISOString(),
        });
      }
    });

    return Array.from(itemMap.values());
  }, [moviesHistory, gamesPlayed, musicListenedAlbums, booksRead, moviesWatchlist, gamesBacklog, booksTBR]);

  // Filtering & Sorting
  const processedItems = useMemo(() => {
    let list = [...universalItems];

    if (allSubFilter !== 'all') {
      list = list.filter((i) => i.status === allSubFilter);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (i) =>
          i.title.toLowerCase().includes(q) ||
          (i.subtitle && i.subtitle.toLowerCase().includes(q))
      );
    }

    if (sortBy === 'alpha') {
      list.sort((a, b) => a.title.localeCompare(b.title));
    } else if (sortBy === 'rating') {
      list.sort((a, b) => (b.userRating || 0) - (a.userRating || 0));
    } else {
      list.sort((a, b) => new Date(b.loggedAt).getTime() - new Date(a.loggedAt).getTime());
    }

    return list;
  }, [universalItems, allSubFilter, searchQuery, sortBy]);

  const totalCount = universalItems.length + starredCreators.length;

  const getMediaHref = (type: string, id: string | number) => {
    if (type === 'game') return `/game/${id}`;
    if (type === 'book') return `/book/${id}`;
    if (type === 'music') return `/music/album/${id}`;
    if (type === 'tv') return `/tv/${id}`;
    return `/movie/${id}`;
  };

  const getCategoryColor = (type: string) => {
    switch (type) {
      case 'movie':
      case 'tv':
        return 'text-blue-400 bg-blue-500/10 border-blue-400/20';
      case 'game':
        return 'text-purple-400 bg-purple-500/10 border-purple-400/20';
      case 'music':
        return 'text-emerald-400 bg-emerald-500/10 border-emerald-400/20';
      case 'book':
        return 'text-amber-400 bg-amber-500/10 border-amber-400/20';
      default:
        return 'text-[var(--text-secondary)] bg-[var(--surface-elevated)] border-[var(--border-subtle)]';
    }
  };

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--text-primary)] pb-24 animate-fadeIn">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 space-y-6">
        
        {/* ========================================================= */}
        {/* 1. TOP HEADER & SEARCH / VIEW CONTROLS (Spotify / Letterboxd) */}
        {/* ========================================================= */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-5">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)] font-display">
              Library
            </h1>
            <span className="text-xs font-mono text-[var(--text-secondary)] bg-[var(--surface)] border border-[var(--border-subtle)] px-2.5 py-0.5 rounded-full">
              {totalCount} items
            </span>
          </div>

          <div className="flex items-center gap-2.5 w-full md:w-auto">
            {/* Search Input */}
            <div className="relative flex-1 md:w-60">
              <input
                type="text"
                placeholder="Search your titles..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-[var(--surface)] border border-[var(--border-subtle)] focus:border-[var(--accent)] rounded-xl py-2 pl-8 pr-3 text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none transition-colors"
              />
              <Search className="absolute left-2.5 top-2.5 w-3.5 h-3.5 text-[var(--text-secondary)]" />
            </div>

            {/* Sort Dropdown */}
            <div className="relative shrink-0">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="bg-[var(--surface)] border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-primary)] rounded-xl px-3 py-2 outline-none cursor-pointer hover:border-[var(--accent)]/40 transition-colors"
                aria-label="Sort library"
              >
                <option value="recent">Recent</option>
                <option value="rating">Top Rated</option>
                <option value="alpha">A-Z</option>
              </select>
            </div>

            {/* View Mode Toggle (Grid vs List) */}
            <div className="flex items-center rounded-xl bg-[var(--surface)] border border-[var(--border-subtle)] p-0.5 shrink-0">
              <button
                onClick={() => setViewMode('grid')}
                className={`p-1.5 rounded-lg transition-colors ${
                  viewMode === 'grid'
                    ? 'bg-[var(--accent)] text-[var(--accent-foreground)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
                title="Poster Grid View"
                aria-label="Grid View"
              >
                <LayoutGrid size={15} />
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`p-1.5 rounded-lg transition-colors ${
                  viewMode === 'list'
                    ? 'bg-[var(--accent)] text-[var(--accent-foreground)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
                title="Compact List View"
                aria-label="List View"
              >
                <ListIcon size={15} />
              </button>
            </div>
          </div>
        </div>

        {/* ========================================================= */}
        {/* 2. PRIMARY CATEGORY PILLS (Spotify / Letterboxd style)    */}
        {/* ========================================================= */}
        <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide py-1">
          {[
            { id: 'all', label: 'All', icon: Sparkles, count: universalItems.length },
            { id: 'films', label: 'Cinema', icon: Film, count: moviesWatchlist.length + moviesHistory.length },
            { id: 'games', label: 'Games', icon: Gamepad2, count: gamesBacklog.length + gamesPlayed.length },
            { id: 'music', label: 'Music', icon: Music, count: new Set([...musicLikedAlbums.map((a) => String(a.id)), ...musicListenedAlbums.map((a) => String(a.id))]).size + musicLikedTracks.length },
            { id: 'books', label: 'Books', icon: BookOpen, count: booksTBR.length + booksRead.length },
            { id: 'creators', label: 'Creators', icon: Users, count: starredCreators.length },
            { id: 'shelves', label: 'Shelves', icon: Layers, count: collections.length },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => {
                  setActiveTab(tab.id as any);
                  setSelectedCol(null);
                }}
                className={`flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all whitespace-nowrap cursor-pointer border ${
                  isActive
                    ? 'bg-[var(--text-primary)] text-[var(--accent-foreground)] border-[var(--text-primary)] font-bold shadow-sm'
                    : 'bg-[var(--surface)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)] hover:border-white/20'
                }`}
              >
                <Icon size={13} className={isActive ? 'stroke-[2.5]' : ''} />
                <span>{tab.label}</span>
                <span className={`text-[10px] font-mono ${isActive ? 'text-[var(--accent-foreground)]/70' : 'text-[var(--text-secondary)]'}`}>
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* ========================================================= */}
        {/* 3. SUB-FILTER PILLS (Status/Subtabs)                      */}
        {/* ========================================================= */}
        {activeTab === 'all' && (
          <div className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
            {[
              { id: 'all', label: 'Everything' },
              { id: 'completed', label: 'Logged / Finished' },
              { id: 'backlog', label: 'Queue / Watchlist' },
            ].map((sub) => (
              <button
                key={sub.id}
                onClick={() => setAllSubFilter(sub.id as any)}
                className={`px-3 py-1 rounded-lg transition-colors cursor-pointer ${
                  allSubFilter === sub.id
                    ? 'bg-[var(--surface-elevated)] text-[var(--text-primary)] font-semibold'
                    : 'hover:text-[var(--text-primary)]'
                }`}
              >
                {sub.label}
              </button>
            ))}
          </div>
        )}

        {activeTab === 'films' && (
          <div className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
            <button
              onClick={() => setFilmsSubTab('watchlist')}
              className={`px-3 py-1 rounded-lg transition-colors cursor-pointer ${
                filmsSubTab === 'watchlist' ? 'bg-[var(--surface-elevated)] text-[var(--text-primary)] font-semibold' : 'hover:text-[var(--text-primary)]'
              }`}
            >
              Watchlist ({moviesWatchlist.length})
            </button>
            <button
              onClick={() => setFilmsSubTab('diary')}
              className={`px-3 py-1 rounded-lg transition-colors cursor-pointer ${
                filmsSubTab === 'diary' ? 'bg-[var(--surface-elevated)] text-[var(--text-primary)] font-semibold' : 'hover:text-[var(--text-primary)]'
              }`}
            >
              Watched Diary ({moviesHistory.length})
            </button>
          </div>
        )}

        {activeTab === 'games' && (
          <div className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
            <button
              onClick={() => setGamesSubTab('backlog')}
              className={`px-3 py-1 rounded-lg transition-colors cursor-pointer ${
                gamesSubTab === 'backlog' ? 'bg-[var(--surface-elevated)] text-[var(--text-primary)] font-semibold' : 'hover:text-[var(--text-primary)]'
              }`}
            >
              Backlog ({gamesBacklog.length})
            </button>
            <button
              onClick={() => setGamesSubTab('played')}
              className={`px-3 py-1 rounded-lg transition-colors cursor-pointer ${
                gamesSubTab === 'played' ? 'bg-[var(--surface-elevated)] text-[var(--text-primary)] font-semibold' : 'hover:text-[var(--text-primary)]'
              }`}
            >
              Played ({gamesPlayed.length})
            </button>
            <button
              onClick={() => setGamesSubTab('liked')}
              className={`px-3 py-1 rounded-lg transition-colors cursor-pointer ${
                gamesSubTab === 'liked' ? 'bg-[var(--surface-elevated)] text-[var(--text-primary)] font-semibold' : 'hover:text-[var(--text-primary)]'
              }`}
            >
              Favorites ({gamesLiked.length})
            </button>
          </div>
        )}

        {activeTab === 'music' && (
          <div className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
            <button
              onClick={() => setMusicSubTab('albums')}
              className={`px-3 py-1 rounded-lg transition-colors cursor-pointer ${
                musicSubTab === 'albums' ? 'bg-[var(--surface-elevated)] text-[var(--text-primary)] font-semibold' : 'hover:text-[var(--text-primary)]'
              }`}
            >
              Liked Albums ({musicLikedAlbums.length})
            </button>
            <button
              onClick={() => setMusicSubTab('listened')}
              className={`px-3 py-1 rounded-lg transition-colors cursor-pointer ${
                musicSubTab === 'listened' ? 'bg-[var(--surface-elevated)] text-[var(--text-primary)] font-semibold' : 'hover:text-[var(--text-primary)]'
              }`}
            >
              Listened ({musicListenedAlbums.length})
            </button>
            <button
              onClick={() => setMusicSubTab('songs')}
              className={`px-3 py-1 rounded-lg transition-colors cursor-pointer ${
                musicSubTab === 'songs' ? 'bg-[var(--surface-elevated)] text-[var(--text-primary)] font-semibold' : 'hover:text-[var(--text-primary)]'
              }`}
            >
              Liked Tracks ({musicLikedTracks.length})
            </button>
          </div>
        )}

        {activeTab === 'books' && (
          <div className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
            <button
              onClick={() => setBooksSubTab('tbr')}
              className={`px-3 py-1 rounded-lg transition-colors cursor-pointer ${
                booksSubTab === 'tbr' ? 'bg-[var(--surface-elevated)] text-[var(--text-primary)] font-semibold' : 'hover:text-[var(--text-primary)]'
              }`}
            >
              To-Be-Read ({booksTBR.length})
            </button>
            <button
              onClick={() => setBooksSubTab('read')}
              className={`px-3 py-1 rounded-lg transition-colors cursor-pointer ${
                booksSubTab === 'read' ? 'bg-[var(--surface-elevated)] text-[var(--text-primary)] font-semibold' : 'hover:text-[var(--text-primary)]'
              }`}
            >
              Read ({booksRead.length})
            </button>
          </div>
        )}

        {/* ========================================================= */}
        {/* 4. MAIN CONTENT VIEW: ALL / UNIVERSAL                     */}
        {/* ========================================================= */}
        {activeTab === 'all' && (
          <>
            {loading ? (
              /* Shimmering Skeleton Grid while hydrating */
              <div className="grid grid-cols-2 min-[440px]:grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7 gap-2.5 sm:gap-3.5 md:gap-4">
                {Array.from({ length: 14 }).map((_, i) => (
                  <div key={i} className="flex flex-col w-full ">
                    <div className="relative aspect-[2/3] w-full rounded-lg bg-[var(--surface)] border border-[var(--border-subtle)]" />
                    <div className="h-3 w-3/4 bg-[var(--surface)] rounded mt-2" />
                    <div className="h-2.5 w-1/2 bg-[var(--surface)]/60 rounded mt-1" />
                  </div>
                ))}
              </div>
            ) : processedItems.length > 0 ? (
              viewMode === 'grid' ? (
                /* LETTERBOXD POSTER WALL GRID */
                <div className="grid grid-cols-2 min-[440px]:grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7 gap-2.5 sm:gap-3.5 md:gap-4">
                  {processedItems.map((item) => {
                    const href = getMediaHref(item.type, item.id);
                    const TypeIcon = item.type === 'game' ? Gamepad2 : item.type === 'music' ? Music : item.type === 'book' ? BookOpen : Film;
                    return (
                      <div key={`grid-${item.type}-${item.id}`} className="group relative flex flex-col">
                        {/* Poster */}
                        <div className="relative aspect-[2/3] w-full rounded-lg overflow-hidden bg-[var(--surface)] border border-[var(--border-subtle)] group-hover:border-[var(--accent)]/60 transition-all shadow-md">
                          <Link href={href} className="w-full h-full block">
                            {item.posterUrl ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={item.posterUrl}
                                alt={item.title}
                                className="w-full h-full object-cover group-hover:scale-103 transition-transform duration-300"
                                onError={(e) => {
                                  e.currentTarget.style.display = 'none';
                                  const fallback = e.currentTarget.parentElement?.querySelector('.fallback-tile');
                                  if (fallback) (fallback as HTMLElement).style.display = 'flex';
                                }}
                              />
                            ) : null}
                            <div
                              className={`fallback-tile w-full h-full flex flex-col items-center justify-between p-3 text-center bg-[var(--surface-elevated)] select-none ${
                                item.posterUrl ? 'hidden' : 'flex'
                              }`}
                            >
                              <div className="w-full flex justify-end">
                                <TypeIcon size={16} className="text-[var(--accent)] opacity-75" />
                              </div>
                              <div className="space-y-1 my-auto">
                                <span className="text-[11px] font-bold text-[var(--text-primary)] line-clamp-3 leading-snug tracking-tight">
                                  {item.title}
                                </span>
                                {item.releaseYear && (
                                  <span className="text-[10px] text-[var(--text-secondary)] font-mono block opacity-80">
                                    {item.releaseYear}
                                  </span>
                                )}
                              </div>
                              <div className="w-full text-center">
                                <span className="text-[8px] font-mono uppercase tracking-widest text-[var(--text-secondary)]/60">
                                  {item.subtitle || item.type}
                                </span>
                              </div>
                            </div>
                          </Link>

                          {/* Subtle Micro Type Tag */}
                          <div className="absolute top-1.5 left-1.5 pointer-events-none">
                            <span className={`text-[8px] font-extrabold uppercase px-1.5 py-0.5 rounded border backdrop-blur-md shadow-sm ${getCategoryColor(item.type)}`}>
                              {item.type === 'movie' ? 'Film' : item.type}
                            </span>
                          </div>

                          {/* Quick Edit Action on Hover */}
                          <button
                            onClick={() =>
                              setEditingItem({
                                id: item.id,
                                title: item.title,
                                type: item.type,
                                posterUrl: item.posterUrl,
                                subtitle: item.subtitle,
                              })
                            }
                            className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/70 hover:bg-[var(--accent)] text-white hover:text-black flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer shadow-md"
                            title="Rate or Edit"
                          >
                            <Star size={11} fill="currentColor" />
                          </button>
                        </div>

                        {/* Title & Metadata */}
                        <div className="mt-1.5 px-0.5">
                          <Link
                            href={href}
                            className="text-[11px] sm:text-xs font-semibold text-[var(--text-primary)] hover:text-[var(--accent)] transition-colors truncate block leading-tight"
                            title={item.title}
                          >
                            {item.title}
                          </Link>
                          <div className="flex items-center justify-between text-[10px] text-[var(--text-secondary)] mt-0.5">
                            <span className="truncate max-w-[80px]">
                              {item.subtitle || (item.status === 'completed' ? 'Logged' : 'Queue')}
                            </span>
                            {item.userRating && (
                              <span className="text-amber-400 font-bold flex items-center gap-0.5 shrink-0">
                                ★ {item.userRating}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                /* SPOTIFY COMPACT LIST VIEW */
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] overflow-hidden divide-y divide-[var(--border-subtle)]">
                  {processedItems.map((item) => {
                    const href = getMediaHref(item.type, item.id);
                    return (
                      <div
                        key={`list-${item.type}-${item.id}`}
                        className="flex items-center justify-between p-2.5 sm:p-3 hover:bg-[var(--surface-elevated)] transition-colors group"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <Link href={href} className="w-10 h-14 rounded overflow-hidden bg-[var(--background)] shrink-0 block">
                            {item.posterUrl ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={item.posterUrl} alt="" className="w-full h-full object-cover" />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-[9px] text-[var(--text-secondary)]">
                                {item.type}
                              </div>
                            )}
                          </Link>

                          <div className="min-w-0">
                            <Link
                              href={href}
                              className="text-xs sm:text-sm font-semibold text-[var(--text-primary)] hover:text-[var(--accent)] transition-colors truncate block"
                            >
                              {item.title}
                            </Link>
                            <div className="flex items-center gap-2 mt-0.5">
                              <span className={`text-[9px] font-bold uppercase px-1.5 py-0.2 rounded border ${getCategoryColor(item.type)}`}>
                                {item.type}
                              </span>
                              {item.subtitle && (
                                <span className="text-[11px] text-[var(--text-secondary)] truncate max-w-[150px] sm:max-w-xs">
                                  {item.subtitle}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          {item.userRating ? (
                            <span className="text-xs font-bold text-amber-400 flex items-center gap-1 font-mono">
                              ★ {item.userRating}
                            </span>
                          ) : (
                            <span className="text-[10px] text-[var(--text-secondary)] capitalize">
                              {item.status}
                            </span>
                          )}

                          <button
                            onClick={() =>
                              setEditingItem({
                                id: item.id,
                                title: item.title,
                                type: item.type,
                                posterUrl: item.posterUrl,
                                subtitle: item.subtitle,
                              })
                            }
                            className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--accent)] hover:bg-white/5 transition-colors cursor-pointer"
                            title="Rate / Log"
                          >
                            <Star size={14} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )
            ) : (
              <div className="text-center py-16 bg-[var(--surface)] border border-[var(--border-subtle)] rounded-2xl p-6 space-y-2">
                <Sparkles className="w-8 h-8 text-[var(--accent)]/60 mx-auto" />
                <h3 className="text-sm font-bold text-[var(--text-primary)]">Your library is empty</h3>
                <p className="text-xs text-[var(--text-secondary)] max-w-sm mx-auto">
                  Save titles from Search or Explore to build your library.
                </p>
                <Link
                  href="/explore"
                  className="inline-block mt-2 px-4 py-1.5 bg-[var(--accent)] text-[var(--accent-foreground)] font-medium text-xs rounded-xl hover:bg-[var(--primary-hover)] transition-colors"
                >
                  Explore Media
                </Link>
              </div>
            )}
          </>
        )}

        {/* ========================================================= */}
        {/* 5. CINEMA & TV TAB                                        */}
        {/* ========================================================= */}
        {activeTab === 'films' && (
          <div>
            {filmsSubTab === 'watchlist' ? (
              moviesWatchlist.length > 0 ? (
                <div className="grid grid-cols-2 min-[440px]:grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7 gap-2.5 sm:gap-3.5 md:gap-4">
                  {moviesWatchlist.map((movie) => {
                    const { title, posterUrl } = resolveMovie(movie);
                    return (
                      <div key={movie.movieId} className="group relative flex flex-col">
                        <div className="relative aspect-[2/3] w-full rounded-lg overflow-hidden bg-[var(--surface)] border border-[var(--border-subtle)] group-hover:border-[var(--accent)]/60 transition-all shadow-md">
                          <Link href={`/movie/${movie.movieId}`} className="w-full h-full block">
                            {posterUrl ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={posterUrl}
                                alt={title}
                                className="w-full h-full object-cover group-hover:scale-103 transition-transform duration-300"
                                onError={(e) => {
                                  e.currentTarget.style.display = 'none';
                                  const fallback = e.currentTarget.parentElement?.querySelector('.film-fallback');
                                  if (fallback) (fallback as HTMLElement).style.display = 'flex';
                                }}
                              />
                            ) : null}
                            <div
                              className={`film-fallback w-full h-full flex flex-col items-center justify-center p-3 text-center bg-[var(--surface-elevated)] ${
                                posterUrl ? 'hidden' : 'flex'
                              }`}
                            >
                              <Film size={22} className="text-[var(--accent)] mb-2 opacity-80" />
                              <span className="text-[11px] font-bold text-[var(--text-primary)] line-clamp-3 leading-snug">{title}</span>
                            </div>
                          </Link>
                          <button
                            onClick={() =>
                              setEditingItem({
                                id: movie.movieId,
                                title: title,
                                type: 'movie',
                                posterUrl: posterUrl,
                              })
                            }
                            className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/70 hover:bg-[var(--accent)] text-white hover:text-black flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                            title="Log Film"
                          >
                            <Star size={11} fill="currentColor" />
                          </button>
                        </div>
                        <Link
                          href={`/movie/${movie.movieId}`}
                          className="text-[11px] sm:text-xs font-semibold text-[var(--text-primary)] hover:text-[var(--accent)] transition-colors truncate block mt-1.5"
                        >
                          {title}
                        </Link>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-12 bg-[var(--surface)] border border-[var(--border-subtle)] rounded-2xl p-6">
                  <p className="text-xs text-[var(--text-secondary)]">Your film watchlist is empty.</p>
                </div>
              )
            ) : (
              moviesHistory.length > 0 ? (
                <div className="divide-y divide-[var(--border-subtle)] rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] overflow-hidden">
                  {moviesHistory.map((entry) => {
                    const { title, posterUrl } = resolveMovie(entry);
                    return (
                      <div key={entry._id} className="p-3 sm:p-4 flex items-start justify-between gap-3 hover:bg-[var(--surface-elevated)] transition-colors">
                        <div className="flex items-start gap-3 min-w-0">
                          <Link href={`/movie/${entry.movieId}`} className="w-12 aspect-[2/3] rounded overflow-hidden bg-[var(--background)] shrink-0 block">
                            {posterUrl ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={posterUrl} alt="" className="w-full h-full object-cover" />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-[9px] text-[var(--text-secondary)] bg-[var(--surface-elevated)] p-1 text-center font-medium">
                                {title}
                              </div>
                            )}
                          </Link>
                          <div className="min-w-0">
                            <Link href={`/movie/${entry.movieId}`} className="text-xs sm:text-sm font-semibold text-[var(--text-primary)] hover:text-[var(--accent)] transition-colors truncate block">
                              {title}
                            </Link>
                            <div className="flex items-center gap-2 mt-1 text-[11px] text-[var(--text-secondary)]">
                              <span>{new Date(entry.watchedAt).toLocaleDateString()}</span>
                              {entry.userRating && (
                                <span className="text-amber-400 font-bold">★ {entry.userRating}</span>
                              )}
                            </div>
                            {entry.reviewContent && (
                              <p className="mt-1 text-xs text-[var(--text-secondary)] italic line-clamp-2">
                                &ldquo;{entry.reviewContent}&rdquo;
                              </p>
                            )}
                          </div>
                        </div>
                        <button
                          onClick={() =>
                            setEditingItem({
                              id: entry.movieId,
                              title: title,
                              type: 'movie',
                              posterUrl: posterUrl,
                            })
                          }
                          className="p-1.5 text-[var(--text-secondary)] hover:text-[var(--accent)]"
                          title="Edit entry"
                        >
                          <Star size={14} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-12 bg-[var(--surface)] border border-[var(--border-subtle)] rounded-2xl p-6">
                  <p className="text-xs text-[var(--text-secondary)]">No watched diary entries recorded yet.</p>
                </div>
              )
            )}
          </div>
        )}

        {/* ========================================================= */}
        {/* 6. GAMES TAB                                              */}
        {/* ========================================================= */}
        {activeTab === 'games' && (
          <div>
            {(() => {
              const list = gamesSubTab === 'backlog' ? gamesBacklog : gamesSubTab === 'played' ? gamesPlayed : gamesLiked;
              return list.length > 0 ? (
                <div className="grid grid-cols-2 min-[440px]:grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7 gap-2.5 sm:gap-3.5 md:gap-4">
                  {list.map((game) => (
                    <div key={`gm-${game.id}`} className="group relative flex flex-col">
                      <div className="relative aspect-[3/4] w-full rounded-lg overflow-hidden bg-[var(--surface)] border border-[var(--border-subtle)] group-hover:border-[var(--accent)]/60 transition-all shadow-md">
                        <Link href={`/game/${game.id}`} className="w-full h-full block">
                          {game.coverUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={game.coverUrl}
                              alt={game.title}
                              className="w-full h-full object-cover group-hover:scale-103 transition-transform duration-300"
                              onError={(e) => {
                                e.currentTarget.style.display = 'none';
                                const fallback = e.currentTarget.parentElement?.querySelector('.game-fallback');
                                if (fallback) (fallback as HTMLElement).style.display = 'flex';
                              }}
                            />
                          ) : null}
                          <div
                            className={`game-fallback w-full h-full flex flex-col items-center justify-center p-2 text-center text-[var(--text-secondary)] ${
                              game.coverUrl ? 'hidden' : 'flex'
                            }`}
                          >
                            <Gamepad2 size={20} className="mb-1 text-[var(--accent)]" />
                            <span className="text-[10px] font-bold line-clamp-2">{game.title}</span>
                          </div>
                        </Link>
                        {game.userRating && (
                          <div className="absolute top-1.5 left-1.5 bg-black/80 backdrop-blur-sm text-amber-400 px-1.5 py-0.5 rounded text-[10px] font-bold flex items-center gap-0.5">
                            ★ {game.userRating}
                          </div>
                        )}
                        <button
                          onClick={() =>
                            setEditingItem({
                              id: game.id,
                              title: game.title,
                              type: 'game',
                              posterUrl: game.coverUrl,
                            })
                          }
                          className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/70 hover:bg-[var(--accent)] text-white hover:text-black flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                          title="Log Game"
                        >
                          <Star size={11} fill="currentColor" />
                        </button>
                      </div>
                      <Link
                        href={`/game/${game.id}`}
                        className="text-[11px] sm:text-xs font-semibold text-[var(--text-primary)] hover:text-[var(--accent)] transition-colors truncate block mt-1.5"
                      >
                        {game.title}
                      </Link>
                      {game.subtitle && (
                        <span className="text-[10px] text-[var(--text-secondary)] truncate block">
                          {game.subtitle}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12 bg-[var(--surface)] border border-[var(--border-subtle)] rounded-2xl p-6">
                  <p className="text-xs text-[var(--text-secondary)]">No video games in this list yet.</p>
                </div>
              );
            })()}
          </div>
        )}

        {/* ========================================================= */}
        {/* 7. MUSIC TAB (Spotify inspired)                           */}
        {/* ========================================================= */}
        {activeTab === 'music' && (
          <div>
            {musicSubTab !== 'songs' ? (
              (() => {
                const albums = musicSubTab === 'albums' ? musicLikedAlbums : musicListenedAlbums;
                return albums.length > 0 ? (
                  <div className="grid grid-cols-2 min-[440px]:grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7 gap-2.5 sm:gap-3.5 md:gap-4">
                    {albums.map((album) => (
                      <div key={`alb-${album.id}`} className="group relative flex flex-col">
                        <div className="relative aspect-square w-full rounded-lg overflow-hidden bg-[var(--surface)] border border-[var(--border-subtle)] group-hover:border-[var(--accent)]/60 transition-all shadow-md">
                          <Link href={`/music/album/${album.id}`} className="w-full h-full block">
                            {album.artworkUrl ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={album.artworkUrl} alt={album.title} className="w-full h-full object-cover group-hover:scale-103 transition-transform duration-300" />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-[var(--text-secondary)]">
                                <Music size={22} className="text-[var(--accent)]" />
                              </div>
                            )}
                          </Link>
                        </div>
                        <Link
                          href={`/music/album/${album.id}`}
                          className="text-[11px] sm:text-xs font-semibold text-[var(--text-primary)] hover:text-[var(--accent)] transition-colors truncate block mt-1.5"
                        >
                          {album.title}
                        </Link>
                        <span className="text-[10px] text-[var(--text-secondary)] truncate block">
                          {album.artistName || 'Artist'}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12 bg-[var(--surface)] border border-[var(--border-subtle)] rounded-2xl p-6">
                    <p className="text-xs text-[var(--text-secondary)]">No music albums in this view.</p>
                  </div>
                );
              })()
            ) : (
              /* SPOTIFY STYLE TRACK ROW LIST */
              musicLikedTracks.length > 0 ? (
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] overflow-hidden divide-y divide-[var(--border-subtle)]">
                  {musicLikedTracks.map((track, idx) => (
                    <div
                      key={track.trackId}
                      className="flex items-center justify-between p-3 hover:bg-[var(--surface-elevated)] transition-colors group"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="text-xs text-[var(--text-secondary)] font-mono w-5 text-center shrink-0">
                          {idx + 1}
                        </span>

                        <button
                          onClick={() => handlePlayAudio(track)}
                          className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                            playingTrackId === track.trackId
                              ? 'bg-[var(--accent)] text-[var(--accent-foreground)]'
                              : 'bg-[var(--background)] border border-[var(--border-subtle)] text-[var(--accent)] hover:border-[var(--accent)]'
                          }`}
                        >
                          {playingTrackId === track.trackId ? (
                            <Pause size={13} fill="currentColor" />
                          ) : (
                            <Play size={13} fill="currentColor" className="ml-0.5" />
                          )}
                        </button>

                        <div className="min-w-0">
                          <h4 className="text-xs sm:text-sm font-semibold text-[var(--text-primary)] truncate">
                            {track.trackName}
                          </h4>
                          <p className="text-[11px] text-[var(--text-secondary)] truncate">
                            {track.artistName} · {track.collectionName}
                          </p>
                        </div>
                      </div>

                      <button
                        onClick={() => {
                          const list = JSON.parse(localStorage.getItem('liked_tracks') || '[]');
                          const updated = list.filter((id: any) => id !== track.trackId);
                          localStorage.setItem('liked_tracks', JSON.stringify(updated));
                          setMusicLikedTracks((prev) => prev.filter((t) => t.trackId !== track.trackId));
                          toast.success('Track removed');
                        }}
                        className="p-2 text-[var(--text-secondary)] hover:text-red-400 transition-colors cursor-pointer"
                        title="Remove track"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12 bg-[var(--surface)] border border-[var(--border-subtle)] rounded-2xl p-6">
                  <p className="text-xs text-[var(--text-secondary)]">No liked songs saved yet.</p>
                </div>
              )
            )}
          </div>
        )}

        {/* ========================================================= */}
        {/* 8. BOOKS TAB                                              */}
        {/* ========================================================= */}
        {activeTab === 'books' && (
          <div>
            {(() => {
              const books = booksSubTab === 'tbr' ? booksTBR : booksRead;
              return books.length > 0 ? (
                <div className="grid grid-cols-2 min-[440px]:grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7 gap-2.5 sm:gap-3.5 md:gap-4">
                  {books.map((book) => (
                    <div key={`bk-${book.id}`} className="group relative flex flex-col">
                      <div className="relative aspect-[2/3] w-full rounded-lg overflow-hidden bg-[var(--surface)] border border-[var(--border-subtle)] group-hover:border-[var(--accent)]/60 transition-all shadow-md">
                        <Link href={`/book/${book.id}`} className="w-full h-full block">
                          {book.coverUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={book.coverUrl}
                              alt={book.title}
                              className="w-full h-full object-cover group-hover:scale-103 transition-transform duration-300"
                              onError={(e) => {
                                e.currentTarget.style.display = 'none';
                                const fallback = e.currentTarget.parentElement?.querySelector('.book-fallback');
                                if (fallback) (fallback as HTMLElement).style.display = 'flex';
                              }}
                            />
                          ) : null}
                          <div
                            className={`book-fallback w-full h-full flex flex-col items-center justify-center p-2 text-center text-[var(--text-secondary)] ${
                              book.coverUrl ? 'hidden' : 'flex'
                            }`}
                          >
                            <BookOpen size={20} className="mb-1 text-[var(--accent)]" />
                            <span className="text-[10px] font-bold line-clamp-2">{book.title}</span>
                          </div>
                        </Link>
                      </div>
                      <Link
                        href={`/book/${book.id}`}
                        className="text-[11px] sm:text-xs font-semibold text-[var(--text-primary)] hover:text-[var(--accent)] transition-colors truncate block mt-1.5"
                      >
                        {book.title}
                      </Link>
                      <span className="text-[10px] text-[var(--text-secondary)] truncate block">
                        {book.author}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12 bg-[var(--surface)] border border-[var(--border-subtle)] rounded-2xl p-6">
                  <p className="text-xs text-[var(--text-secondary)]">No books in this shelf yet.</p>
                </div>
              );
            })()}
          </div>
        )}

        {/* ========================================================= */}
        {/* 9. STARRED CREATORS (Spotlight circles)                   */}
        {/* ========================================================= */}
        {activeTab === 'creators' && (
          <div className="space-y-6">
            {starredCreators.length > 0 ? (
              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-4">
                {starredCreators.map((creator) => {
                  const href = getCreatorHref(creator);
                  return (
                    <div
                      key={`creator-${creator.id}-${creator.name}`}
                      className="group flex flex-col items-center text-center p-3 rounded-2xl bg-[var(--surface)] border border-[var(--border-subtle)] hover:border-[var(--accent)]/40 transition-colors"
                    >
                      <Link href={href} className="w-20 h-20 sm:w-24 sm:h-24 rounded-full overflow-hidden bg-[var(--background)] border border-white/10 group-hover:border-[var(--accent)] transition-colors mb-2.5 block">
                        {creator.avatar ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={creator.avatar} alt={creator.name} className="w-full h-full object-cover object-top" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-xl font-bold text-[var(--text-secondary)]">
                            {creator.name[0]}
                          </div>
                        )}
                      </Link>

                      <Link href={href} className="text-xs font-bold text-[var(--text-primary)] hover:text-[var(--accent)] truncate w-full">
                        {creator.name}
                      </Link>
                      <span className="text-[10px] text-[var(--text-secondary)] truncate w-full">
                        {creator.role}
                      </span>

                      <button
                        onClick={() => handleToggleCreatorStar(creator)}
                        className="mt-2 text-[10px] text-amber-400 hover:text-red-400 font-semibold cursor-pointer"
                      >
                        ★ Starred
                      </button>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="py-16 bg-[var(--surface)] border border-[var(--border-subtle)] rounded-2xl p-6 text-center space-y-3 max-w-lg mx-auto">
                <div className="w-12 h-12 rounded-full bg-[var(--surface-elevated)] border border-[var(--border-subtle)] flex items-center justify-center mx-auto text-[var(--accent)]">
                  <Users size={22} />
                </div>
                <h3 className="text-sm font-medium text-[var(--text-primary)]">No starred creators yet</h3>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  Star your favorite filmmakers, authors, musicians, and game directors to track their filmography and releases in one place.
                </p>
                <div className="pt-2">
                  <Link
                    href="/search"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--surface-elevated)] hover:bg-[var(--background)] border border-[var(--border)] text-xs font-medium text-[var(--text-primary)] hover:text-[var(--accent)] transition-colors"
                  >
                    <Search size={13} /> Discover creators
                  </Link>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ========================================================= */}
        {/* 10. CURATED SHELVES                                       */}
        {/* ========================================================= */}
        {activeTab === 'shelves' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[var(--text-secondary)]">Custom media collections</span>
              <button
                onClick={() => setShowCreateCol(!showCreateCol)}
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[var(--accent)] hover:bg-[var(--primary-hover)] text-[var(--accent-foreground)] font-medium text-xs transition-colors cursor-pointer"
              >
                <FolderPlus size={13} /> New shelf
              </button>
            </div>

            {showCreateCol && (
              <form onSubmit={handleCreateShelf} className="p-4 rounded-xl bg-[var(--surface)] border border-[var(--border-subtle)] space-y-3 max-w-md">
                <input
                  type="text"
                  required
                  placeholder="Shelf Title (e.g. Noir Classics)"
                  value={colName}
                  onChange={(e) => setColName(e.target.value)}
                  className="w-full bg-[var(--background)] border border-[var(--border-subtle)] rounded-xl px-3 py-2 text-xs text-[var(--text-primary)] outline-none"
                />
                <input
                  type="text"
                  placeholder="Optional description"
                  value={colDesc}
                  onChange={(e) => setColDesc(e.target.value)}
                  className="w-full bg-[var(--background)] border border-[var(--border-subtle)] rounded-xl px-3 py-2 text-xs text-[var(--text-primary)] outline-none"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowCreateCol(false)}
                    className="px-3 py-1.5 rounded-lg text-xs text-[var(--text-secondary)]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1.5 rounded-lg bg-[var(--accent)] text-black font-bold text-xs"
                  >
                    Create
                  </button>
                </div>
              </form>
            )}

            {collections.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                {collections.map((col) => (
                  <div
                    key={col._id}
                    onClick={() => setSelectedCol(col)}
                    className={`p-4 rounded-2xl border transition-all cursor-pointer ${
                      selectedCol?._id === col._id
                        ? 'border-[var(--accent)] bg-[var(--surface-elevated)]'
                        : 'border-[var(--border-subtle)] bg-[var(--surface)] hover:border-[var(--border)]'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <Layers size={18} className="text-[var(--accent)]" />
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteShelf(col._id);
                        }}
                        className="text-[var(--text-secondary)] hover:text-red-400 p-1"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                    <h4 className="text-xs sm:text-sm font-bold text-[var(--text-primary)] mt-2 truncate">{col.name}</h4>
                    <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">{col.items.length} titles</p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 bg-[var(--surface)] border border-[var(--border-subtle)] rounded-2xl p-6">
                <p className="text-xs text-[var(--text-secondary)]">No custom shelves created yet.</p>
              </div>
            )}

            {selectedCol && (
              <div className="pt-4 border-t border-[var(--border-subtle)] space-y-3">
                <h3 className="text-sm font-bold text-[var(--text-primary)]">{selectedCol.name}</h3>
                {selectedCol.items.length > 0 ? (
                  <div className="grid grid-cols-2 min-[440px]:grid-cols-3 sm:grid-cols-5 md:grid-cols-6 gap-3">
                    {selectedCol.items.map((item) => (
                      <div key={item.id} className="relative aspect-[2/3] rounded-lg overflow-hidden bg-[var(--background)] border border-[var(--border-subtle)] group">
                        {item.posterUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={item.posterUrl} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-[10px] text-center p-2 text-[var(--text-secondary)]">
                            {item.title}
                          </div>
                        )}
                        <button
                          onClick={() => handleRemoveFromShelf(selectedCol._id, item.id)}
                          className="absolute top-1 right-1 p-1 bg-red-600/80 hover:bg-red-600 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <Trash2 size={11} />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[var(--text-secondary)]">This shelf is empty.</p>
                )}
              </div>
            )}
          </div>
        )}

      </div>

      {/* Quick-Log Modal */}
      {editingItem && (
        <QuickLogModal
          isOpen={!!editingItem}
          onClose={() => setEditingItem(null)}
          item={editingItem}
        />
      )}
    </div>
  );
}
