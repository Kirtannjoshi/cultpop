'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { 
  Trash2, FolderPlus, Film, ExternalLink, Calendar, Star, Music, 
  BookOpen, Play, Pause, Heart, Bookmark, Users, Check, Eye, Plus, 
  ShoppingBag, Search, Volume2 
} from 'lucide-react';
import toast from 'react-hot-toast';
import { API_URL } from '../../lib/config';

interface Movie {
  movieId: number;
  title: string;
  poster_path?: string;
  vote_average?: number;
  release_date?: string;
}

interface DiaryEntry {
  _id: string;
  movieId: number;
  movieTitle: string;
  moviePoster?: string;
  userRating?: number;
  reviewContent?: string;
  watchedAt: string;
}

interface Collection {
  _id: string;
  name: string;
  description?: string;
  movies: {
    movieId: number;
    title: string;
    poster_path?: string;
  }[];
  createdAt: string;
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

interface Book {
  id: string;
  title: string;
  author: string;
  coverUrl: string | null;
  firstPublishYear: string;
}

export default function LibraryPage() {
  const [user, setUser] = useState<any>(null);
  const router = useRouter();
  
  // Tab State
  const [activeTab, setActiveTab] = useState<'films' | 'music' | 'books'>('films');
  const [filmsSubTab, setFilmsSubTab] = useState<'watchlist' | 'diary' | 'collections'>('watchlist');
  const [musicSubTab, setMusicSubTab] = useState<'albums' | 'listened' | 'songs'>('albums');
  const [booksSubTab, setBooksSubTab] = useState<'read' | 'tbr'>('read');
  
  // Search filter
  const [searchQuery, setSearchQuery] = useState('');

  // Data states
  const [moviesWatchlist, setMoviesWatchlist] = useState<Movie[]>([]);
  const [moviesHistory, setMoviesHistory] = useState<DiaryEntry[]>([]);
  const [moviesCollections, setMoviesCollections] = useState<Collection[]>([]);
  
  const [musicLikedAlbums, setMusicLikedAlbums] = useState<any[]>([]);
  const [musicListenedAlbums, setMusicListenedAlbums] = useState<any[]>([]);
  const [musicLikedTracks, setMusicLikedTracks] = useState<Track[]>([]);

  const [booksRead, setBooksRead] = useState<Book[]>([]);
  const [booksTBR, setBooksTBR] = useState<Book[]>([]);

  const [loading, setLoading] = useState(true);
  const [selectedCol, setSelectedCol] = useState<Collection | null>(null);

  // Creation State
  const [showCreateCol, setShowCreateCol] = useState(false);
  const [colName, setColName] = useState('');
  const [colDesc, setColDesc] = useState('');
  const [createLoading, setCreateLoading] = useState(false);

  // Audio Playback state
  const [playingTrackId, setPlayingTrackId] = useState<number | null>(null);
  const [playingTrack, setPlayingTrack] = useState<Track | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(30);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const loadData = async () => {
    setLoading(true);
    const token = localStorage.getItem('cultpop_token');
    if (!token) {
      router.push('/auth');
      return;
    }
    try {
      // 1. Fetch Watchlist
      const wlRes = await fetch(`${API_URL}/api/watchlist?listType=watchlist`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (wlRes.ok) {
        setMoviesWatchlist(await wlRes.json());
      }

      // 2. Fetch Diary/History
      const historyRes = await fetch(`${API_URL}/api/diary`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (historyRes.ok) {
        setMoviesHistory(await historyRes.json());
      }

      // 3. Fetch Collections
      const colRes = await fetch(`${API_URL}/api/collections`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (colRes.ok) {
        setMoviesCollections(await colRes.json());
      }

      // 4. Fetch Music & Books from localStorage + Lookup APIs
      await loadMediaDetails();

    } catch (e) {
      console.error('Failed to load library data:', e);
    } finally {
      setLoading(false);
    }
  };

  const loadMediaDetails = async () => {
    // A. Liked Albums
    const likedAlbumIds = JSON.parse(localStorage.getItem('liked_albums') || '[]').map(String);
    if (likedAlbumIds.length > 0) {
      try {
        const res = await fetch(`https://itunes.apple.com/lookup?id=${likedAlbumIds.slice(0, 24).join(',')}&entity=song`);
        if (res.ok) {
          const json = await res.json();
          const albums = (json.results || [])
            .filter((item: any) => item.wrapperType === 'collection')
            .map((item: any) => ({
              id: item.collectionId,
              title: item.collectionName,
              artistName: item.artistName,
              artworkUrl: item.artworkUrl100 ? item.artworkUrl100.replace('100x100bb.jpg', '600x600bb.jpg') : null,
            }));
          setMusicLikedAlbums(albums);
        }
      } catch (err) {
        console.warn('iTunes liked lookup failed', err);
      }
    } else {
      setMusicLikedAlbums([]);
    }

    // B. Listened Albums
    const listenedAlbumIds = JSON.parse(localStorage.getItem('watched_albums') || '[]').map(String);
    if (listenedAlbumIds.length > 0) {
      try {
        const res = await fetch(`https://itunes.apple.com/lookup?id=${listenedAlbumIds.slice(0, 24).join(',')}&entity=song`);
        if (res.ok) {
          const json = await res.json();
          const albums = (json.results || [])
            .filter((item: any) => item.wrapperType === 'collection')
            .map((item: any) => ({
              id: item.collectionId,
              title: item.collectionName,
              artistName: item.artistName,
              artworkUrl: item.artworkUrl100 ? item.artworkUrl100.replace('100x100bb.jpg', '600x600bb.jpg') : null,
            }));
          setMusicListenedAlbums(albums);
        }
      } catch (err) {
        console.warn('iTunes listened lookup failed', err);
      }
    } else {
      setMusicListenedAlbums([]);
    }

    // C. Liked Tracks
    const likedTrackIds = JSON.parse(localStorage.getItem('liked_tracks') || '[]').map(String);
    if (likedTrackIds.length > 0) {
      try {
        const res = await fetch(`https://itunes.apple.com/lookup?id=${likedTrackIds.slice(0, 30).join(',')}`);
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
      } catch (err) {
        console.warn('iTunes track lookup failed', err);
      }
    } else {
      setMusicLikedTracks([]);
    }

    // D. Read Books
    const readBookIds = JSON.parse(localStorage.getItem('watched_books') || '[]').map(String);
    if (readBookIds.length > 0) {
      try {
        const promises = readBookIds.slice(0, 18).map(async (id: string) => {
          const res = await fetch(`https://www.googleapis.com/books/v1/volumes/${id}`);
          if (!res.ok) return null;
          const data = await res.json();
          const info = data.volumeInfo || {};
          return {
            id: data.id,
            title: info.title || 'Unknown Title',
            author: info.authors ? info.authors[0] : 'Unknown Author',
            coverUrl: info.imageLinks?.thumbnail || info.imageLinks?.smallThumbnail || null,
            firstPublishYear: info.publishedDate ? info.publishedDate.split('-')[0] : '',
          };
        });
        const results = await Promise.all(promises);
        setBooksRead(results.filter((b): b is Book => b !== null));
      } catch (err) {
        console.warn('Google Books read lookup failed', err);
      }
    } else {
      setBooksRead([]);
    }

    // E. TBR Books
    const tbrBookIds = JSON.parse(localStorage.getItem('watchlist_books') || '[]').map(String);
    if (tbrBookIds.length > 0) {
      try {
        const promises = tbrBookIds.slice(0, 18).map(async (id: string) => {
          const res = await fetch(`https://www.googleapis.com/books/v1/volumes/${id}`);
          if (!res.ok) return null;
          const data = await res.json();
          const info = data.volumeInfo || {};
          return {
            id: data.id,
            title: info.title || 'Unknown Title',
            author: info.authors ? info.authors[0] : 'Unknown Author',
            coverUrl: info.imageLinks?.thumbnail || info.imageLinks?.smallThumbnail || null,
            firstPublishYear: info.publishedDate ? info.publishedDate.split('-')[0] : '',
          };
        });
        const results = await Promise.all(promises);
        setBooksTBR(results.filter((b): b is Book => b !== null));
      } catch (err) {
        console.warn('Google Books TBR lookup failed', err);
      }
    } else {
      setBooksTBR([]);
    }
  };

  useEffect(() => {
    const saved = localStorage.getItem('cultpop_user');
    if (saved) {
      setUser(JSON.parse(saved));
    } else {
      router.push('/auth');
    }

    const handleStorage = () => {
      const saved = localStorage.getItem('cultpop_user');
      if (!saved) {
        router.push('/auth');
      } else {
        setUser(JSON.parse(saved));
        loadMediaDetails();
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener('storage', handleStorage);
      if (audioRef.current) {
        audioRef.current.pause();
      }
    };
  }, [router]);

  useEffect(() => {
    if (user) {
      loadData();
    }
  }, [user]);

  // Audio Playback handlers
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
      newAudio.volume = 0.4;
      newAudio.play().catch(() => toast.error('Playback failed. Browser auto-play policy might block audio.'));
      audioRef.current = newAudio;
      setPlayingTrackId(track.trackId);
      setPlayingTrack(track);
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

  // Delete Action Handlers
  const handleRemoveMovie = async (movieId: number) => {
    const token = localStorage.getItem('cultpop_token');
    try {
      const res = await fetch(`${API_URL}/api/watchlist/${movieId}?listType=watchlist`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        setMoviesWatchlist(prev => prev.filter(m => m.movieId !== movieId));
        toast.success('Removed movie from watchlist');
        window.dispatchEvent(new Event('storage'));
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleRemoveMovieLog = async (diaryId: string) => {
    if (!confirm('Delete this diary log and rating?')) return;
    const token = localStorage.getItem('cultpop_token');
    try {
      const res = await fetch(`${API_URL}/api/diary/${diaryId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        setMoviesHistory(prev => prev.filter(entry => entry._id !== diaryId));
        toast.success('Deleted diary entry');
        window.dispatchEvent(new Event('storage'));
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleUnlikeAlbum = (albumId: any) => {
    const list = JSON.parse(localStorage.getItem('liked_albums') || '[]');
    const updated = list.filter((id: string) => String(id) !== String(albumId));
    localStorage.setItem('liked_albums', JSON.stringify(updated));
    setMusicLikedAlbums(prev => prev.filter(a => String(a.id) !== String(albumId)));
    toast.success('Album removed from liked list');
    window.dispatchEvent(new Event('storage'));
  };

  const handleRemoveListenedAlbum = (albumId: any) => {
    const list = JSON.parse(localStorage.getItem('watched_albums') || '[]');
    const updated = list.filter((id: string) => String(id) !== String(albumId));
    localStorage.setItem('watched_albums', JSON.stringify(updated));
    setMusicListenedAlbums(prev => prev.filter(a => String(a.id) !== String(albumId)));
    toast.success('Album removed from listened list');
    window.dispatchEvent(new Event('storage'));
  };

  const handleUnlikeTrack = (trackId: number) => {
    const list = JSON.parse(localStorage.getItem('liked_tracks') || '[]');
    const updated = list.filter((id: number) => id !== trackId);
    localStorage.setItem('liked_tracks', JSON.stringify(updated));
    setMusicLikedTracks(prev => prev.filter(t => t.trackId !== trackId));
    toast.success('Track removed from liked list');
    window.dispatchEvent(new Event('storage'));
  };

  const handleRemoveReadBook = (bookId: string) => {
    const list = JSON.parse(localStorage.getItem('watched_books') || '[]');
    const updated = list.filter((id: string) => id !== bookId);
    localStorage.setItem('watched_books', JSON.stringify(updated));
    setBooksRead(prev => prev.filter(b => b.id !== bookId));
    toast.success('Book removed from read list');
    window.dispatchEvent(new Event('storage'));
  };

  const handleRemoveTBRBook = (bookId: string) => {
    const list = JSON.parse(localStorage.getItem('watchlist_books') || '[]');
    const updated = list.filter((id: string) => id !== bookId);
    localStorage.setItem('watchlist_books', JSON.stringify(updated));
    setBooksTBR(prev => prev.filter(b => b.id !== bookId));
    toast.success('Book removed from TBR list');
    window.dispatchEvent(new Event('storage'));
  };

  const handleCreateCollection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!colName.trim()) return;
    setCreateLoading(true);
    const token = localStorage.getItem('cultpop_token');
    try {
      const res = await fetch(`${API_URL}/api/collections`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ name: colName, description: colDesc })
      });
      if (res.ok) {
        const newCol = await res.json();
        setMoviesCollections(prev => [newCol, ...prev]);
        setColName('');
        setColDesc('');
        setShowCreateCol(false);
        toast.success('Collection shelf created!');
      }
    } catch {
      toast.error('Error creating shelf');
    } finally {
      setCreateLoading(false);
    }
  };

  const handleDeleteCollection = async (id: string) => {
    if (!confirm('Delete this curated shelf?')) return;
    const token = localStorage.getItem('cultpop_token');
    try {
      const res = await fetch(`${API_URL}/api/collections/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        setMoviesCollections(prev => prev.filter(c => c._id !== id));
        if (selectedCol?._id === id) {
          setSelectedCol(null);
        }
        toast.success('Shelf deleted');
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleRemoveFromCollection = async (colId: string, movieId: number) => {
    const token = localStorage.getItem('cultpop_token');
    try {
      const res = await fetch(`${API_URL}/api/collections/${colId}/movies/${movieId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const updatedCol = await res.json();
        setMoviesCollections(prev => prev.map(c => c._id === colId ? updatedCol : c));
        if (selectedCol?._id === colId) {
          setSelectedCol(updatedCol);
        }
        toast.success('Removed movie from shelf');
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Local Filter Logic
  const getFilteredItems = (items: any[], field: string = 'title') => {
    if (!searchQuery.trim()) return items;
    const queryLower = searchQuery.toLowerCase();
    return items.filter(item => {
      const val = item[field] || '';
      return String(val).toLowerCase().includes(queryLower);
    });
  };

  const formatDuration = (millis?: number) => {
    if (!millis) return '0:00';
    const seconds = Math.floor(millis / 1000);
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  if (loading || !user) {
    return (
      <div className="min-h-screen bg-[#0b0b0b] text-white flex items-center justify-center">
        <div className="animate-pulse flex flex-col items-center gap-4">
          <div className="w-12 h-12 rounded-full border-4 border-t-[#E8FF00] border-zinc-800 animate-spin" />
          <span className="text-xs uppercase tracking-widest text-zinc-500 font-bold">Synchronizing Library Vault</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0b0b0b] text-white pb-32 animate-fadeIn relative">
      {/* Premium Ambient Background Glows */}
      <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-[#E8FF00]/5 rounded-full blur-[120px] pointer-events-none z-0" />
      
      <div className="max-w-6xl mx-auto px-6 lg:px-12 pt-16 relative z-10">
        
        {/* Header Block */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-white/5 pb-8">
          <div>
            <h1 className="text-4xl sm:text-5xl font-black tracking-tight bg-gradient-to-r from-white to-zinc-400 bg-clip-text text-transparent">
              Your Library
            </h1>
            <p className="text-sm text-zinc-500 mt-2.5 max-w-md leading-relaxed">
              Curate and manage your personal collections, diary logs, liked soundtracks, and read books.
            </p>
          </div>

          {/* Quick Filter Search Bar */}
          <div className="relative w-full md:max-w-xs">
            <input
              type="text"
              placeholder="Filter current view..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-zinc-900/40 border border-white/5 focus:border-[#E8FF00]/40 rounded-full py-2.5 pl-10 pr-4 text-xs text-white placeholder-zinc-500 outline-none transition-colors"
            />
            <Search className="absolute left-3.5 top-3 w-4 h-4 text-zinc-500" />
          </div>
        </div>

        {/* Media Hub Pills Selector */}
        <div className="flex flex-wrap gap-2 mt-8">
          {[
            { id: 'films', label: 'Films & TV', icon: Film },
            { id: 'music', label: 'Music & Audio', icon: Music },
            { id: 'books', label: 'Books & Literature', icon: BookOpen },
          ].map((hub) => {
            const Icon = hub.icon;
            const isActive = activeTab === hub.id;
            return (
              <button
                key={hub.id}
                onClick={() => {
                  setActiveTab(hub.id as any);
                  setSearchQuery('');
                  setSelectedCol(null);
                }}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-black uppercase tracking-wider transition-all duration-300 cursor-pointer ${
                  isActive
                    ? 'bg-[#E8FF00] text-black shadow-lg shadow-[#E8FF00]/10 scale-102 border-transparent'
                    : 'bg-zinc-900/40 border border-white/5 text-zinc-400 hover:text-white hover:border-white/10'
                }`}
              >
                <Icon size={14} />
                {hub.label}
              </button>
            );
          })}
        </div>

        {/* ========================================================================= */}
        {/* SUB-TABS SECTION */}
        {/* ========================================================================= */}
        <div className="mt-8 flex gap-6 border-b border-white/5 text-[10px] font-black uppercase tracking-widest">
          {activeTab === 'films' && [
            { id: 'watchlist', label: `Watchlist (${moviesWatchlist.length})` },
            { id: 'diary', label: `Diary Journal (${moviesHistory.length})` },
            { id: 'collections', label: `Shelves (${moviesCollections.length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => {
                setFilmsSubTab(tab.id as any);
                setSelectedCol(null);
              }}
              className={`pb-4 relative transition-colors cursor-pointer ${
                filmsSubTab === tab.id ? 'text-[#E8FF00]' : 'text-zinc-500 hover:text-white'
              }`}
            >
              {tab.label}
              {filmsSubTab === tab.id && (
                <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#E8FF00]" />
              )}
            </button>
          ))}

          {activeTab === 'music' && [
            { id: 'albums', label: `Liked Albums (${musicLikedAlbums.length})` },
            { id: 'listened', label: `Listened Albums (${musicListenedAlbums.length})` },
            { id: 'songs', label: `Liked Songs (${musicLikedTracks.length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => {
                setMusicSubTab(tab.id as any);
              }}
              className={`pb-4 relative transition-colors cursor-pointer ${
                musicSubTab === tab.id ? 'text-[#E8FF00]' : 'text-zinc-500 hover:text-white'
              }`}
            >
              {tab.label}
              {musicSubTab === tab.id && (
                <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#E8FF00]" />
              )}
            </button>
          ))}

          {activeTab === 'books' && [
            { id: 'read', label: `Read Books (${booksRead.length})` },
            { id: 'tbr', label: `TBR List (${booksTBR.length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => {
                setBooksSubTab(tab.id as any);
              }}
              className={`pb-4 relative transition-colors cursor-pointer ${
                booksSubTab === tab.id ? 'text-[#E8FF00]' : 'text-zinc-500 hover:text-white'
              }`}
            >
              {tab.label}
              {booksSubTab === tab.id && (
                <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#E8FF00]" />
              )}
            </button>
          ))}
        </div>

        {/* ========================================================================= */}
        {/* TAB CONTENT: FILMS & TV */}
        {/* ========================================================================= */}
        {activeTab === 'films' && (
          <div className="mt-8 space-y-8 animate-fadeIn">
            
            {/* Film Watchlist */}
            {filmsSubTab === 'watchlist' && (
              <div>
                {getFilteredItems(moviesWatchlist, 'title').length > 0 ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-6">
                    {getFilteredItems(moviesWatchlist, 'title').map((movie) => (
                      <div key={movie.movieId} className="group relative bg-zinc-900/30 border border-white/5 hover:border-white/15 rounded-xl overflow-hidden flex flex-col justify-between transition-all duration-300 shadow-md">
                        <div className="relative aspect-[2/3] w-full bg-black/40 overflow-hidden">
                          {movie.poster_path ? (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img
                              src={movie.poster_path.startsWith('http') ? movie.poster_path : `https://image.tmdb.org/t/p/w342${movie.poster_path}`}
                              alt={movie.title}
                              className="w-full h-full object-cover group-hover:scale-103 transition-transform duration-300"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-xs font-bold text-white/20 uppercase text-center p-4">
                              {movie.title}
                            </div>
                          )}
                          <div className="absolute inset-0 bg-black/80 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col items-center justify-center gap-3 p-4">
                            <Link
                              href={`/movie/${movie.movieId}`}
                              className="px-4 py-2 bg-[#E8FF00] hover:bg-[#E8FF00]/80 rounded text-black text-[10px] font-black uppercase tracking-wider transition-colors flex items-center gap-1.5"
                            >
                              Details <ExternalLink className="w-3 h-3" />
                            </Link>
                            <button
                              onClick={() => handleRemoveMovie(movie.movieId)}
                              className="px-4 py-2 bg-red-500/10 hover:bg-red-500 border border-red-500/20 text-red-500 hover:text-white rounded text-[9px] font-black uppercase tracking-widest transition-all cursor-pointer"
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-16 bg-white/5 border border-white/10 rounded-xl flex flex-col items-center justify-center">
                    <Film className="w-8 h-8 text-zinc-600 mb-2" />
                    <p className="text-xs text-zinc-500">Your film watchlist is empty.</p>
                  </div>
                )}
              </div>
            )}

            {/* Film History: Letterboxd Journal Feed */}
            {filmsSubTab === 'diary' && (
              <div>
                {getFilteredItems(moviesHistory, 'movieTitle').length > 0 ? (
                  <div className="space-y-4 max-w-3xl">
                    {getFilteredItems(moviesHistory, 'movieTitle').map((entry) => (
                      <div key={entry._id} className="bg-zinc-900/30 border border-white/5 p-4 rounded-xl flex items-start gap-4 hover:bg-zinc-900/50 transition-colors">
                        <Link href={`/movie/${entry.movieId}`} className="w-14 sm:w-16 aspect-[2/3] bg-zinc-800 border border-white/10 rounded overflow-hidden shrink-0 relative block">
                          {entry.moviePoster ? (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img 
                              src={entry.moviePoster.startsWith('http') ? entry.moviePoster : `https://image.tmdb.org/t/p/w185${entry.moviePoster}`} 
                              alt={entry.movieTitle} 
                              className="w-full h-full object-cover" 
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-[9px] text-white/30 uppercase text-center font-bold">{entry.movieTitle}</div>
                          )}
                        </Link>
                        
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-3">
                            <h4 className="text-sm font-bold text-white truncate hover:text-[#E8FF00] transition-colors">
                              <Link href={`/movie/${entry.movieId}`}>{entry.movieTitle}</Link>
                            </h4>
                            <button
                              onClick={() => handleRemoveMovieLog(entry._id)}
                              className="p-1.5 text-zinc-500 hover:text-red-400 hover:bg-red-500/10 rounded-full transition-all cursor-pointer"
                              title="Delete log"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                          
                          <div className="flex items-center gap-2 mt-1.5 text-[10px] text-zinc-500 font-bold uppercase tracking-wider">
                            <span>Logged {new Date(entry.watchedAt).toLocaleDateString()}</span>
                            {entry.userRating && entry.userRating > 0 && (
                              <>
                                <span>•</span>
                                <span className="text-yellow-400">
                                  {Array.from({ length: 5 }).map((_, i) => (
                                    <span key={i}>{i < (entry.userRating || 0) ? '★' : '☆'}</span>
                                  ))}
                                </span>
                              </>
                            )}
                          </div>
                          
                          {entry.reviewContent && (
                            <p className="mt-3 text-xs text-zinc-300 leading-relaxed italic border-l-2 border-zinc-700/60 pl-3">
                              &ldquo;{entry.reviewContent}&rdquo;
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-16 bg-white/5 border border-white/10 rounded-xl flex flex-col items-center justify-center">
                    <Calendar className="w-8 h-8 text-zinc-600 mb-2" />
                    <p className="text-xs text-zinc-500">No journal logs recorded yet. Visit film details to log thoughts.</p>
                  </div>
                )}
              </div>
            )}

            {/* Film Curated Shelves / Collections */}
            {filmsSubTab === 'collections' && (
              <div className="space-y-10">
                <div className="flex justify-between items-center bg-zinc-900/30 border border-white/5 p-4 rounded-xl">
                  <div>
                    <h3 className="text-sm font-bold text-white">Create Custom Curated Shelf</h3>
                    <p className="text-xs text-zinc-500 mt-1">Organize and group movies into collections.</p>
                  </div>
                  <button
                    onClick={() => setShowCreateCol(!showCreateCol)}
                    className="flex items-center gap-1.5 px-4 py-2 bg-[#E8FF00] hover:bg-yellow-400 text-zinc-950 font-bold text-xs uppercase tracking-wider rounded-lg transition-colors cursor-pointer"
                  >
                    <FolderPlus size={14} /> Create Shelf
                  </button>
                </div>

                {showCreateCol && (
                  <div className="bg-zinc-900/30 border border-white/10 rounded-xl p-5 max-w-xl animate-fadeIn">
                    <form onSubmit={handleCreateCollection} className="space-y-4">
                      <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-zinc-400">Shelf Name</label>
                        <input
                          type="text"
                          required
                          value={colName}
                          onChange={(e) => setColName(e.target.value)}
                          placeholder="e.g. Neo-Noir Essentials"
                          className="w-full bg-black/40 border border-white/10 focus:border-[#E8FF00] rounded p-2.5 text-xs outline-none"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-zinc-400">Description</label>
                        <textarea
                          rows={3}
                          value={colDesc}
                          onChange={(e) => setColDesc(e.target.value)}
                          placeholder="Write a short summary about the vibe of this collection..."
                          className="w-full bg-black/40 border border-white/10 focus:border-[#E8FF00] rounded p-2.5 text-xs outline-none resize-none"
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={createLoading}
                        className="px-4 py-2 bg-white hover:bg-zinc-200 text-black font-bold text-xs uppercase tracking-wider rounded transition-colors disabled:opacity-50"
                      >
                        Create
                      </button>
                    </form>
                  </div>
                )}

                {/* Expanded Shelf view */}
                {selectedCol && (
                  <div className="bg-zinc-900/60 border border-white/10 p-6 rounded-xl shadow-2xl space-y-6 relative animate-fadeIn">
                    <button
                      onClick={() => setSelectedCol(null)}
                      className="absolute top-4 right-4 text-[9px] font-black text-gray-400 hover:text-white uppercase tracking-widest border border-white/10 px-3 py-1.5 rounded transition-all cursor-pointer"
                    >
                      ✕ Close Shelf
                    </button>
                    <div>
                      <h3 className="text-xl font-black text-[#E8FF00]">{selectedCol.name}</h3>
                      {selectedCol.description && (
                        <p className="text-xs text-gray-400 mt-2 leading-relaxed italic">&ldquo;{selectedCol.description}&rdquo;</p>
                      )}
                    </div>

                    {selectedCol.movies.length > 0 ? (
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-6">
                        {selectedCol.movies.map((m) => (
                          <div key={m.movieId} className="group relative bg-black/40 border border-white/5 hover:border-white/15 transition-all p-1.5 rounded flex flex-col justify-between">
                            <div className="relative aspect-[2/3] w-full overflow-hidden bg-black/50 rounded">
                              {m.poster_path ? (
                                /* eslint-disable-next-line @next/next/no-img-element */
                                <img
                                  src={m.poster_path.startsWith('http') ? m.poster_path : `https://image.tmdb.org/t/p/w185${m.poster_path}`}
                                  alt={m.title}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center text-xs font-bold text-white/20 uppercase text-center p-2">
                                  {m.title}
                                </div>
                              )}
                              <div className="absolute inset-0 bg-black/85 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-2 p-2">
                                <Link
                                  href={`/movie/${m.movieId}`}
                                  className="px-2 py-1.5 bg-[#E8FF00] text-black text-[9px] font-black uppercase tracking-widest rounded text-center w-full"
                                >
                                  View Page
                                </Link>
                                <button
                                  onClick={() => handleRemoveFromCollection(selectedCol._id, m.movieId)}
                                  className="px-2 py-1.5 bg-red-500 text-white text-[9px] font-black uppercase tracking-widest rounded text-center w-full cursor-pointer"
                                >
                                  Remove
                                </button>
                              </div>
                            </div>
                            <h4 className="text-[10px] font-bold text-white/80 mt-2 truncate text-center">{m.title}</h4>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-white/30 italic">No movies on this shelf. Visit film details to add.</p>
                    )}
                  </div>
                )}

                {/* Grid of Shelves */}
                {getFilteredItems(moviesCollections, 'name').length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {getFilteredItems(moviesCollections, 'name').map((col) => (
                      <div
                        key={col._id}
                        className={`bg-zinc-900/30 border rounded-xl p-5 flex flex-col justify-between gap-4 hover:border-white/10 hover:scale-102 transform duration-200 transition-all shadow-md group ${
                          selectedCol?._id === col._id ? 'border-[#E8FF00]/40 ring-1 ring-[#E8FF00]/25' : 'border-white/5'
                        }`}
                      >
                        <div className="space-y-2">
                          <div className="flex justify-between items-start gap-4">
                            <button
                              onClick={() => setSelectedCol(col)}
                              className="text-base font-black text-white hover:text-[#E8FF00] transition-colors leading-tight text-left cursor-pointer flex items-center gap-2"
                            >
                              📂 {col.name}
                            </button>
                            <button
                              onClick={() => handleDeleteCollection(col._id)}
                              className="text-gray-500 hover:text-red-500 transition-colors cursor-pointer"
                              title="Delete Curated Shelf"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                          <p className="text-xs text-zinc-500 leading-normal line-clamp-2 italic">{col.description || 'No description provided.'}</p>
                        </div>

                        <div className="flex justify-between items-center text-[10px] font-bold uppercase tracking-widest text-zinc-400 border-t border-white/5 pt-3">
                          <span>{col.movies.length} Films</span>
                          <button
                            onClick={() => setSelectedCol(col)}
                            className="text-[#E8FF00] hover:underline cursor-pointer flex items-center gap-1 font-black"
                          >
                            Open Shelf →
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-16 bg-white/5 border border-white/10 rounded-xl flex flex-col items-center justify-center">
                    <FolderPlus className="w-8 h-8 text-zinc-600 mb-2" />
                    <p className="text-xs text-zinc-500">Curate curated shelves to group movie sets.</p>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB CONTENT: MUSIC & AUDIO */}
        {/* ========================================================================= */}
        {activeTab === 'music' && (
          <div className="mt-8 space-y-8 animate-fadeIn">
            
            {/* Liked Albums */}
            {musicSubTab === 'albums' && (
              <div>
                {getFilteredItems(musicLikedAlbums, 'title').length > 0 ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-6">
                    {getFilteredItems(musicLikedAlbums, 'title').map((album) => (
                      <div key={album.id} className="group relative bg-[#181818] border border-white/5 hover:border-white/15 rounded-xl overflow-hidden flex flex-col justify-between transition-all duration-300 shadow-md">
                        <div className="relative aspect-square w-full bg-black/40 overflow-hidden">
                          {album.artworkUrl ? (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img
                              src={album.artworkUrl}
                              alt={album.title}
                              className="w-full h-full object-cover group-hover:scale-103 transition-transform duration-300"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-xs font-bold text-white/20 uppercase text-center p-4">
                              {album.title}
                            </div>
                          )}
                          <div className="absolute inset-0 bg-black/80 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col items-center justify-center gap-3 p-4">
                            <Link
                              href={`/music/album/${album.id}`}
                              className="px-4 py-2 bg-[#E8FF00] hover:bg-[#E8FF00]/80 rounded text-black text-[10px] font-black uppercase tracking-wider transition-colors flex items-center gap-1.5"
                            >
                              Album Details
                            </Link>
                            <button
                              onClick={() => handleUnlikeAlbum(album.id)}
                              className="px-4 py-2 bg-red-500/10 hover:bg-red-500 border border-red-500/20 text-red-500 hover:text-white rounded text-[9px] font-black uppercase tracking-widest transition-all cursor-pointer"
                            >
                              Unlike
                            </button>
                          </div>
                        </div>
                        <div className="p-3">
                          <h4 className="font-bold text-white text-xs truncate" title={album.title}>{album.title}</h4>
                          <p className="text-[10px] text-zinc-500 truncate mt-0.5">{album.artistName}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-16 bg-white/5 border border-white/10 rounded-xl flex flex-col items-center justify-center">
                    <Music className="w-8 h-8 text-zinc-600 mb-2" />
                    <p className="text-xs text-zinc-500">No liked albums yet.</p>
                  </div>
                )}
              </div>
            )}

            {/* Listened Albums */}
            {musicSubTab === 'listened' && (
              <div>
                {getFilteredItems(musicListenedAlbums, 'title').length > 0 ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-6">
                    {getFilteredItems(musicListenedAlbums, 'title').map((album) => (
                      <div key={album.id} className="group relative bg-[#181818] border border-white/5 hover:border-white/15 rounded-xl overflow-hidden flex flex-col justify-between transition-all duration-300 shadow-md">
                        <div className="relative aspect-square w-full bg-black/40 overflow-hidden">
                          {album.artworkUrl ? (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img
                              src={album.artworkUrl}
                              alt={album.title}
                              className="w-full h-full object-cover group-hover:scale-103 transition-transform duration-300"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-xs font-bold text-white/20 uppercase text-center p-4">
                              {album.title}
                            </div>
                          )}
                          <div className="absolute inset-0 bg-black/80 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col items-center justify-center gap-3 p-4">
                            <Link
                              href={`/music/album/${album.id}`}
                              className="px-4 py-2 bg-[#E8FF00] hover:bg-[#E8FF00]/80 rounded text-black text-[10px] font-black uppercase tracking-wider transition-colors flex items-center gap-1.5"
                            >
                              Album Details
                            </Link>
                            <button
                              onClick={() => handleRemoveListenedAlbum(album.id)}
                              className="px-4 py-2 bg-red-500/10 hover:bg-red-500 border border-red-500/20 text-red-500 hover:text-white rounded text-[9px] font-black uppercase tracking-widest transition-all cursor-pointer"
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                        <div className="p-3">
                          <h4 className="font-bold text-white text-xs truncate" title={album.title}>{album.title}</h4>
                          <p className="text-[10px] text-zinc-500 truncate mt-0.5">{album.artistName}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-16 bg-white/5 border border-white/10 rounded-xl flex flex-col items-center justify-center">
                    <Check className="w-8 h-8 text-zinc-600 mb-2" />
                    <p className="text-xs text-zinc-500">No listened albums logged yet.</p>
                  </div>
                )}
              </div>
            )}

            {/* Liked Songs / Tracks list */}
            {musicSubTab === 'songs' && (
              <div>
                {getFilteredItems(musicLikedTracks, 'trackName').length > 0 ? (
                  <div className="bg-[#181818]/30 border border-white/5 rounded-2xl p-4 sm:p-6 max-w-4xl">
                    <div className="space-y-2.5">
                      {getFilteredItems(musicLikedTracks, 'trackName').map((track) => {
                        const isPlaying = playingTrackId === track.trackId;
                        return (
                          <div key={track.trackId} className="rounded-xl bg-zinc-950/60 px-4 py-3 transition-colors hover:bg-zinc-900/60 flex items-center justify-between gap-4">
                            <div className="flex items-center gap-3.5 min-w-0">
                              <div className="w-10 h-10 rounded overflow-hidden shrink-0 border border-white/5 bg-zinc-900 relative">
                                {track.artworkUrl ? (
                                  /* eslint-disable-next-line @next/next/no-img-element */
                                  <img src={track.artworkUrl} alt={track.trackName} className="w-full h-full object-cover" />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center text-zinc-600"><Music size={16} /></div>
                                )}
                              </div>
                              <div className="min-w-0">
                                <p className="truncate text-sm font-bold text-white">{track.trackName}</p>
                                <p className="truncate text-xs text-zinc-500 mt-0.5">{track.artistName} • <span className="italic text-zinc-600">{track.collectionName}</span></p>
                              </div>
                            </div>

                            <div className="flex items-center gap-4 shrink-0">
                              {track.previewUrl && (
                                <button
                                  onClick={() => handlePlayPause(track)}
                                  className="flex h-8 w-8 items-center justify-center rounded-full border border-zinc-800 bg-zinc-900 text-zinc-400 transition-colors hover:bg-[#E8FF00] hover:text-zinc-950 cursor-pointer"
                                >
                                  {isPlaying ? <Pause size={14} /> : <Play size={14} className="ml-0.5" />}
                                </button>
                              )}
                              <span className="text-xs text-zinc-600 font-bold">{formatDuration(track.trackTimeMillis)}</span>
                              <button
                                onClick={() => handleUnlikeTrack(track.trackId)}
                                className="p-1.5 text-zinc-500 hover:text-red-400 transition-colors cursor-pointer"
                                title="Unlike Song"
                              >
                                <Heart size={14} className="fill-pink-500 text-pink-500" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-16 bg-white/5 border border-white/10 rounded-xl flex flex-col items-center justify-center">
                    <Heart className="w-8 h-8 text-zinc-600 mb-2" />
                    <p className="text-xs text-zinc-500">No liked songs in your library. Like songs on album details pages.</p>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB CONTENT: BOOKS & LITERATURE */}
        {/* ========================================================================= */}
        {activeTab === 'books' && (
          <div className="mt-8 space-y-8 animate-fadeIn">
            
            {/* Read Books */}
            {booksSubTab === 'read' && (
              <div>
                {getFilteredItems(booksRead, 'title').length > 0 ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-6">
                    {getFilteredItems(booksRead, 'title').map((book) => (
                      <div key={book.id} className="group relative bg-[#181818] border border-white/5 hover:border-white/15 rounded-xl overflow-hidden flex flex-col justify-between transition-all duration-300 shadow-md">
                        <div className="relative aspect-[2/3] w-full bg-black/40 overflow-hidden">
                          {book.coverUrl ? (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img
                              src={book.coverUrl}
                              alt={book.title}
                              className="w-full h-full object-cover group-hover:scale-103 transition-transform duration-300"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-xs font-bold text-white/20 uppercase text-center p-4">
                              {book.title}
                            </div>
                          )}
                          <div className="absolute inset-0 bg-black/80 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col items-center justify-center gap-3 p-4">
                            <Link
                              href={`/book/${book.id}`}
                              className="px-4 py-2 bg-[#E8FF00] hover:bg-[#E8FF00]/80 rounded text-black text-[10px] font-black uppercase tracking-wider transition-colors flex items-center gap-1.5"
                            >
                              Book Details
                            </Link>
                            <button
                              onClick={() => handleRemoveReadBook(book.id)}
                              className="px-4 py-2 bg-red-500/10 hover:bg-red-500 border border-red-500/20 text-red-500 hover:text-white rounded text-[9px] font-black uppercase tracking-widest transition-all cursor-pointer"
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                        <div className="p-3">
                          <h4 className="font-bold text-white text-xs truncate" title={book.title}>{book.title}</h4>
                          <p className="text-[10px] text-zinc-500 truncate mt-0.5">by {book.author}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-16 bg-white/5 border border-white/10 rounded-xl flex flex-col items-center justify-center">
                    <BookOpen className="w-8 h-8 text-zinc-600 mb-2" />
                    <p className="text-xs text-zinc-500">Your read list is empty. Mark books as read on their details pages.</p>
                  </div>
                )}
              </div>
            )}

            {/* TBR Books */}
            {booksSubTab === 'tbr' && (
              <div>
                {getFilteredItems(booksTBR, 'title').length > 0 ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-6">
                    {getFilteredItems(booksTBR, 'title').map((book) => (
                      <div key={book.id} className="group relative bg-[#181818] border border-white/5 hover:border-white/15 rounded-xl overflow-hidden flex flex-col justify-between transition-all duration-300 shadow-md">
                        <div className="relative aspect-[2/3] w-full bg-black/40 overflow-hidden">
                          {book.coverUrl ? (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img
                              src={book.coverUrl}
                              alt={book.title}
                              className="w-full h-full object-cover group-hover:scale-103 transition-transform duration-300"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-xs font-bold text-white/20 uppercase text-center p-4">
                              {book.title}
                            </div>
                          )}
                          <div className="absolute inset-0 bg-black/80 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col items-center justify-center gap-3 p-4">
                            <Link
                              href={`/book/${book.id}`}
                              className="px-4 py-2 bg-[#E8FF00] hover:bg-[#E8FF00]/80 rounded text-black text-[10px] font-black uppercase tracking-wider transition-colors flex items-center gap-1.5"
                            >
                              Book Details
                            </Link>
                            <button
                              onClick={() => handleRemoveTBRBook(book.id)}
                              className="px-4 py-2 bg-red-500/10 hover:bg-red-500 border border-red-500/20 text-red-500 hover:text-white rounded text-[9px] font-black uppercase tracking-widest transition-all cursor-pointer"
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                        <div className="p-3">
                          <h4 className="font-bold text-white text-xs truncate" title={book.title}>{book.title}</h4>
                          <p className="text-[10px] text-zinc-500 truncate mt-0.5">by {book.author}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-16 bg-white/5 border border-white/10 rounded-xl flex flex-col items-center justify-center">
                    <Bookmark className="w-8 h-8 text-zinc-600 mb-2" />
                    <p className="text-xs text-zinc-500">Your To-Be-Read (TBR) list is empty.</p>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

      </div>

      {/* ========================================================================= */}
      {/* FLOATING AUDIO PLAYBACK MINI-PLAYER */}
      {/* ========================================================================= */}
      {playingTrack && playingTrackId !== null && (
        <div className="fixed bottom-6 left-6 right-6 md:left-auto md:right-12 md:w-80 bg-zinc-950/85 backdrop-blur-md border border-white/15 p-4 rounded-2xl shadow-2xl z-50 animate-slideUp flex flex-col gap-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded overflow-hidden border border-white/10 shrink-0 bg-zinc-900">
                {playingTrack.artworkUrl ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img src={playingTrack.artworkUrl} alt={playingTrack.trackName} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-zinc-700"><Music size={16} /></div>
                )}
              </div>
              <div className="min-w-0">
                <h4 className="text-xs font-bold text-white truncate">{playingTrack.trackName}</h4>
                <p className="text-[10px] text-zinc-400 truncate mt-0.5">{playingTrack.artistName}</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => handlePlayPause(playingTrack)}
                className="w-8 h-8 bg-[#E8FF00] hover:bg-yellow-400 text-zinc-950 rounded-full flex items-center justify-center transition-colors cursor-pointer outline-none"
              >
                <Pause size={14} />
              </button>
              <button 
                onClick={() => {
                  if (audioRef.current) audioRef.current.pause();
                  setPlayingTrackId(null);
                  setPlayingTrack(null);
                }} 
                className="text-zinc-500 hover:text-white text-xs px-2 py-1 outline-none"
              >
                ✕
              </button>
            </div>
          </div>

          <div className="space-y-1">
            <div className="h-1 bg-zinc-800 rounded-full overflow-hidden">
              <div 
                className="h-full bg-[#E8FF00] transition-all duration-100" 
                style={{ width: `${(currentTime / duration) * 100}%` }}
              />
            </div>
            <div className="flex justify-between text-[8px] text-zinc-500 font-bold uppercase tracking-wider">
              <span>0:{(Math.floor(currentTime) < 10 ? '0' : '') + Math.floor(currentTime)}</span>
              <span>0:30</span>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
