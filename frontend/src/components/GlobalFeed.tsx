'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { FeedCard } from './FeedCard';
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

/** Editorial "Aa + Star" icon for Articles / Culture Feed */
function ArticlesEditorialIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-0.5 font-serif font-semibold leading-none ${className}`}>
      <span className="text-[11px] tracking-tight">Aa</span>
      <Star size={9} strokeWidth={2} fill="currentColor" className="text-[var(--rating)] -mt-1.5" />
    </span>
  );
}

export function GlobalFeed() {
  const { data: session } = useSession();
  const [posts, setPosts] = useState<SutraPost[]>([]);
  const [userPosts, setUserPosts] = useState<UserTeaPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'youtube' | 'reddit' | 'news' | 'friends'>('all');
  const [hasMore, setHasMore] = useState(true);

  // Composer state
  const [newPostText, setNewPostText] = useState('');
  const [newPostMovie, setNewPostMovie] = useState('');

  // Friends & Activity state
  const [following, setFollowing] = useState<FriendUser[]>([]);
  const [followers, setFollowers] = useState<FriendUser[]>([]);
  const [friendActivity, setFriendActivity] = useState<FriendActivityItem[]>([]);
  const [friendSearch, setFriendSearch] = useState('');
  const [searchResults, setSearchResults] = useState<FriendUser[]>([]);
  const [showFindFriends, setShowFindFriends] = useState(false);

  const observerTarget = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setUserPosts(getLocalUserTeaPosts());
    fetchFriendsLists().then(({ following: fg, followers: fr }) => {
      setFollowing(fg);
      setFollowers(fr);
    });
    fetchFriendsActivity().then(setFriendActivity);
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

  // Infinite Scroll Intersection Observer
  useEffect(() => {
    if (filter === 'friends') return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && !loading && !loadingMore && hasMore) {
          fetchFeed(false);
        }
      },
      { threshold: 0.2, rootMargin: '200px' }
    );

    const currentTarget = observerTarget.current;
    if (currentTarget) {
      observer.observe(currentTarget);
    }

    return () => {
      if (currentTarget) observer.unobserve(currentTarget);
    };
  }, [fetchFeed, loading, loadingMore, hasMore, filter]);

  const handlePublishPost = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPostText.trim()) return;
    let username = 'guest_cinephile';
    let avatar = '';
    try {
      const saved = localStorage.getItem('cultpop_user');
      if (saved) {
        const parsed = JSON.parse(saved);
        username = parsed.username || username;
        avatar = parsed.avatar || '';
      }
    } catch {}

    const created = addLocalUserTeaPost({
      author: username,
      avatar,
      content: newPostText.trim(),
      movieTitle: newPostMovie.trim() || undefined,
      tags: newPostMovie.trim() ? [newPostMovie.trim().replace(/\s+/g, '')] : ['CultPop'],
    });
    setUserPosts((prev) => [created, ...prev]);
    setNewPostText('');
    setNewPostMovie('');
    toast.success('Posted to the Tea feed!');
  };

  const handleSearchFriends = async (q: string) => {
    setFriendSearch(q);
    if (!q.trim()) {
      setSearchResults([]);
      return;
    }
    const found = await searchCultPopUsers(q.trim());
    setSearchResults(found);
  };

  const handleToggleFollowFriend = async (u: FriendUser) => {
    const nowFollowing = await toggleFollowUser(u);
    const updated = await fetchFriendsLists();
    setFollowing(updated.following);
    setFollowers(updated.followers);
    fetchFriendsActivity().then(setFriendActivity);
    toast.success(nowFollowing ? `Following @${u.username}` : `Unfollowed @${u.username}`);
  };

  const filteredPosts = posts.filter((post) => {
    if (filter === 'all') return true;
    if (filter === 'youtube') return post.source.toLowerCase() === 'youtube';
    if (filter === 'reddit') return post.source.toLowerCase() === 'reddit';
    if (filter === 'news') return post.source.toLowerCase() === 'google' || post.source.toLowerCase() === 'news';
    return true;
  });

  return (
    <div className="max-w-2xl mx-auto py-4 sm:py-6 px-2 sm:px-0 space-y-5">
      {/* Spill the Tea Composer */}
      <form
        onSubmit={handlePublishPost}
        className="p-4 rounded-2xl bg-[var(--surface)] border border-[var(--border-subtle)] space-y-3"
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-[var(--text-secondary)]">
            Share a hot take, review, or movie note
          </span>
          <button
            type="button"
            onClick={() => setShowFindFriends(!showFindFriends)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent)] hover:underline cursor-pointer"
          >
            <UserPlus size={14} strokeWidth={1.5} />
            <span>Friends ({following.length})</span>
          </button>
        </div>

        <textarea
          value={newPostText}
          onChange={(e) => setNewPostText(e.target.value)}
          placeholder="What are you watching or thinking about?"
          rows={2}
          className="w-full bg-[var(--background)] border border-[var(--border)] focus:border-[var(--accent)] rounded-xl px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none resize-none transition-colors"
        />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <input
            type="text"
            value={newPostMovie}
            onChange={(e) => setNewPostMovie(e.target.value)}
            placeholder="Tag a movie or show (optional)"
            className="flex-1 bg-[var(--background)] border border-[var(--border-subtle)] focus:border-[var(--accent)] rounded-lg px-3 py-1.5 text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none"
          />
          <button
            type="submit"
            disabled={!newPostText.trim()}
            className="h-9 px-4 rounded-lg bg-[var(--accent)] text-[var(--accent-foreground)] text-xs font-medium inline-flex items-center justify-center gap-1.5 disabled:opacity-40 cursor-pointer hover:opacity-90 transition-opacity"
          >
            <Send size={13} strokeWidth={1.5} />
            <span>Post</span>
          </button>
        </div>
      </form>

      {/* Optional Find Friends Panel */}
      {showFindFriends && (
        <div className="p-4 rounded-2xl bg-[var(--surface)] border border-[var(--border)] space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium text-[var(--text-primary)] flex items-center gap-2">
              <Users size={15} strokeWidth={1.5} className="text-[var(--accent)]" />
              <span>Find friends & manage following</span>
            </h3>
            <span className="text-xs text-[var(--text-muted)]">
              {following.length} following · {followers.length} followers
            </span>
          </div>

          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="text"
              value={friendSearch}
              onChange={(e) => handleSearchFriends(e.target.value)}
              placeholder="Search CultPop users by username..."
              className="w-full bg-[var(--background)] border border-[var(--border)] focus:border-[var(--accent)] rounded-lg pl-8 pr-3 py-2 text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none"
            />
          </div>

          {searchResults.length > 0 && (
            <div className="space-y-1.5 max-h-48 overflow-y-auto">
              {searchResults.map((u) => {
                const isFollowing = following.some((f) => f._id === u._id);
                return (
                  <div
                    key={u._id}
                    className="flex items-center justify-between p-2 rounded-lg bg-[var(--background)] border border-[var(--border-subtle)]"
                  >
                    <span className="text-xs font-medium text-[var(--text-primary)]">@{u.username}</span>
                    <button
                      type="button"
                      onClick={() => handleToggleFollowFriend(u)}
                      className={`px-2.5 py-1 rounded-md text-xs font-medium inline-flex items-center gap-1 cursor-pointer ${
                        isFollowing
                          ? 'bg-[var(--surface-elevated)] text-[var(--text-secondary)] border border-[var(--border)]'
                          : 'bg-[var(--accent)] text-[var(--accent-foreground)]'
                      }`}
                    >
                      {isFollowing ? <UserCheck size={12} /> : <UserPlus size={12} />}
                      <span>{isFollowing ? 'Following' : 'Follow'}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Header with Title and Filter Pills */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-medium text-[var(--text-primary)] tracking-tight flex items-center gap-2 font-display">
            <Flame className="w-5 h-5 text-[var(--accent)]" />
            Cultural feed
          </h2>
          <p className="text-xs text-[var(--text-secondary)] mt-1">
            Articles, discussions, video breakdowns, and friend activity
          </p>
        </div>

        {/* Source Filter Switcher */}
        <div className="flex items-center gap-1 bg-[var(--surface)] p-1 rounded-[10px] border border-[var(--border-subtle)] self-start sm:self-auto overflow-x-auto max-w-full">
          {[
            { id: 'all', label: 'All', icon: null },
            { id: 'news', label: 'Articles', icon: 'articles' },
            { id: 'youtube', label: 'Videos', icon: null },
            { id: 'reddit', label: 'Discussions', icon: null },
            { id: 'friends', label: 'Friends', icon: 'friends' },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setFilter(item.id as any)}
              className={`px-3 py-1.5 rounded-[7px] text-[11px] font-medium tracking-wide transition-all cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap ${
                filter === item.id
                  ? 'bg-[var(--accent)] text-[var(--accent-foreground)] shadow-sm'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {item.icon === 'articles' && <ArticlesEditorialIcon />}
              {item.icon === 'friends' && <Users size={13} strokeWidth={1.5} />}
              <span>{item.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Friends Activity Tab */}
      {filter === 'friends' ? (
        <div className="space-y-3">
          {friendActivity.length === 0 ? (
            <div className="text-center py-14 bg-[var(--surface)] border border-[var(--border-subtle)] rounded-2xl px-4 space-y-3">
              <Users className="w-8 h-8 text-[var(--accent)]/60 mx-auto" />
              <h3 className="text-sm font-medium text-[var(--text-primary)]">
                No friend activity yet
              </h3>
              <p className="text-xs text-[var(--text-secondary)] max-w-xs mx-auto">
                Follow friends to see when they log movies, write reviews, or create new collections.
              </p>
              <button
                type="button"
                onClick={() => setShowFindFriends(true)}
                className="px-3.5 py-2 rounded-lg bg-[var(--accent)] text-[var(--accent-foreground)] text-xs font-medium cursor-pointer"
              >
                Find friends
              </button>
            </div>
          ) : (
            friendActivity.map((act) => {
              const poster = getSafePosterUrl(act.poster_path);
              return (
                <div
                  key={act.id}
                  className="p-4 rounded-xl bg-[var(--surface)] border border-[var(--border-subtle)] flex items-start gap-3"
                >
                  {act.type === 'collection' ? (
                    <div className="w-10 h-14 rounded-lg bg-[var(--accent-soft)] border border-[var(--accent)]/20 flex items-center justify-center shrink-0">
                      <FolderPlus size={18} className="text-[var(--accent)]" />
                    </div>
                  ) : poster ? (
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
                      <span className="font-semibold">@{act.username}</span>{' '}
                      {act.type === 'collection' ? (
                        <>
                          created collection{' '}
                          <span className="font-medium text-[var(--accent)]">
                            {act.collectionName}
                          </span>{' '}
                          ({act.movieCount || 0} films)
                        </>
                      ) : (
                        <>
                          watched{' '}
                          {act.movieId ? (
                            <Link
                              href={`/movie/${act.movieId}`}
                              className="font-medium text-[var(--accent)] hover:underline"
                            >
                              {act.title}
                            </Link>
                          ) : (
                            <span className="font-medium">{act.title}</span>
                          )}
                          {act.rating ? ` · ★ ${act.rating}/5` : ''}
                        </>
                      )}
                    </p>
                    {act.review && (
                      <p className="text-xs text-[var(--text-secondary)] italic">
                        &ldquo;{act.review}&rdquo;
                      </p>
                    )}
                    <p className="text-[11px] text-[var(--text-muted)]">
                      {new Date(act.timestamp).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              );
            })
          )}
        </div>
      ) : (
        <>
          {/* User-created Tea posts */}
          {filter === 'all' &&
            userPosts.map((up) => (
              <div
                key={up.id}
                className="rounded-[12px] border border-[var(--accent)]/30 bg-[var(--surface)] p-4 sm:p-5 space-y-2"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[var(--text-primary)]">@{up.author}</span>
                  <span className="text-[var(--text-muted)]">
                    {new Date(up.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
                <p className="text-sm text-[var(--text-primary)] leading-relaxed">{up.content}</p>
                {up.movieTitle && (
                  <span className="inline-block px-2 py-0.5 rounded bg-[var(--accent-soft)] text-[var(--accent)] text-xs font-medium">
                    {up.movieTitle}
                  </span>
                )}
              </div>
            ))}

          {loading ? (
            <div className="space-y-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="bg-[var(--surface)] border border-[var(--border-subtle)] rounded-2xl overflow-hidden p-5 space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-[var(--surface-elevated)]" />
                    <div className="space-y-1.5 flex-1">
                      <div className="h-3 bg-[var(--surface-elevated)] rounded-md w-28" />
                      <div className="h-2.5 bg-[var(--surface-elevated)] rounded-md w-20" />
                    </div>
                  </div>
                  <div className="h-4 bg-[var(--surface-elevated)] rounded-md w-full" />
                  <div className="h-4 bg-[var(--surface-elevated)] rounded-md w-4/5" />
                  <div className="h-44 bg-[var(--surface-elevated)] rounded-xl" />
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="text-center py-16 bg-[var(--surface)] border border-[var(--border-subtle)] rounded-2xl">
              <MessageCircle className="w-8 h-8 text-[var(--text-muted)] mx-auto mb-3" />
              <p className="text-sm text-[var(--text-secondary)]">{error}</p>
              <button
                onClick={() => fetchFeed(true)}
                className="mt-3 px-4 py-2 bg-[var(--accent)] text-[var(--accent-foreground)] text-xs font-medium rounded-lg hover:opacity-90 transition-opacity cursor-pointer"
              >
                Retry
              </button>
            </div>
          ) : filteredPosts.length > 0 ? (
            <div className="space-y-4">
              {filteredPosts.map((post) => (
                <FeedCard key={post.id} post={post} />
              ))}

              {/* Infinite Scroll Sentinel & Indicator */}
              <div ref={observerTarget} className="py-6 flex justify-center items-center">
                {loadingMore ? (
                  <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
                    <div className="w-4 h-4 rounded-full border-2 border-t-[var(--accent)] border-[var(--border)] animate-spin" />
                    <span>Loading more threads...</span>
                  </div>
                ) : hasMore ? (
                  <div className="h-10 text-[11px] text-[var(--text-muted)] flex items-center justify-center">
                    Scroll for more culture threads
                  </div>
                ) : (
                  <span className="text-xs text-[var(--text-muted)]">You&apos;ve caught up with the cultural timeline.</span>
                )}
              </div>
            </div>
          ) : (
            <div className="text-center py-16 bg-[var(--surface)] border border-[var(--border-subtle)] rounded-2xl">
              <Flame className="w-8 h-8 text-[var(--accent)]/40 mx-auto mb-3" />
              <h3 className="text-sm font-medium text-[var(--text-primary)]">No threads for this filter</h3>
              <p className="text-xs text-[var(--text-secondary)] mt-1 max-w-xs mx-auto">
                Try switching back to &apos;All&apos; to view all real-time culture updates.
              </p>
              <button
                onClick={() => setFilter('all')}
                className="mt-3 px-3 py-1.5 bg-[var(--accent)] text-[var(--accent-foreground)] text-xs font-medium rounded-md cursor-pointer hover:opacity-90 transition-opacity"
              >
                Show all
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
