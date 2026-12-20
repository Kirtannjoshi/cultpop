'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import {
  UserPlus,
  UserCheck,
  MessageSquare,
  ExternalLink,
  Film,
  Music,
  BookOpen,
  Gamepad2,
  Star,
  Lock,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { BackButton } from '@/components/BackButton';

interface PublicUser {
  _id: string;
  username: string;
  displayName?: string;
  avatar?: string;
  bio?: string;
  bannerUrl?: string;
  bannerGradient?: string;
  socialLinks?: {
    instagram?: string;
    twitter?: string;
    letterboxd?: string;
    spotify?: string;
    website?: string;
  };
  followedArtists?: Array<{ id: string; name: string; role?: string; profile_path?: string }>;
  followersCount: number;
  followingCount: number;
  isPrivate?: boolean;
}

interface PublicLog {
  id: string;
  mediaId: string;
  type: 'movie' | 'tv' | 'music' | 'book' | 'game';
  title: string;
  subtitle?: string;
  posterUrl?: string;
  rating?: number | null;
  review?: string;
  loggedAt: string;
}

interface PublicLinePost {
  id: string;
  content: string;
  movieTitle?: string;
  communityName?: string;
  likes: number;
  commentsCount: number;
  timestamp: string;
}

interface PublicCollection {
  id: string;
  name: string;
  description?: string;
  visibility: 'public' | 'friends' | 'private';
  itemCount: number;
  createdAt: string;
}

interface ProfilePermissions {
  canViewProfile: boolean;
  canViewLogs: boolean;
  canViewLibrary: boolean;
  canViewLines: boolean;
  canMessage: boolean;
  dmClosedReason: string | null;
}

function buildSocialHref(kind: string, val: string): string {
  const clean = val.trim();
  if (clean.startsWith('http://') || clean.startsWith('https://')) return clean;
  const handle = clean.replace(/^@/, '');
  if (kind === 'instagram') return `https://instagram.com/${handle}`;
  if (kind === 'twitter') return `https://x.com/${handle}`;
  if (kind === 'letterboxd') return `https://letterboxd.com/${handle}`;
  if (kind === 'spotify') return `https://open.spotify.com/user/${handle}`;
  return `https://${clean}`;
}

