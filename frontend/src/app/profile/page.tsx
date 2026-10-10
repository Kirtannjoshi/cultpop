'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Settings, Film, Music, BookOpen, Gamepad2, Calendar, Star, Eye } from 'lucide-react';
import { useSession } from 'next-auth/react';
import { API_URL } from '@/lib/config';
import { Rating } from '@/components/Rating';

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
  const router = useRouter();

  // Load all user activities derived from one single source query
  const loadProfileActivities = async () => {
    setLoading(true);
    const token = localStorage.getItem('cultpop_token');
    if (!token) {
      router.push('/auth');
      return;
    }

    try {
      const items: ActivityItem[] = [];

      // 1. Fetch Diary from Backend (Movies & TV)
      const dyRes = await fetch(`${API_URL}/api/diary`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (dyRes.ok) {
        const dyData = await dyRes.json();
        dyData.forEach((entry: any) => {
          items.push({
            id: entry._id || `dy-${entry.movieId}`,
            mediaId: entry.movieId,
            title: entry.movieTitle || entry.title,
            posterUrl: entry.moviePoster || entry.poster_path,
            type: entry.isTv ? 'tv' : 'movie',
            userRating: entry.userRating,
            reviewContent: entry.reviewContent,
            loggedAt: entry.watchedAt || new Date().toISOString()
          });
        });
      }

      // 2. Fetch Music (watched_albums from localStorage)
      const musicIds = JSON.parse(localStorage.getItem('watched_albums') || '[]');
      musicIds.forEach((id: string, index: number) => {
        items.push({
          id: `mus-${id}-${index}`,
          mediaId: id,
          title: `Album #${id}`,
          type: 'music',
          loggedAt: new Date(Date.now() - (index + 1) * 86400000).toISOString()
        });
      });

      // 3. Fetch Books (watched_books from localStorage)
      const bookIds = JSON.parse(localStorage.getItem('watched_books') || '[]');
      bookIds.forEach((id: string, index: number) => {
        items.push({
          id: `bk-${id}-${index}`,
          mediaId: id,
          title: `Book #${id}`,
          type: 'book',
          loggedAt: new Date(Date.now() - (index + 2) * 86400000).toISOString()
        });
      });

      // 4. Fetch Games (watched_games from localStorage)
      const gameIds = JSON.parse(localStorage.getItem('watched_games') || '[]');
      gameIds.forEach((id: string, index: number) => {
        items.push({
          id: `gm-${id}-${index}`,
          mediaId: id,
          title: `Game #${id}`,
          type: 'game',
          loggedAt: new Date(Date.now() - (index + 3) * 86400000).toISOString()
        });
      });

      // Sort all activities chronologically descending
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
      setUser(JSON.parse(saved));
    } else {
      router.push('/auth');
    }

    const handleStorage = () => {
      const saved = localStorage.getItem('cultpop_user');
      if (!saved) router.push('/auth');
      else {
        setUser(JSON.parse(saved));
        loadProfileActivities();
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

  // Derive counts per media type directly from single activities list so counts match timeline!
  const moviesCount = activities.filter(a => a.type === 'movie' || a.type === 'tv').length;
  const musicCount = activities.filter(a => a.type === 'music').length;
  const booksCount = activities.filter(a => a.type === 'book').length;
  const gamesCount = activities.filter(a => a.type === 'game').length;

  // Generate Activity Heatmap data (weeks of the past 3 months)
  const heatmapWeeks = Array.from({ length: 16 }).map((_, weekIdx) => {
    return Array.from({ length: 7 }).map((_, dayIdx) => {
      const dayOffset = (15 - weekIdx) * 7 + (6 - dayIdx);
      const targetDate = new Date();
      targetDate.setDate(targetDate.getDate() - dayOffset);
      const dateStr = targetDate.toISOString().split('T')[0];

      const count = activities.filter(a => a.loggedAt.startsWith(dateStr)).length;
      return { dateStr, count };
    });
  });

  if (loading || !user) {
    return (
      <div className="min-h-screen bg-[#0B0B0C] text-[#F2F2F0] flex items-center justify-center">
        <div className="text-xs text-[#A1A1A6] font-medium">Loading profile...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0B0B0C] text-[#F2F2F0] pb-24">
      {/* Header Profile Info */}
      <div className="w-full bg-[#141416] border-b border-[#26262A] py-10 px-4 sm:px-8">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-full bg-[#0B0B0C] border border-[#26262A] flex items-center justify-center text-xl font-extrabold text-[#D4F000]">
              {user.avatar || user.username[0].toUpperCase()}
            </div>
            <div>
              <h1 className="font-display text-2xl font-extrabold text-[#F2F2F0]">{user.username}</h1>
              <p className="text-xs text-[#A1A1A6] mt-0.5">Media Library Custodian</p>
            </div>
          </div>
          <Link
            href="/settings"
            className="p-2 rounded-[8px] bg-[#0B0B0C] border border-[#26262A] text-[#A1A1A6] hover:text-[#F2F2F0] transition-colors"
            title="Settings"
          >
            <Settings size={18} />
          </Link>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-8 mt-8 space-y-10">
        
        {/* Stat Tiles per media type INCLUDING Games */}
        <div>
          <span className="section-label block mb-3">Library Stats</span>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {/* Movies & TV */}
            <div className="p-4 bg-[#141416] border border-[#26262A] rounded-[12px] flex items-center gap-3">
              <div className="p-2.5 rounded-[8px] bg-[#0B0B0C] border border-[#26262A] text-[#D4F000]">
                <Film size={18} />
              </div>
              <div>
                <span className="font-display text-xl font-extrabold text-[#F2F2F0] block">{moviesCount}</span>
                <span className="text-xs text-[#A1A1A6]">Movies & TV</span>
              </div>
            </div>

            {/* Music */}
            <div className="p-4 bg-[#141416] border border-[#26262A] rounded-[12px] flex items-center gap-3">
              <div className="p-2.5 rounded-[8px] bg-[#0B0B0C] border border-[#26262A] text-[#D4F000]">
                <Music size={18} />
              </div>
              <div>
                <span className="font-display text-xl font-extrabold text-[#F2F2F0] block">{musicCount}</span>
                <span className="text-xs text-[#A1A1A6]">Music Albums</span>
              </div>
            </div>

            {/* Books */}
            <div className="p-4 bg-[#141416] border border-[#26262A] rounded-[12px] flex items-center gap-3">
              <div className="p-2.5 rounded-[8px] bg-[#0B0B0C] border border-[#26262A] text-[#D4F000]">
                <BookOpen size={18} />
              </div>
              <div>
                <span className="font-display text-xl font-extrabold text-[#F2F2F0] block">{booksCount}</span>
                <span className="text-xs text-[#A1A1A6]">Books Read</span>
              </div>
            </div>

            {/* Games */}
            <div className="p-4 bg-[#141416] border border-[#26262A] rounded-[12px] flex items-center gap-3">
              <div className="p-2.5 rounded-[8px] bg-[#0B0B0C] border border-[#26262A] text-[#D4F000]">
                <Gamepad2 size={18} />
              </div>
              <div>
                <span className="font-display text-xl font-extrabold text-[#F2F2F0] block">{gamesCount}</span>
                <span className="text-xs text-[#A1A1A6]">Games Played</span>
              </div>
            </div>
          </div>
        </div>

        {/* Activity Heatmap */}
        <div className="p-5 bg-[#141416] border border-[#26262A] rounded-[12px] space-y-3">
          <span className="section-label block">Activity Heatmap</span>
          <div className="overflow-x-auto scrollbar-hide py-1">
            <div className="flex gap-1.5 min-w-max">
              {heatmapWeeks.map((week, wIdx) => (
                <div key={wIdx} className="flex flex-col gap-1.5">
                  {week.map((day, dIdx) => {
                    let bgClass = 'bg-[#0B0B0C] border-[#26262A]';
                    if (day.count === 1) bgClass = 'bg-[#D4F000]/30 border-[#D4F000]/50';
                    else if (day.count === 2) bgClass = 'bg-[#D4F000]/70 border-[#D4F000]';
                    else if (day.count >= 3) bgClass = 'bg-[#D4F000] border-[#D4F000]';

                    return (
                      <div
                        key={dIdx}
                        className={`w-3.5 h-3.5 rounded-[3px] border ${bgClass} transition-colors`}
                        title={`${day.dateStr}: ${day.count} entries`}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Activity Timeline */}
        <div className="space-y-4">
          <span className="section-label block">Activity Timeline</span>

          {activities.length > 0 ? (
            <div className="space-y-3">
              {activities.map((item) => {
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

                return (
                  <div
                    key={item.id}
                    className="p-4 bg-[#141416] border border-[#26262A] rounded-[12px] flex items-start gap-4 hover:border-[#26262A] transition-colors"
                  >
                    <div className="w-10 h-10 rounded-[8px] bg-[#0B0B0C] border border-[#26262A] flex items-center justify-center text-[#D4F000] shrink-0">
                      <CategoryIcon size={18} />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <Link href={mediaHref} className="text-sm font-semibold text-[#F2F2F0] hover:text-[#D4F000] transition-colors truncate">
                          {item.title}
                        </Link>
                        <span className="text-xs text-[#A1A1A6] whitespace-nowrap">
                          {new Date(item.loggedAt).toLocaleDateString()}
                        </span>
                      </div>

                      {item.userRating && (
                        <div className="mt-1">
                          <Rating rating={item.userRating} size="sm" />
                        </div>
                      )}

                      {item.reviewContent && (
                        <p className="text-xs text-[#A1A1A6] mt-2 italic line-clamp-2">
                          &ldquo;{item.reviewContent}&rdquo;
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="p-8 text-center bg-[#141416] border border-[#26262A] rounded-[12px]">
              <p className="text-xs text-[#A1A1A6]">No activity recorded yet. Start logging movies, games, music, or books.</p>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
