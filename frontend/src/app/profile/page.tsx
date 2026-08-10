'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Settings, Film, Eye, Users } from 'lucide-react';
import { useSession } from 'next-auth/react';
import { API_URL } from '../../lib/config';

interface DiaryEntry {
  _id: string;
  movieId: number;
  title: string;
  poster_path?: string;
  userRating?: number;
  reviewContent?: string;
  watchedAt: string;
}

export default function ProfilePage() {
  const { data: session } = useSession();
  const [user, setUser] = useState<any>(null);
  const [diary, setDiary] = useState<DiaryEntry[]>([]);
  const [followedActors, setFollowedActors] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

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
      loadProfileData();
    }
  }, [user]);

  if (loading || !user) {
    return (
      <div className="min-h-screen bg-[#111111] text-white pb-20">
        <div className="w-full bg-[#181818] border-b border-white/5 py-12 px-6 lg:px-12 animate-pulse">
          <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center gap-6">
            <div className="w-24 h-24 rounded-full bg-white/5 border border-white/10" />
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
    <div className="min-h-screen bg-[#111111] text-white pb-20 animate-fadeIn">
      {/* Header Profile Info */}
      <div className="w-full bg-[#181818] border-b border-white/5 py-12 px-6 lg:px-12">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex flex-col md:flex-row items-center gap-6 text-center md:text-left">
            <div className="w-24 h-24 rounded-full bg-gradient-to-tr from-[#E8FF00] to-yellow-500 flex items-center justify-center border-2 border-white/10 shadow-2xl">
              <span className="text-4xl font-black text-black">{user.avatar}</span>
            </div>
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-3 justify-center md:justify-start">
                <h1 className="text-3xl font-black tracking-tight">{user.username}</h1>
                <Link 
                  href="/settings" 
                  className="p-1.5 bg-white/5 hover:bg-white/10 rounded-full border border-white/10 text-gray-400 hover:text-white transition-colors"
                  title="Account Settings"
                >
                  <Settings className="w-4 h-4" />
                </Link>
              </div>
              <p className="text-sm text-gray-400">Cinematic library custodian</p>
              
              {/* Linked Accounts Badges */}
              {(session?.provider === 'spotify' || session?.provider === 'google') && (
                <div className="flex items-center gap-2 mt-3 flex-wrap justify-center md:justify-start">
                  {session?.provider === 'spotify' && (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[#1DB954]/10 border border-[#1DB954]/20 text-[#1DB954] shadow-sm animate-fadeIn">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#1DB954] animate-pulse" />
                      Spotify Connected
                    </span>
                  )}
                  {session?.provider === 'google' && (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-blue-500/10 border border-blue-500/20 text-blue-400 shadow-sm animate-fadeIn">
                      <span className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse" />
                      Google Connected
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="flex gap-8 text-center bg-black/20 p-4 rounded-lg border border-white/5">
            <div>
              <span className="block text-2xl font-black text-[#E8FF00]">{diary.length}</span>
              <span className="text-[10px] text-gray-500 uppercase font-bold tracking-wider">Films Watched</span>
            </div>
            <div className="border-l border-white/10" />
            <div>
              <span className="block text-2xl font-black text-white">{followedActors.length}</span>
              <span className="text-[10px] text-gray-500 uppercase font-bold tracking-wider">Creators followed</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Grid Content */}
      <div className="max-w-6xl mx-auto px-6 lg:px-12 mt-12 grid grid-cols-1 lg:grid-cols-3 gap-12">
        {/* Left Side: Diary History */}
        <div className="lg:col-span-2 space-y-6">
          <h2 className="text-base font-bold uppercase tracking-widest text-white/50 flex items-center gap-2">
            <Eye className="w-5 h-5 text-[#E8FF00]" /> Diary Log
          </h2>

          {diary.length > 0 ? (
            <div className="space-y-4">
              {diary.map((entry) => (
                <div key={entry._id} className="flex gap-4 p-4 bg-[#181818]/60 border border-white/5 hover:border-white/10 rounded transition-all">
                  {entry.poster_path ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img 
                      src={entry.poster_path.startsWith('http') ? entry.poster_path : `https://image.tmdb.org/t/p/w92${entry.poster_path}`} 
                      alt={entry.title} 
                      className="w-12 h-18 object-cover rounded bg-black/30 flex-shrink-0"
                    />
                  ) : (
                    <div className="w-12 h-18 bg-white/5 border border-white/10 flex items-center justify-center text-[9px] uppercase font-bold text-center px-1 flex-shrink-0">
                      {entry.title}
                    </div>
                  )}
                  <div className="flex-grow min-w-0">
                    <div className="flex justify-between items-start gap-4">
                      <Link href={`/movie/${entry.movieId}`} className="font-bold text-sm text-white hover:text-[#E8FF00] transition-colors truncate">
                        {entry.title}
                      </Link>
                      <span className="text-[10px] text-gray-500">{new Date(entry.watchedAt).toLocaleDateString()}</span>
                    </div>

                    {entry.userRating && (
                      <span className="inline-block text-[9px] font-black uppercase tracking-wider bg-[#E8FF00]/10 text-[#E8FF00] px-2 py-0.5 rounded mt-1.5">
                        ⚡ Rating {entry.userRating}
                      </span>
                    )}

                    {entry.reviewContent && (
                      <p className="text-xs text-gray-400 mt-2 line-clamp-2 italic leading-relaxed">&ldquo;{entry.reviewContent}&rdquo;</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-16 bg-white/5 border border-white/10 rounded-lg">
              <span className="text-3xl mb-2 opacity-35">👁</span>
              <p className="text-xs text-gray-500">Your diary is empty. Mark movies as Watched to build your history.</p>
            </div>
          )}
        </div>

        {/* Right Side: Followed Creators */}
        <div className="lg:col-span-1 space-y-6">
          <h2 className="text-base font-bold uppercase tracking-widest text-white/50 flex items-center gap-2">
            <Users className="w-5 h-5 text-[#E8FF00]" /> Creators Followed
          </h2>

          {followedActors.length > 0 ? (
            <div className="grid grid-cols-2 gap-4">
              {followedActors.map((actor) => (
                <Link
                  key={actor.actorId}
                  href={`/person/${actor.actorId}`}
                  className="flex flex-col items-center justify-center p-4 bg-[#181818]/60 border border-white/5 hover:border-white/10 hover:scale-102 transform duration-200 rounded text-center"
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
            <div className="text-center py-12 bg-white/5 border border-white/10 rounded-lg">
              <span className="text-2xl mb-1.5 opacity-35">🎬</span>
              <p className="text-xs text-gray-500">No followed creators yet.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
