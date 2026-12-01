'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import {
  MessageSquare,
  Users,
  ShieldCheck,
  Send,
  Plus,
  Check,
  CheckCheck,
  X,
  Search,
  ArrowLeft,
  Smile,
  Hash,
} from 'lucide-react';
import toast from 'react-hot-toast';

interface ConversationSummary {
  peerId: string;
  peerUsername: string;
  lastMessage: string;
  lastAt: string;
  unreadCount: number;
}

interface GroupSummary {
  id: string;
  name: string;
  members: Array<{ id: string; username: string }>;
  lastMessage: string;
  lastAt: string;
}

const QUICK_EMOJIS = ['🔥', '🎬', '🎵', '❤️', '😂', '👏', '✨', '👀'];

function formatShortTime(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const now = new Date();
  if (d.toDateString() === now.toDateString()) {
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

function formatDayLabel(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return 'Today';
  if (d.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return d.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
}

export function InboxMessagesPanel() {
  const [subTab, setSubTab] = useState<'dms' | 'requests' | 'groups'>('dms');
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [requests, setRequests] = useState<ConversationSummary[]>([]);
  const [groups, setGroups] = useState<GroupSummary[]>([]);
  const [myId, setMyId] = useState<string>('');

  const [activePeer, setActivePeer] = useState<{ id: string; username: string } | null>(null);
  const [activeGroup, setActiveGroup] = useState<GroupSummary | null>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);

  const [userSearch, setUserSearch] = useState('');
  const [userResults, setUserResults] = useState<any[]>([]);
  const [showNewGroup, setShowNewGroup] = useState(false);
  const [groupName, setGroupName] = useState('');
  const [selectedGroupMembers, setSelectedGroupMembers] = useState<Array<{ id: string; username: string }>>([]);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const loadThreads = useCallback(async () => {
    try {
      const [dmRes, grpRes] = await Promise.all([
        fetch('/api/messages'),
        fetch('/api/messages/groups'),
      ]);
      if (dmRes.ok) {
        const d = await dmRes.json();
        if (d.me?.id) setMyId(d.me.id);
        setConversations(Array.isArray(d.conversations) ? d.conversations : []);
        setRequests(Array.isArray(d.requests) ? d.requests : []);
      }
      if (grpRes.ok) {
        const g = await grpRes.json();
        setGroups(Array.isArray(g.groups) ? g.groups : []);
      }
    } catch {}
  }, []);

  useEffect(() => {
    loadThreads();
  }, [loadThreads]);

  const loadActiveMessages = useCallback(async () => {
    if (activePeer) {
      const res = await fetch(`/api/messages?peerId=${encodeURIComponent(activePeer.id)}`).catch(() => null);
      if (res?.ok) {
        const d = await res.json();
        setMessages(Array.isArray(d.messages) ? d.messages : []);
      }
    } else if (activeGroup) {
      const res = await fetch(`/api/messages/groups?groupId=${encodeURIComponent(activeGroup.id)}`).catch(() => null);
      if (res?.ok) {
        const d = await res.json();
        setMessages(Array.isArray(d.messages) ? d.messages : []);
      }
    }
  }, [activePeer, activeGroup]);

  useEffect(() => {
    loadActiveMessages();
    if (!activePeer && !activeGroup) return;
    const timer = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      loadActiveMessages();
    }, 6000);
    return () => clearInterval(timer);
  }, [loadActiveMessages, activePeer, activeGroup]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, activePeer?.id, activeGroup?.id]);

  const handleSearchUsers = async (q: string) => {
    setUserSearch(q);
    if (q.trim().length < 2) {
      setUserResults([]);
      return;
    }
    const res = await fetch(`/api/social/discover?q=${encodeURIComponent(q.trim())}`).catch(() => null);
    if (res?.ok) {
      const d = await res.json();
      setUserResults(Array.isArray(d.users) ? d.users : []);
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() || sending) return;
    setSending(true);
    try {
      if (activePeer) {
        const res = await fetch('/api/messages', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'send',
            toUserId: activePeer.id,
            text: text.trim(),
          }),
        });
        if (res.ok) {
          setText('');
          setShowEmojiPicker(false);
          await loadActiveMessages();
          loadThreads();
        } else {
          const err = await res.json().catch(() => ({}));
          toast.error(err.error || 'Could not send');
        }
      } else if (activeGroup) {
        const res = await fetch('/api/messages/groups', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'send',
            groupId: activeGroup.id,
            text: text.trim(),
          }),
        });
        if (res.ok) {
          setText('');
          setShowEmojiPicker(false);
          await loadActiveMessages();
          loadThreads();
        }
      }
    } finally {
      setSending(false);
    }
  };

  const handleRequestAction = async (peerId: string, action: 'acceptRequest' | 'declineRequest') => {
    const res = await fetch('/api/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, peerId }),
    }).catch(() => null);
    if (res?.ok) {
      toast.success(action === 'acceptRequest' ? 'Message request accepted' : 'Request declined');
      loadThreads();
    }
  };

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (groupName.trim().length < 2) return;
    const res = await fetch('/api/messages/groups', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'create',
        name: groupName.trim(),
        members: selectedGroupMembers,
      }),
    }).catch(() => null);
    if (res?.ok) {
      const d = await res.json();
      setGroupName('');
      setSelectedGroupMembers([]);
      setShowNewGroup(false);
      await loadThreads();
      if (d?.group) {
        setActivePeer(null);
        setActiveGroup(d.group);
      }
      toast.success('Group conversation created');
    }
  };

  const hasActiveChat = Boolean(activePeer || activeGroup);

  return (
    <div className="space-y-3">
      {/* Top Sub-bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1 bg-[var(--surface)] p-1 rounded-[10px] border border-[var(--border-subtle)]">
          <button
            type="button"
            onClick={() => setSubTab('dms')}
            className={`h-8 px-3 rounded-[8px] text-xs font-medium cursor-pointer transition-colors tabular-nums ${
              subTab === 'dms'
                ? 'bg-[var(--surface-elevated)] text-[var(--text-primary)] border border-[var(--border-subtle)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            Direct ({conversations.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('requests')}
            className={`h-8 px-3 rounded-[8px] text-xs font-medium cursor-pointer transition-colors tabular-nums ${
              subTab === 'requests'
                ? 'bg-[var(--surface-elevated)] text-[var(--text-primary)] border border-[var(--border-subtle)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            Requests ({requests.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('groups')}
            className={`h-8 px-3 rounded-[8px] text-xs font-medium cursor-pointer transition-colors tabular-nums ${
              subTab === 'groups'
                ? 'bg-[var(--surface-elevated)] text-[var(--text-primary)] border border-[var(--border-subtle)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            Groups ({groups.length})
          </button>
        </div>

        <span className="inline-flex items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
          <ShieldCheck size={14} strokeWidth={1.5} className="text-[var(--accent)]" />
          <span>Encrypted · Live sync</span>
        </span>
      </div>

      {/* Unified Discord / Telegram / WhatsApp Split-Pane Window */}
      <div className="rounded-[16px] bg-[var(--surface)] border border-[var(--border-subtle)] overflow-hidden grid grid-cols-1 md:grid-cols-12 min-h-[520px] md:h-[calc(100vh-230px)]">
        {/* LEFT RAIL: CONVERSATION LIST */}
        <div
          className={`md:col-span-4 md:border-r md:border-[var(--border-subtle)] flex-col overflow-hidden ${
            hasActiveChat ? 'hidden md:flex' : 'flex'
          }`}
        >
          <div className="p-3 border-b border-[var(--border-subtle)] space-y-2.5">
            {subTab === 'dms' && (
              <div className="relative">
                <Search
                  size={14}
                  strokeWidth={1.5}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
                />
                <input
                  type="text"
                  value={userSearch}
                  onChange={(e) => handleSearchUsers(e.target.value)}
                  placeholder="Find or start a DM"
                  className="w-full h-9 bg-[var(--background)] border border-[var(--border-subtle)] focus:border-[var(--accent)] rounded-[8px] pl-8 pr-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none transition-colors"
                />
              </div>
            )}

            {subTab === 'groups' && (
              <button
                type="button"
                onClick={() => setShowNewGroup((v) => !v)}
                className="w-full h-9 rounded-[8px] bg-[var(--surface-elevated)] border border-[var(--border)] hover:border-[var(--accent)]/60 text-xs font-medium text-[var(--text-primary)] inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              >
                <Plus size={14} strokeWidth={1.5} />
                <span>{showNewGroup ? 'Cancel' : 'New group chat'}</span>
              </button>
            )}

            {subTab === 'requests' && (
              <p className="text-xs text-[var(--text-secondary)] px-1">
                Pending message requests
              </p>
            )}
          </div>

          <div className="flex-1 overflow-y-auto p-2 space-y-1">
            {subTab === 'dms' && (
              <>
                {userResults.length > 0 && (
                  <div className="mb-2 pb-2 border-b border-[var(--border-subtle)] space-y-1">
                    <p className="px-2 text-[11px] text-[var(--text-muted)]">Start new chat</p>
                    {userResults.map((u) => (
                      <button
                        key={u.id}
                        type="button"
                        onClick={() => {
                          setActiveGroup(null);
                          setActivePeer({ id: u.id, username: u.username });
                          setUserSearch('');
                          setUserResults([]);
                        }}
                        className="w-full text-left px-2.5 py-2 rounded-[8px] hover:bg-[var(--surface-elevated)] flex items-center gap-2.5 text-xs text-[var(--text-primary)] cursor-pointer transition-colors"
                      >
                        <span className="w-7 h-7 rounded-full bg-[var(--background)] border border-[var(--border-subtle)] flex items-center justify-center text-[11px] font-medium shrink-0">
                          {u.username.slice(0, 2).toUpperCase()}
                        </span>
                        <span className="truncate font-medium">@{u.username}</span>
                      </button>
                    ))}
                  </div>
                )}

                {conversations.length === 0 ? (
                  <div className="py-12 px-4 text-center space-y-1.5">
                    <MessageSquare size={20} strokeWidth={1.5} className="mx-auto text-[var(--text-muted)]" />
                    <p className="text-xs text-[var(--text-muted)]">No direct messages yet</p>
                  </div>
                ) : (
                  conversations.map((c) => {
                    const isActive = activePeer?.id === c.peerId;
                    const initials = c.peerUsername.slice(0, 2).toUpperCase();
                    return (
                      <button
                        key={c.peerId}
                        type="button"
                        onClick={() => {
                          setActiveGroup(null);
                          setActivePeer({ id: c.peerId, username: c.peerUsername });
                        }}
                        className={`w-full text-left p-2.5 rounded-[10px] flex items-center gap-3 transition-colors cursor-pointer ${
                          isActive
                            ? 'bg-[var(--surface-elevated)] border border-[var(--border)]'
                            : 'border border-transparent hover:bg-[var(--surface-elevated)]/60'
                        }`}
                      >
                        <div className="relative w-9 h-9 rounded-full bg-[var(--background)] border border-[var(--border-subtle)] flex items-center justify-center text-xs font-medium text-[var(--text-primary)] shrink-0">
                          {initials}
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-medium text-[var(--text-primary)] truncate">
                              @{c.peerUsername}
                            </span>
                            <span className="text-[10px] text-[var(--text-muted)] tabular-nums shrink-0">
                              {formatShortTime(c.lastAt)}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-2 mt-0.5">
                            <p className="text-[11px] text-[var(--text-secondary)] truncate">
                              {c.lastMessage}
                            </p>
                            {c.unreadCount > 0 && (
                              <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[var(--accent)] text-[var(--accent-foreground)] text-[10px] font-medium flex items-center justify-center tabular-nums shrink-0">
                                {c.unreadCount}
                              </span>
                            )}
                          </div>
                        </div>
                      </button>
                    );
                  })
                )}
              </>
            )}

            {subTab === 'requests' && (
              <div className="space-y-2 p-1">
                {requests.length === 0 ? (
                  <p className="text-xs text-[var(--text-muted)] py-10 text-center">No pending requests</p>
                ) : (
                  requests.map((r) => (
                    <div
                      key={r.peerId}
                      className="p-3 rounded-[10px] bg-[var(--background)] border border-[var(--border-subtle)] space-y-2"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-[var(--text-primary)]">@{r.peerUsername}</span>
                        <button
                          type="button"
                          onClick={() => {
                            setActiveGroup(null);
                            setActivePeer({ id: r.peerId, username: r.peerUsername });
                          }}
                          className="text-[11px] text-[var(--accent)] hover:underline cursor-pointer"
                        >
                          Preview
                        </button>
                      </div>
                      <p className="text-[11px] text-[var(--text-secondary)] truncate">{r.lastMessage}</p>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleRequestAction(r.peerId, 'acceptRequest')}
                          className="flex-1 h-8 rounded-[8px] bg-[var(--accent)] text-[var(--accent-foreground)] text-xs font-medium inline-flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <Check size={12} strokeWidth={1.5} />
                          <span>Accept</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRequestAction(r.peerId, 'declineRequest')}
                          aria-label={`Decline message request from @${r.peerUsername}`}
                          className="h-8 px-3 rounded-[8px] bg-[var(--surface-elevated)] border border-[var(--border)] text-xs text-[var(--text-secondary)] inline-flex items-center justify-center cursor-pointer"
                        >
                          <X size={12} strokeWidth={1.5} />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {subTab === 'groups' && (
              <div className="space-y-1.5">
                {showNewGroup && (
                  <form
                    onSubmit={handleCreateGroup}
                    className="p-3 mb-2 rounded-[10px] bg-[var(--background)] border border-[var(--border)] space-y-2"
                  >
                    <input
                      type="text"
                      value={groupName}
                      onChange={(e) => setGroupName(e.target.value)}
                      placeholder="Group name"
                      className="w-full h-8 bg-[var(--surface)] border border-[var(--border-subtle)] rounded-[8px] px-2.5 text-xs text-[var(--text-primary)] outline-none"
                    />
                    <input
                      type="text"
                      value={userSearch}
                      onChange={(e) => handleSearchUsers(e.target.value)}
                      placeholder="Add members by username"
                      className="w-full h-8 bg-[var(--surface)] border border-[var(--border-subtle)] rounded-[8px] px-2.5 text-xs text-[var(--text-primary)] outline-none"
                    />
                    {userResults.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {userResults.slice(0, 6).map((u) => {
                          const picked = selectedGroupMembers.some((m) => m.id === u.id);
                          return (
                            <button
                              key={u.id}
                              type="button"
                              onClick={() =>
                                setSelectedGroupMembers((prev) =>
                                  picked ? prev.filter((m) => m.id !== u.id) : [...prev, { id: u.id, username: u.username }]
                                )
                              }
                              className={`px-2 py-1 rounded-[6px] text-[11px] cursor-pointer ${
                                picked ? 'bg-[var(--accent)] text-[var(--accent-foreground)]' : 'bg-[var(--surface-elevated)] text-[var(--text-secondary)]'
                              }`}
                            >
                              @{u.username}
                            </button>
                          );
                        })}
                      </div>
                    )}
                    <button
                      type="submit"
                      disabled={groupName.trim().length < 2}
                      className="w-full h-8 rounded-[8px] bg-[var(--accent)] text-[var(--accent-foreground)] text-xs font-medium disabled:opacity-40 cursor-pointer"
                    >
                      Create group ({selectedGroupMembers.length + 1})
                    </button>
                  </form>
                )}

                {groups.length === 0 ? (
                  <p className="text-xs text-[var(--text-muted)] py-10 text-center">No group conversations yet</p>
                ) : (
                  groups.map((g) => {
                    const isActive = activeGroup?.id === g.id;
                    return (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => {
                          setActivePeer(null);
                          setActiveGroup(g);
                        }}
                        className={`w-full text-left p-2.5 rounded-[10px] flex items-center gap-3 cursor-pointer transition-colors ${
                          isActive
                            ? 'bg-[var(--surface-elevated)] border border-[var(--border)]'
                            : 'border border-transparent hover:bg-[var(--surface-elevated)]/60'
                        }`}
                      >
                        <div className="w-9 h-9 rounded-[10px] bg-[var(--background)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--accent)] shrink-0">
                          <Hash size={16} strokeWidth={1.5} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-medium text-[var(--text-primary)] truncate">{g.name}</span>
                            <span className="text-[10px] text-[var(--text-muted)] tabular-nums shrink-0">
                              {g.members.length}
                            </span>
                          </div>
                          <p className="text-[11px] text-[var(--text-secondary)] truncate mt-0.5">{g.lastMessage}</p>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT PANE: ACTIVE CHAT AREA (Discord / Telegram / WhatsApp / Snapchat style) */}
        <div
          className={`md:col-span-8 flex-col overflow-hidden bg-[var(--background)]/40 ${
            hasActiveChat ? 'flex' : 'hidden md:flex'
          }`}
        >
          {!activePeer && !activeGroup ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-6 space-y-2.5 text-[var(--text-muted)]">
              <div className="w-12 h-12 rounded-full bg-[var(--surface-elevated)] border border-[var(--border-subtle)] flex items-center justify-center">
                <MessageSquare size={20} strokeWidth={1.5} />
              </div>
              <p className="text-sm font-medium text-[var(--text-primary)]">Your messages</p>
              <p className="text-xs text-[var(--text-secondary)] max-w-xs">
                Pick a conversation on the left or search a username to start chatting
              </p>
            </div>
          ) : (
            <>
              {/* Chat Header */}
              <div className="px-4 py-3 bg-[var(--surface)] border-b border-[var(--border-subtle)] flex items-center justify-between gap-3 shrink-0">
                <div className="flex items-center gap-2.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => {
                      setActivePeer(null);
                      setActiveGroup(null);
                    }}
                    aria-label="Back to conversations"
                    className="md:hidden h-8 w-8 rounded-[8px] bg-[var(--surface-elevated)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center justify-center cursor-pointer shrink-0"
                  >
                    <ArrowLeft size={15} strokeWidth={1.5} />
                  </button>

                  <div className="w-8 h-8 rounded-full bg-[var(--surface-elevated)] border border-[var(--border-subtle)] flex items-center justify-center text-xs font-medium text-[var(--text-primary)] shrink-0">
                    {activePeer ? (
                      activePeer.username.slice(0, 2).toUpperCase()
                    ) : (
                      <Users size={14} strokeWidth={1.5} className="text-[var(--accent)]" />
                    )}
                  </div>

                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[var(--text-primary)] truncate">
                      {activePeer ? `@${activePeer.username}` : activeGroup?.name}
                    </p>
                    <p className="text-[11px] text-[var(--text-muted)] truncate">
                      {activePeer ? 'Direct message' : `${activeGroup?.members.length || 0} members`}
                    </p>
                  </div>
                </div>

                {activePeer && (
                  <Link
                    href={`/u/${encodeURIComponent(activePeer.username)}`}
                    className="h-8 px-3 rounded-[8px] bg-[var(--surface-elevated)] border border-[var(--border-subtle)] hover:border-[var(--accent)]/50 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center transition-colors shrink-0"
                  >
                    Profile
                  </Link>
                )}
              </div>

              {/* Scrollable Message Stream with Day Dividers & Grouped Bubbles */}
              <div className="flex-1 overflow-y-auto px-4 py-4 space-y-1">
                {messages.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center text-xs text-[var(--text-muted)] py-10">
                    Say hello to {activePeer ? `@${activePeer.username}` : activeGroup?.name}
                  </div>
                ) : (
                  messages.map((m: any, idx: number) => {
                    const isMine = m.senderId === myId;
                    const prev = idx > 0 ? messages[idx - 1] : null;
                    const next = idx < messages.length - 1 ? messages[idx + 1] : null;

                    const dayLabel = formatDayLabel(m.createdAt);
                    const prevDayLabel = prev ? formatDayLabel(prev.createdAt) : '';
                    const showDayDivider = dayLabel && dayLabel !== prevDayLabel;

                    const sameSenderPrev = prev && prev.senderId === m.senderId && !showDayDivider;
                    const sameSenderNext =
                      next &&
                      next.senderId === m.senderId &&
                      formatDayLabel(next.createdAt) === dayLabel;

                    const timeStr = m.createdAt
                      ? new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                      : '';

                    const bubbleRadius = isMine
                      ? `rounded-[16px] ${sameSenderPrev ? 'rounded-tr-[6px]' : ''} ${sameSenderNext ? 'rounded-br-[6px]' : 'rounded-br-[4px]'}`
                      : `rounded-[16px] ${sameSenderPrev ? 'rounded-tl-[6px]' : ''} ${sameSenderNext ? 'rounded-bl-[6px]' : 'rounded-bl-[4px]'}`;

                    return (
                      <div key={m._id || idx}>
                        {showDayDivider && (
                          <div className="flex justify-center my-4">
                            <span className="px-3 py-0.5 rounded-full bg-[var(--surface)] border border-[var(--border-subtle)] text-[11px] text-[var(--text-muted)]">
                              {dayLabel}
                            </span>
                          </div>
                        )}

                        <div
                          className={`flex flex-col ${isMine ? 'items-end' : 'items-start'} ${
                            sameSenderPrev ? 'mt-0.5' : 'mt-3'
                          }`}
                        >
                          {!isMine && activeGroup && !sameSenderPrev && (
                            <span className="text-[11px] font-medium text-[var(--text-secondary)] mb-1 px-1">
                              @{m.senderUsername}
                            </span>
                          )}

                          <div
                            className={`px-3.5 py-2 ${bubbleRadius} text-xs sm:text-[13px] leading-relaxed max-w-[82%] sm:max-w-[72%] break-words ${
                              isMine
                                ? 'bg-[var(--accent)] text-[var(--accent-foreground)]'
                                : 'bg-[var(--surface)] border border-[var(--border-subtle)] text-[var(--text-primary)]'
                            }`}
                          >
                            {m.text}
                          </div>

                          {!sameSenderNext && (
                            <div className="flex items-center gap-1 mt-1 px-1 text-[10px] text-[var(--text-muted)] tabular-nums">
                              {timeStr && <span>{timeStr}</span>}
                              {isMine && !activeGroup && (
                                m.readAt ? (
                                  <CheckCheck size={12} strokeWidth={1.5} className="text-[var(--accent)]" aria-label="Read" />
                                ) : (
                                  <Check size={12} strokeWidth={1.5} aria-label="Sent" />
                                )
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Discord / Snapchat / WhatsApp Composer Bar */}
              <div className="p-3 bg-[var(--surface)] border-t border-[var(--border-subtle)] shrink-0 space-y-2">
                {showEmojiPicker && (
                  <div className="flex items-center gap-1.5 px-2 py-1.5 rounded-[10px] bg-[var(--background)] border border-[var(--border-subtle)] w-fit">
                    {QUICK_EMOJIS.map((emoji) => (
                      <button
                        key={emoji}
                        type="button"
                        onClick={() => setText((prev) => `${prev}${emoji}`)}
                        className="w-7 h-7 rounded-[6px] hover:bg-[var(--surface-elevated)] flex items-center justify-center text-sm cursor-pointer transition-colors"
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                )}

                <form onSubmit={handleSend} className="flex items-center gap-2">
                  <div className="flex-1 flex items-center gap-1.5 h-10 bg-[var(--background)] border border-[var(--border-subtle)] focus-within:border-[var(--accent)] rounded-full px-3 transition-colors">
                    <button
                      type="button"
                      onClick={() => setShowEmojiPicker((v) => !v)}
                      aria-label="Toggle quick reactions"
                      className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer transition-colors shrink-0"
                    >
                      <Smile size={17} strokeWidth={1.5} />
                    </button>
                    <input
                      type="text"
                      value={text}
                      onChange={(e) => setText(e.target.value)}
                      placeholder={
                        activePeer
                          ? `Message @${activePeer.username}`
                          : `Message ${activeGroup?.name || 'group'}`
                      }
                      className="flex-1 bg-transparent text-xs sm:text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={!text.trim() || sending}
                    aria-label="Send message"
                    className="h-10 w-10 rounded-full bg-[var(--accent)] hover:bg-[var(--primary-hover)] text-[var(--accent-foreground)] flex items-center justify-center disabled:opacity-40 cursor-pointer transition-colors shrink-0"
                  >
                    <Send size={16} strokeWidth={1.5} />
                  </button>
                </form>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
