'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { FeedCard } from './FeedCard';
import { SocialPostInteractions } from './SocialPostInteractions';
import { SutraPost } from '@/types/sutra';
import {
  Flame,
  MessageCircle,
  Users,
  Send,
  Star,
  UserPlus,
  UserCheck,
  Search,
  Film,
  FolderPlus,
  Plus,
  Trash2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
  FriendUser,
  FriendActivityItem,
  UserTeaPost,
  fetchFriendsLists,
  searchCultPopUsers,
  toggleFollowUser,
  getLocalUserTeaPosts,
  addLocalUserTeaPost,
  fetchFriendsActivity,
} from '@/lib/services/friendsService';
import { getSafePosterUrl } from '@/lib/utils/movieImage';

/** Editorial "Aa + Star" icon for Articles / Cultural Feed */
function ArticlesEditorialIcon({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-0.5 font-serif font-semibold leading-none ${className}`}>
      <span className="text-[11px] tracking-tight">Aa</span>
      <Star size={9} strokeWidth={2} fill="currentColor" className="text-[var(--rating)] -mt-1.5" />
    </span>
  );
}

export function GlobalFeed() {
  const { data: session } = useSession();

  // Two primary tabs: Cultural Feed (Articles, Videos, Discussions) vs Social Feed (Friends, Posts, Activity)
  const [primaryTab, setPrimaryTab] = useState<'cultural' | 'social'>('cultural');
  const [culturalFilter, setCulturalFilter] = useState<'all' | 'news' | 'youtube' | 'reddit'>('all');

  const [posts, setPosts] = useState<SutraPost[]>([]);
  const [userPosts, setUserPosts] = useState<UserTeaPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(true);

  // Composer inside Social Feed
  const [showComposer, setShowComposer] = useState(false);
  const [newPostText, setNewPostText] = useState('');
  const [newPostMovie, setNewPostMovie] = useState('');
  const [showMobilePeople, setShowMobilePeople] = useState(false);

  // Friends & Activity state
  const [following, setFollowing] = useState<FriendUser[]>([]);
  const [followers, setFollowers] = useState<FriendUser[]>([]);
  const [friendActivity, setFriendActivity] = useState<FriendActivityItem[]>([]);
  const [friendSearch, setFriendSearch] = useState('');
  const [searchResults, setSearchResults] = useState<
    Array<FriendUser & { bio?: string; followersCount?: number; tasteMatchPct?: number; sharedArtists?: string[] }>
  >([]);

  const observerTarget = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setUserPosts(getLocalUserTeaPosts());
    fetch('/api/social/posts')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (Array.isArray(d?.posts) && d.posts.length > 0) {
          setUserPosts((prev) => {
            const seen = new Set(d.posts.map((p: any) => p.id));
            return [...d.posts, ...prev.filter((p) => !seen.has(p.id))];
          });
        }
      })
      .catch(() => {});
    fetchFriendsLists().then(({ following: fg, followers: fr }) => {
      setFollowing(fg);
      setFollowers(fr);
    });
    fetchFriendsActivity().then(setFriendActivity);

    // Load taste-matched registered users immediately for Social Discovery
    fetch('/api/social/discover')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (Array.isArray(d?.matches) && d.matches.length > 0) {
          setSearchResults(
            d.matches.map((u: any) => ({
              _id: u.id,
              username: u.username,
              avatar: u.avatar,
              bio: u.bio,
              followersCount: u.followersCount || 0,
              tasteMatchPct: u.tasteMatchPct,
              sharedArtists: Array.isArray(u.sharedArtists) ? u.sharedArtists : [],
            }))
          );
        }
      })
      .catch(() => {});

    // Cross-device sync
    fetch('/api/user/sync-data')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.following) setFollowing(d.following);
        if (d?.followers) setFollowers(d.followers);
      })
      .catch(() => {});
  }, []);

  const fetchFeed = useCallback(
    async (isInitial = false) => {
      if (isInitial) {
        setLoading(true);
        setError(null);
      } else {
        setLoadingMore(true);
      }

      try {
        const headers: Record<string, string> = {};
        if (session?.accessToken) {
          headers['Authorization'] = `Bearer ${session.accessToken}`;
        }

        const res = await fetch('/api/feed/personalized', { headers });
        if (!res.ok) throw new Error('Failed to fetch personalized feed');
        const data: SutraPost[] = await res.json();

        if (isInitial) {
          setPosts(data);
        } else {
          setPosts((prev) => {
            const uniqueNew = data.map((p) => ({
              ...p,
              id: `${p.id}-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
            }));
            return [...prev, ...uniqueNew];
          });
        }
        setHasMore(data.length > 0);
      } catch (err) {
        console.error('Error fetching global feed:', err);
        if (isInitial) {
          setError('Failed to load your feed. Please try again.');
        }
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [session?.accessToken]
  );

  useEffect(() => {
    fetchFeed(true);
  }, [fetchFeed]);

  useEffect(() => {
    if (primaryTab !== 'cultural') return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && !loading && !loadingMore && hasMore) {
          fetchFeed(false);
        }
      },
      { threshold: 0.2, rootMargin: '200px' }
    );

    const currentTarget = observerTarget.current;
    if (currentTarget) observer.observe(currentTarget);
    return () => {
      if (currentTarget) observer.unobserve(currentTarget);
    };
  }, [fetchFeed, loading, loadingMore, hasMore, primaryTab]);

  const handlePublishPost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPostText.trim()) return;
    let username = 'cinephile';
    let avatar = '';
    try {
      const saved = localStorage.getItem('cultpop_user');
      if (saved) {
        const parsed = JSON.parse(saved);
        username = parsed.username || username;
        avatar = parsed.avatar || '';
      }
    } catch {}

    const content = newPostText.trim();
    const movieTitle = newPostMovie.trim() || undefined;
    const tags = movieTitle ? [movieTitle.replace(/\s+/g, '')] : ['CultPop'];

    try {
      const res = await fetch('/api/social/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content,
          mediaTitle: movieTitle,
          tags,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.post) {
          setUserPosts((prev) => [data.post, ...prev]);
          setNewPostText('');
          setNewPostMovie('');
          setShowComposer(false);
          toast.success('Posted to Social Feed');
          return;
        }
      }
    } catch {}

    const created = addLocalUserTeaPost({
      author: username,
      avatar,
      content,
      movieTitle,
      tags,
    });
    setUserPosts((prev) => [created, ...prev]);
    setNewPostText('');
    setNewPostMovie('');
    setShowComposer(false);
    toast.success('Posted to Social Feed');
  };

  const handleDeletePost = async (postId: string) => {
    setUserPosts((prev) => prev.filter((p) => p.id !== postId));
    try {
      const res = await fetch(`/api/social/posts?id=${encodeURIComponent(postId)}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        toast.success('Post deleted');
        return;
      }
    } catch {}
    toast.success('Post removed');
  };

  const handleSearchFriends = async (q: string) => {
    setFriendSearch(q);
    if (!q.trim()) {
      setSearchResults([]);
      return;
    }
    try {
      const res = await fetch(`/api/messages?searchUsers=${encodeURIComponent(q.trim())}`);
      if (res.ok) {
        const data = await res.json();
        setSearchResults(
          (data.users || []).map((u: any) => ({ _id: u.id, username: u.username, avatar: u.avatar }))
        );
        return;
      }
    } catch {}
    const found = await searchCultPopUsers(q.trim());
    setSearchResults(found);
  };

  const handleSendFriendRequest = async (u: FriendUser) => {
    try {
      const res = await fetch('/api/notifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'sendFriendRequest',
          toUserId: u._id,
          toUsername: u.username,
        }),
      });
      if (res.ok) {
        toast.success(`Friend request sent to @${u.username}`);
        return;
      }
    } catch {}
    const nowFollowing = await toggleFollowUser(u);
    const updated = await fetchFriendsLists();
    setFollowing(updated.following);
    setFollowers(updated.followers);
    toast.success(nowFollowing ? `Following @${u.username}` : `Unfollowed @${u.username}`);
  };

  const filteredPosts = posts.filter((post) => {
    if (culturalFilter === 'all') return true;
    if (culturalFilter === 'youtube') return post.source.toLowerCase() === 'youtube';
    if (culturalFilter === 'reddit') return post.source.toLowerCase() === 'reddit';
    if (culturalFilter === 'news') return post.source.toLowerCase() === 'google' || post.source.toLowerCase() === 'news';
    return true;
  });

  return (
    <div className="space-y-5">
      {/* Single Threads/Apple Filter Pill Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-hide">
          {[
            { id: 'all', label: 'All' },
            { id: 'news', label: 'Articles' },
            { id: 'youtube', label: 'Video' },
            { id: 'reddit', label: 'Discussions' },
          ].map((item) => {
            const active = primaryTab === 'cultural' && culturalFilter === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setPrimaryTab('cultural');
                  setCulturalFilter(item.id as any);
                }}
                className={`h-8 px-3.5 rounded-full text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[var(--text-primary)] text-[var(--background)] border-[var(--text-primary)]'
                    : 'bg-[var(--surface)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setPrimaryTab('social')}
            className={`h-8 px-3.5 rounded-full text-xs font-medium border inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
              primaryTab === 'social'
                ? 'bg-[var(--text-primary)] text-[var(--background)] border-[var(--text-primary)]'
                : 'bg-[var(--surface)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Users size={13} strokeWidth={1.5} />
            <span>Following</span>
            {following.length > 0 && (
              <span className="text-[11px] opacity-75 tabular-nums">{following.length}</span>
            )}
          </button>
        </div>

        {primaryTab === 'social' && (
          <span className="text-xs text-[var(--text-muted)] tabular-nums">
            {following.length} following · {followers.length} followers
          </span>
        )}
      </div>

      {/* TAB 1: CULTURAL FEED (Threads-style hairline stream) */}
      {primaryTab === 'cultural' && (
        <div className="max-w-2xl">
          {loading ? (
            <div className="divide-y divide-[var(--border-subtle)]">
              {[1, 2, 3].map((i) => (
                <div key={i} className="py-5 space-y-3">
                  <div className="h-4 bg-[var(--surface)] rounded w-1/3" />
                  <div className="h-4 bg-[var(--surface)] rounded w-full" />
                  <div className="h-36 bg-[var(--surface)] rounded-[12px]" />
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="text-center py-14 bg-[var(--surface)] border border-[var(--border-subtle)] rounded-[14px]">
              <MessageCircle className="w-7 h-7 text-[var(--text-muted)] mx-auto mb-2" />
              <p className="text-xs text-[var(--text-secondary)]">{error}</p>
              <button
                type="button"
                onClick={() => fetchFeed(true)}
                className="mt-3 px-4 py-2 bg-[var(--accent)] text-[var(--accent-foreground)] text-xs font-medium rounded-[8px] cursor-pointer"
              >
                Retry
              </button>
            </div>
          ) : filteredPosts.length > 0 ? (
            <div className="divide-y divide-[var(--border-subtle)]">
              {filteredPosts.map((post) => (
                <FeedCard key={post.id} post={post} />
              ))}
              <div ref={observerTarget} className="py-6 flex justify-center items-center">
                {loadingMore ? (
                  <div className="w-4 h-4 rounded-full border-2 border-t-[var(--accent)] border-[var(--border)] animate-spin" />
                ) : hasMore ? (
                  <span className="text-[11px] text-[var(--text-muted)]">Scroll for more</span>
                ) : (
                  <span className="text-xs text-[var(--text-muted)]">End of cultural feed</span>
                )}
              </div>
            </div>
          ) : (
            <div className="text-center py-14 bg-[var(--surface)] border border-[var(--border-subtle)] rounded-[14px]">
              <Flame className="w-7 h-7 text-[var(--accent)]/50 mx-auto mb-2" />
              <p className="text-sm font-medium text-[var(--text-primary)]">No items for this filter</p>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: SOCIAL FEED (2-Column Desktop: Main Stream + Sticky Discovery Rail; Mobile: Collapsible Pills) */}
      {primaryTab === 'social' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Mobile Quick Toggle for People Discovery (keeps posts above the fold) */}
          <div className="lg:hidden flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowMobilePeople((p) => !p)}
              className={`h-8 px-3 rounded-lg text-xs font-medium border inline-flex items-center gap-1.5 cursor-pointer ${
                showMobilePeople
                  ? 'bg-[var(--accent-soft)] border-[var(--accent)]/40 text-[var(--accent)]'
                  : 'bg-[var(--surface)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
              }`}
            >
              <UserPlus size={14} strokeWidth={1.5} />
              <span>Discover people</span>
            </button>
          </div>

          {/* Left / Main Column: Composer + Threads + Friends Activity */}
          <div className="lg:col-span-8 space-y-4">
            {/* Direct Twitter / Threads-style Post Composer */}
            <form
              onSubmit={handlePublishPost}
              className="p-4 rounded-2xl bg-[var(--surface)] border border-[var(--border-subtle)] space-y-3"
            >
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-full bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center text-xs font-semibold shrink-0">
                {(session?.user?.name || 'C').slice(0, 2).toUpperCase()}
              </div>
              <textarea
                value={newPostText}
                onChange={(e) => setNewPostText(e.target.value)}
                placeholder="Start a thread — what are you watching or listening to?"
                rows={2}
                className="flex-1 bg-transparent text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none resize-none pt-1.5"
              />
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-2 border-t border-[var(--border-subtle)]">
              <div className="flex-1 flex items-center gap-2">
                <input
                  type="text"
                  value={newPostMovie}
                  onChange={(e) => setNewPostMovie(e.target.value)}
                  placeholder="Tag a movie, album, or artist"
                  className="flex-1 bg-[var(--background)] border border-[var(--border-subtle)] focus:border-[var(--accent)] rounded-lg px-3 py-1.5 text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={!newPostText.trim()}
                className="h-9 px-4 rounded-full bg-[var(--accent)] text-[var(--accent-foreground)] text-xs font-medium inline-flex items-center justify-center gap-1.5 disabled:opacity-40 cursor-pointer"
              >
                <Send size={13} strokeWidth={1.5} />
                <span>Post thread</span>
              </button>
            </div>
          </form>

          {/* User Posts & Friends Activity (Hairline Threads Stream) */}
          <div className="divide-y divide-[var(--border-subtle)]">
            {userPosts.map((up: any) => {
              const myUsername =
                session?.user?.name ||
                (typeof window !== 'undefined'
                  ? (() => {
                      try {
                        return JSON.parse(localStorage.getItem('cultpop_user') || '{}').username;
                      } catch {
                        return '';
                      }
                    })()
                  : '');
              const canDelete =
                Boolean(myUsername) &&
                up.author?.toLowerCase() === String(myUsername).toLowerCase();

              return (
                <article key={up.id} className="py-4 px-1 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <Link
                        href={`/u/${encodeURIComponent(up.author)}`}
                        className="font-medium text-sm text-[var(--text-primary)] hover:text-[var(--accent)]"
                      >
                        @{up.author}
                      </Link>
                      {up.communityName && (
                        <span className="px-2 py-0.5 rounded-full bg-[var(--surface)] border border-[var(--border-subtle)] text-[11px] text-[var(--text-secondary)]">
                          {up.communityName}
                        </span>
                      )}
                      <span className="text-[var(--text-muted)] tabular-nums">
                        · {new Date(up.timestamp).toLocaleDateString()}
                      </span>
                    </div>
                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => handleDeletePost(up.id)}
                        aria-label="Delete post"
                        title="Delete post"
                        className="p-1.5 rounded-[6px] text-[var(--text-muted)] hover:text-[var(--error)] hover:bg-[var(--surface-elevated)] transition-colors cursor-pointer"
                      >
                        <Trash2 size={14} strokeWidth={1.5} />
                      </button>
                    )}
                  </div>
                  <p className="text-sm text-[var(--text-primary)] leading-relaxed">{up.content}</p>
                  {up.movieTitle && (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[8px] bg-[var(--surface)] border border-[var(--border-subtle)] text-xs text-[var(--text-secondary)]">
                      <Film size={12} strokeWidth={1.5} className="text-[var(--accent)]" />
                      <span>{up.movieTitle}</span>
                    </span>
                  )}
                  <SocialPostInteractions targetId={`post:${up.id}`} />
                </article>
              );
            })}

            {/* Friends Activity */}
            {friendActivity.length === 0 && userPosts.length === 0 ? (
              <div className="text-center py-14 bg-[var(--surface)] border border-[var(--border-subtle)] rounded-[14px] px-4 space-y-2 my-3">
                <Users className="w-7 h-7 text-[var(--text-muted)] mx-auto" />
                <p className="text-sm font-medium text-[var(--text-primary)]">No friend activity yet</p>
                <p className="text-xs text-[var(--text-secondary)] max-w-xs mx-auto">
                  Connect with people on the right to see their watched films, ratings, and collections
                </p>
              </div>
            ) : (
              friendActivity.map((act) => {
                const poster = getSafePosterUrl(act.poster_path);
                return (
                  <div
                    key={act.id}
                    className="py-4 px-1 flex items-start gap-3"
                  >
                  {act.type === 'collection' ? (
                    <div className="w-10 h-14 rounded-lg bg-[var(--accent-soft)] border border-[var(--accent)]/20 flex items-center justify-center shrink-0">
                      <FolderPlus size={18} className="text-[var(--accent)]" />
                    </div>
                  ) : poster ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={poster}
                      alt={act.title || 'Movie'}
                      className="w-10 h-14 rounded-lg object-cover border border-[var(--border-subtle)] shrink-0"
                    />
                  ) : (
                    <div className="w-10 h-14 rounded-lg bg-[var(--surface-elevated)] flex items-center justify-center shrink-0">
                      <Film size={16} className="text-[var(--text-muted)]" />
                    </div>
                  )}

                  <div className="flex-1 min-w-0 space-y-1">
                    <p className="text-xs text-[var(--text-primary)]">
                      <span className="font-medium">@{act.username}</span>{' '}
                      {act.type === 'collection' ? (
                        <>
                          created collection{' '}
                          <span className="font-medium text-[var(--accent)]">{act.collectionName}</span> (
                          {act.movieCount || 0} films)
                        </>
                      ) : (
                        <>
                          watched{' '}
                          {act.movieId ? (
                            <Link href={`/movie/${act.movieId}`} className="font-medium text-[var(--accent)] hover:underline">
                              {act.title}
                            </Link>
                          ) : (
                            <span className="font-medium">{act.title}</span>
                          )}
                          {act.rating ? (
                            <span className="inline-flex items-center gap-1 ml-1.5 text-[var(--rating)] tabular-nums">
                              <Star size={11} strokeWidth={1.5} fill="currentColor" />
                              <span>{act.rating}/5</span>
                            </span>
                          ) : null}
                        </>
                      )}
                    </p>
                    {act.review && (
                      <p className="text-xs text-[var(--text-secondary)]">&ldquo;{act.review}&rdquo;</p>
                    )}
                    <p className="text-[11px] text-[var(--text-muted)]">
                      {new Date(act.timestamp).toLocaleDateString()}
                    </p>
                    <SocialPostInteractions targetId={`act:${act.id}`} />
                  </div>
                </div>
              );
            })
          )}
          </div>
          </div>

          {/* Right Discovery Rail on Desktop (or toggled on Mobile) */}
          <aside className="lg:col-span-4 lg:sticky lg:top-20 space-y-4 order-first lg:order-last">
            {/* Find Friends & Account Previews */}
            <div className={`${showMobilePeople ? 'block' : 'hidden'} lg:block p-4 rounded-2xl bg-[var(--surface)] border border-[var(--border-subtle)] space-y-3`}>
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[var(--text-primary)] flex items-center gap-1.5">
                  <UserPlus size={14} strokeWidth={1.5} className="text-[var(--accent)]" />
                  <span>Discover people</span>
                </span>
                <span className="text-[var(--text-muted)] tabular-nums">
                  {searchResults.length} accounts
                </span>
              </div>

              <div className="relative">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
                <input
                  type="text"
                  value={friendSearch}
                  onChange={(e) => handleSearchFriends(e.target.value)}
                  placeholder="Filter by username"
                  className="w-full bg-[var(--background)] border border-[var(--border)] focus:border-[var(--accent)] rounded-lg pl-8 pr-3 py-2 text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none"
                />
              </div>

              {searchResults.length > 0 && (
                <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                  {searchResults.map((u) => {
                    const isFriend = following.some((f) => f._id === u._id);
                    return (
                      <div
                        key={u._id}
                        className="flex items-center justify-between gap-2.5 p-2.5 rounded-xl bg-[var(--background)] border border-[var(--border-subtle)] min-w-0"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-8 h-8 rounded-full bg-[var(--surface-elevated)] border border-[var(--border)] flex items-center justify-center text-xs font-medium text-[var(--text-primary)] shrink-0 overflow-hidden">
                            {u.avatar && (u.avatar.startsWith('http') || u.avatar.startsWith('data:')) ? (
                              /* eslint-disable-next-line @next/next/no-img-element */
                              <img src={u.avatar} alt={u.username} className="w-full h-full object-cover" />
                            ) : (
                              u.username.slice(0, 2).toUpperCase()
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <Link
                                href={`/u/${encodeURIComponent(u.username)}`}
                                className="text-xs font-medium text-[var(--text-primary)] hover:text-[var(--accent)] truncate"
                              >
                                @{u.username}
                              </Link>
                              {u.tasteMatchPct && (
                                <span className="px-1.5 py-0.5 rounded bg-[var(--accent-soft)] text-[var(--accent)] text-[10px] font-medium tabular-nums shrink-0">
                                  {u.tasteMatchPct}%
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-[var(--text-muted)] truncate">
                              {u.sharedArtists && u.sharedArtists.length > 0
                                ? `Shared: ${u.sharedArtists.join(', ')}`
                                : u.bio || `${u.followersCount || 0} followers`}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleSendFriendRequest(u)}
                          className={`h-7 px-2.5 rounded-lg text-xs font-medium inline-flex items-center gap-1 shrink-0 cursor-pointer ${
                            isFriend
                              ? 'bg-[var(--surface-elevated)] text-[var(--text-secondary)] border border-[var(--border)]'
                              : 'bg-[var(--accent)] text-[var(--accent-foreground)]'
                          }`}
                        >
                          {isFriend ? <UserCheck size={12} /> : <UserPlus size={12} />}
                          <span>{isFriend ? 'Connected' : 'Add'}</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
