'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  Bell,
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
  MessageSquare,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { InboxMessagesPanel } from '@/components/InboxMessagesPanel';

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

export default function InboxPage() {
  const [friendRequests, setFriendRequests] = useState<FriendRequestItem[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [friendActivity, setFriendActivity] = useState<FriendActivityEntry[]>([]);
  const [activityPage, setActivityPage] = useState(1);
  const [hasMoreActivity, setHasMoreActivity] = useState(false);

  const [primaryTab, setPrimaryTab] = useState<'notifications' | 'messages' | 'activity'>('notifications');
  const [loading, setLoading] = useState(true);
  const [unauthenticated, setUnauthenticated] = useState(false);

  const loadInbox = useCallback(async (page = 1, appendActivity = false) => {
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
    loadInbox(1, false);
    const timer = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      loadInbox(1, false);
    }, 15000);
    return () => clearInterval(timer);
  }, [loadInbox]);

  const handleRespondRequest = async (requestId: string, decision: 'accepted' | 'declined') => {
    try {
      const res = await fetch('/api/notifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'respondFriendRequest', requestId, decision }),
      });
      if (res.ok) {
        toast.success(decision === 'accepted' ? 'Friend request accepted' : 'Request declined');
        loadInbox(1, false);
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
        loadInbox(1, false);
      }
    } catch {}
  };

  if (unauthenticated) {
    return (
      <div className="min-h-[70vh] bg-[var(--background)] flex flex-col items-center justify-center p-6 text-center space-y-4">
        <Bell size={28} strokeWidth={1.5} className="text-[var(--accent)]" />
        <h1 className="text-2xl font-medium font-display text-[var(--text-primary)]">Notifications & activity</h1>
        <p className="text-xs text-[var(--text-secondary)] max-w-sm">
          Sign in to view friend requests, notifications, and friend activity.
        </p>
        <Link
          href="/login"
          className="px-5 py-2.5 rounded-lg bg-[var(--accent)] text-[var(--accent-foreground)] text-xs font-medium"
        >
          Sign in
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--text-primary)] pb-24">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-5">
          <div>
            <h1 className="text-2xl font-medium font-display text-[var(--text-primary)] flex items-center gap-2">
              <Bell size={20} strokeWidth={1.5} className="text-[var(--accent)]" />
              <span>Inbox</span>
            </h1>
            <p className="text-xs text-[var(--text-secondary)] mt-1">
              Notifications, friend requests, and friend entertainment activity
            </p>
          </div>

          {primaryTab === 'notifications' && (
            <button
              type="button"
              onClick={handleMarkAllRead}
              className="h-9 px-3.5 rounded-lg bg-[var(--surface)] border border-[var(--border)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
            >
              <CheckCheck size={14} strokeWidth={1.5} />
              <span>Mark all read</span>
            </button>
          )}
        </div>

        {/* Two Separated Tabs: Notifications vs Activity */}
        <div className="flex items-center gap-2 bg-[var(--surface)] p-1 rounded-xl border border-[var(--border-subtle)] w-fit">
          <button
            type="button"
            onClick={() => setPrimaryTab('notifications')}
            className={`px-4 py-2 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
              primaryTab === 'notifications'
                ? 'bg-[var(--accent)] text-[var(--accent-foreground)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Bell size={14} strokeWidth={1.5} />
            <span>Notifications ({notifications.length + friendRequests.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setPrimaryTab('messages')}
            className={`px-4 py-2 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
              primaryTab === 'messages'
                ? 'bg-[var(--accent)] text-[var(--accent-foreground)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <MessageSquare size={14} strokeWidth={1.5} />
            <span>Messages</span>
          </button>
          <button
            type="button"
            onClick={() => setPrimaryTab('activity')}
            className={`px-4 py-2 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
              primaryTab === 'activity'
                ? 'bg-[var(--accent)] text-[var(--accent-foreground)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Activity size={14} strokeWidth={1.5} />
            <span>Activity ({friendActivity.length})</span>
          </button>
        </div>

        {primaryTab === 'messages' && <InboxMessagesPanel />}

        {/* TAB 1: NOTIFICATIONS & FRIEND REQUESTS */}
        {primaryTab === 'notifications' && (
          <div className="space-y-6">
            {friendRequests.length > 0 && (
              <section className="space-y-3">
                <h2 className="text-xs font-medium text-[var(--text-secondary)] flex items-center gap-1.5">
                  <UserPlus size={14} strokeWidth={1.5} className="text-[var(--accent)]" />
                  <span>Pending friend requests</span>
                </h2>
                <div className="space-y-2">
                  {friendRequests.map((req) => (
                    <div
                      key={req._id}
                      className="p-4 rounded-xl bg-[var(--surface)] border border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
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
                          className="h-9 px-3.5 rounded-lg bg-[var(--accent)] text-[var(--accent-foreground)] text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Check size={13} />
                          <span>Accept</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRespondRequest(req._id, 'declined')}
                          className="h-9 px-3.5 rounded-lg bg-[var(--surface-elevated)] border border-[var(--border)] text-xs font-medium text-[var(--text-secondary)] inline-flex items-center gap-1 cursor-pointer"
                        >
                          <X size={13} />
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
                <div className="py-16 text-center rounded-2xl bg-[var(--surface)] border border-[var(--border-subtle)] space-y-2">
                  <Bell size={28} strokeWidth={1.5} className="mx-auto text-[var(--text-muted)]" />
                  <p className="text-sm font-medium text-[var(--text-primary)]">You&apos;re all caught up</p>
                  <p className="text-xs text-[var(--text-muted)]">
                    Likes, new followers, and friend requests will appear here.
                  </p>
                </div>
              ) : (
                notifications.map((n) => (
                  <div
                    key={n._id}
                    className={`p-4 rounded-xl border flex items-start gap-3 ${
                      n.readAt
                        ? 'bg-[var(--surface)] border-[var(--border-subtle)]'
                        : 'bg-[var(--surface-elevated)] border-[var(--accent)]/40'
                    }`}
                  >
                    <div className="w-8 h-8 rounded-full bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center shrink-0">
                      {n.type === 'like' ? (
                        <Heart size={14} strokeWidth={1.5} />
                      ) : n.type.includes('friend') ? (
                        <Users size={14} strokeWidth={1.5} />
                      ) : (
                        <Sparkles size={14} strokeWidth={1.5} />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs sm:text-sm text-[var(--text-primary)]">{n.message}</p>
                      <p className="text-[11px] text-[var(--text-muted)] mt-1">
                        {new Date(n.createdAt).toLocaleString()}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </section>
          </div>
        )}

        {/* TAB 2: FRIEND ENTERTAINMENT ACTIVITY */}
        {primaryTab === 'activity' && (
          <div className="space-y-3">
            {friendActivity.length === 0 ? (
              <div className="py-16 text-center rounded-2xl bg-[var(--surface)] border border-[var(--border-subtle)] space-y-3 px-4">
                <Activity size={28} strokeWidth={1.5} className="mx-auto text-[var(--text-muted)]" />
                <p className="text-sm font-medium text-[var(--text-primary)]">No friend activity yet</p>
                <p className="text-xs text-[var(--text-muted)] max-w-xs mx-auto">
                  Follow friends in the Social tab on Tea to see what they watch, rate, and collect.
                </p>
                <Link
                  href="/tea"
                  className="inline-block px-4 py-2 rounded-lg bg-[var(--accent)] text-[var(--accent-foreground)] text-xs font-medium"
                >
                  Discover friends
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
                      className="p-4 rounded-xl bg-[var(--surface)] border border-[var(--border-subtle)] hover:border-[var(--accent)] transition-colors flex items-start gap-3"
                    >
                      {act.type === 'collection' ? (
                        <div className="w-11 h-14 rounded-lg bg-[var(--accent-soft)] border border-[var(--accent)]/20 flex items-center justify-center shrink-0">
                          <FolderPlus size={18} className="text-[var(--accent)]" />
                        </div>
                      ) : act.artworkUrl ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={act.artworkUrl}
                          alt={act.title}
                          className="w-11 h-14 rounded-lg object-cover border border-[var(--border-subtle)] shrink-0"
                        />
                      ) : (
                        <div className="w-11 h-14 rounded-lg bg-[var(--surface-elevated)] flex items-center justify-center shrink-0">
                          <Film size={16} className="text-[var(--text-muted)]" />
                        </div>
                      )}

                      <div className="flex-1 min-w-0 space-y-1">
                        <p className="text-xs sm:text-sm text-[var(--text-primary)]">
                          <span className="font-medium">@{act.username}</span>{' '}
                          {act.type === 'collection'
                            ? `created collection "${act.title}" (${act.movieCount || 0} titles)`
                            : act.type === 'rated'
                            ? `rated "${act.title}" ★ ${act.rating}/5`
                            : `logged "${act.title}"`}
                        </p>
                        {act.review && (
                          <p className="text-xs text-[var(--text-secondary)] italic line-clamp-2">
                            &ldquo;{act.review}&rdquo;
                          </p>
                        )}
                        <p className="text-[11px] text-[var(--text-muted)]">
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
                        loadInbox(nextPage, true);
                      }}
                      className="h-9 px-4 rounded-lg bg-[var(--surface)] border border-[var(--border)] text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent)] cursor-pointer"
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
