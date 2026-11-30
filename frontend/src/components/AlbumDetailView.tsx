'use client';

import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Play, Pause, Music, ArrowLeft, Heart, Plus, Check, ShoppingBag } from 'lucide-react';
import toast from 'react-hot-toast';
import { API_URL } from '../lib/config';
import { FranchiseEcosystem } from './FranchiseEcosystem';
import { trackingService } from '../lib/services/trackingService';

interface Track {
  trackId: number;
  trackName: string;
  artistName: string;
  previewUrl: string;
  collectionViewUrl: string;
  trackTimeMillis?: number;
}

interface AlbumDetail {
  collectionId: number;
  collectionName: string;
  artistId?: number;
  artistName: string;
  artworkUrl: string;
  collectionViewUrl: string;
  primaryGenreName: string;
  releaseDate: string;
}

export default function AlbumDetailView({ albumId, isEmbed = false }: { albumId: string; isEmbed?: boolean }) {
  const router = useRouter();
  const [album, setAlbum] = useState<AlbumDetail | null>(null);
  const [tracks, setTracks] = useState<Track[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [playingTrackId, setPlayingTrackId] = useState<number | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(30);

  // Album actions state (persisted in localStorage)
  const [isLiked, setIsLiked] = useState(false);
  const [isInWatchlist, setIsInWatchlist] = useState(false);
  const [isWatched, setIsWatched] = useState(false);

  const [showLogModal, setShowLogModal] = useState(false);
  const [logRating, setLogRating] = useState(0);
  const [logRatingHover, setLogRatingHover] = useState(0);
  const [logThoughts, setLogThoughts] = useState('');
  const [diaryEntry, setDiaryEntry] = useState<any | null>(null);
  const [watchedLoading, setWatchedLoading] = useState(false);
  const [likedTracks, setLikedTracks] = useState<number[]>([]);

  useEffect(() => {
    if (showLogModal) {
      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';

      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape') setShowLogModal(false);
      };
      window.addEventListener('keydown', handleKeyDown);

      return () => {
        document.body.style.overflow = originalOverflow;
        window.removeEventListener('keydown', handleKeyDown);
      };
    }
  }, [showLogModal]);

  const audioRef = useRef<HTMLAudioElement | null>(null);

  const checkWatchedStatus = async () => {
    try {
      const localWatched = JSON.parse(localStorage.getItem('watched_albums') || '[]').map(String);
      const localRatings = JSON.parse(localStorage.getItem('rated_music') || '{}');
      const localReviews = JSON.parse(localStorage.getItem('cultpop_reviews') || '{}');
      const localRev = localReviews[`music_${albumId}`];

      if (localWatched.includes(String(albumId))) {
        setIsWatched(true);
        if (localRatings[String(albumId)]) setLogRating(localRatings[String(albumId)]);
        if (localRev?.review) setLogThoughts(localRev.review);
      }

      const unifiedRes = await fetch('/api/entertainment-logs?mediaType=music').catch(() => null);
      if (unifiedRes?.ok) {
        const data = await unifiedRes.json();
        const match = (data.logs || []).find((l: any) => String(l.mediaId) === String(albumId));
        if (match) {
          setIsWatched(true);
          setDiaryEntry({ watchedAt: match.loggedAt, userRating: match.rating, reviewContent: match.review });
          if (typeof match.rating === 'number') setLogRating(match.rating);
          if (match.review) setLogThoughts(match.review);
          return;
        }
      }
    } catch (err) {
      console.error('Failed to check album watched status:', err);
    }
  };

  useEffect(() => {
    // Load local actions state
    const liked = JSON.parse(localStorage.getItem('liked_albums') || '[]');
    const watchlist = JSON.parse(localStorage.getItem('watchlist_albums') || '[]');
    const watched = JSON.parse(localStorage.getItem('watched_albums') || '[]');

    setIsLiked(liked.includes(albumId));
    setIsInWatchlist(watchlist.includes(albumId));
    setIsWatched(watched.includes(albumId));

    const storedLikedTracks = JSON.parse(localStorage.getItem('liked_tracks') || '[]');
    setLikedTracks(storedLikedTracks);

    checkWatchedStatus();
  }, [albumId]);

  useEffect(() => {
    async function fetchAlbumDetails() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`https://itunes.apple.com/lookup?id=${albumId}&entity=song`);
        if (res.ok) {
          const json = await res.json();
          if (json.results && json.results.length > 0) {
            const albumInfo = json.results.find((r: any) => r.wrapperType === 'collection');
            const songTracks = json.results.filter((r: any) => r.wrapperType === 'track');
            
            if (albumInfo) {
              const highResArtwork = albumInfo.artworkUrl100
                ? albumInfo.artworkUrl100.replace('100x100bb.jpg', '600x600bb.jpg')
                : '';
              setAlbum({
                collectionId: albumInfo.collectionId,
                collectionName: albumInfo.collectionName,
                artistId: albumInfo.artistId,
                artistName: albumInfo.artistName,
                artworkUrl: highResArtwork,
                collectionViewUrl: albumInfo.collectionViewUrl,
                primaryGenreName: albumInfo.primaryGenreName,
                releaseDate: albumInfo.releaseDate
              });
              setTracks(songTracks);
            } else {
              setError('Album not found.');
            }
          } else {
            setError('Album not found.');
          }
        } else {
          setError('Failed to fetch album details.');
        }
      } catch (err) {
        setError('Failed to load album.');
      } finally {
        setLoading(false);
      }
    }
    if (albumId) {
      fetchAlbumDetails();
    }

    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
      }
    };
  }, [albumId]);

  const handlePlayPause = (track: Track) => {
    if (playingTrackId === track.trackId) {
      if (audioRef.current) {
        audioRef.current.pause();
        setPlayingTrackId(null);
      }
    } else {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.ontimeupdate = null;
        audioRef.current.onloadedmetadata = null;
        audioRef.current.onended = null;
      }
      const newAudio = new Audio(track.previewUrl);
      newAudio.volume = 0.5;
      newAudio.play();
      audioRef.current = newAudio;
      setPlayingTrackId(track.trackId);
      setCurrentTime(0);

      newAudio.onloadedmetadata = () => {
        setDuration(newAudio.duration || 30);
      };

      newAudio.ontimeupdate = () => {
        setCurrentTime(newAudio.currentTime);
      };

      newAudio.onended = () => {
        setPlayingTrackId(null);
        setCurrentTime(0);
      };
    }
  };

  const formatTime = (time: number) => {
    if (!time || isNaN(time)) return '0:00';
    const m = Math.floor(time / 60);
    const s = Math.floor(time % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const formatDuration = (millis?: number) => {
    if (!millis || isNaN(millis)) return '0:00';
    const seconds = Math.floor(millis / 1000);
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const persistMusicPreference = () => {
    const genre = album?.primaryGenreName || 'soundtrack';
    try {
      const stored = JSON.parse(localStorage.getItem('music_preferences') || '[]');
      const next = Array.from(new Set([...(Array.isArray(stored) ? stored : []), genre]));
      localStorage.setItem('music_preferences', JSON.stringify(next));
    } catch {
      localStorage.setItem('music_preferences', JSON.stringify([genre]));
    }
  };

  const toggleLike = () => {
    persistMusicPreference();
    const list = JSON.parse(localStorage.getItem('liked_albums') || '[]');
    let updated;
    if (isLiked) {
      updated = list.filter((id: string) => id !== albumId);
      toast.success('Removed album from likes');
    } else {
      updated = [...list, albumId];
      toast.success('Added album to likes');
    }
    localStorage.setItem('liked_albums', JSON.stringify(updated));
    setIsLiked(!isLiked);
  };

  const toggleWatchlist = () => {
    persistMusicPreference();
    const list = JSON.parse(localStorage.getItem('watchlist_albums') || '[]');
    let updated;
    if (isInWatchlist) {
      updated = list.filter((id: string) => id !== albumId);
      toast.success('Removed from music watchlist');
    } else {
      updated = [...list, albumId];
      toast.success('Added to music watchlist');
    }
    localStorage.setItem('watchlist_albums', JSON.stringify(updated));
    setIsInWatchlist(!isInWatchlist);
  };

  const handleSaveLog = async () => {
    if (!album) return;
    const token = localStorage.getItem('cultpop_token');
    const userStr = localStorage.getItem('cultpop_user');
    if (!token && !userStr) {
      window.dispatchEvent(new CustomEvent('open-login-modal'));
      return;
    }
    setWatchedLoading(true);
    try {
      await trackingService.logMedia(
        {
          id: String(album.collectionId || albumId),
          type: 'music',
          title: album.collectionName,
          subtitle: album.artistName,
          posterUrl: album.artworkUrl,
          releaseYear: album.releaseDate ? String(album.releaseDate).slice(0, 4) : '',
          genres: album.primaryGenreName ? [album.primaryGenreName] : [],
        },
        logRating > 0 ? logRating : undefined,
        logThoughts.trim() || undefined
      );

      // Clean up any legacy movie-diary entry if this album was previously logged to /api/diary
      if (token && token !== 'nextauth_session') {
        fetch(`${API_URL}/api/diary/${albumId}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` },
        }).catch(() => {});
      }

      setIsWatched(true);
      setDiaryEntry({
        watchedAt: new Date().toISOString(),
        userRating: logRating > 0 ? logRating : undefined,
        reviewContent: logThoughts.trim() || undefined,
      });
      setShowLogModal(false);
      persistMusicPreference();
      toast.success('Album logged to Music!');
    } catch (err) {
      console.error('Failed to save album log:', err);
      toast.error('Failed to log album');
    } finally {
      setWatchedLoading(false);
    }
  };

  const handleRemoveLog = async () => {
    if (!confirm('Are you sure you want to remove this album log entry?')) return;
    setWatchedLoading(true);
    try {
      await trackingService.unlogMedia(String(albumId), 'music');
      const token = localStorage.getItem('cultpop_token');
      if (token && token !== 'nextauth_session') {
        fetch(`${API_URL}/api/diary/${albumId}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` },
        }).catch(() => {});
      }
      setIsWatched(false);
      setDiaryEntry(null);
      setLogRating(0);
      setLogThoughts('');
      toast.success('Removed album log');
    } catch (err) {
      console.error('Failed to delete album log:', err);
      toast.error('Failed to remove log');
    } finally {
      setWatchedLoading(false);
    }
  };

  const toggleWatched = () => {
    const token = localStorage.getItem('cultpop_token');
    if (!token) {
      window.dispatchEvent(new CustomEvent('open-login-modal'));
      return;
    }
    if (isWatched) {
      handleRemoveLog();
    } else {
      setShowLogModal(true);
    }
  };

  const handleToggleTrackLike = (trackId: number) => {
    const stored = JSON.parse(localStorage.getItem('liked_tracks') || '[]');
    let updated;
    if (stored.includes(trackId)) {
      updated = stored.filter((id: number) => id !== trackId);
      toast.success('Track removed from liked list', { style: { background: '#18181b', color: '#fff' } });
    } else {
      updated = [...stored, trackId];
      toast.success('Track added to liked list', { style: { background: '#18181b', color: '#fff' } });
    }
    localStorage.setItem('liked_tracks', JSON.stringify(updated));
    setLikedTracks(updated);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[var(--background)] text-[var(--text-primary)] flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 rounded-full border-2 border-t-[var(--accent)] border-[var(--border)] animate-spin" />
          <span className="text-xs font-medium text-[var(--text-secondary)]">Loading album details</span>
        </div>
      </div>
    );
  }

  if (error || !album) {
    return (
      <div className="min-h-screen bg-[var(--background)] text-[var(--text-primary)] flex flex-col items-center justify-center gap-4">
        <p className="text-[var(--text-secondary)] text-sm">{error || 'Album not found.'}</p>
        <button onClick={() => router.back()} className="px-4 py-2 border border-[var(--border)] hover:border-[var(--accent)] text-xs font-medium rounded-lg transition-colors cursor-pointer">
          Back
        </button>
      </div>
    );
  }

  const releaseYear = album.releaseDate ? new Date(album.releaseDate).getFullYear() : '';

  return (
    <div className={`text-[var(--text-primary)] pb-20 relative ${isEmbed ? 'bg-transparent min-h-0' : 'bg-[var(--background)] min-h-screen'}`}>
      {/* Ambient Blurred Backdrop */}
      {!isEmbed && (
        <div className="absolute top-0 left-0 w-full h-[55vh] md:h-[65vh] z-0 overflow-hidden pointer-events-none">
          <div 
            className="absolute inset-0 bg-cover bg-center opacity-20 blur-3xl scale-110" 
            style={{ backgroundImage: `url(${album.artworkUrl})` }} 
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[var(--background)] via-[var(--background)]/85 to-transparent" />
        </div>
      )}

      <div className={`relative z-10 max-w-6xl mx-auto ${isEmbed ? 'px-0 pt-2' : 'px-4 sm:px-6 lg:px-10 pt-6 sm:pt-8'}`}>
        {/* Back Button */}
        {!isEmbed && (
          <button
            onClick={() => router.back()}
            className="inline-flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] mb-6 group transition-colors cursor-pointer outline-none"
          >
            <ArrowLeft size={16} strokeWidth={1.5} className="group-hover:-translate-x-0.5 transition-transform" />
            <span>Back</span>
          </button>
        )}

        {/* Hero Header Section */}
        <div className="flex flex-col md:flex-row items-center md:items-end gap-6 md:gap-10 mt-2">
          <div className="w-44 h-44 sm:w-52 sm:h-52 md:w-60 md:h-60 rounded-[14px] overflow-hidden bg-[var(--surface)] border border-[var(--border)] shadow-[var(--shadow-card)] flex-shrink-0 relative">
            {album.artworkUrl ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img src={album.artworkUrl} alt={album.collectionName} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-[var(--text-muted)]">
                <Music size={52} strokeWidth={1.5} />
              </div>
            )}
          </div>

          <div className="flex-grow text-center md:text-left space-y-3">
            <span className="inline-block text-xs font-medium text-[var(--accent)] bg-[var(--accent-soft)] px-2.5 py-0.5 rounded-[6px]">
              Album
            </span>
            <h1 className="text-2xl sm:text-4xl lg:text-5xl font-medium leading-[1.1] text-[var(--text-primary)] font-display tracking-[-0.02em]">
              {album.collectionName}
            </h1>
            
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-2.5 text-sm text-[var(--text-secondary)]">
              {album.artistId ? (
                <Link href={`/music/artist/${album.artistId}`} className="font-medium text-[var(--text-primary)] hover:text-[var(--accent)] transition-colors">
                  {album.artistName}
                </Link>
              ) : (
                <span className="font-medium text-[var(--text-primary)]">{album.artistName}</span>
              )}
              <span>·</span>
              <span className="tabular-nums">{releaseYear}</span>
              <span>·</span>
              <span className="px-2 py-0.5 border border-[var(--border-subtle)] bg-[var(--surface)] text-xs font-medium rounded-[6px] text-[var(--text-secondary)]">
                {album.primaryGenreName}
              </span>
              <span>·</span>
              <span className="tabular-nums">{tracks.length} songs</span>
            </div>

            {/* Persistent Action Bar directly under title */}
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-2 pt-1">
              <button
                onClick={toggleWatched}
                className={`h-9 px-4 font-medium text-xs rounded-[8px] transition-colors inline-flex items-center gap-1.5 cursor-pointer ${
                  isWatched
                    ? 'bg-[var(--accent)] text-[var(--accent-foreground)]'
                    : 'bg-[var(--surface)] text-[var(--text-primary)] border border-[var(--border)] hover:border-[var(--accent)]'
                }`}
              >
                <Check size={14} strokeWidth={1.5} /> {isWatched ? 'Listened' : 'Log'}
              </button>
              <button
                onClick={() => setShowLogModal(true)}
                className="h-9 px-4 bg-[var(--surface)] text-[var(--text-primary)] border border-[var(--border)] hover:border-[var(--accent)] font-medium text-xs rounded-[8px] transition-colors inline-flex items-center gap-1.5 cursor-pointer"
              >
                ★ Rate
              </button>
              <button
                onClick={toggleWatchlist}
                className={`h-9 px-4 font-medium text-xs rounded-[8px] transition-colors inline-flex items-center gap-1.5 cursor-pointer ${
                  isInWatchlist
                    ? 'bg-[var(--accent)] text-[var(--accent-foreground)]'
                    : 'bg-[var(--surface)] text-[var(--text-primary)] border border-[var(--border)] hover:border-[var(--accent)]'
                }`}
              >
                <Plus size={14} strokeWidth={1.5} /> {isInWatchlist ? 'In watchlist' : 'Watchlist'}
              </button>
              <button
                onClick={() => setShowLogModal(true)}
                className="h-9 px-4 bg-[var(--surface)] text-[var(--text-primary)] border border-[var(--border)] hover:border-[var(--accent)] font-medium text-xs rounded-[8px] transition-colors inline-flex items-center gap-1.5 cursor-pointer"
              >
                Review
              </button>
            </div>

            {isWatched && (
              <div className="mt-4 p-4 bg-[var(--surface)] border border-[var(--border-subtle)] rounded-[12px] max-w-2xl text-left">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[var(--accent)] bg-[var(--accent-soft)] px-2 py-0.5 rounded-[6px]">
                    Your log &amp; thoughts
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setShowLogModal(true)}
                      className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      Edit
                    </button>
                    <span className="text-[var(--border)] text-xs">|</span>
                    <button
                      onClick={handleRemoveLog}
                      className="text-xs font-medium text-[var(--text-muted)] hover:text-[var(--error)] cursor-pointer"
                    >
                      Delete
                    </button>
                  </div>
                </div>
                <div className="mt-2.5 flex items-center gap-2">
                  {logRating > 0 ? (
                    <div className="flex gap-0.5 text-[var(--rating)] text-sm">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <span key={i}>{i < logRating ? '★' : '☆'}</span>
                      ))}
                    </div>
                  ) : (
                    <span className="text-[10px] text-zinc-500 font-bold uppercase">No Rating</span>
                  )}
                  <span className="text-zinc-600 text-xs">•</span>
                  <span className="text-[10px] text-zinc-500 font-medium">
                    Logged on {diaryEntry?.watchedAt ? new Date(diaryEntry.watchedAt).toLocaleDateString() : new Date().toLocaleDateString()}
                  </span>
                </div>
                {logThoughts && (
                  <p className="text-xs text-zinc-300 italic mt-3 border-l-2 border-zinc-700/60 pl-3 leading-relaxed">
                    &ldquo;{logThoughts}&rdquo;
                  </p>
                )}
              </div>
            )}

            {/* Streaming Redirect Bar */}
            <div className="pt-4 flex flex-wrap items-center justify-center md:justify-start gap-3">
              <a
                href={album.collectionViewUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 p-2 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 rounded-lg text-zinc-300 hover:text-white transition-colors cursor-pointer"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <rect width="24" height="24" rx="5" fill="#FC3C44"/>
                  <path d="M15.5 5.5V13.8c0 .9-.5 1.7-1.3 2.1-.8.4-1.8.3-2.5-.3-.7-.6-1.1-1.5-1.1-2.4 0-1.7 1.4-3.1 3.1-3.1.5 0 .9.1 1.3.3V8.3l-5.5 1.3v5.9c0 .9-.5 1.7-1.3 2.1-.8.4-1.8.3-2.5-.3-.7-.6-1.1-1.5-1.1-2.4 0-1.7 1.4-3.1 3.1-3.1.5 0 .9.1 1.3.3V6.5l8-1.5z" fill="white"/>
                </svg>
                <span className="text-xs font-semibold">Apple Music</span>
              </a>

              <a
                href={`https://open.spotify.com/search/${encodeURIComponent(album.collectionName)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 p-2 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 rounded-lg text-zinc-300 hover:text-white transition-colors cursor-pointer"
              >
                <svg className="w-4 h-4 fill-current text-[#1DB954]" viewBox="0 0 24 24">
                  <path d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z"/>
                </svg>
                <span className="text-xs font-semibold">Spotify</span>
              </a>

              <a
                href={`https://music.youtube.com/search?q=${encodeURIComponent(album.collectionName)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 p-2 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 rounded-lg text-zinc-300 hover:text-white transition-colors cursor-pointer"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <circle cx="12" cy="12" r="10" fill="#FF0000"/>
                  <circle cx="12" cy="12" r="6" stroke="white" strokeWidth="1.5"/>
                  <path d="M10.5 9V15L15 12L10.5 9Z" fill="white"/>
                </svg>
                <span className="text-xs font-semibold">YT Music</span>
              </a>
            </div>
          </div>
        </div>

        {/* Physical Releases & Music Purchase Store Section */}
        <div className="mt-8 bg-[var(--surface)] border border-[var(--border-subtle)] rounded-[12px] p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <ShoppingBag className="w-5 h-5 text-[var(--accent)]" strokeWidth={1.5} />
            <div>
              <h4 className="text-sm font-medium text-[var(--text-primary)]">Purchase &amp; physical releases</h4>
              <p className="text-xs text-[var(--text-secondary)]">Vinyl editions or full iTunes store digital copies</p>
            </div>
          </div>
          <div className="flex gap-2">
            <a
              href={`https://www.amazon.com/s?k=${encodeURIComponent(album.collectionName + ' Vinyl')}`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1.5 bg-[var(--surface-elevated)] hover:bg-[var(--background)] text-[var(--text-primary)] rounded-[8px] text-xs font-medium transition-colors border border-[var(--border)] cursor-pointer"
            >
              Buy vinyl edition
            </a>
            <a
              href={album.collectionViewUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1.5 bg-[var(--accent)] hover:bg-[var(--primary-hover)] text-[var(--accent-foreground)] rounded-[8px] text-xs font-medium transition-colors cursor-pointer"
            >
              Get on iTunes
            </a>
          </div>
        </div>

        {/* Tracks List */}
        <div className="mt-8 bg-[var(--surface)] border border-[var(--border-subtle)] rounded-[16px] p-4 sm:p-6 md:p-8">
          <h2 className="text-sm font-medium text-[var(--text-secondary)] mb-4">Tracklist</h2>

          <div className="space-y-2">
            {tracks.map((track, idx) => {
              const isPlaying = playingTrackId === track.trackId;
              return (
                <div key={track.trackId} className="rounded-[10px] bg-[var(--background)] border border-[var(--border-subtle)] px-3 py-3 transition-colors hover:border-[var(--border)]">
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-2 w-12 shrink-0">
                      <span className="text-xs font-medium tabular-nums text-[var(--text-muted)]">{idx + 1}</span>
                      {track.previewUrl && (
                        <button
                          onClick={() => handlePlayPause(track)}
                          aria-label={isPlaying ? `Pause ${track.trackName}` : `Play ${track.trackName}`}
                          className="flex h-7 w-7 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] transition-colors hover:bg-[var(--accent)] hover:text-[var(--accent-foreground)] cursor-pointer"
                        >
                          {isPlaying ? <Pause size={14} strokeWidth={1.5} /> : <Play size={14} strokeWidth={1.5} className="ml-0.5" />}
                        </button>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-[var(--text-primary)]">{track.trackName}</p>
                      <p className="truncate text-xs text-[var(--text-secondary)]">{track.artistName || album?.artistName}</p>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-xs font-medium tabular-nums text-[var(--text-muted)]">{formatDuration(track.trackTimeMillis)}</span>
                      <button
                        onClick={() => handleToggleTrackLike(track.trackId)}
                        className="p-1.5 hover:bg-[var(--surface-elevated)] rounded-full text-[var(--text-muted)] hover:text-[var(--accent)] transition-colors cursor-pointer"
                        title={likedTracks.includes(track.trackId) ? 'Unlike track' : 'Like track'}
                      >
                        <Heart
                          size={14}
                          strokeWidth={1.5}
                          className={likedTracks.includes(track.trackId) ? 'fill-[var(--accent)] text-[var(--accent)]' : 'text-[var(--text-muted)]'}
                        />
                      </button>
                    </div>
                  </div>

                  <div className="mt-2 ml-14 h-[1px] overflow-hidden bg-[var(--border-subtle)]">
                    <div
                      className="h-full bg-[var(--accent)] transition-all duration-200"
                      style={{ width: isPlaying ? `${Math.max(0.5, (currentTime / duration) * 100)}%` : '0%' }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Cross-Media Franchise Ecosystem */}
        <FranchiseEcosystem title={album.collectionName} currentType="album" currentId={album.collectionId} />
      {showLogModal && typeof document !== 'undefined' && createPortal(
        <div className="fixed inset-0 z-[100] overflow-y-auto" role="dialog" aria-modal="true" aria-label="Log and review album">
          <div className="fixed inset-0 bg-black/75 backdrop-blur-sm transition-opacity" onClick={() => setShowLogModal(false)} />
          <div className="flex min-h-full items-end sm:items-center justify-center p-0 sm:p-4 text-center">
            <div className="relative w-full max-w-md bg-[var(--surface)] border border-[var(--border)] rounded-t-[20px] sm:rounded-[16px] p-5 sm:p-6 shadow-2xl space-y-5 text-left" onClick={(e) => e.stopPropagation()}>
              <div className="w-10 h-1 rounded-full bg-[var(--border)] mx-auto sm:hidden" />
              <button
                onClick={() => setShowLogModal(false)}
                aria-label="Close modal"
                className="absolute top-4 right-4 text-[var(--text-muted)] hover:text-[var(--text-primary)] text-base cursor-pointer"
              >
                ✕
              </button>
              <div className="text-center">
                <h3 className="text-lg font-medium font-display text-[var(--text-primary)]">Log &amp; thoughts</h3>
                <p className="text-xs text-[var(--text-secondary)] mt-1">{album.collectionName}</p>
              </div>
              
              <div className="space-y-4">
                {/* Star Rating Select */}
                <div className="space-y-2 text-center">
                  <label className="text-xs font-medium text-[var(--text-secondary)] block">Rating</label>
                  <div className="flex justify-center gap-1.5 text-2xl">
                    {Array.from({ length: 5 }).map((_, i) => {
                      const starVal = i + 1;
                      const active = starVal <= (logRatingHover || logRating);
                      return (
                        <button
                          key={i}
                          onClick={() => setLogRating(starVal)}
                          onMouseEnter={() => setLogRatingHover(starVal)}
                          onMouseLeave={() => setLogRatingHover(0)}
                          className={`transition-colors cursor-pointer text-3xl ${active ? 'text-[var(--rating)]' : 'text-[var(--border)] hover:text-[var(--text-muted)]'}`}
                        >
                          ★
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Thoughts Area */}
                <div className="space-y-2">
                  <label className="text-xs font-medium text-[var(--text-secondary)] block">Thoughts &amp; caption</label>
                  <textarea
                    rows={4}
                    placeholder="Write your thoughts or notes..."
                    value={logThoughts}
                    onChange={(e) => setLogThoughts(e.target.value)}
                    className="w-full bg-[var(--background)] border border-[var(--border)] focus:border-[var(--accent)] rounded-[10px] p-3 text-xs text-[var(--text-primary)] outline-none resize-none leading-relaxed"
                  />
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    onClick={() => setShowLogModal(false)}
                    className="flex-1 h-10 bg-[var(--surface-elevated)] hover:bg-[var(--background)] border border-[var(--border)] text-[var(--text-primary)] font-medium text-xs rounded-[10px] transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleSaveLog}
                    disabled={watchedLoading}
                    className="flex-1 h-10 bg-[var(--accent)] hover:bg-[var(--primary-hover)] text-[var(--accent-foreground)] font-medium text-xs rounded-[10px] transition-colors cursor-pointer disabled:opacity-50"
                  >
                    Save log
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}
      </div>
    </div>
  );
}

