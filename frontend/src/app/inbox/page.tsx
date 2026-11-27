'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { Bell, UserPlus, Check, X, CheckCheck, Sparkles, Heart, Users } from 'lucide-react';
import toast from 'react-hot-toast';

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

export default function InboxPage() {
  const [friendRequests, setFriendRequests] = useState<FriendRequestItem[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [activeTab, setActiveTab] = useState<'all' | 'requests'>('all');
  const [loading, setLoading] = useState(true);
  const [unauthenticated, setUnauthenticated] = useState(false);

  const loadInbox = useCallback(async () => {
    try {
      const res = await fetch('/api/notifications');
      if (res.status === 401) {
        setUnauthenticated(true);
        setLoading(false);
        return;
      }
      if (res.ok) {
        const data = await res.json();
        setFriendRequests(data.friendRequests || []);
        setNotifications(data.notifications || []);
        setUnauthenticated(false);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInbox();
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
        loadInbox();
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
        loadInbox();
      }
    } catch {}
  };

  if (unauthenticated) {
    return (
      <div className="min-h-[70vh] bg-[var(--background)] flex flex-col items-center justify-center p-6 text-center space-y-4">
        <Bell size={28} strokeWidth={1.5} className="text-[var(--accent)]" />
        <h1 className="text-2xl font-medium font-display text-[var(--text-primary)]">Notifications & requests</h1>
        <p className="text-xs text-[var(--text-secondary)] max-w-sm">
          Sign in to view friend requests, activity alerts, and community notifications.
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
              <span>Notifications</span>
            </h1>
            <p className="text-xs text-[var(--text-secondary)] mt-1">
              Friend requests, follower alerts, and activity updates
            </p>
          </div>

          <button
            type="button"
            onClick={handleMarkAllRead}
            className="h-9 px-3.5 rounded-lg bg-[var(--surface)] border border-[var(--border)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
          >
            <CheckCheck size={14} strokeWidth={1.5} />
            <span>Mark all read</span>
          </button>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('all')}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium border cursor-pointer ${
              activeTab === 'all'
                ? 'bg-[var(--accent)] text-[var(--accent-foreground)] border-transparent'
                : 'bg-[var(--surface)] text-[var(--text-secondary)] border-[var(--border-subtle)]'
            }`}
          >
            All notifications ({notifications.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('requests')}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium border cursor-pointer ${
              activeTab === 'requests'
                ? 'bg-[var(--accent)] text-[var(--accent-foreground)] border-transparent'
                : 'bg-[var(--surface)] text-[var(--text-secondary)] border-[var(--border-subtle)]'
            }`}
          >
            Friend requests ({friendRequests.length})
          </button>
        </div>

        {/* Friend Requests Section */}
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
                  className="p-4 rounded-xl bg-[var(--surface)] border border-[var(--border-subtle)] flex items-center justify-between gap-3"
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
                      className="h-8 px-3 rounded-lg bg-[var(--accent)] text-[var(--accent-foreground)] text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Check size={13} />
                      <span>Accept</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRespondRequest(req._id, 'declined')}
                      className="h-8 px-3 rounded-lg bg-[var(--surface-elevated)] border border-[var(--border)] text-xs font-medium text-[var(--text-secondary)] inline-flex items-center gap-1 cursor-pointer"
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

        {/* Notifications List */}
        {activeTab === 'all' && (
          <section className="space-y-2">
            {loading ? (
              <p className="text-xs text-[var(--text-muted)] py-8 text-center">Loading notifications...</p>
            ) : notifications.length === 0 && friendRequests.length === 0 ? (
              <div className="py-16 text-center rounded-2xl bg-[var(--surface)] border border-[var(--border-subtle)] space-y-2">
                <Bell size={28} strokeWidth={1.5} className="mx-auto text-[var(--text-muted)]" />
                <p className="text-sm font-medium text-[var(--text-primary)]">You&apos;re all caught up</p>
                <p className="text-xs text-[var(--text-muted)]">
                  Friend requests, likes, and new follower alerts will appear here.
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
        )}

        {activeTab === 'requests' && friendRequests.length === 0 && (
          <div className="py-14 text-center rounded-2xl bg-[var(--surface)] border border-[var(--border-subtle)] space-y-2">
            <UserPlus size={26} strokeWidth={1.5} className="mx-auto text-[var(--text-muted)]" />
            <p className="text-sm font-medium text-[var(--text-primary)]">No pending friend requests</p>
            <p className="text-xs text-[var(--text-muted)]">
              Visit the Social Feed on Tea to discover and add friends.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
