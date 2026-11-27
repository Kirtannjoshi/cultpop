'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { Mail, Search, Send, CheckCheck, MessageSquare, UserPlus } from 'lucide-react';
import toast from 'react-hot-toast';

interface Conversation {
  peerId: string;
  peerUsername: string;
  lastMessage: string;
  lastAt: string;
  unreadCount: number;
}

interface DirectMessage {
  _id: string;
  senderId: string;
  senderUsername: string;
  recipientId: string;
  recipientUsername: string;
  text: string;
  readAt: string | null;
  createdAt: string;
}

interface UserSearchHit {
  id: string;
  username: string;
  avatar?: string;
}

export default function InboxPage() {
  const [me, setMe] = useState<{ id: string; username: string } | null>(null);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedPeer, setSelectedPeer] = useState<{ id: string; username: string } | null>(null);
  const [messages, setMessages] = useState<DirectMessage[]>([]);
  const [messageText, setMessageText] = useState('');
  const [userQuery, setUserQuery] = useState('');
  const [userHits, setUserHits] = useState<UserSearchHit[]>([]);
  const [loading, setLoading] = useState(true);
  const [unauthenticated, setUnauthenticated] = useState(false);

  const loadConversations = useCallback(async () => {
    try {
      const res = await fetch('/api/messages');
      if (res.status === 401) {
        setUnauthenticated(true);
        setLoading(false);
        return;
      }
      if (res.ok) {
        const data = await res.json();
        setMe(data.me);
        setConversations(data.conversations || []);
        setUnauthenticated(false);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  const loadThread = useCallback(async (peerId: string) => {
    try {
      const res = await fetch(`/api/messages?peerId=${encodeURIComponent(peerId)}`);
      if (res.ok) {
        const data = await res.json();
        setMessages(data.messages || []);
        loadConversations();
      }
    } catch {}
  }, [loadConversations]);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  useEffect(() => {
    if (!selectedPeer) return;
    loadThread(selectedPeer.id);
    const interval = setInterval(() => loadThread(selectedPeer.id), 6000);
    return () => clearInterval(interval);
  }, [selectedPeer, loadThread]);

  const handleSearchUsers = async (q: string) => {
    setUserQuery(q);
    if (!q.trim()) {
      setUserHits([]);
      return;
    }
    try {
      const res = await fetch(`/api/messages?searchUsers=${encodeURIComponent(q.trim())}`);
      if (res.ok) {
        const data = await res.json();
        setUserHits(data.users || []);
      }
    } catch {}
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPeer || !messageText.trim()) return;
    const text = messageText.trim();
    setMessageText('');
    try {
      const res = await fetch('/api/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recipientId: selectedPeer.id,
          recipientUsername: selectedPeer.username,
          text,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setMessages((prev) => [...prev, data.message]);
        loadConversations();
      } else {
        toast.error('Failed to send message');
      }
    } catch {
      toast.error('Network error sending message');
    }
  };

  if (unauthenticated) {
    return (
      <div className="min-h-[70vh] bg-[var(--background)] flex flex-col items-center justify-center p-6 text-center space-y-4">
        <Mail size={32} strokeWidth={1.5} className="text-[var(--accent)]" />
        <h1 className="text-2xl font-medium font-display text-[var(--text-primary)]">Direct messages</h1>
        <p className="text-xs text-[var(--text-secondary)] max-w-sm">
          Sign in to message friends, discuss films, and receive notifications.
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
    <div className="min-h-screen bg-[var(--background)] text-[var(--text-primary)] pb-20">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-4">
          <div>
            <h1 className="text-2xl font-medium font-display text-[var(--text-primary)] flex items-center gap-2">
              <Mail size={20} strokeWidth={1.5} className="text-[var(--accent)]" />
              <span>Inbox</span>
            </h1>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              Direct conversations with friends and fellow cinephiles
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 min-h-[60vh]">
          {/* Left: User Search & Conversation List */}
          <div className="md:col-span-4 rounded-xl bg-[var(--surface)] border border-[var(--border-subtle)] p-3 space-y-3 flex flex-col">
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                type="text"
                value={userQuery}
                onChange={(e) => handleSearchUsers(e.target.value)}
                placeholder="Find user to message..."
                className="w-full bg-[var(--background)] border border-[var(--border)] focus:border-[var(--accent)] rounded-lg pl-8 pr-3 py-2 text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none"
              />
            </div>

            {userHits.length > 0 && (
              <div className="space-y-1 border-b border-[var(--border-subtle)] pb-2">
                <p className="text-[11px] text-[var(--text-muted)] px-1">Start conversation</p>
                {userHits.map((u) => (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => {
                      setSelectedPeer({ id: u.id, username: u.username });
                      setUserQuery('');
                      setUserHits([]);
                    }}
                    className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-[var(--surface-elevated)] flex items-center justify-between text-xs cursor-pointer"
                  >
                    <span className="font-medium text-[var(--text-primary)]">@{u.username}</span>
                    <UserPlus size={13} className="text-[var(--accent)]" />
                  </button>
                ))}
              </div>
            )}

            <div className="flex-1 space-y-1 overflow-y-auto">
              {loading ? (
                <p className="text-xs text-[var(--text-muted)] p-3">Loading conversations...</p>
              ) : conversations.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)] p-3">
                  No conversations yet. Search a username above to start chatting.
                </p>
              ) : (
                conversations.map((conv) => {
                  const active = selectedPeer?.id === conv.peerId;
                  return (
                    <button
                      key={conv.peerId}
                      type="button"
                      onClick={() => setSelectedPeer({ id: conv.peerId, username: conv.peerUsername })}
                      className={`w-full text-left p-2.5 rounded-lg border transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                        active
                          ? 'bg-[var(--surface-elevated)] border-[var(--accent)]'
                          : 'bg-transparent border-transparent hover:bg-[var(--surface-elevated)]/60'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-[var(--text-primary)] truncate">
                          @{conv.peerUsername}
                        </p>
                        <p className="text-[11px] text-[var(--text-muted)] truncate">{conv.lastMessage}</p>
                      </div>
                      {conv.unreadCount > 0 && (
                        <span className="px-1.5 py-0.5 rounded-full bg-[var(--accent)] text-[var(--accent-foreground)] text-[10px] font-semibold shrink-0">
                          {conv.unreadCount}
                        </span>
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Right: Active Thread */}
          <div className="md:col-span-8 rounded-xl bg-[var(--surface)] border border-[var(--border-subtle)] flex flex-col overflow-hidden">
            {!selectedPeer ? (
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-2">
                <MessageSquare size={28} strokeWidth={1.5} className="text-[var(--text-muted)]" />
                <p className="text-sm font-medium text-[var(--text-primary)]">Select a conversation</p>
                <p className="text-xs text-[var(--text-muted)]">
                  Pick a thread on the left or search for a CultPop member.
                </p>
              </div>
            ) : (
              <>
                <div className="px-4 py-3 border-b border-[var(--border-subtle)] flex items-center justify-between">
                  <span className="text-sm font-medium text-[var(--text-primary)]">
                    @{selectedPeer.username}
                  </span>
                </div>

                <div className="flex-1 p-4 space-y-3 overflow-y-auto max-h-[50vh]">
                  {messages.length === 0 ? (
                    <p className="text-xs text-[var(--text-muted)] text-center py-8">
                      Say hello to @{selectedPeer.username}
                    </p>
                  ) : (
                    messages.map((m) => {
                      const isMine = m.senderId === me?.id;
                      return (
                        <div
                          key={m._id}
                          className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                        >
                          <div
                            className={`max-w-[78%] px-3.5 py-2 rounded-xl text-xs leading-relaxed ${
                              isMine
                                ? 'bg-[var(--accent)] text-[var(--accent-foreground)]'
                                : 'bg-[var(--surface-elevated)] text-[var(--text-primary)] border border-[var(--border-subtle)]'
                            }`}
                          >
                            {m.text}
                          </div>
                          <div className="flex items-center gap-1 mt-1 text-[10px] text-[var(--text-muted)]">
                            <span>
                              {new Date(m.createdAt).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                            {isMine && (
                              <CheckCheck
                                size={12}
                                className={m.readAt ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'}
                              />
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                <form
                  onSubmit={handleSend}
                  className="p-3 border-t border-[var(--border-subtle)] flex items-center gap-2"
                >
                  <input
                    type="text"
                    value={messageText}
                    onChange={(e) => setMessageText(e.target.value)}
                    placeholder={`Message @${selectedPeer.username}...`}
                    className="flex-1 bg-[var(--background)] border border-[var(--border)] focus:border-[var(--accent)] rounded-lg px-3 py-2 text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none"
                  />
                  <button
                    type="submit"
                    disabled={!messageText.trim()}
                    className="h-9 px-3.5 rounded-lg bg-[var(--accent)] text-[var(--accent-foreground)] text-xs font-medium inline-flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
                  >
                    <Send size={13} />
                    <span>Send</span>
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
