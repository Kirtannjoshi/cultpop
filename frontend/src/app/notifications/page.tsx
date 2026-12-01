'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  UserPlus,
  Check,
  X,
  CheckCheck,
  Sparkles,
  Heart,
  Users,
  Activity,
  Film,
  FolderPlus,
  Star,
} from 'lucide-react';
import toast from 'react-hot-toast';
import NotificationIcon from '@/components/icons/NotificationIcon';
import InboxSendIcon from '@/components/icons/InboxSendIcon';

interface FriendRequestItem {
  _id: string;
  fromUserId: string;
  fromUsername: string;
  createdAt: string;
}

interface NotificationItem {
  _id: string;
  type: string;
  actorUsername?: string;
  message: string;
  readAt: string | null;
  createdAt: string;
}

interface FriendActivityEntry {
  id: string;
  type: 'watched' | 'rated' | 'collection';
  username: string;
  avatar?: string;
  contentType: string;
  mediaId: string | number;
  title: string;
  artworkUrl?: string | null;
  rating?: number | null;
  review?: string | null;
  movieCount?: number;
  timestamp: string;
}

export default function NotificationsPage() {
  const [friendRequests, setFriendRequests] = useState<FriendRequestItem[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [friendActivity, setFriendActivity] = useState<FriendActivityEntry[]>([]);
  const [activityPage, setActivityPage] = useState(1);
  const [hasMoreActivity, setHasMoreActivity] = useState(false);

  const [activeTab, setActiveTab] = useState<'notifications' | 'activity'>('notifications');
  const [loading, setLoading] = useState(true);
  const [unauthenticated, setUnauthenticated] = useState(false);

  const loadNotifications = useCallback(async (page = 1, appendActivity = false) => {
    try {
      const res = await fetch(`/api/notifications?activityPage=${page}`);
      if (res.status === 401) {
        setUnauthenticated(true);
        setLoading(false);
        return;
      }
      if (res.ok) {
        const data = await res.json();
        setFriendRequests(data.friendRequests || []);
        setNotifications(data.notifications || []);
        setHasMoreActivity(Boolean(data.hasMoreActivity));
        setFriendActivity((prev) =>
          appendActivity ? [...prev, ...(data.friendActivity || [])] : data.friendActivity || []
        );
        setUnauthenticated(false);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadNotifications(1, false);
    const timer = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      loadNotifications(1, false);
    }, 15000);
    return () => clearInterval(timer);
  }, [loadNotifications]);

  const handleRespondRequest = async (requestId: string, decision: 'accepted' | 'declined') => {
    try {
      const res = await fetch('/api/notifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'respondFriendRequest', requestId, decision }),
      });
      if (res.ok) {
        toast.success(decision === 'accepted' ? 'Friend request accepted' : 'Request declined');
        loadNotifications(1, false);
      }
    } catch {
      toast.error('Failed to respond');
    }
  };

  const handleMarkAllRead = async () => {
    try {
      const res = await fetch('/api/notifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'markAllRead' }),
      });
      if (res.ok) {
        toast.success('All notifications marked read');
        loadNotifications(1, false);
      }
    } catch {}
  };

  if (unauthenticated) {
    return (
      <div className="min-h-[70vh] bg-[var(--background)] flex flex-col items-center justify-center p-6 text-center space-y-4">
        <NotificationIcon size={28} strokeWidth={1.5} className="text-[var(--accent)]" />
        <h1 className="text-2xl font-medium font-display text-[var(--text-primary)]">Notifications</h1>
        <p className="text-xs text-[var(--text-secondary)] max-w-sm">
          Sign in to view friend requests, mentions, and friend activity
        </p>
        <Link
          href="/login"
          className="px-5 py-2.5 rounded-[8px] bg-[var(--accent)] text-[var(--accent-foreground)] text-xs font-medium"
        >
          Sign in
        </Link>
      </div>
    );
  }

  const unreadCount = notifications.filter((n) => !n.readAt).length + friendRequests.length;

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--text-primary)] pb-24 md:pb-12">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-5">
          <div>
            <h1 className="text-2xl font-medium font-display tracking-[-0.02em] text-[var(--text-primary)] flex items-center gap-2.5">
              <NotificationIcon size={22} strokeWidth={1.5} unread={unreadCount > 0} className="text-[var(--accent)]" />
              <span>Notifications</span>
            </h1>
            <p className="text-xs text-[var(--text-secondary)] mt-1">
              Friend requests, replies, likes, and friend activity
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            {activeTab === 'notifications' && (
              <button
                type="button"
                onClick={handleMarkAllRead}
                className="h-9 px-3.5 rounded-[8px] bg-[var(--surface)] border border-[var(--border)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <CheckCheck size={15} strokeWidth={1.5} />
                <span>Mark all read</span>
              </button>
            )}
            <Link
              href="/messages"
              className="h-9 px-3.5 rounded-[8px] bg-[var(--surface)] border border-[var(--border)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--accent)]/50 inline-flex items-center gap-2 transition-colors"
            >
              <InboxSendIcon size={16} strokeWidth={1.5} />
              <span>Messages</span>
            </Link>
          </div>
        </div>

        {/* Two Tabs: Notifications vs Friend Activity */}
        <div className="flex items-center gap-1 bg-[var(--surface)] p-1 rounded-[10px] border border-[var(--border-subtle)] w-fit">
          <button
            type="button"
            onClick={() => setActiveTab('notifications')}
            className={`px-3.5 py-1.5 rounded-[8px] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors tabular-nums ${
              activeTab === 'notifications'
                ? 'bg-[var(--surface-elevated)] text-[var(--text-primary)] border border-[var(--border-subtle)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <NotificationIcon size={14} strokeWidth={1.5} />
            <span>Alerts ({notifications.length + friendRequests.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('activity')}
            className={`px-3.5 py-1.5 rounded-[8px] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors tabular-nums ${
              activeTab === 'activity'
                ? 'bg-[var(--surface-elevated)] text-[var(--text-primary)] border border-[var(--border-subtle)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Activity size={14} strokeWidth={1.5} />
            <span>Friend activity ({friendActivity.length})</span>
          </button>
        </div>

        {/* TAB 1: ALERTS & FRIEND REQUESTS */}
        {activeTab === 'notifications' && (
          <div className="space-y-6">
            {friendRequests.length > 0 && (
              <section className="space-y-3">
                <h2 className="text-xs font-medium text-[var(--text-secondary)] flex items-center gap-1.5">
                  <UserPlus size={15} strokeWidth={1.5} className="text-[var(--accent)]" />
                  <span>Pending friend requests</span>
                </h2>
                <div className="space-y-2">
                  {friendRequests.map((req) => (
                    <div
                      key={req._id}
                      className="p-4 rounded-[12px] bg-[var(--surface)] border border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div>
                        <p className="text-sm font-medium text-[var(--text-primary)]">@{req.fromUsername}</p>
                        <p className="text-xs text-[var(--text-muted)]">
                          Sent a friend request · {new Date(req.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleRespondRequest(req._id, 'accepted')}
                          className="h-9 px-3.5 rounded-[8px] bg-[var(--accent)] text-[var(--accent-foreground)] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Check size={14} strokeWidth={1.5} />
                          <span>Accept</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRespondRequest(req._id, 'declined')}
                          className="h-9 px-3.5 rounded-[8px] bg-[var(--surface-elevated)] border border-[var(--border)] text-xs font-medium text-[var(--text-secondary)] inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <X size={14} strokeWidth={1.5} />
                          <span>Decline</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            <section className="space-y-2">
              {loading ? (
                <p className="text-xs text-[var(--text-muted)] py-8 text-center">Loading notifications...</p>
              ) : notifications.length === 0 && friendRequests.length === 0 ? (
                <div className="py-16 text-center rounded-[14px] bg-[var(--surface)] border border-[var(--border-subtle)] space-y-2 px-4">
                  <NotificationIcon size={28} strokeWidth={1.5} className="mx-auto text-[var(--text-muted)]" />
                  <p className="text-sm font-medium text-[var(--text-primary)]">All caught up</p>
                  <p className="text-xs text-[var(--text-muted)]">
                    Likes, replies, new followers, and friend requests appear here
                  </p>
                </div>
              ) : (
                notifications.map((n) => (
                  <div
                    key={n._id}
                    className={`p-4 rounded-[12px] border border-[var(--border-subtle)] flex items-start gap-3 ${
                      n.readAt ? 'bg-[var(--surface)]' : 'bg-[var(--surface-elevated)]'
                    }`}
                  >
                    <div className="w-8 h-8 rounded-full bg-[var(--surface)] border border-[var(--border-subtle)] text-[var(--accent)] flex items-center justify-center shrink-0">
                      {n.type === 'like' ? (
                        <Heart size={15} strokeWidth={1.5} />
                      ) : n.type.includes('friend') ? (
                        <Users size={15} strokeWidth={1.5} />
                      ) : (
                        <Sparkles size={15} strokeWidth={1.5} />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs sm:text-sm text-[var(--text-primary)]">{n.message}</p>
                      <p className="text-[11px] text-[var(--text-muted)] mt-1 tabular-nums">
                        {new Date(n.createdAt).toLocaleString()}
                      </p>
                    </div>
                    {!n.readAt && (
                      <span
                        className="w-2 h-2 rounded-full bg-[var(--accent)] shrink-0 mt-1.5"
                        aria-label="Unread"
                      />
                    )}
                  </div>
                ))
              )}
            </section>
          </div>
        )}

        {/* TAB 2: FRIEND ACTIVITY */}
        {activeTab === 'activity' && (
          <div className="space-y-3">
            {friendActivity.length === 0 ? (
              <div className="py-16 text-center rounded-[14px] bg-[var(--surface)] border border-[var(--border-subtle)] space-y-3 px-4">
                <Activity size={28} strokeWidth={1.5} className="mx-auto text-[var(--text-muted)]" />
                <p className="text-sm font-medium text-[var(--text-primary)]">No friend activity yet</p>
                <p className="text-xs text-[var(--text-muted)] max-w-xs mx-auto">
                  Follow people on Tea to see what they watch, listen to, and collect
                </p>
                <Link
                  href="/tea"
                  className="inline-block px-4 py-2 rounded-[8px] bg-[var(--accent)] text-[var(--accent-foreground)] text-xs font-medium"
                >
                  Open Tea
                </Link>
              </div>
            ) : (
              <>
                {friendActivity.map((act) => {
                  const href =
                    act.type === 'collection'
                      ? '/library?tab=shelves'
                      : act.contentType === 'tv'
                      ? `/tv/${act.mediaId}`
                      : `/movie/${act.mediaId}`;
                  return (
                    <Link
                      key={act.id}
                      href={href}
                      className="p-4 rounded-[12px] bg-[var(--surface)] border border-[var(--border-subtle)] hover:border-[var(--accent)]/60 transition-colors flex items-start gap-3"
                    >
                      {act.type === 'collection' ? (
                        <div className="w-11 h-14 rounded-[8px] bg-[var(--accent-soft)] border border-[var(--accent)]/20 flex items-center justify-center shrink-0">
                          <FolderPlus size={18} strokeWidth={1.5} className="text-[var(--accent)]" />
                        </div>
                      ) : act.artworkUrl ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={act.artworkUrl}
                          alt={act.title}
                          className="w-11 h-14 rounded-[8px] object-cover border border-[var(--border-subtle)] shrink-0"
                        />
                      ) : (
                        <div className="w-11 h-14 rounded-[8px] bg-[var(--surface-elevated)] flex items-center justify-center shrink-0">
                          <Film size={16} strokeWidth={1.5} className="text-[var(--text-muted)]" />
                        </div>
                      )}

                      <div className="flex-1 min-w-0 space-y-1">
                        <p className="text-xs sm:text-sm text-[var(--text-primary)]">
                          <span className="font-medium">@{act.username}</span>{' '}
                          {act.type === 'collection'
                            ? `created collection "${act.title}" (${act.movieCount || 0} titles)`
                            : act.type === 'rated'
                            ? `rated "${act.title}"`
                            : `logged "${act.title}"`}
                          {act.type === 'rated' && act.rating ? (
                            <span className="inline-flex items-center gap-0.5 ml-1.5 text-[var(--accent)] font-medium tabular-nums">
                              <Star size={11} strokeWidth={1.5} fill="currentColor" />
                              {act.rating}/5
                            </span>
                          ) : null}
                        </p>
                        {act.review && (
                          <p className="text-xs text-[var(--text-secondary)] line-clamp-2">
                            &ldquo;{act.review}&rdquo;
                          </p>
                        )}
                        <p className="text-[11px] text-[var(--text-muted)] tabular-nums">
                          {new Date(act.timestamp).toLocaleDateString()}
                        </p>
                      </div>
                    </Link>
                  );
                })}

                {hasMoreActivity && (
                  <div className="pt-2 flex justify-center">
                    <button
                      type="button"
                      onClick={() => {
                        const nextPage = activityPage + 1;
                        setActivityPage(nextPage);
                        loadNotifications(nextPage, true);
                      }}
                      className="h-9 px-4 rounded-[8px] bg-[var(--surface)] border border-[var(--border)] text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent)] cursor-pointer transition-colors"
                    >
                      Load more activity
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

