'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Settings, Film, Music, BookOpen, Gamepad2, Camera, Edit3, Star, ChevronRight, Users, X } from 'lucide-react';
import { useSession } from 'next-auth/react';
import { API_URL } from '@/lib/config';
import { ProfileEditModal } from '@/components/ProfileEditModal';
import { useTheme } from '@/components/ThemeProvider';
import { getProfilePatternDataUri, generateFallbackAvatarSvg, ProfileBgPattern } from '@/lib/utils/profilePatterns';
import { getSafePosterUrl } from '@/lib/utils/movieImage';
import {
  FollowedArtist,
  getLocalFollowedArtists,
  syncFollowedArtistsFromBackend,
  unfollowArtistById,
  FOLLOWED_ARTISTS_EVENT,
} from '@/lib/services/followedArtistsService';
import {
  getCachedContentMeta,
  resolveContentBatch,
  formatActivityDescription,
  EntertainmentContentType,
} from '@/lib/services/contentResolver';
import { trackingService } from '@/lib/services/trackingService';
import { FriendUser, toggleFollowUser } from '@/lib/services/friendsService';

interface ActivityItem {
  id: string;
  mediaId: string | number;
  title: string;
  creator?: string | null;
  releaseYear?: string | null;
  posterUrl?: string;
  type: 'movie' | 'tv' | 'music' | 'book' | 'game';
  userRating?: number;
  reviewContent?: string;
  loggedAt: string;
}

