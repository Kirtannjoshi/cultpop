'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Settings, Film, Music, BookOpen, Gamepad2, Camera, Edit3, Star, Sparkles, ChevronRight } from 'lucide-react';
import { useSession } from 'next-auth/react';
import { API_URL } from '@/lib/config';
import { Rating } from '@/components/Rating';
import { ProfileEditModal } from '@/components/ProfileEditModal';

interface ActivityItem {
  id: string;
  mediaId: string | number;
  title: string;
  posterUrl?: string;
  type: 'movie' | 'tv' | 'music' | 'book' | 'game';
  userRating?: number;
  reviewContent?: string;
  loggedAt: string;
}

export default function ProfilePage() {
  const { data: session } = useSession();
  const [user, setUser] = useState<any>(null);
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [timelineFilter, setTimelineFilter] = useState<'all' | 'movie' | 'game' | 'music' | 'book'>('all');
  const router = useRouter();

  const loadProfileActivities = async () => {
    setLoading(true);
    const token = localStorage.getItem('cultpop_token');
    if (!token) {
      router.push('/auth');
      return;
    }

    try {
      const items: ActivityItem[] = [];
      const mediaMeta = JSON.parse(localStorage.getItem('cultpop_media_metadata') || '{}');

      // 1. Fetch Diary from Backend (Movies & TV)
      const dyRes = await fetch(`${API_URL}/api/diary`, {
        headers: { Authorization: `Bearer ${token}` }
      }).catch(() => null);

      if (dyRes && dyRes.ok) {
        const dyData = await dyRes.json();
        dyData.forEach((entry: any) => {
          const rawPoster = entry.moviePoster || entry.poster_path;
          const posterUrl = rawPoster
            ? (rawPoster.startsWith('/') ? `https://image.tmdb.org/t/p/w300${rawPoster}` : rawPoster)
            : undefined;

          items.push({
            id: entry._id || `dy-${entry.movieId}`,
            mediaId: entry.movieId,
            title: entry.movieTitle || entry.title,
            posterUrl,
            type: entry.isTv ? 'tv' : 'movie',
            userRating: entry.userRating,
            reviewContent: entry.reviewContent,
            loggedAt: entry.watchedAt || new Date().toISOString()
          });
        });
      }

      const ratedGames = JSON.parse(localStorage.getItem('rated_games') || '{}');
      const ratedBooks = JSON.parse(localStorage.getItem('rated_books') || '{}');
      const ratedMusic = JSON.parse(localStorage.getItem('rated_music') || '{}');
      const reviewsStore = JSON.parse(localStorage.getItem('cultpop_reviews') || '{}');

      // 2. Fetch Music (watched_albums)
      const musicIds = JSON.parse(localStorage.getItem('watched_albums') || '[]');
      musicIds.forEach((id: string, index: number) => {
        const meta = mediaMeta[String(id)];
        const rev = reviewsStore[`music_${id}`];
        items.push({
          id: `mus-${id}-${index}`,
          mediaId: id,
          title: meta?.title || `Album #${id}`,
          posterUrl: meta?.posterUrl,
          type: 'music',
          userRating: ratedMusic[String(id)] || (rev?.rating ?? undefined),
          reviewContent: rev?.review,
          loggedAt: rev?.date || new Date(Date.now() - (index + 1) * 86400000).toISOString()
        });
      });

      // 3. Fetch Books (watched_books)
      const bookIds = JSON.parse(localStorage.getItem('watched_books') || '[]');
      bookIds.forEach((id: string, index: number) => {
        const meta = mediaMeta[String(id)];
        const rev = reviewsStore[`book_${id}`];
        items.push({
          id: `bk-${id}-${index}`,
          mediaId: id,
          title: meta?.title || `Book #${id}`,
          posterUrl: meta?.posterUrl,
          type: 'book',
          userRating: ratedBooks[String(id)] || (rev?.rating ?? undefined),
          reviewContent: rev?.review,
          loggedAt: rev?.date || new Date(Date.now() - (index + 2) * 86400000).toISOString()
        });
      });

      // 4. Fetch Games (watched_games)
      const gameIds = JSON.parse(localStorage.getItem('watched_games') || '[]');
      gameIds.forEach((id: string, index: number) => {
        const meta = mediaMeta[String(id)];
        const rev = reviewsStore[`game_${id}`];
        items.push({
          id: `gm-${id}-${index}`,
          mediaId: id,
          title: meta?.title || `Game #${id}`,
          posterUrl: meta?.posterUrl,
          type: 'game',
          userRating: ratedGames[String(id)] || (rev?.rating ?? undefined),
          reviewContent: rev?.review,
          loggedAt: rev?.date || new Date(Date.now() - (index + 3) * 86400000).toISOString()
        });
      });

      // Sort chronologically descending
      items.sort((a, b) => new Date(b.loggedAt).getTime() - new Date(a.loggedAt).getTime());
      setActivities(items);

    } catch (e) {
      console.error('Failed to load profile timeline:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const saved = localStorage.getItem('cultpop_user');
    if (saved) {
      try {
        setUser(JSON.parse(saved));
      } catch {
        router.push('/auth');
      }
    } else {
      router.push('/auth');
    }

    const handleStorage = () => {
      const current = localStorage.getItem('cultpop_user');
      if (!current) router.push('/auth');
      else {
        try {
          setUser(JSON.parse(current));
        } catch {}
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [router]);

  useEffect(() => {
    if (user) {
      loadProfileActivities();
    }
  }, [user]);

  // Derived counts
  const moviesCount = activities.filter(a => a.type === 'movie' || a.type === 'tv').length;
  const musicCount = activities.filter(a => a.type === 'music').length;
  const booksCount = activities.filter(a => a.type === 'book').length;
  const gamesCount = activities.filter(a => a.type === 'game').length;

  const filteredActivities = activities.filter(a => {
    if (timelineFilter === 'all') return true;
    if (timelineFilter === 'movie') return a.type === 'movie' || a.type === 'tv';
    return a.type === timelineFilter;
  });

  if (loading || !user) {
    return (
      <div className="min-h-screen bg-[#0B0A09] text-[#F4EFEA] flex items-center justify-center">
        <div className="flex flex-col items-center gap-2">
          <div className="w-8 h-8 rounded-full border-2 border-t-[#FF4B2B] border-[#241F1A] animate-spin" />
          <span className="text-xs text-[#9E968B] font-mono">Loading profile...</span>
        </div>
      </div>
    );
  }

  const defaultBannerGradient = 'bg-gradient-to-r from-[#0B0A09] via-[#141210] to-[#241F1A]';
  const bannerStyle = user.bannerUrl ? {} : {};

  return (
    <div className="min-h-screen bg-[#0B0A09] text-[#F4EFEA] pb-24 animate-fadeIn">
      
      {/* Profile Wall Banner */}
      <div className="relative w-full h-36 sm:h-48 md:h-56 overflow-hidden border-b border-[#241F1A]">
        {user.bannerUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={user.bannerUrl} alt="Wall" className="w-full h-full object-cover" />
        ) : (
          <div className={`w-full h-full ${user.bannerGradient || defaultBannerGradient}`} />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0B0A09] via-transparent to-black/20" />

        {/* Change Wall Button */}
        <button
          onClick={() => setIsEditModalOpen(true)}
          className="absolute top-4 right-4 z-10 flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-black/60 hover:bg-black/80 backdrop-blur-md text-[11px] font-semibold text-[#F4EFEA] border border-white/10 transition-colors cursor-pointer"
        >
          <Camera size={13} />
          <span className="hidden sm:inline">Customize Wall</span>
        </button>
      </div>

      {/* Profile Info Header */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="relative -mt-14 sm:-mt-16 flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#241F1A]">
          
          {/* Avatar + Name */}
          <div className="flex items-end gap-4">
            <div className="relative group shrink-0">
              <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl overflow-hidden bg-[#141210] border-2 border-[#241F1A] shadow-xl flex items-center justify-center">
                {user.avatar && (user.avatar.startsWith('http') || user.avatar.startsWith('data:')) ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={user.avatar} alt={user.username} className="w-full h-full object-cover" />
                ) : (
                  <div className="text-2xl sm:text-3xl font-extrabold text-[#FF4B2B]">
                    {user.avatar || user.username[0]?.toUpperCase() || 'U'}
                  </div>
                )}
              </div>
              <button
                onClick={() => setIsEditModalOpen(true)}
                className="absolute inset-0 rounded-2xl bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white cursor-pointer"
                title="Change Avatar"
              >
                <Camera size={18} />
              </button>
            </div>

            <div className="space-y-1 mb-1">
              <div className="flex items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#F4EFEA] font-display">
                  {user.username}
                </h1>
                {user.role === 'admin' && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-[#FF4B2B]/10 border border-[#FF4B2B]/30 text-[#FF4B2B]">
                    Curator
                  </span>
                )}
              </div>
              {user.bio ? (
                <p className="text-xs text-[#9E968B] max-w-md line-clamp-2">
                  {user.bio}
                </p>
              ) : (
                <p className="text-xs text-[#9E968B]">
                  Cultural Explorer & Collector
                </p>
              )}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2 self-start sm:self-end">
            <button
              onClick={() => setIsEditModalOpen(true)}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#141210] hover:bg-[#1E1B17] border border-[#241F1A] hover:border-[#FF4B2B]/40 text-xs font-semibold text-[#F4EFEA] transition-colors cursor-pointer"
            >
              <Edit3 size={13} /> Edit Profile
            </button>
            <Link
              href="/settings"
              className="p-2 rounded-xl bg-[#141210] hover:bg-[#1E1B17] border border-[#241F1A] text-[#9E968B] hover:text-[#F4EFEA] transition-colors"
              title="Settings"
            >
              <Settings size={16} />
            </Link>
          </div>

        </div>

        {/* Minimal Stats Row (4 Mediums) */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 py-6">
          <div className="p-3.5 rounded-xl bg-[#141210] border border-[#241F1A] flex items-center gap-3">
            <div className="p-2 rounded-lg bg-blue-500/10 text-blue-400 shrink-0">
              <Film size={16} />
            </div>
            <div>
              <span className="text-lg font-bold text-[#F4EFEA] block leading-none font-mono">{moviesCount}</span>
              <span className="text-[11px] text-[#9E968B] mt-1 block">Films & TV</span>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-[#141210] border border-[#241F1A] flex items-center gap-3">
            <div className="p-2 rounded-lg bg-purple-500/10 text-purple-400 shrink-0">
              <Gamepad2 size={16} />
            </div>
            <div>
              <span className="text-lg font-bold text-[#F4EFEA] block leading-none font-mono">{gamesCount}</span>
              <span className="text-[11px] text-[#9E968B] mt-1 block">Video Games</span>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-[#141210] border border-[#241F1A] flex items-center gap-3">
            <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400 shrink-0">
              <Music size={16} />
            </div>
            <div>
              <span className="text-lg font-bold text-[#F4EFEA] block leading-none font-mono">{musicCount}</span>
              <span className="text-[11px] text-[#9E968B] mt-1 block">Albums</span>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-[#141210] border border-[#241F1A] flex items-center gap-3">
            <div className="p-2 rounded-lg bg-amber-500/10 text-amber-400 shrink-0">
              <BookOpen size={16} />
            </div>
            <div>
              <span className="text-lg font-bold text-[#F4EFEA] block leading-none font-mono">{booksCount}</span>
              <span className="text-[11px] text-[#9E968B] mt-1 block">Books</span>
            </div>
          </div>
        </div>

        {/* Media Artwork Rail (Recent entries) */}
        {activities.some(a => a.posterUrl) && (
          <div className="space-y-3 pb-8">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-[#9E968B]">
                Recent Logs
              </span>
              <Link href="/library" className="text-xs text-[#FF4B2B] hover:underline flex items-center gap-0.5">
                Full Library <ChevronRight size={12} />
              </Link>
            </div>
            <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide">
              {activities.filter(a => a.posterUrl).slice(0, 10).map((item) => {
                let mediaHref = `/movie/${item.mediaId}`;
                if (item.type === 'tv') mediaHref = `/tv/${item.mediaId}`;
                else if (item.type === 'game') mediaHref = `/game/${item.mediaId}`;
                else if (item.type === 'book') mediaHref = `/book/${item.mediaId}`;
                else if (item.type === 'music') mediaHref = `/music/album/${item.mediaId}`;

                const aspect = item.type === 'music' ? 'aspect-square w-20' : item.type === 'game' ? 'aspect-[3/4] w-20' : 'aspect-[2/3] w-20';

                return (
                  <Link
                    key={`shelf-${item.id}`}
                    href={mediaHref}
                    className="shrink-0 group rounded-xl overflow-hidden bg-[#141210] border border-[#241F1A] hover:border-[#FF4B2B]/60 transition-all hover:scale-103"
                    title={item.title}
                  >
                    <div className={`relative ${aspect} overflow-hidden bg-[#0B0A09]`}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.posterUrl}
                        alt={item.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        )}

        {/* Activity Timeline */}
        <div className="space-y-4 pt-2">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#241F1A] pb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-[#9E968B]">
              Activity History ({filteredActivities.length})
            </span>

            {/* Filter Tabs */}
            <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-hide">
              {[
                { id: 'all', label: 'All' },
                { id: 'movie', label: 'Cinema' },
                { id: 'game', label: 'Games' },
                { id: 'music', label: 'Music' },
                { id: 'book', label: 'Books' },
              ].map((filter) => (
                <button
                  key={filter.id}
                  onClick={() => setTimelineFilter(filter.id as any)}
                  className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors ${
                    timelineFilter === filter.id
                      ? 'bg-[#FF4B2B] text-[#0B0A09] font-bold'
                      : 'bg-[#141210] text-[#9E968B] hover:text-[#F4EFEA] border border-[#241F1A]'
                  }`}
                >
                  {filter.label}
                </button>
              ))}
            </div>
          </div>

          {filteredActivities.length > 0 ? (
            <div className="space-y-2.5">
              {filteredActivities.map((item) => {
                const CategoryIcon = {
                  movie: Film,
                  tv: Film,
                  music: Music,
                  book: BookOpen,
                  game: Gamepad2,
                }[item.type] || Film;

                let mediaHref = `/movie/${item.mediaId}`;
                if (item.type === 'tv') mediaHref = `/tv/${item.mediaId}`;
                else if (item.type === 'game') mediaHref = `/game/${item.mediaId}`;
                else if (item.type === 'book') mediaHref = `/book/${item.mediaId}`;
                else if (item.type === 'music') mediaHref = `/music/album/${item.mediaId}`;

                const thumbAspect = item.type === 'music' ? 'aspect-square w-12' : item.type === 'game' ? 'aspect-[3/4] w-11' : 'aspect-[2/3] w-11';

                return (
                  <div
                    key={item.id}
                    className="p-3 rounded-xl bg-[#141210] border border-[#241F1A] hover:border-[#FF4B2B]/40 transition-colors flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Link
                        href={mediaHref}
                        className="rounded-lg overflow-hidden bg-[#0B0A09] border border-[#241F1A] shrink-0 block"
                      >
                        {item.posterUrl ? (
                          <div className={`relative ${thumbAspect} overflow-hidden`}>
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={item.posterUrl}
                              alt={item.title}
                              className="w-full h-full object-cover"
                            />
                          </div>
                        ) : (
                          <div className="w-11 h-14 flex items-center justify-center text-[#FF4B2B] bg-[#0B0A09]">
                            <CategoryIcon size={16} />
                          </div>
                        )}
                      </Link>

                      <div className="min-w-0">
                        <Link href={mediaHref} className="text-xs font-bold text-[#F4EFEA] hover:text-[#FF4B2B] transition-colors truncate block">
                          {item.title}
                        </Link>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="text-[10px] text-[#9E968B] capitalize">{item.type}</span>
                          {item.userRating && (
                            <span className="text-[10px] text-amber-400 flex items-center gap-0.5 font-bold">
                              <Star size={9} fill="currentColor" /> {item.userRating}
                            </span>
                          )}
                          {item.reviewContent && (
                            <span className="text-[10px] text-[#9E968B] italic truncate max-w-[200px]">
                              &ldquo;{item.reviewContent}&rdquo;
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <span className="text-[10px] text-[#9E968B] font-mono shrink-0">
                      {new Date(item.loggedAt).toLocaleDateString()}
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-12 bg-[#141210] border border-[#241F1A] rounded-2xl p-6">
              <p className="text-xs text-[#9E968B]">No items logged in this category yet.</p>
              <Link href="/explore" className="inline-block mt-2 text-xs font-bold text-[#FF4B2B] hover:underline">
                Explore media →
              </Link>
            </div>
          )}
        </div>

      </div>

      {/* Profile Edit Modal */}
      {isEditModalOpen && (
        <ProfileEditModal
          user={user}
          isOpen={isEditModalOpen}
          onClose={() => setIsEditModalOpen(false)}
          onSave={(updated) => setUser(updated)}
        />
      )}

    </div>
  );
}
