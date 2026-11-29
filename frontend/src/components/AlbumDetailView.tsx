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
    <div className={`text-white pb-20 relative animate-fadeIn ${isEmbed ? 'bg-transparent min-h-0' : 'bg-zinc-950 min-h-screen'}`}>
      {/* Ambient Blurred Backdrop */}
      {!isEmbed && (
        <div className="absolute top-0 left-0 w-full h-[65vh] md:h-[80vh] z-0 overflow-hidden pointer-events-none">
          <div 
            className="absolute inset-0 bg-cover bg-center opacity-25 blur-3xl scale-110" 
            style={{ backgroundImage: `url(${album.artworkUrl})` }} 
          />
          <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/80 to-transparent" />
        </div>
      )}

      <div className={`relative z-10 max-w-6xl mx-auto ${isEmbed ? 'px-0 pt-2' : 'px-6 lg:px-12 pt-8'}`}>
        {/* Back Button */}
        {!isEmbed && (
          <button
            onClick={() => router.back()}
            className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-zinc-400 hover:text-white mb-8 group transition-colors cursor-pointer outline-none"
          >
            <ArrowLeft size={16} className="group-hover:-translate-x-1 transition-transform" />
            Back
          </button>
        )}

        {/* Hero Header Section */}
        <div className="flex flex-col md:flex-row items-center md:items-end gap-8 md:gap-12 mt-4">
          <div className="w-48 h-48 md:w-64 md:h-64 rounded-xl overflow-hidden bg-zinc-900 border border-white/10 shadow-2xl flex-shrink-0 relative">
            {album.artworkUrl ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img src={album.artworkUrl} alt={album.collectionName} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-zinc-700">
                <Music size={60} />
              </div>
            )}
          </div>

          <div className="flex-grow text-center md:text-left space-y-3">
            <span className="text-[10px] font-black uppercase tracking-widest text-[#FF4B2B] bg-[#FF4B2B]/10 px-2.5 py-1 rounded">
              Album
            </span>
            <h1 className="text-3xl md:text-5xl font-black leading-tight text-white tracking-tight mt-2">
              {album.collectionName}
            </h1>
            
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-3 text-sm text-zinc-400">
              {album.artistId ? (
                <Link href={`/music/artist/${album.artistId}`} className="font-semibold text-white hover:text-[#FF4B2B] transition-colors">
                  {album.artistName}
                </Link>
              ) : (
                <span className="font-semibold text-white">{album.artistName}</span>
              )}
              <span>•</span>
              <span>{releaseYear}</span>
              <span>•</span>
              <span className="px-1.5 py-0.5 border border-zinc-800 text-[10px] font-bold rounded uppercase tracking-wider text-zinc-500">
                {album.primaryGenreName}
              </span>
              <span>•</span>
              <span>{tracks.length} Songs</span>
            </div>

            {/* Persistent Action Bar directly under title */}
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-2.5 my-3">
              <button
                onClick={toggleWatched}
                className={`px-4 py-2 font-semibold text-xs rounded-[8px] transition-colors flex items-center gap-1.5 cursor-pointer ${
                  isWatched ? 'bg-[#FF4B2B] text-[#0B0B0C]' : 'bg-[#141416] text-[#F2F2F0] border border-[#26262A] hover:border-[#FF4B2B]'
                }`}
              >
                <Check size={14} /> {isWatched ? 'Listened' : 'Log'}
              </button>
              <button
                onClick={() => setShowLogModal(true)}
                className="px-4 py-2 bg-[#141416] text-[#F2F2F0] border border-[#26262A] hover:border-[#FF4B2B] font-medium text-xs rounded-[8px] transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                ★ Rate
              </button>
              <button
                onClick={toggleWatchlist}
                className={`px-4 py-2 font-medium text-xs rounded-[8px] transition-colors flex items-center gap-1.5 cursor-pointer ${
                  isInWatchlist ? 'bg-[#FF4B2B] text-[#0B0B0C]' : 'bg-[#141416] text-[#F2F2F0] border border-[#26262A] hover:border-[#FF4B2B]'
                }`}
              >
                <Plus size={14} /> {isInWatchlist ? 'In Watchlist' : 'Watchlist'}
              </button>
              <button
                onClick={() => setShowLogModal(true)}
                className="px-4 py-2 bg-[#141416] text-[#F2F2F0] border border-[#26262A] hover:border-[#FF4B2B] font-medium text-xs rounded-[8px] transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                ✎ Review
              </button>
            </div>

            {isWatched && (
              <div className="mt-4 p-4 bg-zinc-900/60 border border-zinc-800/60 rounded-xl max-w-2xl text-left animate-fadeIn">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black uppercase tracking-widest text-[#FF4B2B] bg-[#FF4B2B]/10 px-2 py-0.5 rounded">
                    Your Log & Thoughts
                  </span>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setShowLogModal(true)}
                      className="text-[10px] font-bold text-zinc-400 hover:text-white uppercase tracking-wider cursor-pointer"
                    >
                      Edit
                    </button>
                    <span className="text-zinc-700 text-xs">|</span>
                    <button
                      onClick={handleRemoveLog}
                      className="text-[10px] font-bold text-zinc-500 hover:text-red-400 uppercase tracking-wider cursor-pointer"
                    >
                      Delete
                    </button>
                  </div>
                </div>
                <div className="mt-2.5 flex items-center gap-2">
                  {logRating > 0 ? (
                    <div className="flex gap-0.5 text-yellow-400 text-sm">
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
        <div className="mt-8 bg-zinc-900/40 border border-zinc-800/40 rounded-xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <ShoppingBag className="w-5 h-5 text-[#FF4B2B]" />
            <div>
              <h4 className="text-sm font-bold text-white">Purchase & Physical Releases</h4>
              <p className="text-xs text-zinc-400">Secure vinyl editions or full iTunes store digital copies</p>
            </div>
          </div>
          <div className="flex gap-2">
            <a
              href={`https://www.amazon.com/s?k=${encodeURIComponent(album.collectionName + ' Vinyl')}`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 hover:text-white rounded-lg text-xs font-bold transition-all border border-zinc-700 cursor-pointer"
            >
              Buy Vinyl Edition
            </a>
            <a
              href={album.collectionViewUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1.5 bg-[#FF4B2B] hover:bg-yellow-400 text-zinc-950 rounded-lg text-xs font-bold transition-all cursor-pointer"
            >
              Get on iTunes
            </a>
          </div>
        </div>

        {/* Tracks List */}
        <div className="mt-12 bg-zinc-900/20 border border-white/5 rounded-2xl p-6 md:p-8">
          <h2 className="text-xs font-black uppercase tracking-widest text-zinc-500 mb-6">Tracklist</h2>

          <div className="space-y-2">
            {tracks.map((track, idx) => {
              const isPlaying = playingTrackId === track.trackId;
              return (
                <div key={track.trackId} className="rounded-lg bg-zinc-950/60 px-3 py-3 transition-colors hover:bg-zinc-900/70">
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-2 w-12 shrink-0">
                      <span className="text-[11px] font-semibold text-zinc-600">{idx + 1}</span>
                      {track.previewUrl && (
                        <button
                          onClick={() => handlePlayPause(track)}
                          className="flex h-7 w-7 items-center justify-center rounded-full border border-zinc-700 bg-zinc-900/80 text-zinc-400 transition-colors hover:bg-[#FF4B2B] hover:text-zinc-950 cursor-pointer"
                        >
                          {isPlaying ? <Pause size={14} /> : <Play size={14} className="ml-0.5" />}
                        </button>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-white">{track.trackName}</p>
                      <p className="truncate text-xs text-zinc-400">{track.artistName || album?.artistName}</p>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-xs font-medium text-zinc-500">{formatDuration(track.trackTimeMillis)}</span>
                      <button
                        onClick={() => handleToggleTrackLike(track.trackId)}
                        className="p-1.5 hover:bg-white/10 rounded-full text-zinc-500 hover:text-pink-500 transition-colors cursor-pointer"
                        title={likedTracks.includes(track.trackId) ? 'Unlike Track' : 'Like Track'}
                      >
                        <Heart
                          size={14}
                          className={likedTracks.includes(track.trackId) ? 'fill-pink-500 text-pink-500' : 'text-zinc-500'}
                        />
                      </button>
                    </div>
                  </div>

                  <div className="mt-2 ml-14 h-[1px] overflow-hidden bg-zinc-800">
                    <div
                      className="h-full bg-[#FF4B2B] transition-all duration-200"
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
        <div className="fixed inset-0 z-[100] overflow-y-auto" role="dialog" aria-modal="true">
          <div className="fixed inset-0 bg-black/85 backdrop-blur-md transition-opacity" onClick={() => setShowLogModal(false)} />
          <div className="flex min-h-full items-center justify-center p-3 sm:p-4 text-center">
            <div className="relative w-full max-w-md bg-[#141210] border border-[#241F1A] rounded-2xl p-6 shadow-2xl space-y-6 text-left my-auto animate-fadeIn" onClick={(e) => e.stopPropagation()}>
              <button
                onClick={() => setShowLogModal(false)}
                className="absolute top-4 right-4 text-gray-400 hover:text-white text-base cursor-pointer"
              >
                ✕
              </button>
              <div className="text-center">
                <h3 className="text-lg font-black text-white">Log & Thoughts</h3>
                <p className="text-xs text-white/40 mt-1">{album.collectionName}</p>
              </div>
              
              <div className="space-y-4">
                {/* Star Rating Select */}
                <div className="space-y-2 text-center">
                  <label className="text-[10px] font-black uppercase tracking-widest text-white/40 block">Rating</label>
                  <div className="flex justify-center gap-1.5 text-2xl text-zinc-600">
                    {Array.from({ length: 5 }).map((_, i) => {
                      const starVal = i + 1;
                      const active = starVal <= (logRatingHover || logRating);
                      return (
                        <button
                          key={i}
                          onClick={() => setLogRating(starVal)}
                          onMouseEnter={() => setLogRatingHover(starVal)}
                          onMouseLeave={() => setLogRatingHover(0)}
                          className={`transition-colors cursor-pointer text-3xl ${active ? 'text-yellow-400' : 'text-zinc-700 hover:text-zinc-500'}`}
                        >
                          ★
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Thoughts Area */}
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-white/40 block">Thoughts & Caption</label>
                  <textarea
                    rows={4}
                    placeholder="Write your private thoughts or notes..."
                    value={logThoughts}
                    onChange={(e) => setLogThoughts(e.target.value)}
                    className="w-full bg-[#0B0A09] border border-[#241F1A] focus:border-[#FF4B2B] rounded p-3 text-xs text-white outline-none resize-none leading-relaxed"
                  />
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    onClick={() => setShowLogModal(false)}
                    className="flex-1 py-2.5 bg-zinc-800 hover:bg-zinc-700 text-white font-bold text-xs uppercase tracking-wider rounded transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleSaveLog}
                    disabled={watchedLoading}
                    className="flex-1 py-2.5 bg-[#FF4B2B] hover:bg-[#ff6245] text-zinc-950 font-bold text-xs uppercase tracking-wider rounded transition-colors cursor-pointer disabled:opacity-50"
                  >
                    Save Log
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

