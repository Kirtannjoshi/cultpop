'use client';

import { useState, useEffect, useCallback } from 'react';
import { MessageSquare, Users, ShieldCheck, Send, Plus, Check, CheckCheck, X, Search, ArrowLeft } from 'lucide-react';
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

  const [userSearch, setUserSearch] = useState('');
  const [userResults, setUserResults] = useState<any[]>([]);
  const [showNewGroup, setShowNewGroup] = useState(false);
  const [groupName, setGroupName] = useState('');
  const [selectedGroupMembers, setSelectedGroupMembers] = useState<Array<{ id: string; username: string }>>([]);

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

  const loadActiveChat = useCallback(async () => {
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
        setMessages(Array.isArray(d.group?.messages) ? d.group.messages : []);
      }
    }
  }, [activePeer, activeGroup]);

  useEffect(() => {
    loadThreads();
    const timer = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      loadThreads();
      loadActiveChat();
    }, 12000);
    return () => clearInterval(timer);
  }, [loadThreads, loadActiveChat]);

  useEffect(() => {
    loadActiveChat();
  }, [loadActiveChat]);

  const handleSearchUsers = async (q: string) => {
    setUserSearch(q);
    if (!q.trim()) {
      setUserResults([]);
      return;
    }
    const res = await fetch(`/api/messages?searchUsers=${encodeURIComponent(q.trim())}`).catch(() => null);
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
            recipientId: activePeer.id,
            recipientUsername: activePeer.username,
            text: text.trim(),
          }),
        });
        if (res.ok) {
          setText('');
          await loadActiveChat();
          loadThreads();
        }
      } else if (activeGroup) {
        const res = await fetch('/api/messages/groups', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'send', groupId: activeGroup.id, text: text.trim() }),
        });
        if (res.ok) {
          setText('');
          await loadActiveChat();
          loadThreads();
        }
      }
    } catch {
      toast.error('Failed to send message');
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

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 bg-[var(--surface)] p-1 rounded-xl border border-[var(--border-subtle)]">
          <button
            type="button"
            onClick={() => setSubTab('dms')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
              subTab === 'dms' ? 'bg-[var(--surface-elevated)] text-[var(--text-primary)]' : 'text-[var(--text-secondary)]'
            }`}
          >
            Direct ({conversations.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('requests')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
              subTab === 'requests' ? 'bg-[var(--surface-elevated)] text-[var(--text-primary)]' : 'text-[var(--text-secondary)]'
            }`}
          >
            Requests ({requests.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('groups')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
              subTab === 'groups' ? 'bg-[var(--surface-elevated)] text-[var(--text-primary)]' : 'text-[var(--text-secondary)]'
            }`}
          >
            Groups ({groups.length})
          </button>
        </div>

        <span className="inline-flex items-center gap-1 text-[11px] text-[var(--text-muted)]">
          <ShieldCheck size={13} strokeWidth={1.5} className="text-[var(--accent)]" />
          <span>TLS encrypted · Live sync</span>
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
        {/* Left Sidebar: Threads / Search / Groups (hidden on mobile when a chat is active) */}
        <div className={`md:col-span-5 rounded-2xl bg-[var(--surface)] border border-[var(--border-subtle)] p-3 space-y-3 ${(activePeer || activeGroup) ? 'hidden md:block' : 'block'}`}>
          {subTab === 'dms' && (
            <>
              <div className="relative">
                <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
                <input
                  type="text"
                  value={userSearch}
                  onChange={(e) => handleSearchUsers(e.target.value)}
                  placeholder="Message someone..."
                  className="w-full h-8 bg-[var(--background)] border border-[var(--border-subtle)] rounded-lg pl-8 pr-3 text-xs text-[var(--text-primary)] outline-none"
                />
              </div>

              {userResults.length > 0 && (
                <div className="space-y-1 border-b border-[var(--border-subtle)] pb-2">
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
                      className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-[var(--surface-elevated)] text-xs text-[var(--text-primary)] cursor-pointer"
                    >
                      @{u.username}
                    </button>
                  ))}
                </div>
              )}

              {conversations.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)] py-6 text-center">No direct messages yet</p>
              ) : (
                <div className="space-y-1.5">
                  {conversations.map((c) => (
                    <button
                      key={c.peerId}
                      type="button"
                      onClick={() => {
                        setActiveGroup(null);
                        setActivePeer({ id: c.peerId, username: c.peerUsername });
                      }}
                      className={`w-full text-left p-2.5 rounded-xl border transition-colors cursor-pointer ${
                        activePeer?.id === c.peerId
                          ? 'bg-[var(--accent-soft)]/40 border-[var(--accent)]/40'
                          : 'bg-[var(--background)] border-[var(--border-subtle)]'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-[var(--text-primary)]">@{c.peerUsername}</span>
                        {c.unreadCount > 0 && (
                          <span className="px-1.5 py-0.5 rounded-full bg-[var(--accent)] text-[var(--accent-foreground)] text-[10px]">
                            {c.unreadCount}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-[var(--text-secondary)] truncate mt-0.5">{c.lastMessage}</p>
                    </button>
                  ))}
                </div>
              )}
            </>
          )}

          {subTab === 'requests' && (
            <div className="space-y-2">
              {requests.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)] py-6 text-center">No pending message requests</p>
              ) : (
                requests.map((r) => (
                  <div
                    key={r.peerId}
                    className="p-2.5 rounded-xl bg-[var(--background)] border border-[var(--border-subtle)] space-y-2"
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
                        className="flex-1 h-7 rounded-lg bg-[var(--accent)] text-[var(--accent-foreground)] text-[11px] font-medium inline-flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Check size={11} />
                        Accept
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRequestAction(r.peerId, 'declineRequest')}
                        aria-label={`Decline message request from @${r.peerUsername}`}
                        className="h-7 px-2.5 rounded-lg bg-[var(--surface-elevated)] border border-[var(--border)] text-[11px] text-[var(--text-secondary)] inline-flex items-center justify-center cursor-pointer"
                      >
                        <X size={11} />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {subTab === 'groups' && (
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => setShowNewGroup((v) => !v)}
                className="w-full h-8 rounded-lg bg-[var(--surface-elevated)] border border-[var(--border)] text-xs font-medium text-[var(--text-primary)] inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus size={13} />
                <span>{showNewGroup ? 'Cancel' : 'New group chat'}</span>
              </button>

              {showNewGroup && (
                <form onSubmit={handleCreateGroup} className="p-2.5 rounded-xl bg-[var(--background)] border border-[var(--border)] space-y-2">
                  <input
                    type="text"
                    value={groupName}
                    onChange={(e) => setGroupName(e.target.value)}
                    placeholder="Group name (e.g. Weekend Watchparty)"
                    className="w-full h-8 bg-[var(--surface)] border border-[var(--border-subtle)] rounded-lg px-2.5 text-xs text-[var(--text-primary)] outline-none"
                  />
                  <input
                    type="text"
                    value={userSearch}
                    onChange={(e) => handleSearchUsers(e.target.value)}
                    placeholder="Add members by username..."
                    className="w-full h-8 bg-[var(--surface)] border border-[var(--border-subtle)] rounded-lg px-2.5 text-xs text-[var(--text-primary)] outline-none"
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
                            className={`px-2 py-1 rounded text-[11px] cursor-pointer ${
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
                    className="w-full h-8 rounded-lg bg-[var(--accent)] text-[var(--accent-foreground)] text-xs font-medium disabled:opacity-40 cursor-pointer"
                  >
                    Create group ({selectedGroupMembers.length + 1})
                  </button>
                </form>
              )}

              {groups.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)] py-6 text-center">No group conversations yet</p>
              ) : (
                groups.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => {
                      setActivePeer(null);
                      setActiveGroup(g);
                    }}
                    className={`w-full text-left p-2.5 rounded-xl border cursor-pointer ${
                      activeGroup?.id === g.id
                        ? 'bg-[var(--accent-soft)]/40 border-[var(--accent)]/40'
                        : 'bg-[var(--background)] border-[var(--border-subtle)]'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-[var(--text-primary)] flex items-center gap-1.5">
                        <Users size={12} />
                        {g.name}
                      </span>
                      <span className="text-[10px] text-[var(--text-muted)]">{g.members.length}</span>
                    </div>
                    <p className="text-[11px] text-[var(--text-secondary)] truncate mt-0.5">{g.lastMessage}</p>
                  </button>
                ))
              )}
            </div>
          )}
        </div>

        {/* Right Pane: Active Thread (hidden on mobile when no chat is selected) */}
        <div className={`md:col-span-7 rounded-2xl bg-[var(--surface)] border border-[var(--border-subtle)] p-4 flex-col min-h-[420px] md:h-[calc(100vh-260px)] ${(activePeer || activeGroup) ? 'flex' : 'hidden md:flex'}`}>
          {!activePeer && !activeGroup ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center space-y-2 text-[var(--text-muted)]">
              <MessageSquare size={22} strokeWidth={1.5} />
              <p className="text-xs">Select a conversation or group to start chatting</p>
            </div>
          ) : (
            <>
              <div className="pb-3 border-b border-[var(--border-subtle)] flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setActivePeer(null);
                      setActiveGroup(null);
                    }}
                    aria-label="Back to conversations"
                    className="md:hidden p-1.5 rounded-lg bg-[var(--surface-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    <ArrowLeft size={14} strokeWidth={1.5} />
                  </button>
                  <span className="text-sm font-medium text-[var(--text-primary)]">
                    {activePeer ? `@${activePeer.username}` : activeGroup?.name}
                  </span>
                </div>
                {activeGroup && (
                  <span className="text-[11px] text-[var(--text-muted)]">
                    {activeGroup.members.length} members
                  </span>
                )}
              </div>

              <div className="flex-1 overflow-y-auto py-3 space-y-2">
                {messages.map((m: any, idx: number) => {
                  const isMine = m.senderId === myId;
                  const timeStr = m.createdAt
                    ? new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                    : '';
                  return (
                    <div
                      key={m._id || idx}
                      className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                    >
                      {!isMine && activeGroup && (
                        <span className="text-[10px] text-[var(--text-muted)] mb-0.5">@{m.senderUsername}</span>
                      )}
                      <div
                        className={`px-3 py-2 rounded-[14px] text-xs max-w-[80%] ${
                          isMine
                            ? 'bg-[var(--accent)] text-[var(--accent-foreground)]'
                            : 'bg-[var(--background)] border border-[var(--border-subtle)] text-[var(--text-primary)]'
                        }`}
                      >
                        {m.text}
                      </div>
                      <div className="flex items-center gap-1 mt-0.5 px-1 text-[10px] text-[var(--text-muted)] tabular-nums">
                        {timeStr && <span>{timeStr}</span>}
                        {isMine && !activeGroup && (
                          m.readAt ? (
                            <CheckCheck size={11} className="text-[var(--accent)]" aria-label="Read" />
                          ) : (
                            <Check size={11} aria-label="Sent" />
                          )
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <form onSubmit={handleSend} className="pt-3 border-t border-[var(--border-subtle)] flex items-center gap-2">
                <input
                  type="text"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="Write a message..."
                  className="flex-1 h-9 bg-[var(--background)] border border-[var(--border-subtle)] focus:border-[var(--accent)] rounded-xl px-3 text-xs text-[var(--text-primary)] outline-none"
                />
                <button
                  type="submit"
                  disabled={!text.trim() || sending}
                  className="h-9 px-3.5 rounded-xl bg-[var(--accent)] text-[var(--accent-foreground)] text-xs font-medium inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer"
                >
                  <Send size={13} strokeWidth={1.5} />
                  <span>Send</span>
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

