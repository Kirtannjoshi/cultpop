'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Settings, Eye, Users, Music, BookOpen } from 'lucide-react';
import { useSession } from 'next-auth/react';
import { API_URL } from '../../lib/config';
import { LetterboxdDiary } from '../../components/LetterboxdDiary';

interface DiaryEntry {
  _id: string;
  movieId: number;
  title: string;
  poster_path?: string;
  userRating?: number;
  reviewContent?: string;
  watchedAt: string;
}

interface MusicAlbum {
  id: number | string;
  title: string;
  artistName: string;
  artworkUrl?: string | null;
  releaseDate?: string;
}

export default function ProfilePage() {
  const { data: session } = useSession();
  const [user, setUser] = useState<any>(null);
  const [diary, setDiary] = useState<DiaryEntry[]>([]);
  const [followedActors, setFollowedActors] = useState<any[]>([]);
  const [starredArtists, setStarredArtists] = useState<Array<{ id: string; name: string; avatar?: string }>>([]);
  const [likedAlbums, setLikedAlbums] = useState<MusicAlbum[]>([]);
  const [listenedAlbums, setListenedAlbums] = useState<MusicAlbum[]>([]);
  const [musicTab, setMusicTab] = useState<'liked' | 'listened'>('liked');
  const [soundtracksCount, setSoundtracksCount] = useState(0);
  const [readBooksCount, setReadBooksCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  const loadMusicAlbums = async () => {
    const readIds = (key: string) => {
      try {
        const stored = JSON.parse(localStorage.getItem(key) || '[]');
        return Array.isArray(stored) ? stored.map(String).filter(Boolean) : [];
      } catch {
        return [];
      }
    };

    const likedIds = readIds('liked_albums');
    const listenedIds = readIds('watched_albums');
    setSoundtracksCount(Array.from(new Set([...likedIds, ...listenedIds])).length);

    const lookupAlbums = async (ids: string[]) => {
      if (ids.length === 0) return [] as MusicAlbum[];
      const uniqueIds = Array.from(new Set(ids)).slice(0, 20);
      const res = await fetch(`https://itunes.apple.com/lookup?id=${uniqueIds.join(',')}&entity=song`);
      if (!res.ok) return [] as MusicAlbum[];
      const json = await res.json();
      const albums = (json.results || [])
        .filter((item: any) => item.wrapperType === 'collection')
        .map((item: any) => ({
          id: item.collectionId,
          title: item.collectionName,
          artistName: item.artistName,
          artworkUrl: item.artworkUrl100 ? item.artworkUrl100.replace('100x100bb.jpg', '600x600bb.jpg') : null,
          releaseDate: item.releaseDate,
        }));
      return albums as MusicAlbum[];
    };

    try {
      const [liked, listened] = await Promise.all([lookupAlbums(likedIds), lookupAlbums(listenedIds)]);
      setLikedAlbums(liked);
      setListenedAlbums(listened);
    } catch (error) {
      console.warn('Failed to load music albums for profile:', error);
      setLikedAlbums([]);
      setListenedAlbums([]);
    }
  };

  const loadProfileData = async () => {
    setLoading(true);
    const token = localStorage.getItem('cultpop_token');
    if (!token) {
      router.push('/auth');
      return;
    }
    try {
      // 1. Fetch Diary Log
      const dyRes = await fetch(`${API_URL}/api/diary`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (dyRes.ok) {
        const dyData = await dyRes.json();
        setDiary(dyData);
      }

      // 2. Fetch Followed Actors
      const actRes = await fetch(`${API_URL}/api/actors/followed`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (actRes.ok) {
        const actData = await actRes.json();
        setFollowedActors(actData);
      }
    } catch (e) {
      console.error('Failed to load profile details:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const loadBooks = () => {
      try {
        const savedBooks = JSON.parse(localStorage.getItem('watched_books') || '[]');
        setReadBooksCount(Array.isArray(savedBooks) ? savedBooks.length : 0);
      } catch {
        setReadBooksCount(0);
      }
    };
    loadBooks();

    const saved = localStorage.getItem('cultpop_user');
    if (saved) {
      setUser(JSON.parse(saved));
      const savedArtists = localStorage.getItem('followed_creators_data');
      if (savedArtists) {
        try {
          const parsed = JSON.parse(savedArtists);
          setStarredArtists(Array.isArray(parsed) ? parsed : []);
        } catch {
          setStarredArtists([]);
        }
      }
    } else {
      router.push('/auth');
    }

    const handleStorage = () => {
      loadBooks();
      const saved = localStorage.getItem('cultpop_user');
      if (!saved) {
        router.push('/auth');
      } else {
        setUser(JSON.parse(saved));
        const savedArtists = localStorage.getItem('followed_creators_data');
        if (savedArtists) {
          try {
            const parsed = JSON.parse(savedArtists);
            setStarredArtists(Array.isArray(parsed) ? parsed : []);
          } catch {
            setStarredArtists([]);
          }
        }
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [router]);

  useEffect(() => {
    if (user) {
      loadProfileData();
      loadMusicAlbums();
    }
  }, [user]);

  if (loading || !user) {
    return (
      <div className="min-h-screen bg-zinc-950 text-white pb-20">
        <div className="w-full py-12 px-6 lg:px-12 animate-pulse">
          <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center gap-6">
            <div className="w-24 h-24 rounded-full bg-white/5" />
            <div className="space-y-3 flex-grow">
              <div className="h-8 w-48 bg-white/5 rounded" />
              <div className="h-4 w-64 bg-white/5 rounded" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-white pb-20 animate-fadeIn">
      {/* Top Banner / Avatar Card */}
      <div className="w-full py-12 px-6 lg:px-12 bg-zinc-900/10">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex flex-col md:flex-row items-center gap-6 text-center md:text-left">
            <div className="w-24 h-24 rounded-full bg-gradient-to-tr from-[#E8FF00] to-yellow-500 flex items-center justify-center shadow-2xl">
              <span className="text-4xl font-black text-black">{user.avatar}</span>
            </div>
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-3 justify-center md:justify-start">
                <h1 className="text-3xl font-black tracking-tight">{user.username}</h1>
                <Link 
                  href="/settings" 
                  className="p-1.5 bg-white/5 hover:bg-white/10 rounded-full border border-white/10 text-gray-400 hover:text-white transition-colors cursor-pointer"
                  title="Account Settings"
                >
                  <Settings className="w-4 h-4" />
                </Link>
              </div>
              <p className="text-sm text-zinc-400">Curator & Library Custodian</p>
              
              {/* Linked Accounts Badges (Shrunk to inline text list) */}
              <div className="text-[11px] text-zinc-400 flex flex-wrap items-center justify-center md:justify-start gap-3 mt-3">
                <span>✓ CultPop Active</span>
                {session?.provider === 'google' && <span>✓ Google Connected</span>}
                {session?.provider === 'spotify' && <span>✓ Spotify Connected</span>}
                <span>✓ Letterboxd Linked</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Stat Metrics Row (Scaled Down Cards) */}
      <div className="max-w-6xl mx-auto px-6 lg:px-12 mt-6">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="p-3 bg-zinc-900/60 border border-zinc-800/60 rounded-xl text-center md:text-left">
            <span className="block text-2xl font-bold text-white">{diary.length}</span>
            <span className="text-xs text-zinc-400 font-medium flex items-center justify-center md:justify-start gap-1">
              <Eye size={12} /> Films Watched
            </span>
          </div>
          <div className="p-3 bg-zinc-900/60 border border-zinc-800/60 rounded-xl text-center md:text-left">
            <span className="block text-2xl font-bold text-white">{soundtracksCount}</span>
            <span className="text-xs text-zinc-400 font-medium flex items-center justify-center md:justify-start gap-1">
              <Music size={12} /> Soundtracks Logged
            </span>
          </div>
          <div className="p-3 bg-zinc-900/60 border border-zinc-800/60 rounded-xl text-center md:text-left">
            <span className="block text-2xl font-bold text-white">{readBooksCount}</span>
            <span className="text-xs text-zinc-400 font-medium flex items-center justify-center md:justify-start gap-1">
              <BookOpen size={12} /> Books Read
            </span>
          </div>
          <div className="p-3 bg-zinc-900/60 border border-zinc-800/60 rounded-xl text-center md:text-left">
            <span className="block text-2xl font-bold text-white">{followedActors.length}</span>
            <span className="text-xs text-zinc-400 font-medium flex items-center justify-center md:justify-start gap-1">
              <Users size={12} /> Creators Followed
            </span>
          </div>
        </div>
      </div>

      {/* Curator Log Feed */}
      <div className="max-w-6xl mx-auto px-6 lg:px-12 mt-12 grid grid-cols-1 lg:grid-cols-3 gap-12">
        {/* Left Side: Curator Log Feed */}
        <div className="lg:col-span-2 space-y-6">
          <h2 className="text-xs font-black uppercase tracking-widest text-zinc-500 flex items-center gap-2">
            <Eye className="w-4 h-4 text-[#E8FF00]" /> Curator Log Timeline
          </h2>

          {diary.length > 0 ? (
            <div className="space-y-4">
              {diary.map((entry) => (
                <div key={entry._id} className="flex gap-4 p-4 bg-zinc-900/30 border border-white/5 hover:border-white/10 rounded-xl transition-all duration-300">
                  {entry.poster_path ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img 
                      src={entry.poster_path.startsWith('http') ? entry.poster_path : `https://image.tmdb.org/t/p/w92${entry.poster_path}`} 
                      alt={entry.title} 
                      className="w-12 h-18 object-cover rounded-lg bg-black/30 flex-shrink-0"
                    />
                  ) : (
                    <div className="w-12 h-18 bg-white/5 border border-white/10 flex items-center justify-center text-[9px] uppercase font-bold text-center px-1 flex-shrink-0 rounded-lg">
                      {entry.title}
                    </div>
                  )}
                  <div className="flex-grow min-w-0">
                    <div className="flex justify-between items-start gap-4">
                      <Link href={`/movie/${entry.movieId}`} className="font-bold text-sm text-white hover:text-[#E8FF00] transition-colors truncate">
                        {entry.title}
                      </Link>
                      <span className="text-[10px] text-zinc-500">{new Date(entry.watchedAt).toLocaleDateString()}</span>
                    </div>

                    {entry.userRating && (
                      <span className="inline-block text-[9px] font-black uppercase tracking-wider bg-[#E8FF00]/10 text-[#E8FF00] px-2 py-0.5 rounded mt-1.5">
                        ⚡ Rating {entry.userRating}
                      </span>
                    )}

                    {entry.reviewContent && (
                      <p className="text-xs text-zinc-400 mt-2 line-clamp-2 italic leading-relaxed">&ldquo;{entry.reviewContent}&rdquo;</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-16 bg-white/5 border border-white/10 rounded-xl">
              <span className="text-3xl mb-2 opacity-35">👁</span>
              <p className="text-xs text-zinc-500">Your diary is empty. Mark movies as Watched to build your history.</p>
            </div>
          )}

          {/* Letterboxd Diary Integration */}
          <div className="mt-8">
            <LetterboxdDiary />
          </div>
        </div>

        {/* Right Side: Followed Creators */}
        <div className="lg:col-span-1 space-y-6">
          <h2 className="text-xs font-black uppercase tracking-widest text-zinc-500 flex items-center gap-2">
            <Users className="w-4 h-4 text-[#E8FF00]" /> Creators Followed
          </h2>

          {followedActors.length > 0 ? (
            <div className="grid grid-cols-2 gap-4">
              {followedActors.map((actor) => (
                <Link
                  key={actor.actorId}
                  href={`/person/${actor.actorId}`}
                  className="flex flex-col items-center justify-center p-4 bg-zinc-900/30 border border-white/5 hover:border-white/10 hover:scale-102 transform duration-300 rounded-xl text-center cursor-pointer"
                >
                  {actor.profile_path ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img 
                      src={`https://image.tmdb.org/t/p/w185${actor.profile_path}`} 
                      alt={actor.name} 
                      className="w-16 h-16 rounded-full object-cover border border-white/10 mb-2"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-xs font-bold text-white/40 mb-2">
                      {actor.name[0]}
                    </div>
                  )}
                  <span className="font-bold text-xs text-white truncate w-full">{actor.name}</span>
                </Link>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 bg-white/5 border border-white/10 rounded-xl">
              <span className="text-2xl mb-1.5 opacity-35">🎬</span>
              <p className="text-xs text-zinc-500">No followed creators yet.</p>
            </div>
          )}

          <h2 className="text-xs font-black uppercase tracking-widest text-zinc-500 flex items-center gap-2 pt-4">
            <Music className="w-4 h-4 text-[#E8FF00]" /> Starred Artists
          </h2>

          {starredArtists.length > 0 ? (
            <div className="space-y-3">
              {starredArtists.map((artist) => (
                <Link
                  key={artist.id}
                  href={`/music/artist/${artist.id}`}
                  className="flex items-center gap-3 p-3 bg-zinc-900/30 border border-white/5 hover:border-white/10 rounded-xl transition-colors"
                >
                  <div className="w-12 h-12 rounded-full overflow-hidden bg-zinc-800 shrink-0 border border-zinc-700/70">
                    {artist.avatar ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img src={artist.avatar} alt={artist.name} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-white/40 text-sm font-bold">
                        {artist.name?.[0] || 'A'}
                      </div>
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white truncate">{artist.name}</p>
                    <p className="text-[11px] text-zinc-500 uppercase tracking-wider">Open artist page</p>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 bg-white/5 border border-white/10 rounded-xl">
              <span className="text-2xl mb-1.5 opacity-35">🎵</span>
              <p className="text-xs text-zinc-500">Star artists from the music pages to build a showcase here.</p>
            </div>
          )}

          <div className="pt-4">
            <div className="flex items-center justify-between gap-3 mb-3">
              <h2 className="text-xs font-black uppercase tracking-widest text-zinc-500 flex items-center gap-2">
                <Music className="w-4 h-4 text-[#E8FF00]" /> Music Library
              </h2>
              <div className="inline-flex rounded-full border border-white/5 bg-zinc-900/70 p-1 text-[10px] font-bold uppercase tracking-wider">
                <button
                  onClick={() => setMusicTab('liked')}
                  className={`rounded-full px-3 py-1 transition-colors ${musicTab === 'liked' ? 'bg-zinc-800/80 text-white' : 'text-white/45'}`}
                >
                  Likes
                </button>
                <button
                  onClick={() => setMusicTab('listened')}
                  className={`rounded-full px-3 py-1 transition-colors ${musicTab === 'listened' ? 'bg-zinc-800/80 text-white' : 'text-white/45'}`}
                >
                  Listened
                </button>
              </div>
            </div>

            {(musicTab === 'liked' ? likedAlbums : listenedAlbums).length > 0 ? (
              <div className="grid grid-cols-2 gap-3">
                {(musicTab === 'liked' ? likedAlbums : listenedAlbums).map((album) => (
                  <Link
                    key={`${musicTab}-${album.id}`}
                    href={`/music/album/${album.id}`}
                    className="group rounded-xl border border-white/5 bg-zinc-900/30 p-2 transition-colors hover:border-white/10"
                  >
                    <div className="aspect-square overflow-hidden rounded-lg bg-zinc-950">
                      {album.artworkUrl ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img src={album.artworkUrl} alt={album.title} className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300" />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-zinc-700 text-xs uppercase text-center px-2">
                          {album.title}
                        </div>
                      )}
                    </div>
                    <div className="mt-2 min-w-0">
                      <h3 className="truncate text-xs font-semibold text-white group-hover:text-[#E8FF00] transition-colors">{album.title}</h3>
                      <p className="truncate text-[11px] text-zinc-500">{album.artistName}</p>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="text-center py-10 bg-white/5 border border-white/10 rounded-xl">
                <span className="text-2xl mb-1.5 opacity-35">🎶</span>
                <p className="text-xs text-zinc-500">Your {musicTab === 'liked' ? 'liked' : 'listened'} albums will appear here.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