export default function ProfilePage() {
  const { data: session, status } = useSession();
  const { resolvedTheme } = useTheme();
  const [user, setUser] = useState<any>(null);
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [followedArtists, setFollowedArtists] = useState<FollowedArtist[]>([]);
  const [followingList, setFollowingList] = useState<FriendUser[]>([]);
  const [followersList, setFollowersList] = useState<FriendUser[]>([]);
  const [socialTab, setSocialTab] = useState<'friends' | 'followers' | 'following' | 'artists'>('artists');
  const [friendsStats, setFriendsStats] = useState({ following: 0, followers: 0 });
  const [loading, setLoading] = useState(true);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [timelineFilter, setTimelineFilter] = useState<'all' | 'movie' | 'game' | 'music' | 'book'>('all');
  const router = useRouter();

  const loadProfileActivities = async () => {
    setLoading(true);
    const token = localStorage.getItem('cultpop_token');
    if (!token && status !== 'authenticated') {
      router.push('/auth');
      return;
    }

    try {
      const items: ActivityItem[] = [];
      const mediaMeta = JSON.parse(localStorage.getItem('cultpop_media_metadata') || '{}');

      // 1. Fetch Diary from Backend (Movies & TV)
      const dyRes = token && token !== 'nextauth_session'
        ? await fetch(`${API_URL}/api/diary`, {
            headers: { Authorization: `Bearer ${token}` }
          }).catch(() => null)
        : null;

      if (dyRes && dyRes.ok) {
        const dyData = await dyRes.json();
        dyData.forEach((entry: any) => {
          const rawPoster = entry.moviePoster || entry.poster_path;
          const isMusicEntry =
            entry.mediaType === 'music' ||
            String(rawPoster || '').includes('mzstatic.com') ||
            (Array.isArray(entry.genres) && entry.genres.some((g: any) => Number(g?.id) === 9999));
          const posterUrl = rawPoster
            ? (rawPoster.startsWith('/') ? `https://image.tmdb.org/t/p/w300${rawPoster}` : rawPoster)
            : undefined;

          items.push({
            id: entry._id || `dy-${entry.movieId}`,
            mediaId: entry.movieId,
            title: entry.movieTitle || entry.title,
            posterUrl,
            type: isMusicEntry ? 'music' : entry.isTv ? 'tv' : 'movie',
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

      // 2. Fetch Music (watched_albums) — resolve real title & artist, never display raw IDs
      const unresolvedQueue: Array<{ id: string | number; type: EntertainmentContentType }> = [];
      const musicIds = JSON.parse(localStorage.getItem('watched_albums') || '[]');
      musicIds.forEach((id: string, index: number) => {
        const meta = mediaMeta[String(id)] || getCachedContentMeta(id);
        const rev = reviewsStore[`music_${id}`];
        const resolvedTitle = meta?.title || rev?.title || '';
        const resolvedCreator = meta?.creator || meta?.artistName || rev?.artistName || null;
        if (!resolvedTitle || !resolvedCreator) {
          unresolvedQueue.push({ id, type: 'music' });
        }
        items.push({
          id: `mus-${id}-${index}`,
          mediaId: id,
          title: resolvedTitle || 'Music Album',
          creator: resolvedCreator,
          releaseYear: meta?.releaseYear || null,
          posterUrl: meta?.posterUrl || meta?.artworkUrl,
          type: 'music',
          userRating: ratedMusic[String(id)] || (rev?.rating ?? undefined),
          reviewContent: rev?.review,
          loggedAt: rev?.date || new Date(Date.now() - (index + 1) * 86400000).toISOString()
        });
      });

      // 3. Fetch Books (watched_books)
      const bookIds = JSON.parse(localStorage.getItem('watched_books') || '[]');
      bookIds.forEach((id: string, index: number) => {
        const meta = mediaMeta[String(id)] || getCachedContentMeta(id);
        const rev = reviewsStore[`book_${id}`];
        const resolvedTitle = meta?.title || rev?.title || '';
        if (!resolvedTitle) unresolvedQueue.push({ id, type: 'book' });
        items.push({
          id: `bk-${id}-${index}`,
          mediaId: id,
          title: resolvedTitle || 'Book',
          creator: meta?.creator || meta?.author || null,
          releaseYear: meta?.releaseYear || null,
          posterUrl: meta?.posterUrl || meta?.artworkUrl,
          type: 'book',
          userRating: ratedBooks[String(id)] || (rev?.rating ?? undefined),
          reviewContent: rev?.review,
          loggedAt: rev?.date || new Date(Date.now() - (index + 2) * 86400000).toISOString()
        });
      });

      // 4. Fetch Games (watched_games)
      const gameIds = JSON.parse(localStorage.getItem('watched_games') || '[]');
      gameIds.forEach((id: string, index: number) => {
        const meta = mediaMeta[String(id)] || getCachedContentMeta(id);
        const rev = reviewsStore[`game_${id}`];
        const resolvedTitle = meta?.title || rev?.title || '';
        if (!resolvedTitle) unresolvedQueue.push({ id, type: 'game' });
        items.push({
          id: `gm-${id}-${index}`,
          mediaId: id,
          title: resolvedTitle || 'Video Game',
          creator: meta?.creator || null,
          releaseYear: meta?.releaseYear || null,
          posterUrl: meta?.posterUrl || meta?.artworkUrl,
          type: 'game',
          userRating: ratedGames[String(id)] || (rev?.rating ?? undefined),
          reviewContent: rev?.review,
          loggedAt: rev?.date || new Date(Date.now() - (index + 3) * 86400000).toISOString()
        });
      });

      // Sort chronologically descending
      items.sort((a, b) => new Date(b.loggedAt).getTime() - new Date(a.loggedAt).getTime());
      setActivities(items);

      // Hydrate any missing metadata in background from Content Resolver
      if (unresolvedQueue.length > 0) {
        resolveContentBatch(unresolvedQueue).then((resolvedMap) => {
          if (Object.keys(resolvedMap).length === 0) return;
          setActivities((prev) =>
            prev.map((act) => {
              const hit = resolvedMap[`${act.type}:${act.mediaId}`] || resolvedMap[String(act.mediaId)];
              if (!hit) return act;
              return {
                ...act,
                title: hit.title || act.title,
                creator: hit.creator || act.creator,
                releaseYear: hit.releaseYear || act.releaseYear,
                posterUrl: hit.artworkUrl || act.posterUrl,
              };
            })
          );
        });
      }

    } catch (e) {
      console.error('Failed to load profile timeline:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (status === 'loading') return;

    const saved = localStorage.getItem('cultpop_user');
    if (saved) {
      try {
        setUser(JSON.parse(saved));
      } catch {
        if (status !== 'authenticated') router.push('/auth');
      }
    } else if (status === 'authenticated' && session?.user) {
      const name =
        session.user.name ||
        (session.user as any).username ||
        session.user.email?.split('@')[0] ||
        'user';
      setUser({
        id: (session.user as any).id || session.user.email || name,
        username: (session.user as any).username || name,
        email: session.user.email,
        role: (session.user as any).role || 'user',
        avatar: session.user.image || name.slice(0, 2).toUpperCase(),
        authProvider: (session as any).provider || 'google',
      });
    } else {
      router.push('/auth');
    }

    setFollowedArtists(getLocalFollowedArtists());
    syncFollowedArtistsFromBackend().then((list) => {
      setFollowedArtists(list);
    });
    trackingService.syncUnifiedLogsFromServer().catch(() => {});
    fetch('/api/user/sync-data')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!d) return;
        if (d.user) {
          setUser((prev: any) => {
            const merged = {
              ...(prev || {}),
              ...d.user,
              avatar: d.user.avatar || prev?.avatar || '',
              bannerUrl: d.user.bannerUrl || prev?.bannerUrl || undefined,
              bannerGradient: d.user.bannerGradient || prev?.bannerGradient || undefined,
              profileBgPattern: d.user.profileBgPattern || prev?.profileBgPattern || 'doodle',
              profileBgOpacity:
                typeof d.user.profileBgOpacity === 'number'
                  ? d.user.profileBgOpacity
                  : prev?.profileBgOpacity ?? 0.08,
            };
            try {
              localStorage.setItem('cultpop_user', JSON.stringify(merged));
            } catch {}
            return merged;
          });
        }
        const fg: FriendUser[] = Array.isArray(d.following) ? d.following : [];
        const fr: FriendUser[] = Array.isArray(d.followers) ? d.followers : [];
        setFollowingList(fg);
        setFollowersList(fr);
        setFriendsStats({
          following: fg.length,
          followers: fr.length,
        });
        const syncedDiaryList = Array.isArray(d.diary) ? d.diary : [];
        const syncedEntertainmentLogs = Array.isArray(d.entertainmentLogs) ? d.entertainmentLogs : [];
        if (syncedDiaryList.length > 0 || syncedEntertainmentLogs.length > 0) {
          setActivities((prev) => {
            const seen = new Set(prev.map((p) => `${p.type}:${String(p.mediaId)}`));
            const nextItems: ActivityItem[] = [];

            syncedEntertainmentLogs.forEach((log: any) => {
              const rawType = String(log.mediaType || 'movie');
              const t = (rawType === 'album' ? 'music' : rawType) as ActivityItem['type'];
              const key = `${t}:${String(log.mediaId)}`;
              if (seen.has(key)) return;
              seen.add(key);
              nextItems.push({
                id: `ulog-${t}-${log.mediaId}`,
                type: t,
                mediaId: log.mediaId,
                title: log.title || 'Untitled',
                creator: log.subtitle || null,
                releaseYear: log.releaseYear || null,
                posterUrl: log.posterUrl || undefined,
                userRating: log.rating,
                reviewContent: log.review,
                loggedAt: log.loggedAt || new Date().toISOString(),
              });
            });

            syncedDiaryList.forEach((entry: any) => {
              const isMusicEntry =
                entry.mediaType === 'music' ||
                String(entry.poster_path || '').includes('mzstatic.com') ||
                (Array.isArray(entry.genres) && entry.genres.some((g: any) => Number(g?.id) === 9999));
              const t: ActivityItem['type'] = isMusicEntry ? 'music' : 'movie';
              const key = `${t}:${String(entry.movieId)}`;
              if (seen.has(key)) return;
              seen.add(key);
              nextItems.push({
                id: `sync-${t}-${entry.movieId}`,
                type: t,
                mediaId: entry.movieId,
                title: entry.title || (isMusicEntry ? 'Music Album' : `Movie #${entry.movieId}`),
                posterUrl: entry.poster_path
                  ? entry.poster_path.startsWith('http')
                    ? entry.poster_path
                    : `https://image.tmdb.org/t/p/w500${entry.poster_path}`
                  : undefined,
                userRating: entry.userRating,
                reviewContent: entry.reviewContent,
                loggedAt: entry.watchedAt || new Date().toISOString(),
              });
            });

            return [...nextItems, ...prev].sort(
              (a, b) => new Date(b.loggedAt).getTime() - new Date(a.loggedAt).getTime()
            );
          });
        }
      })
      .catch(() => {});
    const onFollowedUpdate = () => {
      setFollowedArtists(getLocalFollowedArtists());
    };
    window.addEventListener(FOLLOWED_ARTISTS_EVENT, onFollowedUpdate);

    const handleStorage = () => {
      const current = localStorage.getItem('cultpop_user');
      if (!current && status !== 'authenticated') {
        router.push('/auth');
      } else if (current) {
        try {
          setUser(JSON.parse(current));
        } catch {}
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener(FOLLOWED_ARTISTS_EVENT, onFollowedUpdate);
    };
  }, [router, status, session]);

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
      <div className="min-h-screen bg-[var(--background)] text-[var(--text-primary)] flex items-center justify-center">
        <div className="flex flex-col items-center gap-2">
          <div className="w-8 h-8 rounded-full border-2 border-t-[var(--accent)] border-[var(--border)] animate-spin" />
          <span className="text-xs text-[var(--text-muted)] font-mono">Loading profile...</span>
        </div>
      </div>
    );
  }

  const defaultBannerGradient = 'bg-gradient-to-r from-[#12110f] via-[#1c1a18] to-[#262421]';
  const bgPattern: ProfileBgPattern = user.profileBgPattern || 'none';
  const bgOpacity: number = typeof user.profileBgOpacity === 'number' ? user.profileBgOpacity : 0.06;
  const patternUri = getProfilePatternDataUri(bgPattern, resolvedTheme === 'light');

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--text-primary)] pb-24 relative animate-fadeIn">
      {/* Optional WhatsApp-style Profile Background Pattern */}
      {patternUri && (
        <div
          aria-hidden="true"
          className="fixed inset-0 pointer-events-none z-0"
          style={{
            backgroundImage: patternUri,
            opacity: bgOpacity,
          }}
        />
      )}

      {/* Profile Wall Banner */}
      <div className="relative w-full h-36 sm:h-48 md:h-56 overflow-hidden border-b border-[var(--border-subtle)] z-10">
        {user.bannerUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={user.bannerUrl} alt="Wall" className="w-full h-full object-cover" />
        ) : (
          <div className={`w-full h-full ${user.bannerGradient || defaultBannerGradient}`} />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[var(--background)] via-transparent to-black/20" />

        {/* Change Wall Button */}
        <button
          type="button"
          onClick={() => setIsEditModalOpen(true)}
          className="absolute top-4 right-4 z-10 flex items-center gap-1.5 h-8 px-3 rounded-[8px] bg-black/55 hover:bg-black/75 backdrop-blur-md text-xs font-medium text-white border border-white/15 transition-colors duration-150 cursor-pointer"
        >
          <Camera size={14} strokeWidth={1.5} />
          <span className="hidden sm:inline">Customize wall</span>
        </button>
      </div>

      {/* Profile Info Header */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="relative -mt-14 sm:-mt-16 flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[var(--border-subtle)]">
          
          {/* Avatar + Name */}
          <div className="flex items-end gap-4">
            <div className="relative group shrink-0">
              <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-[16px] overflow-hidden bg-[var(--surface)] border-2 border-[var(--border)] flex items-center justify-center">
                {user.avatar && (user.avatar.startsWith('http') || user.avatar.startsWith('data:')) ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={user.avatar}
                    alt={user.username}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).src = generateFallbackAvatarSvg(user.username || 'C');
                    }}
                  />
                ) : (
                  <div className="text-2xl sm:text-3xl font-medium text-[var(--accent)]">
                    {user.avatar || user.username[0]?.toUpperCase() || 'U'}
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => setIsEditModalOpen(true)}
                className="absolute inset-0 rounded-[16px] bg-black/55 opacity-0 group-hover:opacity-100 transition-opacity duration-150 flex items-center justify-center text-white cursor-pointer"
                title="Change avatar"
              >
                <Camera size={18} strokeWidth={1.5} />
              </button>
            </div>

            <div className="space-y-1 mb-1">
              <div className="flex items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-medium tracking-tight text-[var(--text-primary)] font-display">
                  {user.username}
                </h1>
                {user.role === 'admin' && (
                  <span className="text-xs font-medium px-2 py-0.5 rounded-[4px] bg-[var(--accent-soft)] text-[var(--accent)]">
                    Curator
                  </span>
                )}
              </div>
              <p className="text-xs text-[var(--text-secondary)] max-w-md line-clamp-2">
                {user.bio || 'Cultural explorer & collector'}
              </p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2 self-start sm:self-end">
            <button
              type="button"
              onClick={() => setIsEditModalOpen(true)}
              className="flex items-center gap-1.5 h-9 px-3.5 rounded-[8px] bg-[var(--surface)] hover:bg-[var(--surface-elevated)] border border-[var(--border)] text-xs font-medium text-[var(--text-primary)] transition-colors duration-150 cursor-pointer"
            >
              <Edit3 size={14} strokeWidth={1.5} />
              <span>Edit profile</span>
            </button>
            <Link
              href="/settings"
              className="w-9 h-9 rounded-[8px] bg-[var(--surface)] hover:bg-[var(--surface-elevated)] border border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center justify-center transition-colors duration-150"
              title="Settings"
              aria-label="Settings"
            >
              <Settings size={16} strokeWidth={1.5} />
            </Link>
          </div>

        </div>

        {/* Stats Row (4 Mediums) */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 py-6">
          <div className="p-3.5 rounded-[12px] bg-[var(--surface)] border border-[var(--border-subtle)] flex items-center gap-3">
            <div className="w-9 h-9 rounded-[8px] bg-[var(--surface-elevated)] text-[var(--text-secondary)] flex items-center justify-center shrink-0">
              <Film size={16} strokeWidth={1.5} />
            </div>
            <div>
              <span className="text-lg font-medium text-[var(--text-primary)] block leading-none tabular-nums font-mono">{moviesCount}</span>
              <span className="text-xs text-[var(--text-muted)] mt-1 block">Films & TV</span>
            </div>
          </div>

          <div className="p-3.5 rounded-[12px] bg-[var(--surface)] border border-[var(--border-subtle)] flex items-center gap-3">
            <div className="w-9 h-9 rounded-[8px] bg-[var(--surface-elevated)] text-[var(--text-secondary)] flex items-center justify-center shrink-0">
              <Gamepad2 size={16} strokeWidth={1.5} />
            </div>
            <div>
              <span className="text-lg font-medium text-[var(--text-primary)] block leading-none tabular-nums font-mono">{gamesCount}</span>
              <span className="text-xs text-[var(--text-muted)] mt-1 block">Video games</span>
            </div>
          </div>

          <div className="p-3.5 rounded-[12px] bg-[var(--surface)] border border-[var(--border-subtle)] flex items-center gap-3">
            <div className="w-9 h-9 rounded-[8px] bg-[var(--surface-elevated)] text-[var(--text-secondary)] flex items-center justify-center shrink-0">
              <Music size={16} strokeWidth={1.5} />
            </div>
            <div>
              <span className="text-lg font-medium text-[var(--text-primary)] block leading-none tabular-nums font-mono">{musicCount}</span>
              <span className="text-xs text-[var(--text-muted)] mt-1 block">Albums</span>
            </div>
          </div>

          <div className="p-3.5 rounded-[12px] bg-[var(--surface)] border border-[var(--border-subtle)] flex items-center gap-3">
            <div className="w-9 h-9 rounded-[8px] bg-[var(--surface-elevated)] text-[var(--text-secondary)] flex items-center justify-center shrink-0">
              <BookOpen size={16} strokeWidth={1.5} />
            </div>
            <div>
              <span className="text-lg font-medium text-[var(--text-primary)] block leading-none tabular-nums font-mono">{booksCount}</span>
              <span className="text-xs text-[var(--text-muted)] mt-1 block">Books</span>
            </div>
          </div>
        </div>

        {/* Social & Artists Summary Strip */}
        <div className="grid grid-cols-3 gap-3 pb-8">
          <Link
            href="/tea"
            className="p-3.5 rounded-[12px] bg-[var(--surface)] border border-[var(--border-subtle)] hover:border-[var(--accent)] transition-colors"
          >
            <span className="text-lg font-medium text-[var(--text-primary)] block leading-none tabular-nums font-mono">
              {friendsStats.following}
            </span>
            <span className="text-xs text-[var(--text-muted)] mt-1 block">Friends / Following</span>
          </Link>
          <Link
            href="/inbox"
            className="p-3.5 rounded-[12px] bg-[var(--surface)] border border-[var(--border-subtle)] hover:border-[var(--accent)] transition-colors"
          >
            <span className="text-lg font-medium text-[var(--text-primary)] block leading-none tabular-nums font-mono">
              {friendsStats.followers}
            </span>
            <span className="text-xs text-[var(--text-muted)] mt-1 block">Followers</span>
          </Link>
          <div className="p-3.5 rounded-[12px] bg-[var(--surface)] border border-[var(--border-subtle)]">
            <span className="text-lg font-medium text-[var(--text-primary)] block leading-none tabular-nums font-mono">
              {followedArtists.length}
            </span>
            <span className="text-xs text-[var(--text-muted)] mt-1 block">Artists followed</span>
          </div>
        </div>

        {/* Social & Artists Hub (Mobile-First Responsive Tabs) */}
        {(() => {
          const followingIds = new Set(followingList.map((u) => u._id));
          const mutualFriends = followersList.filter((u) => followingIds.has(u._id));
          const socialTabs = [
            { id: 'artists' as const, label: 'Followed artists', count: followedArtists.length },
            { id: 'friends' as const, label: 'Friends', count: mutualFriends.length },
            { id: 'followers' as const, label: 'Followers', count: followersList.length },
            { id: 'following' as const, label: 'Following', count: followingList.length },
          ];
          return (
            <div className="space-y-4 pb-8">
              <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-hide border-b border-[var(--border-subtle)] pb-2.5">
                {socialTabs.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setSocialTab(t.id)}
                    className={`h-9 px-3.5 rounded-[8px] text-xs font-medium whitespace-nowrap transition-colors cursor-pointer shrink-0 ${
                      socialTab === t.id
                        ? 'bg-[var(--accent)] text-[var(--accent-foreground)]'
                        : 'bg-[var(--surface)] text-[var(--text-secondary)] border border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {t.label} ({t.count})
                  </button>
                ))}
              </div>

              {socialTab === 'artists' && (
                followedArtists.length > 0 ? (
                  <div className="rounded-[12px] bg-[var(--surface)] border border-[var(--border-subtle)] divide-y divide-[var(--border-subtle)] overflow-hidden">
                    {followedArtists.map((artist) => {
                      const avatarSrc =
                        getSafePosterUrl(artist.profile_path) ||
                        (artist.avatar ? artist.avatar.replace('/w185/', '/w500/') : null);
                      const artistHref =
                        artist.type === 'music'
                          ? `/music/artist/${encodeURIComponent(artist.id || artist.name)}`
                          : `/person/${artist.id}`;
                      return (
                        <div
                          key={artist.id}
                          className="px-4 py-3 hover:bg-[var(--surface-elevated)]/60 transition-colors flex items-center justify-between gap-3 min-w-0"
                        >
                          <Link href={artistHref} className="flex items-center gap-3 min-w-0 flex-1">
                            <div className="w-10 h-10 rounded-full bg-[var(--surface-elevated)] border border-[var(--border-subtle)] overflow-hidden shrink-0">
                              {avatarSrc ? (
                                /* eslint-disable-next-line @next/next/no-img-element */
                                <img src={avatarSrc} alt={artist.name} loading="lazy" className="w-full h-full object-cover object-top" />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center text-xs font-medium text-[var(--text-muted)]">
                                  {artist.name[0]?.toUpperCase() || '?'}
                                </div>
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-[var(--text-primary)] truncate">
                                {artist.name}
                              </p>
                              <span className="text-xs text-[var(--text-muted)] block truncate">
                                {artist.role || (artist.type === 'music' ? 'Music artist' : 'Artist')}
                              </span>
                            </div>
                          </Link>
                          <button
                            type="button"
                            onClick={async () => {
                              const updated = await unfollowArtistById(artist.id);
                              setFollowedArtists(updated);
                            }}
                            aria-label={`Unfollow ${artist.name}`}
                            title={`Unfollow ${artist.name}`}
                            className="h-7 px-3 rounded-full bg-[var(--surface-elevated)] border border-[var(--border-subtle)] hover:border-[var(--accent)]/50 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center gap-1.5 shrink-0 cursor-pointer transition-colors"
                          >
                            <Star size={12} strokeWidth={1.5} className="text-[var(--accent)]" fill="currentColor" />
                            <span>Following</span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-xs text-[var(--text-muted)] py-4">
                    No followed artists yet. Star any actor, director, or music artist to follow them
                  </p>
                )
              )}

              {socialTab === 'friends' && (
                mutualFriends.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {mutualFriends.map((u) => (
                      <div key={u._id} className="p-3 rounded-xl bg-[var(--surface)] border border-[var(--border-subtle)] flex items-center justify-between gap-3 min-w-0">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-9 h-9 rounded-full bg-[var(--surface-elevated)] border border-[var(--border)] flex items-center justify-center text-xs font-medium text-[var(--text-primary)] shrink-0">
                            {u.username.slice(0, 2).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-[var(--text-primary)] truncate">@{u.username}</p>
                            <span className="text-[11px] text-[var(--accent)]">Mutual friend</span>
                          </div>
                        </div>
                        <Link href="/inbox" className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] shrink-0">
                          Activity
                        </Link>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[var(--text-muted)] py-4">
                    No mutual friends yet. Visit the Social tab on Tea to connect with others.
                  </p>
                )
              )}

              {socialTab === 'followers' && (
                followersList.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {followersList.map((u) => {
                      const isFollowingBack = followingIds.has(u._id);
                      return (
                        <div key={u._id} className="p-3 rounded-xl bg-[var(--surface)] border border-[var(--border-subtle)] flex items-center justify-between gap-3 min-w-0">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-9 h-9 rounded-full bg-[var(--surface-elevated)] border border-[var(--border)] flex items-center justify-center text-xs font-medium text-[var(--text-primary)] shrink-0">
                              {u.username.slice(0, 2).toUpperCase()}
                            </div>
                            <p className="text-sm font-medium text-[var(--text-primary)] truncate">@{u.username}</p>
                          </div>
                          <button
                            type="button"
                            onClick={async () => {
                              await toggleFollowUser(u);
                              setFollowingList((prev) =>
                                isFollowingBack ? prev.filter((x) => x._id !== u._id) : [...prev, u]
                              );
                            }}
                            className={`h-8 px-3 rounded-lg text-xs font-medium shrink-0 cursor-pointer ${
                              isFollowingBack
                                ? 'bg-[var(--surface-elevated)] text-[var(--text-secondary)] border border-[var(--border)]'
                                : 'bg-[var(--accent)] text-[var(--accent-foreground)]'
                            }`}
                          >
                            {isFollowingBack ? 'Following' : 'Follow back'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-xs text-[var(--text-muted)] py-4">No followers yet.</p>
                )
              )}

              {socialTab === 'following' && (
                followingList.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {followingList.map((u) => (
                      <div key={u._id} className="p-3 rounded-xl bg-[var(--surface)] border border-[var(--border-subtle)] flex items-center justify-between gap-3 min-w-0">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-9 h-9 rounded-full bg-[var(--surface-elevated)] border border-[var(--border)] flex items-center justify-center text-xs font-medium text-[var(--text-primary)] shrink-0">
                            {u.username.slice(0, 2).toUpperCase()}
                          </div>
                          <p className="text-sm font-medium text-[var(--text-primary)] truncate">@{u.username}</p>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            await toggleFollowUser(u);
                            setFollowingList((prev) => prev.filter((x) => x._id !== u._id));
                          }}
                          className="h-8 px-3 rounded-lg bg-[var(--surface-elevated)] border border-[var(--border)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--error)] shrink-0 cursor-pointer"
                        >
                          Unfollow
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[var(--text-muted)] py-4">Not following anyone yet.</p>
                )
              )}
            </div>
          );
        })()}

        {/* Media Artwork Rail (Recent entries) */}
        {activities.some(a => a.posterUrl) && (
          <div className="space-y-3 pb-8">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[var(--text-secondary)]">
                Recent logs
              </span>
              <Link href="/library" className="text-xs text-[var(--accent)] hover:underline flex items-center gap-0.5">
                <span>Full library</span>
                <ChevronRight size={14} strokeWidth={1.5} />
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
                    className="shrink-0 group rounded-[10px] overflow-hidden bg-[var(--surface)] border border-[var(--border-subtle)] hover:border-[var(--accent)] transition-[border-color] duration-150"
                    title={item.title}
                  >
                    <div className={`relative ${aspect} overflow-hidden bg-[var(--surface-deepest)]`}>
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
        <div id="logbook" className="space-y-4 pt-2">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
            <span className="text-xs font-medium text-[var(--text-secondary)] tabular-nums">
              Activity history ({filteredActivities.length})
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
                  type="button"
                  onClick={() => setTimelineFilter(filter.id as any)}
                  className={`h-8 px-3 rounded-[8px] text-xs font-medium transition-colors duration-150 cursor-pointer ${
                    timelineFilter === filter.id
                      ? 'bg-[var(--accent)] text-[var(--accent-foreground)]'
                      : 'bg-[var(--surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-subtle)]'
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
                    className="p-3 rounded-[12px] bg-[var(--surface)] border border-[var(--border-subtle)] hover:border-[var(--border)] transition-[border-color] duration-150 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Link
                        href={mediaHref}
                        className="rounded-[8px] overflow-hidden bg-[var(--surface-deepest)] border border-[var(--border-subtle)] shrink-0 block"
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
                          <div className="w-11 h-14 flex items-center justify-center text-[var(--accent)] bg-[var(--surface-deepest)]">
                            <CategoryIcon size={16} strokeWidth={1.5} />
                          </div>
                        )}
                      </Link>

                      <div className="min-w-0">
                        <Link href={mediaHref} className="text-sm font-medium text-[var(--text-primary)] hover:text-[var(--accent)] transition-colors duration-150 truncate block">
                          {item.title}{item.releaseYear ? ` (${item.releaseYear})` : ''}
                        </Link>
                        <p className="text-xs text-[var(--text-secondary)] truncate mt-0.5">
                          {formatActivityDescription({
                            action: item.userRating ? 'rated' : item.type === 'music' ? 'added_library' : 'watched',
                            title: item.title,
                            creator: item.creator,
                            rating: item.userRating,
                          })}
                        </p>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="text-[11px] text-[var(--text-muted)] capitalize">{item.type}</span>
                          {item.userRating && (
                            <span className="text-xs text-[var(--rating)] flex items-center gap-1 font-medium tabular-nums">
                              <Star size={12} strokeWidth={1.5} fill="currentColor" />
                              <span>{item.userRating}</span>
                            </span>
                          )}
                          {item.reviewContent && (
                            <span className="text-xs text-[var(--text-secondary)] truncate max-w-[200px]">
                              &ldquo;{item.reviewContent}&rdquo;
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <span className="text-xs text-[var(--text-muted)] font-mono tabular-nums shrink-0">
                      {new Date(item.loggedAt).toLocaleDateString()}
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-12 bg-[var(--surface)] border border-[var(--border-subtle)] rounded-[12px] p-6">
              <p className="text-xs text-[var(--text-secondary)]">No items logged in this category yet.</p>
              <Link href="/explore" className="inline-block mt-2 text-xs font-medium text-[var(--accent)] hover:underline">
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