export default function PublicUserProfilePage() {
  const params = useParams();
  const username = String(params?.username || '');
  const [user, setUser] = useState<PublicUser | null>(null);
  const [recentLogs, setRecentLogs] = useState<PublicLog[]>([]);
  const [linePosts, setLinePosts] = useState<PublicLinePost[]>([]);
  const [collections, setCollections] = useState<PublicCollection[]>([]);
  const [permissions, setPermissions] = useState<ProfilePermissions>({
    canViewProfile: true,
    canViewLogs: true,
    canViewLibrary: true,
    canViewLines: true,
    canMessage: true,
    dmClosedReason: null,
  });
  const [activeTab, setActiveTab] = useState<'logs' | 'lines' | 'shelves'>('logs');
  const [isFollowing, setIsFollowing] = useState(false);
  const [isSelf, setIsSelf] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!username) return;
    fetch(`/api/user/profile/${encodeURIComponent(username)}`)
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data?.error || 'User not found');
        setUser(data.user);
        setRecentLogs(Array.isArray(data.recentLogs) ? data.recentLogs : []);
        setLinePosts(Array.isArray(data.linePosts) ? data.linePosts : []);
        setCollections(Array.isArray(data.collections) ? data.collections : []);
        if (data.permissions) setPermissions(data.permissions);
        setIsFollowing(Boolean(data.isFollowing));
        setIsSelf(Boolean(data.isSelf));
      })
      .catch((err) => setError(err?.message || 'Could not load profile'))
      .finally(() => setLoading(false));
  }, [username]);

  const handleToggleFollow = async () => {
    if (!user) return;
    try {
      const res = await fetch('/api/notifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'sendFriendRequest',
          toUserId: user._id,
          toUsername: user.username,
        }),
      });
      if (res.status === 401) {
        window.dispatchEvent(new CustomEvent('open-login-modal'));
        return;
      }
      if (res.ok) {
        setIsFollowing(true);
        toast.success(`Friend request sent to @${user.username}`);
      } else {
        toast.error('Could not send friend request');
      }
    } catch {
      toast.error('Could not send friend request');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[var(--background)] flex items-center justify-center">
        <div className="w-8 h-8 rounded-full border-2 border-t-[var(--accent)] border-[var(--border)] animate-spin" />
      </div>
    );
  }

  if (error || !user) {
    return (
      <div className="min-h-screen bg-[var(--background)] text-[var(--text-primary)] px-4 py-16">
        <div className="max-w-xl mx-auto text-center space-y-4">
          <p className="text-sm text-[var(--text-secondary)]">{error || 'Profile not found'}</p>
          <BackButton label="Go back" />
        </div>
      </div>
    );
  }

  const socialEntries = Object.entries(user.socialLinks || {}).filter(
    ([, val]) => typeof val === 'string' && val.trim().length > 0
  );

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--text-primary)] pb-24">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-6 space-y-6">
        <div className="flex items-center justify-between">
          <BackButton label="Back" />
          {isSelf && (
            <Link
              href="/profile"
              className="text-xs font-medium text-[var(--accent)] hover:underline"
            >
              Open my full profile
            </Link>
          )}
        </div>

        {/* Profile Header Card */}
        <div className="rounded-2xl bg-[var(--surface)] border border-[var(--border-subtle)] overflow-hidden">
          <div className={`h-32 sm:h-40 relative ${user.bannerGradient || 'bg-[var(--surface-elevated)]'}`}>
            {user.bannerUrl && (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img src={user.bannerUrl} alt="" className="w-full h-full object-cover" />
            )}
          </div>

          <div className="p-5 sm:p-6 -mt-12 relative space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="flex items-end gap-4">
                <div className="w-20 h-20 rounded-2xl border-4 border-[var(--surface)] bg-[var(--surface-elevated)] overflow-hidden flex items-center justify-center text-lg font-semibold shrink-0">
                  {user.avatar && (user.avatar.startsWith('http') || user.avatar.startsWith('data:')) ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img src={user.avatar} alt={user.username} className="w-full h-full object-cover" />
                  ) : (
                    user.username.slice(0, 2).toUpperCase()
                  )}
                </div>
                <div className="pb-1">
                  <h1 className="text-xl sm:text-2xl font-display font-medium text-[var(--text-primary)]">
                    @{user.username}
                  </h1>
                  <p className="text-xs text-[var(--text-muted)] tabular-nums">
                    {user.followersCount} followers · {user.followingCount} following
                  </p>
                </div>
              </div>

              {!isSelf && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleToggleFollow}
                    className={`h-9 px-4 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer ${
                      isFollowing
                        ? 'bg-[var(--surface-elevated)] border border-[var(--border)] text-[var(--text-secondary)]'
                        : 'bg-[var(--accent)] text-[var(--accent-foreground)]'
                    }`}
                  >
                    {isFollowing ? <UserCheck size={14} strokeWidth={1.5} /> : <UserPlus size={14} strokeWidth={1.5} />}
                    <span>{isFollowing ? 'Connected' : 'Add friend'}</span>
                  </button>
                  {permissions.canMessage ? (
                    <Link
                      href={`/messages?user=${encodeURIComponent(user.username)}`}
                      className="h-9 px-3.5 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border)] text-xs font-medium text-[var(--text-primary)] inline-flex items-center gap-1.5"
                    >
                      <MessageSquare size={14} strokeWidth={1.5} />
                      <span>Message</span>
                    </Link>
                  ) : (
                    <span
                      title={permissions.dmClosedReason || "This user isn't accepting messages"}
                      className="h-9 px-3.5 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-muted)] inline-flex items-center gap-1.5 cursor-not-allowed"
                    >
                      <Lock size={13} strokeWidth={1.5} />
                      <span>DMs closed</span>
                    </span>
                  )}
                </div>
              )}
            </div>

            {user.bio && (
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed max-w-2xl">
                {user.bio}
              </p>
            )}

            {socialEntries.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {socialEntries.map(([kind, val]) => (
                  <a
                    key={kind}
                    href={buildSocialHref(kind, String(val))}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--background)] border border-[var(--border-subtle)] hover:border-[var(--accent)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors capitalize"
                  >
                    <span>{kind}</span>
                    <ExternalLink size={11} strokeWidth={1.5} />
                  </a>
                ))}
              </div>
            )}
          </div>
        </div>

        {user.isPrivate ? (
          <div className="p-10 rounded-2xl bg-[var(--surface)] border border-[var(--border-subtle)] text-center space-y-2">
            <Lock size={22} strokeWidth={1.5} className="mx-auto text-[var(--text-muted)]" />
            <p className="text-sm font-medium text-[var(--text-primary)]">This profile is private</p>
            <p className="text-xs text-[var(--text-secondary)]">
              Connect with @{user.username} to see their cultural logs and activity.
            </p>
          </div>
        ) : (
          <>
            {user.followedArtists && user.followedArtists.length > 0 && (
              <div className="space-y-2.5">
                <h2 className="text-sm font-medium text-[var(--text-primary)]">Followed artists & creators</h2>
                <div className="flex flex-wrap gap-2">
                  {user.followedArtists.slice(0, 12).map((a) => (
                    <Link
                      key={a.id}
                      href={
                        String(a.role || '').toLowerCase().includes('music')
                          ? `/music/artist/${encodeURIComponent(a.id)}`
                          : `/person/${encodeURIComponent(a.id)}`
                      }
                      className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[var(--surface)] border border-[var(--border-subtle)] hover:border-[var(--accent)] text-xs text-[var(--text-primary)] transition-colors"
                    >
                      <span className="font-medium">{a.name}</span>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-4">
              {/* Profile Tabs */}
              <div className="flex items-center gap-1 border-b border-[var(--border-subtle)]">
                {(
                  [
                    { id: 'logs', label: 'Recent logs', count: recentLogs.length },
                    { id: 'lines', label: 'Lines', count: linePosts.length },
                    { id: 'shelves', label: 'Shelves', count: collections.length },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`px-3.5 py-2.5 text-xs font-medium border-b-2 transition-colors cursor-pointer ${
                      activeTab === tab.id
                        ? 'border-[var(--accent)] text-[var(--text-primary)]'
                        : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-secondary)]'
                    }`}
                  >
                    {tab.label}
                    {tab.count > 0 && (
                      <span className="ml-1.5 text-[11px] tabular-nums text-[var(--text-muted)]">
                        {tab.count}
                      </span>
                    )}
                  </button>
                ))}
              </div>

              {activeTab === 'logs' && (
                !permissions.canViewLogs ? (
                  <div className="p-8 rounded-2xl bg-[var(--surface)] border border-[var(--border-subtle)] text-center text-xs text-[var(--text-muted)] space-y-1">
                    <Lock size={16} strokeWidth={1.5} className="mx-auto" />
                    <p>@{user.username}&apos;s logs are private.</p>
                  </div>
                ) : recentLogs.length === 0 ? (
                  <div className="p-8 rounded-2xl bg-[var(--surface)] border border-[var(--border-subtle)] text-center text-xs text-[var(--text-muted)]">
                    No recent logs shared yet.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {recentLogs.map((log) => {
                      const href =
                        log.type === 'music'
                          ? `/music/album/${log.mediaId}`
                          : log.type === 'tv'
                          ? `/tv/${log.mediaId}`
                          : log.type === 'book'
                          ? `/book/${log.mediaId}`
                          : log.type === 'game'
                          ? `/game/${log.mediaId}`
                          : `/movie/${log.mediaId}`;
                      const Icon =
                        log.type === 'music'
                          ? Music
                          : log.type === 'book'
                          ? BookOpen
                          : log.type === 'game'
                          ? Gamepad2
                          : Film;

                      return (
                        <Link
                          key={log.id}
                          href={href}
                          className="p-3 rounded-xl bg-[var(--surface)] border border-[var(--border-subtle)] hover:border-[var(--border)] flex items-center gap-3 transition-colors"
                        >
                          <div className="w-11 h-14 rounded-lg bg-[var(--surface-elevated)] overflow-hidden flex items-center justify-center shrink-0">
                            {log.posterUrl ? (
                              /* eslint-disable-next-line @next/next/no-img-element */
                              <img src={log.posterUrl} alt={log.title} className="w-full h-full object-cover" />
                            ) : (
                              <Icon size={16} strokeWidth={1.5} className="text-[var(--text-muted)]" />
                            )}
                          </div>
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <p className="text-xs font-medium text-[var(--text-primary)] truncate">{log.title}</p>
                            <p className="text-[11px] text-[var(--text-muted)] capitalize">
                              {log.type}
                              {log.subtitle ? ` · ${log.subtitle}` : ''}
                            </p>
                            {log.rating && (
                              <span className="inline-flex items-center gap-1 text-[11px] text-[var(--rating)] tabular-nums">
                                <Star size={10} fill="currentColor" />
                                {log.rating}/5
                              </span>
                            )}
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                )
              )}

              {activeTab === 'lines' && (
                !permissions.canViewLines ? (
                  <div className="p-8 rounded-2xl bg-[var(--surface)] border border-[var(--border-subtle)] text-center text-xs text-[var(--text-muted)] space-y-1">
                    <Lock size={16} strokeWidth={1.5} className="mx-auto" />
                    <p>@{user.username}&apos;s Line posts are private.</p>
                  </div>
                ) : linePosts.length === 0 ? (
                  <div className="p-8 rounded-2xl bg-[var(--surface)] border border-[var(--border-subtle)] text-center text-xs text-[var(--text-muted)]">
                    No Line posts yet.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {linePosts.map((post) => (
                      <div
                        key={post.id}
                        className="p-4 rounded-xl bg-[var(--surface)] border border-[var(--border-subtle)] space-y-2"
                      >
                        <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                          <span>{post.communityName ? `l/${post.communityName}` : 'General Line'}</span>
                          <span className="tabular-nums">
                            {new Date(post.timestamp).toLocaleDateString()}
                          </span>
                        </div>
                        <p className="text-sm text-[var(--text-primary)] leading-relaxed">{post.content}</p>
                        {post.movieTitle && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[var(--background)] border border-[var(--border-subtle)] text-[11px] text-[var(--text-secondary)]">
                            <Film size={11} strokeWidth={1.5} />
                            {post.movieTitle}
                          </span>
                        )}
                        <div className="text-[11px] text-[var(--text-muted)] tabular-nums pt-1">
                          {post.likes} likes · {post.commentsCount} replies
                        </div>
                      </div>
                    ))}
                  </div>
                )
              )}

              {activeTab === 'shelves' && (
                !permissions.canViewLibrary ? (
                  <div className="p-8 rounded-2xl bg-[var(--surface)] border border-[var(--border-subtle)] text-center text-xs text-[var(--text-muted)] space-y-1">
                    <Lock size={16} strokeWidth={1.5} className="mx-auto" />
                    <p>@{user.username}&apos;s library &amp; shelves are private.</p>
                  </div>
                ) : collections.length === 0 ? (
                  <div className="p-8 rounded-2xl bg-[var(--surface)] border border-[var(--border-subtle)] text-center text-xs text-[var(--text-muted)]">
                    No public shelves shared yet.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {collections.map((col) => (
                      <div
                        key={col.id}
                        className="p-4 rounded-xl bg-[var(--surface)] border border-[var(--border-subtle)] space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm font-medium text-[var(--text-primary)] truncate">{col.name}</p>
                          <span className="text-[10px] capitalize px-2 py-0.5 rounded bg-[var(--background)] border border-[var(--border-subtle)] text-[var(--text-muted)]">
                            {col.visibility}
                          </span>
                        </div>
                        {col.description && (
                          <p className="text-xs text-[var(--text-secondary)] line-clamp-2">{col.description}</p>
                        )}
                        <p className="text-[11px] text-[var(--text-muted)] tabular-nums">
                          {col.itemCount} {col.itemCount === 1 ? 'item' : 'items'}
                        </p>
                      </div>
                    ))}
                  </div>
                )
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

