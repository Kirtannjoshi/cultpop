'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Trash2, FolderPlus, Film, ExternalLink, Calendar, Star } from 'lucide-react';
import { API_URL } from '../../lib/config';

interface Movie {
  movieId: number;
  title: string;
  poster_path?: string;
  vote_average?: number;
  release_date?: string;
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

export default function LibraryPage() {
  const [user, setUser] = useState<any>(null);
  const [watchlist, setWatchlist] = useState<Movie[]>([]);
  const [watchLater, setWatchLater] = useState<Movie[]>([]);
  const [collections, setCollections] = useState<Collection[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  const [activeTab, setActiveTab] = useState<'watchlist' | 'watch_later' | 'collections'>('watchlist');

  // Create Collection states
  const [showCreateCol, setShowCreateCol] = useState(false);
  const [colName, setColName] = useState('');
  const [colDesc, setColDesc] = useState('');
  const [createLoading, setCreateLoading] = useState(false);

  // Selected collection expand view
  const [selectedCol, setSelectedCol] = useState<Collection | null>(null);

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
        const wlData = await wlRes.json();
        setWatchlist(wlData);
      }

      // 2. Fetch Watch Later
      const wlLaterRes = await fetch(`${API_URL}/api/watchlist?listType=watch_later`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (wlLaterRes.ok) {
        const wlLaterData = await wlLaterRes.json();
        setWatchLater(wlLaterData);
      }

      // 3. Fetch Collections
      const colRes = await fetch(`${API_URL}/api/collections`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (colRes.ok) {
        const colData = await colRes.json();
        setCollections(colData);
      }
    } catch (e) {
      console.error('Failed to load library data:', e);
    } finally {
      setLoading(false);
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
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [router]);

  useEffect(() => {
    if (user) {
      loadData();
    }
  }, [user]);

  const handleRemoveMovie = async (movieId: number, listType: 'watchlist' | 'watch_later') => {
    const token = localStorage.getItem('cultpop_token');
    try {
      const res = await fetch(`${API_URL}/api/watchlist/${movieId}?listType=${listType}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        if (listType === 'watchlist') {
          setWatchlist(prev => prev.filter(m => m.movieId !== movieId));
        } else {
          setWatchLater(prev => prev.filter(m => m.movieId !== movieId));
        }
        window.dispatchEvent(new Event('storage'));
      }
    } catch (e) {
      console.error(e);
    }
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
        setCollections(prev => [newCol, ...prev]);
        setColName('');
        setColDesc('');
        setShowCreateCol(false);
      } else {
        const d = await res.json();
        alert(d.error || 'Failed to create collection');
      }
    } catch {
      alert('Error creating collection');
    } finally {
      setCreateLoading(false);
    }
  };

  const handleDeleteCollection = async (id: string) => {
    if (!confirm('Are you sure you want to delete this collection?')) return;
    const token = localStorage.getItem('cultpop_token');
    try {
      const res = await fetch(`${API_URL}/api/collections/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        setCollections(prev => prev.filter(c => c._id !== id));
        if (selectedCol?._id === id) {
          setSelectedCol(null);
        }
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
        setCollections(prev => prev.map(c => c._id === colId ? updatedCol : c));
        if (selectedCol?._id === colId) {
          setSelectedCol(updatedCol);
        }
      }
    } catch (e) {
      console.error(e);
    }
  };

  if (loading || !user) {
    return (
      <div className="min-h-screen bg-[#111111] text-white pb-20">
        <div className="max-w-6xl mx-auto px-6 lg:px-12 pt-16">
          <div className="h-10 w-48 bg-white/5 rounded animate-pulse mb-8" />
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="relative aspect-[2/3] w-full bg-white/5 border border-white/10 rounded-sm animate-pulse" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#111111] text-white pb-20 animate-fadeIn">
      {/* Premium Header */}
      <div className="max-w-6xl mx-auto px-6 lg:px-12 pt-12 flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-white/5 pb-8">
        <div>
          <h1 className="text-4xl font-black tracking-tight">Your Library</h1>
          <p className="text-sm text-gray-400 mt-2">Manage watchlist tracking, casual saves, and custom curated cinema shelves.</p>
        </div>
        
        {/* Glassmorphic Quick Statistics */}
        <div className="flex gap-6 bg-white/5 backdrop-blur-md px-6 py-4 rounded-xl border border-white/10 shadow-xl">
          <div className="text-center">
            <span className="block text-xl font-black text-[#E8FF00]">{watchlist.length}</span>
            <span className="text-[9px] text-gray-400 font-bold uppercase tracking-wider">Watchlist</span>
          </div>
          <div className="w-px bg-white/10" />
          <div className="text-center">
            <span className="block text-xl font-black text-white">{watchLater.length}</span>
            <span className="text-[9px] text-gray-400 font-bold uppercase tracking-wider">Watch Later</span>
          </div>
          <div className="w-px bg-white/10" />
          <div className="text-center">
            <span className="block text-xl font-black text-white">{collections.length}</span>
            <span className="text-[9px] text-gray-400 font-bold uppercase tracking-wider">Collections</span>
          </div>
        </div>
      </div>

      {/* Main Container */}
      <div className="max-w-6xl mx-auto px-6 lg:px-12 mt-10">
        
        {/* Glassmorphic Tabs Navigator */}
        <div className="flex border-b border-white/5 gap-8 text-xs font-black uppercase tracking-widest mb-10">
          {[
            { id: 'watchlist', label: `Watchlist` },
            { id: 'watch_later', label: `Watch Later` },
            { id: 'collections', label: `Collections` },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => {
                setActiveTab(tab.id as any);
                setSelectedCol(null);
              }}
              className={`pb-4 relative transition-all cursor-pointer ${
                activeTab === tab.id ? 'text-[#E8FF00]' : 'text-gray-400 hover:text-white'
              }`}
            >
              {tab.label}
              {activeTab === tab.id && (
                <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#E8FF00]" />
              )}
            </button>
          ))}
        </div>

        {/* Tab Contents */}
        {activeTab === 'watchlist' && (
          <div className="animate-fadeIn">
            {watchlist.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-6">
                {watchlist.map((movie) => (
                  <div key={movie.movieId} className="group relative bg-[#181818] border border-white/5 hover:border-white/15 rounded-md overflow-hidden flex flex-col justify-between transition-all duration-300 shadow-md">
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
                          onClick={() => handleRemoveMovie(movie.movieId, 'watchlist')}
                          className="px-4 py-2 bg-red-500/10 hover:bg-red-500 border border-red-500/20 text-red-500 hover:text-white rounded text-[9px] font-black uppercase tracking-widest transition-all cursor-pointer"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                    <div className="p-3 bg-black/20 border-t border-white/5">
                      <h3 className="text-xs font-bold text-white truncate group-hover:text-[#E8FF00] transition-colors">{movie.title}</h3>
                      <div className="flex justify-between items-center mt-1.5 text-[9px] text-gray-500 font-bold uppercase tracking-wider">
                        <span className="flex items-center gap-0.5"><Calendar className="w-2.5 h-2.5" /> {movie.release_date ? new Date(movie.release_date).getFullYear() : 'N/A'}</span>
                        <span className="flex items-center gap-0.5 text-yellow-500"><Star className="w-2.5 h-2.5 fill-current" /> {movie.vote_average ? movie.vote_average.toFixed(1) : 'N/A'}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-20 bg-white/5 border border-white/10 rounded-lg flex flex-col justify-center items-center">
                <span className="text-4xl mb-2 opacity-35">🎬</span>
                <p className="text-sm text-gray-500">Your watchlist is currently empty.</p>
                <Link href="/" className="text-xs text-[#E8FF00] hover:underline mt-2.5 uppercase font-black tracking-widest">Explore Trending Movies</Link>
              </div>
            )}
          </div>
        )}

        {activeTab === 'watch_later' && (
          <div className="animate-fadeIn">
            {watchLater.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-6">
                {watchLater.map((movie) => (
                  <div key={movie.movieId} className="group relative bg-[#181818] border border-white/5 hover:border-white/15 rounded-md overflow-hidden flex flex-col justify-between transition-all duration-300 shadow-md">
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
                          onClick={() => handleRemoveMovie(movie.movieId, 'watch_later')}
                          className="px-4 py-2 bg-red-500/10 hover:bg-red-500 border border-red-500/20 text-red-500 hover:text-white rounded text-[9px] font-black uppercase tracking-widest transition-all cursor-pointer"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                    <div className="p-3 bg-black/20 border-t border-white/5">
                      <h3 className="text-xs font-bold text-white truncate group-hover:text-[#E8FF00] transition-colors">{movie.title}</h3>
                      <div className="flex justify-between items-center mt-1.5 text-[9px] text-gray-500 font-bold uppercase tracking-wider">
                        <span className="flex items-center gap-0.5"><Calendar className="w-2.5 h-2.5" /> {movie.release_date ? new Date(movie.release_date).getFullYear() : 'N/A'}</span>
                        <span className="flex items-center gap-0.5 text-yellow-500"><Star className="w-2.5 h-2.5 fill-current" /> {movie.vote_average ? movie.vote_average.toFixed(1) : 'N/A'}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-20 bg-white/5 border border-white/10 rounded-lg flex flex-col justify-center items-center">
                <span className="text-4xl mb-2 opacity-35">⏳</span>
                <p className="text-sm text-gray-500">Your Watch Later feed is currently empty.</p>
                <Link href="/" className="text-xs text-[#E8FF00] hover:underline mt-2.5 uppercase font-black tracking-widest">Explore Movies</Link>
              </div>
            )}
          </div>
        )}

        {activeTab === 'collections' && (
          <div className="space-y-8 animate-fadeIn">
            {/* Toolbar */}
            <div className="flex justify-between items-center pb-3 border-b border-white/5">
              <h2 className="text-xs font-bold uppercase tracking-widest text-white/40">Custom Shelves</h2>
              <button
                onClick={() => setShowCreateCol(true)}
                className="px-4 py-2 bg-[#E8FF00] hover:bg-[#E8FF00]/90 text-black text-xs font-black uppercase tracking-widest rounded-md transition-all cursor-pointer flex items-center gap-2"
              >
                <FolderPlus className="w-4 h-4" /> Create Shelf
              </button>
            </div>

            {/* Create Collection Overlay Dialog */}
            {showCreateCol && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm animate-fadeIn">
                <div className="relative w-full max-w-md bg-[#181818] border border-white/10 rounded-xl p-6 shadow-2xl space-y-6">
                  <button
                    onClick={() => setShowCreateCol(false)}
                    className="absolute top-4 right-4 text-gray-400 hover:text-white text-base cursor-pointer"
                  >
                    ✕
                  </button>
                  <div className="text-center">
                    <h3 className="text-lg font-black text-white">Create Collection</h3>
                    <p className="text-xs text-white/40 mt-1">Group your favorite cinema together</p>
                  </div>
                  <form onSubmit={handleCreateCollection} className="space-y-4">
                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-widest text-white/40">Collection Name</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Noir Masterpieces"
                        value={colName}
                        onChange={(e) => setColName(e.target.value)}
                        className="w-full bg-black/40 border border-white/10 focus:border-[#E8FF00] rounded px-3 py-2.5 text-sm text-white outline-none"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-widest text-white/40">Description (Optional)</label>
                      <textarea
                        rows={3}
                        placeholder="e.g. Gritty detectives, neon lighting, and rain-soaked alleyways."
                        value={colDesc}
                        onChange={(e) => setColDesc(e.target.value)}
                        className="w-full bg-black/40 border border-white/10 focus:border-[#E8FF00] rounded px-3 py-2.5 text-sm text-white outline-none resize-none"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={createLoading}
                      className="w-full py-3 bg-[#E8FF00] hover:bg-[#E8FF00]/90 text-black font-black text-xs uppercase tracking-widest rounded transition-colors cursor-pointer"
                    >
                      {createLoading ? 'Creating...' : 'Create'}
                    </button>
                  </form>
                </div>
              </div>
            )}

            {/* Expanded Shelf Detail view */}
            {selectedCol && (
              <div className="bg-[#181818]/80 border border-white/10 p-6 rounded-xl shadow-2xl space-y-6 relative animate-fadeIn">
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
                  <p className="text-xs text-white/30 italic">No movies on this shelf. Visit film detail pages and select this collection to add titles.</p>
                )}
              </div>
            )}

            {/* List of Custom Shelves cards */}
            {collections.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {collections.map((col) => (
                  <div
                    key={col._id}
                    className={`bg-white/5 border rounded-xl p-5 flex flex-col justify-between gap-4 hover:border-white/10 hover:scale-102 transform duration-200 transition-all shadow-md group ${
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
                          title="Delete Shelf"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <p className="text-xs text-gray-400 leading-normal line-clamp-2 italic">{col.description || 'No description provided.'}</p>
                    </div>

                    <div className="flex justify-between items-center text-[10px] font-bold uppercase tracking-widest text-white/40 border-t border-white/5 pt-3">
                      <span>{col.movies.length} Films</span>
                      <button
                        onClick={() => setSelectedCol(col)}
                        className="text-[#E8FF00] hover:underline cursor-pointer flex items-center gap-1"
                      >
                        Open Shelf →
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-16 bg-white/5 border border-white/10 rounded-xl flex flex-col justify-center items-center">
                <span className="text-3xl mb-2 opacity-30">📁</span>
                <p className="text-xs text-gray-500">You have no shelves. Create one above to organize curated sets.</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
