'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Film, Calendar, Trash2, Shield, Eye } from 'lucide-react';

interface Movie {
  movieId: number;
  title: string;
  poster_path?: string;
  vote_average?: number;
  release_date?: string;
  watchedAt?: string;
}

export default function ProfilePage() {
  const [user, setUser] = useState<any>(null);
  const [watchlist, setWatchlist] = useState<Movie[]>([]);
  const [diary, setDiary] = useState<Movie[]>([]);
  const [followedActors, setFollowedActors] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  const [preferredCountry, setPreferredCountry] = useState('US');
  const [socialLinks, setSocialLinks] = useState({
    instagram: '',
    twitter: '',
    reddit: '',
    letterboxd: '',
    facebook: '',
    mubi: '',
  });
  const [socialSaved, setSocialSaved] = useState(false);

  // Actor Modal states (kept for profile quick-view)
  const [selectedActorId, setSelectedActorId] = useState<number | null>(null);
  const [actorDetails, setActorDetails] = useState<any>(null);
  const [actorLoading, setActorLoading] = useState(false);

  const loadData = async () => {
    setLoading(true);
    const token = localStorage.getItem('cultpop_token');
    try {
      const wlRes = await fetch('http://localhost:5000/api/watchlist', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (wlRes.ok) {
        const wlData = await wlRes.json();
        setWatchlist(wlData);
      }
      const dyRes = await fetch('http://localhost:5000/api/diary', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (dyRes.ok) {
        const dyData = await dyRes.json();
        setDiary(dyData);
      }
      const savedFollowed = localStorage.getItem('cultpop_followed_actors');
      if (savedFollowed) {
        setFollowedActors(JSON.parse(savedFollowed));
      }
      const savedCountry = localStorage.getItem('cultpop_user_country');
      if (savedCountry) {
        setPreferredCountry(savedCountry);
      }
      const savedSocial = localStorage.getItem('cultpop_social_links');
      if (savedSocial) {
        setSocialLinks(JSON.parse(savedSocial));
      }
    } catch (e) {
      console.error('Failed to load profile data:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const saved = localStorage.getItem('cultpop_user');
    if (saved) {
      setUser(JSON.parse(saved));
    } else {
      router.push('/');
    }

    const handleStorage = () => {
      const saved = localStorage.getItem('cultpop_user');
      if (!saved) {
        router.push('/');
      } else {
        setUser(JSON.parse(saved));
      }
      const savedFollowed = localStorage.getItem('cultpop_followed_actors');
      if (savedFollowed) {
        setFollowedActors(JSON.parse(savedFollowed));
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

  // Load selected actor info
  useEffect(() => {
    if (!selectedActorId) return;
    async function fetchActor() {
      setActorLoading(true);
      try {
        const res = await fetch(`http://localhost:5000/api/person/${selectedActorId}`);
        if (res.ok) {
          const data = await res.json();
          setActorDetails(data);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setActorLoading(false);
      }
    }
    fetchActor();
  }, [selectedActorId]);

  const handleRemoveWatchlist = async (movieId: number) => {
    const token = localStorage.getItem('cultpop_token');
    try {
      const res = await fetch(`http://localhost:5000/api/watchlist/${movieId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        setWatchlist(prev => prev.filter(m => m.movieId !== movieId));
        window.dispatchEvent(new Event('storage'));
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleRemoveWatched = async (movieId: number) => {
    const token = localStorage.getItem('cultpop_token');
    try {
      const res = await fetch(`http://localhost:5000/api/diary/${movieId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        setDiary(prev => prev.filter(m => m.movieId !== movieId));
        window.dispatchEvent(new Event('storage'));
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleUnfollowActorInModal = (actorId: number) => {
    const updated = followedActors.filter(a => a.id !== actorId);
    setFollowedActors(updated);
    localStorage.setItem('cultpop_followed_actors', JSON.stringify(updated));
    setSelectedActorId(null);
    setActorDetails(null);
  };

  if (loading || !user) {
    return (
      <div className="min-h-screen bg-[#111111] flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-white/10 border-t-[#E8FF00] rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#111111] text-white pb-20 animate-fadeIn">
      {/* Header Profile Section */}
      <div className="w-full bg-[#181818] border-b border-white/5 py-12 px-6 lg:px-12">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex flex-col md:flex-row items-center gap-6 text-center md:text-left">
            <div className="w-24 h-24 rounded-full bg-gradient-to-tr from-[#E8FF00] to-yellow-500 flex items-center justify-center shadow-2xl border-2 border-white/10">
              <span className="text-4xl font-black text-black">{user.avatar}</span>
            </div>
            <div className="space-y-1.5">
              <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                <h1 className="text-3xl font-black tracking-tight">{user.username}</h1>
                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-yellow-400 uppercase tracking-wider px-2 py-0.5 border border-yellow-400/20 bg-yellow-400/5 rounded self-center">
                  <Shield className="w-3 h-3" /> Cult Curator
                </span>
              </div>
              <p className="text-sm text-gray-400">Cinematic library custodian since {new Date().getFullYear()}</p>
            </div>
          </div>

          <div className="flex gap-8 text-center bg-black/20 p-4 rounded-lg border border-white/5">
            <div>
              <span className="block text-2xl font-black text-[#E8FF00]">{watchlist.length}</span>
              <span className="text-[10px] text-gray-500 uppercase font-bold tracking-wider">Watchlist</span>
            </div>
            <div className="border-l border-white/10" />
            <div>
              <span className="block text-2xl font-black text-white">{diary.length}</span>
              <span className="text-[10px] text-gray-500 uppercase font-bold tracking-wider">Watched</span>
            </div>
          </div>
        </div>
      </div>

      {/* Followed Actors Slider Section */}
      {followedActors.length > 0 && (
        <div className="max-w-6xl mx-auto px-6 lg:px-12 mt-12 space-y-4">
          <div className="flex items-center gap-2 border-b border-white/5 pb-3">
            <span className="text-[#E8FF00] text-lg">⭐</span>
            <h2 className="text-lg font-bold">Followed Creators & Actors ({followedActors.length})</h2>
          </div>
          <div className="flex gap-6 overflow-x-auto pb-2 scrollbar-thin scrollbar-thumb-white/10">
            {followedActors.map((actor) => (
              <Link
                key={`followed-${actor.id}`}
                href={`/person/${actor.id}`}
                className="flex-shrink-0 w-20 flex flex-col gap-2 text-center hover:scale-105 transition-transform"
              >
                <div className="w-16 h-16 rounded-full overflow-hidden bg-white/5 border border-white/10 mx-auto aspect-square relative">
                  {actor.profile_path ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={`https://image.tmdb.org/t/p/w185${actor.profile_path}`}
                      alt={actor.name}
                      className="w-full h-full object-cover object-top"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-xs font-bold text-white/30">
                      {actor.name ? actor.name[0] : 'A'}
                    </div>
                  )}
                </div>
                <p className="text-[10px] font-bold text-white line-clamp-2 leading-tight">{actor.name}</p>
              </Link>
            ))}
          </div>
        </div>
      )}

      <div className="max-w-6xl mx-auto px-6 lg:px-12 mt-12 grid grid-cols-1 lg:grid-cols-3 gap-12">
        {/* Watchlist Section */}
        <div className="lg:col-span-2 space-y-6">
          <div className="flex items-center gap-2 border-b border-white/5 pb-3">
            <Film className="w-5 h-5 text-[#E8FF00]" />
            <h2 className="text-lg font-bold">My Watchlist ({watchlist.length})</h2>
          </div>

          {watchlist.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-6">
              {watchlist.map((movie) => (
                <div key={movie.movieId} className="group relative bg-[#181818] border border-white/5 rounded-lg overflow-hidden flex flex-col justify-between hover:border-white/20 transition-all shadow-lg">
                  <div className="relative aspect-[2/3] w-full bg-black/40 overflow-hidden">
                    {movie.poster_path ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={movie.poster_path.startsWith('http') ? movie.poster_path : `https://image.tmdb.org/t/p/w500${movie.poster_path}`}
                        alt={movie.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-sm font-bold text-white/20 uppercase text-center p-4">
                        {movie.title}
                      </div>
                    )}
                    {/* Hover actions */}
                    <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3">
                      <Link
                        href={`/movie/${movie.movieId}`}
                        className="p-2 bg-[#E8FF00] hover:bg-[#E8FF00]/80 rounded-full text-black transition-colors"
                        title="View details"
                      >
                        <Eye className="w-4 h-4" />
                      </Link>
                      <button
                        onClick={() => handleRemoveWatchlist(movie.movieId)}
                        className="p-2 bg-red-500 hover:bg-red-600 rounded-full text-white transition-colors cursor-pointer"
                        title="Remove from watchlist"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <div className="p-3">
                    <h3 className="text-xs font-bold text-white line-clamp-1 leading-tight group-hover:text-[#E8FF00] transition-colors">{movie.title}</h3>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-20 bg-white/5 border border-white/10 rounded-lg flex flex-col justify-center items-center">
              <span className="text-4xl mb-2 opacity-30">🎬</span>
              <p className="text-sm text-gray-500">Your watchlist is currently empty.</p>
              <Link href="/" className="text-xs text-[#E8FF00] hover:underline mt-2">Explore Trending Movies</Link>
            </div>
          )}
        </div>

        {/* Diary Log Section */}
        <div className="space-y-6">
          <div className="flex items-center gap-2 border-b border-white/5 pb-3">
            <Calendar className="w-5 h-5 text-[#E8FF00]" />
            <h2 className="text-lg font-bold">Diary Log ({diary.length})</h2>
          </div>

          {diary.length > 0 ? (
            <div className="relative border-l border-white/10 pl-6 space-y-6 ml-3">
              {diary.map((movie) => (
                <div key={movie.movieId} className="relative group/diary">
                  {/* Timeline dot */}
                  <div className="absolute -left-[31px] top-1 w-2.5 h-2.5 rounded-full bg-[#E8FF00] border-2 border-[#111111]" />
                  
                  <div className="bg-[#181818] border border-white/5 p-3 rounded-lg hover:border-white/20 transition-all shadow-lg flex gap-3">
                    <div className="w-12 h-16 bg-black/20 rounded overflow-hidden flex-shrink-0 relative">
                      {movie.poster_path ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={movie.poster_path.startsWith('http') ? movie.poster_path : `https://image.tmdb.org/t/p/w92${movie.poster_path}`}
                          alt={movie.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-[10px] text-white/30 uppercase">
                          {movie.title[0]}
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-grow">
                      <Link
                        href={`/movie/${movie.movieId}`}
                        className="text-xs font-bold text-white block hover:text-[#E8FF00] transition-colors truncate"
                      >
                        {movie.title}
                      </Link>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-[9px] text-gray-500 block">Watched {new Date(movie.watchedAt || '').toLocaleDateString()}</span>
                        {(movie as any).userRating && (
                          <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-[#E8FF00]/10 text-[#E8FF00] border border-[#E8FF00]/20">
                            ★ {(movie as any).userRating}/5
                          </span>
                        )}
                      </div>

                      {(movie as any).reviewContent && (
                        <p className="text-[10px] text-gray-300 bg-black/30 p-1.5 rounded border border-white/5 mt-1.5 italic line-clamp-2">
                          &ldquo;{(movie as any).reviewContent}&rdquo;
                        </p>
                      )}
                      
                      <button
                        onClick={() => handleRemoveWatched(movie.movieId)}
                        className="mt-2 text-[10px] font-semibold text-red-400 hover:text-red-300 transition-colors flex items-center gap-1 cursor-pointer opacity-0 group-hover/diary:opacity-100"
                      >
                        <Trash2 className="w-3 h-3" /> Remove Log
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-16 bg-white/5 border border-white/10 rounded-lg flex flex-col justify-center items-center">
              <span className="text-4xl mb-2 opacity-30">👁</span>
              <p className="text-sm text-gray-500">No movies watched yet.</p>
            </div>
          )}
        </div>
      </div>

      {/* ── Social Account Settings ──────────────────────────────────── */}
      <div className="max-w-6xl mx-auto px-6 lg:px-12 mt-16 space-y-6">
        <div className="flex items-center gap-3 border-b border-white/5 pb-3">
          <span className="text-[#E8FF00] text-lg">🔗</span>
          <div>
            <h2 className="text-lg font-bold">Link Your Accounts</h2>
            <p className="text-[10px] text-gray-500 uppercase tracking-wider">Paste your handles — links are auto-generated</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {/* Instagram */}
          <div className="bg-[#181818] border border-white/5 rounded-lg p-4 space-y-3 hover:border-white/10 transition-colors">
            <div className="flex items-center gap-2">
              <span className="text-lg">📸</span>
              <span className="text-sm font-bold text-white">Instagram</span>
            </div>
            <input
              type="text"
              placeholder="your_handle"
              value={socialLinks.instagram}
              onChange={(e) => setSocialLinks(prev => ({ ...prev, instagram: e.target.value }))}
              className="w-full bg-black/30 border border-white/5 focus:border-[#E8FF00]/50 px-3 py-2 text-sm text-white placeholder-white/20 outline-none transition-colors rounded"
            />
            {socialLinks.instagram && (
              <a href={`https://instagram.com/${socialLinks.instagram}`} target="_blank" rel="noopener noreferrer"
                className="text-[10px] text-[#E8FF00]/70 hover:text-[#E8FF00] transition-colors block truncate">
                ↗ instagram.com/{socialLinks.instagram}
              </a>
            )}
          </div>

          {/* X / Twitter */}
          <div className="bg-[#181818] border border-white/5 rounded-lg p-4 space-y-3 hover:border-white/10 transition-colors">
            <div className="flex items-center gap-2">
              <span className="text-lg">𝕏</span>
              <span className="text-sm font-bold text-white">X / Twitter</span>
            </div>
            <input
              type="text"
              placeholder="your_handle"
              value={socialLinks.twitter}
              onChange={(e) => setSocialLinks(prev => ({ ...prev, twitter: e.target.value }))}
              className="w-full bg-black/30 border border-white/5 focus:border-[#E8FF00]/50 px-3 py-2 text-sm text-white placeholder-white/20 outline-none transition-colors rounded"
            />
            {socialLinks.twitter && (
              <a href={`https://twitter.com/${socialLinks.twitter}`} target="_blank" rel="noopener noreferrer"
                className="text-[10px] text-[#E8FF00]/70 hover:text-[#E8FF00] transition-colors block truncate">
                ↗ twitter.com/{socialLinks.twitter}
              </a>
            )}
          </div>

          {/* Reddit */}
          <div className="bg-[#181818] border border-white/5 rounded-lg p-4 space-y-3 hover:border-white/10 transition-colors">
            <div className="flex items-center gap-2">
              <span className="text-lg">🤖</span>
              <span className="text-sm font-bold text-white">Reddit</span>
            </div>
            <input
              type="text"
              placeholder="u/your_username"
              value={socialLinks.reddit}
              onChange={(e) => setSocialLinks(prev => ({ ...prev, reddit: e.target.value }))}
              className="w-full bg-black/30 border border-white/5 focus:border-[#E8FF00]/50 px-3 py-2 text-sm text-white placeholder-white/20 outline-none transition-colors rounded"
            />
            {socialLinks.reddit && (
              <a href={`https://reddit.com/user/${socialLinks.reddit.replace('u/', '')}`} target="_blank" rel="noopener noreferrer"
                className="text-[10px] text-[#E8FF00]/70 hover:text-[#E8FF00] transition-colors block truncate">
                ↗ reddit.com/user/{socialLinks.reddit.replace('u/', '')}
              </a>
            )}
          </div>

          {/* Letterboxd */}
          <div className="bg-[#181818] border border-white/5 rounded-lg p-4 space-y-3 hover:border-white/10 transition-colors">
            <div className="flex items-center gap-2">
              <svg viewBox="0 0 50 20" className="h-4 w-8"><circle cx="10" cy="10" r="9" fill="#FF8000"/><circle cx="25" cy="10" r="9" fill="#00C030"/><circle cx="40" cy="10" r="9" fill="#00B0EA"/></svg>
              <span className="text-sm font-bold text-white">Letterboxd</span>
            </div>
            <input
              type="text"
              placeholder="your_username"
              value={socialLinks.letterboxd}
              onChange={(e) => setSocialLinks(prev => ({ ...prev, letterboxd: e.target.value }))}
              className="w-full bg-black/30 border border-white/5 focus:border-[#E8FF00]/50 px-3 py-2 text-sm text-white placeholder-white/20 outline-none transition-colors rounded"
            />
            {socialLinks.letterboxd && (
              <a href={`https://letterboxd.com/${socialLinks.letterboxd}`} target="_blank" rel="noopener noreferrer"
                className="text-[10px] text-[#E8FF00]/70 hover:text-[#E8FF00] transition-colors block truncate">
                ↗ letterboxd.com/{socialLinks.letterboxd}
              </a>
            )}
          </div>

          {/* Facebook */}
          <div className="bg-[#181818] border border-white/5 rounded-lg p-4 space-y-3 hover:border-white/10 transition-colors">
            <div className="flex items-center gap-2">
              <span className="text-lg">👤</span>
              <span className="text-sm font-bold text-white">Facebook</span>
            </div>
            <input
              type="text"
              placeholder="your.page"
              value={socialLinks.facebook}
              onChange={(e) => setSocialLinks(prev => ({ ...prev, facebook: e.target.value }))}
              className="w-full bg-black/30 border border-white/5 focus:border-[#E8FF00]/50 px-3 py-2 text-sm text-white placeholder-white/20 outline-none transition-colors rounded"
            />
            {socialLinks.facebook && (
              <a href={`https://facebook.com/${socialLinks.facebook}`} target="_blank" rel="noopener noreferrer"
                className="text-[10px] text-[#E8FF00]/70 hover:text-[#E8FF00] transition-colors block truncate">
                ↗ facebook.com/{socialLinks.facebook}
              </a>
            )}
          </div>

          {/* Preferred Region / Country Setting */}
          <div className="bg-[#181818] border border-[#E8FF00]/20 rounded-lg p-4 space-y-3 hover:border-[#E8FF00]/40 transition-colors">
            <div className="flex items-center gap-2">
              <span className="text-lg">🌐</span>
              <span className="text-sm font-bold text-[#E8FF00]">Default Region</span>
            </div>
            <select
              value={preferredCountry}
              onChange={(e) => setPreferredCountry(e.target.value)}
              className="w-full bg-black/40 border border-white/10 focus:border-[#E8FF00]/50 px-3 py-2 text-sm text-white outline-none transition-colors rounded cursor-pointer"
            >
              <option value="IN" className="bg-[#181818] text-white">🇮🇳 India</option>
              <option value="US" className="bg-[#181818] text-white">🇺🇸 United States</option>
              <option value="GB" className="bg-[#181818] text-white">🇬🇧 United Kingdom</option>
              <option value="CA" className="bg-[#181818] text-white">🇨🇦 Canada</option>
              <option value="AU" className="bg-[#181818] text-white">🇦🇺 Australia</option>
              <option value="DE" className="bg-[#181818] text-white">🇩🇪 Germany</option>
              <option value="FR" className="bg-[#181818] text-white">🇫🇷 France</option>
              <option value="ES" className="bg-[#181818] text-white">🇪🇸 Spain</option>
              <option value="IT" className="bg-[#181818] text-white">🇮🇹 Italy</option>
              <option value="BR" className="bg-[#181818] text-white">🇧🇷 Brazil</option>
              <option value="JP" className="bg-[#181818] text-white">🇯🇵 Japan</option>
            </select>
            <p className="text-[10px] text-gray-400">Sets your preferred streaming & ticketing country globally</p>
          </div>
        </div>

        <button
          onClick={() => {
            localStorage.setItem('cultpop_user_country', preferredCountry);
            localStorage.setItem('cultpop_social_links', JSON.stringify(socialLinks));
            window.dispatchEvent(new Event('storage'));
            setSocialSaved(true);
            setTimeout(() => setSocialSaved(false), 2000);
          }}
          className="px-6 py-2.5 bg-[#E8FF00] text-black font-bold text-sm uppercase tracking-wider rounded hover:bg-[#E8FF00]/90 transition-colors cursor-pointer"
        >
          {socialSaved ? '✓ Saved!' : 'Save Settings'}
        </button>
      </div>

      {/* Actor Detail Biography Modal */}
      {selectedActorId && (

        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm animate-fadeIn">
          <div className="relative w-full max-w-4xl bg-[#181818] border border-white/10 rounded-lg p-6 shadow-2xl max-h-[90vh] overflow-y-auto space-y-6">
            <button
              onClick={() => {
                setSelectedActorId(null);
                setActorDetails(null);
              }}
              className="absolute top-4 right-4 text-gray-400 hover:text-white text-base cursor-pointer"
            >
              ✕
            </button>
            
            {actorLoading ? (
              <div className="flex items-center justify-center py-20">
                <div className="w-8 h-8 border-2 border-white/10 border-t-[#E8FF00] rounded-full animate-spin" />
              </div>
            ) : actorDetails ? (
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row gap-6">
                  {/* Photo */}
                  <div className="w-32 h-44 bg-white/5 border border-white/10 rounded overflow-hidden flex-shrink-0 mx-auto">
                    {actorDetails.profile_path ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={`https://image.tmdb.org/t/p/w185${actorDetails.profile_path}`}
                        alt={actorDetails.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-4xl font-bold text-white/20">
                        {actorDetails.name ? actorDetails.name[0] : 'A'}
                      </div>
                    )}
                  </div>
                  {/* Info */}
                  <div className="flex-grow space-y-3 text-center sm:text-left">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <h3 className="text-2xl font-bold text-white">{actorDetails.name}</h3>
                      <button
                        onClick={() => handleUnfollowActorInModal(actorDetails.id)}
                        className="px-4 py-1.5 rounded text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer bg-red-500 text-white hover:bg-red-600"
                      >
                        Unfollow Actor
                      </button>
                    </div>

                    {actorDetails.biography ? (
                      <p className="text-xs text-gray-400 leading-relaxed line-clamp-6">{actorDetails.biography}</p>
                    ) : (
                      <p className="text-xs text-gray-500 italic">No biography available for this actor.</p>
                    )}

                    {/* Social Media Links */}
                    <div className="flex flex-wrap items-center justify-center sm:justify-start gap-4 pt-2">
                      {actorDetails.external_ids?.instagram_id && (
                        <a
                          href={`https://instagram.com/${actorDetails.external_ids.instagram_id}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="opacity-50 hover:opacity-100 transition-opacity"
                          title="Instagram"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src="https://upload.wikimedia.org/wikipedia/commons/a/a5/Instagram_icon.png" alt="Instagram" className="w-5 h-5 invert" />
                        </a>
                      )}
                      {actorDetails.external_ids?.twitter_id && (
                        <a
                          href={`https://twitter.com/${actorDetails.external_ids.twitter_id}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="opacity-50 hover:opacity-100 transition-opacity"
                          title="Twitter"
                        >
                          <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current text-white">
                            <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                          </svg>
                        </a>
                      )}
                      {actorDetails.external_ids?.facebook_id && (
                        <a
                          href={`https://facebook.com/${actorDetails.external_ids.facebook_id}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="opacity-50 hover:opacity-100 transition-opacity"
                          title="Facebook"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src="https://upload.wikimedia.org/wikipedia/commons/0/51/Facebook_f_logo_%282019%29.svg" alt="Facebook" className="w-5 h-5" />
                        </a>
                      )}
                      
                      {/* Wikidata / Letterboxd / Reddit / Wikipedia links (Only render if notable via wikidata_id) */}
                      {actorDetails.external_ids?.wikidata_id && (
                        <>
                          <a
                            href={`https://letterboxd.com/search/person/${encodeURIComponent(actorDetails.name)}/`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="opacity-50 hover:opacity-100 transition-opacity flex items-center justify-center"
                            title="Letterboxd"
                          >
                            <svg viewBox="0 0 50 16" className="h-3 w-10 text-white fill-current">
                              <circle cx="8" cy="8" r="7" fill="#FF8000" />
                              <circle cx="18" cy="8" r="7" fill="#00C030" />
                              <circle cx="28" cy="8" r="7" fill="#00B0EA" />
                            </svg>
                          </a>

                          <a
                            href={`https://www.reddit.com/search/?q=${encodeURIComponent(actorDetails.name)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="opacity-50 hover:opacity-100 transition-opacity"
                            title="Reddit"
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src="https://upload.wikimedia.org/wikipedia/commons/b/b4/Reddit_logo_new.svg" alt="Reddit" className="h-4 object-contain invert" />
                          </a>

                          <a
                            href={`https://en.wikipedia.org/w/index.php?search=${encodeURIComponent(actorDetails.name)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="opacity-50 hover:opacity-100 transition-opacity"
                            title="Wikipedia"
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src="https://upload.wikimedia.org/wikipedia/commons/8/80/Wikipedia-logo-v2.svg" alt="Wikipedia" className="w-5 h-5 invert" />
                          </a>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* Filmography Section */}
                <div className="space-y-3 border-t border-white/5 pt-4">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-white/50">Filmography</h4>
                  {actorDetails.movie_credits?.cast && actorDetails.movie_credits.cast.length > 0 ? (
                    <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-6 gap-3 max-h-96 overflow-y-auto pr-1">
                      {actorDetails.movie_credits.cast.map((m: any) => (
                        <Link
                          key={m.id}
                          href={`/movie/${m.id}`}
                          onClick={() => {
                            setSelectedActorId(null);
                            setActorDetails(null);
                          }}
                          className="group/item flex flex-col gap-1.5"
                        >
                          <div className="aspect-[2/3] w-full rounded overflow-hidden bg-black/20 border border-white/5 group-hover/item:border-white/20 transition-all">
                            {m.poster_path ? (
                              /* eslint-disable-next-line @next/next/no-img-element */
                              <img
                                src={`https://image.tmdb.org/t/p/w92${m.poster_path}`}
                                alt={m.title}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-[8px] font-bold text-white/20 uppercase text-center p-1">
                                {m.title}
                              </div>
                            )}
                          </div>
                          <span className="text-[10px] font-bold text-white leading-tight line-clamp-1 group-hover/item:text-[#E8FF00] transition-colors">{m.title}</span>
                        </Link>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-gray-500 italic">No filmography credits available.</p>
                  )}
                </div>
              </div>
            ) : (
              <p className="text-center text-sm text-gray-500">Failed to load actor information.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
