'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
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
  UserPlus,
  Info,
  Paperclip,
  Image as ImageIcon,
  FileText,
  Download,
  Mic,
  Square,
  Reply,
  Play,
  Pause,
} from 'lucide-react';
import toast from 'react-hot-toast';
import InboxSendIcon from '@/components/icons/InboxSendIcon';
import NotificationIcon from '@/components/icons/NotificationIcon';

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

function VoiceNoteBubble({ id, src }: { id: string; src: string }) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [duration, setDuration] = useState(0);
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    const onOtherPlay = (e: Event) => {
      const detail = (e as CustomEvent<string>).detail;
      if (detail !== id && audioRef.current && !audioRef.current.paused) {
        audioRef.current.pause();
        setPlaying(false);
      }
    };
    window.addEventListener('cultpop:voice-play', onOtherPlay);
    return () => window.removeEventListener('cultpop:voice-play', onOtherPlay);
  }, [id]);

  const toggle = () => {
    const el = audioRef.current;
    if (!el) return;
    if (playing) {
      el.pause();
      setPlaying(false);
    } else {
      window.dispatchEvent(new CustomEvent('cultpop:voice-play', { detail: id }));
      el.play().catch(() => setPlaying(false));
      setPlaying(true);
    }
  };

  const fmt = (s: number) => {
    if (!Number.isFinite(s) || s <= 0) return '0:00';
    const m = Math.floor(s / 60);
    const rem = Math.floor(s % 60);
    return `${m}:${rem.toString().padStart(2, '0')}`;
  };

  const pct = duration > 0 ? Math.min(100, (current / duration) * 100) : 0;

  return (
    <div className="flex items-center gap-2.5 w-52 sm:w-60 py-0.5">
      <audio
        ref={audioRef}
        src={src}
        preload="metadata"
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
        onTimeUpdate={(e) => setCurrent(e.currentTarget.currentTime || 0)}
        onEnded={() => {
          setPlaying(false);
          setCurrent(0);
        }}
      />
      <button
        type="button"
        onClick={toggle}
        aria-label={playing ? 'Pause voice note' : 'Play voice note'}
        className="w-8 h-8 rounded-full bg-[var(--accent)] text-[var(--accent-foreground)] flex items-center justify-center shrink-0 cursor-pointer"
      >
        {playing ? (
          <Pause size={13} strokeWidth={1.5} fill="currentColor" />
        ) : (
          <Play size={13} strokeWidth={1.5} fill="currentColor" className="ml-0.5" />
        )}
      </button>
      <div className="flex-1 min-w-0 space-y-1">
        <div className="h-1.5 w-full rounded-full bg-[var(--border)] overflow-hidden">
          <div
            className="h-full bg-[var(--accent)] rounded-full transition-[width] duration-100"
            style={{ width: `${pct}%` }}
          />
        </div>
        <div className="flex items-center justify-between text-[10px] text-[var(--text-muted)] tabular-nums">
          <span>Voice note</span>
          <span>{fmt(playing ? current : duration)}</span>
        </div>
      </div>
    </div>
  );
}

export function InboxMessagesPanel() {
  const searchParams = useSearchParams();
  const [subTab, setSubTab] = useState<'dms' | 'requests' | 'groups'>('dms');
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [requests, setRequests] = useState<ConversationSummary[]>([]);
  const [groups, setGroups] = useState<GroupSummary[]>([]);
  const [myId, setMyId] = useState<string>('');

  const [activePeer, setActivePeer] = useState<{ id: string; username: string } | null>(null);
  const [activeGroup, setActiveGroup] = useState<GroupSummary | null>(null);
  const [dmClosedReason, setDmClosedReason] = useState<string | null>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const deepLinkedUserRef = useRef<string | null>(null);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showAttachMenu, setShowAttachMenu] = useState(false);
  const [pendingAttachment, setPendingAttachment] = useState<{
    name: string;
    mimeType: string;
    size: number;
    dataUrl: string;
  } | null>(null);
  const [replyingTo, setReplyingTo] = useState<{
    id: string;
    sender: string;
    text: string;
  } | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [previewImage, setPreviewImage] = useState<{ src: string; name: string } | null>(null);
  const [showInfoDrawer, setShowInfoDrawer] = useState(false);

  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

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
        setDmClosedReason(typeof d.dmClosedReason === 'string' && d.dmClosedReason ? d.dmClosedReason : null);
      }
    } else if (activeGroup) {
      setDmClosedReason(null);
      const res = await fetch(`/api/messages/groups?groupId=${encodeURIComponent(activeGroup.id)}`).catch(() => null);
      if (res?.ok) {
        const d = await res.json();
        setMessages(Array.isArray(d.messages) ? d.messages : []);
      }
    } else {
      setDmClosedReason(null);
    }
  }, [activePeer, activeGroup]);

  useEffect(() => {
    setDmClosedReason(null);
  }, [activePeer?.id, activeGroup?.id]);

  // Open a DM directly when routed with /messages?user=<username> (e.g., from a user's profile)
  useEffect(() => {
    const requestedUser = searchParams.get('user')?.trim();
    if (!requestedUser) return;
    if (deepLinkedUserRef.current?.toLowerCase() === requestedUser.toLowerCase()) return;
    deepLinkedUserRef.current = requestedUser;

    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/api/messages?searchUsers=${encodeURIComponent(requestedUser)}`);
        if (!res.ok || cancelled) return;
        const d = await res.json();
        const users: any[] = Array.isArray(d.users) ? d.users : [];
        const match =
          users.find((u) => String(u.username || '').toLowerCase() === requestedUser.toLowerCase()) ||
          users[0];
        if (match?.id && !cancelled) {
          setSubTab('dms');
          setActiveGroup(null);
          setActivePeer({ id: match.id, username: match.username });
          if (match.allowMessages === false) {
            setDmClosedReason("This user isn't accepting messages right now.");
          }
        }
      } catch {}
    })();

    return () => {
      cancelled = true;
    };
  }, [searchParams]);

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
    const res = await fetch(`/api/messages?searchUsers=${encodeURIComponent(q.trim())}`).catch(() => null);
    if (res?.ok) {
      const d = await res.json();
      setUserResults(Array.isArray(d.users) ? d.users : []);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 2_500_000) {
      toast.error('File must be under 2.5 MB');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPendingAttachment({
          name: file.name,
          mimeType: file.type || 'application/octet-stream',
          size: file.size,
          dataUrl: reader.result,
        });
        setShowAttachMenu(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const startRecording = async () => {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      toast.error('Microphone not supported in this browser');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
      };
      recorder.start();
      mediaRecorderRef.current = recorder;
      setRecordingSeconds(0);
      setIsRecording(true);
      recordTimerRef.current = setInterval(() => {
        setRecordingSeconds((s) => s + 1);
      }, 1000);
    } catch {
      toast.error('Microphone permission denied');
    }
  };

  const cancelRecording = () => {
    if (recordTimerRef.current) clearInterval(recordTimerRef.current);
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.onstop = () => {
        mediaRecorderRef.current?.stream?.getTracks().forEach((t) => t.stop());
      };
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
    setRecordingSeconds(0);
  };

  const stopAndAttachRecording = () => {
    if (recordTimerRef.current) clearInterval(recordTimerRef.current);
    const recorder = mediaRecorderRef.current;
    if (!recorder || recorder.state === 'inactive') {
      setIsRecording(false);
      return;
    }
    recorder.onstop = () => {
      recorder.stream.getTracks().forEach((t) => t.stop());
      const blob = new Blob(audioChunksRef.current, { type: recorder.mimeType || 'audio/webm' });
      if (blob.size > 2_500_000) {
        toast.error('Voice note exceeds 2.5 MB');
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setPendingAttachment({
            name: `voice-note-${Date.now()}.webm`,
            mimeType: blob.type || 'audio/webm',
            size: blob.size,
            dataUrl: reader.result,
          });
        }
      };
      reader.readAsDataURL(blob);
    };
    recorder.stop();
    setIsRecording(false);
    setRecordingSeconds(0);
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if ((!text.trim() && !pendingAttachment) || sending) return;
    setSending(true);
    const finalText = replyingTo
      ? `> @${replyingTo.sender}: ${replyingTo.text.slice(0, 80)}\n${text.trim()}`
      : text.trim();
    try {
      if (activePeer) {
        const res = await fetch('/api/messages', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            recipientId: activePeer.id,
            recipientUsername: activePeer.username,
            text: finalText,
            ...(pendingAttachment ? { attachment: pendingAttachment } : {}),
          }),
        });
        if (res.ok) {
          setText('');
          setPendingAttachment(null);
          setReplyingTo(null);
          setShowEmojiPicker(false);
          setShowAttachMenu(false);
          await loadActiveMessages();
          loadThreads();
        } else {
          const err = await res.json().catch(() => ({}));
          if (res.status === 403) {
            setDmClosedReason(err.error || "This user isn't accepting messages right now.");
          }
          toast.error(err.error || 'Could not send');
        }
      } else if (activeGroup) {
        const res = await fetch('/api/messages/groups', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'send',
            groupId: activeGroup.id,
            text: finalText || (pendingAttachment ? `Shared ${pendingAttachment.name}` : ''),
          }),
        });
        if (res.ok) {
          setText('');
          setPendingAttachment(null);
          setReplyingTo(null);
          setShowEmojiPicker(false);
          setShowAttachMenu(false);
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
  const totalUnreadDms = conversations.reduce((acc, c) => acc + (c.unreadCount || 0), 0);

  return (
    <div className="h-full w-full flex overflow-hidden bg-[var(--background)]">
      {/* 1. DISCORD-STYLE FAR-LEFT ICON RAIL (Desktop/Tablet) */}
      <aside className="hidden md:flex w-16 shrink-0 flex-col items-center justify-between py-3 bg-[var(--surface-deepest)] border-r border-[var(--border-subtle)]">
        <div className="flex flex-col items-center gap-2">
          <button
            type="button"
            onClick={() => setSubTab('dms')}
            title="Direct messages"
            aria-label="Direct messages"
            className={`relative w-10 h-10 rounded-[12px] flex items-center justify-center transition-colors cursor-pointer ${
              subTab === 'dms'
                ? 'bg-[var(--accent)] text-[var(--accent-foreground)]'
                : 'bg-[var(--surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-elevated)]'
            }`}
          >
            <InboxSendIcon size={18} strokeWidth={1.5} unread={totalUnreadDms > 0 && subTab !== 'dms'} />
          </button>

          <button
            type="button"
            onClick={() => setSubTab('groups')}
            title="Group chats"
            aria-label="Group chats"
            className={`relative w-10 h-10 rounded-[12px] flex items-center justify-center transition-colors cursor-pointer ${
              subTab === 'groups'
                ? 'bg-[var(--accent)] text-[var(--accent-foreground)]'
                : 'bg-[var(--surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-elevated)]'
            }`}
          >
            <Users size={18} strokeWidth={1.5} />
          </button>

          <button
            type="button"
            onClick={() => setSubTab('requests')}
            title="Message requests"
            aria-label="Message requests"
            className={`relative w-10 h-10 rounded-[12px] flex items-center justify-center transition-colors cursor-pointer ${
              subTab === 'requests'
                ? 'bg-[var(--accent)] text-[var(--accent-foreground)]'
                : 'bg-[var(--surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-elevated)]'
            }`}
          >
            <UserPlus size={18} strokeWidth={1.5} />
            {requests.length > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-[var(--accent)] text-[var(--accent-foreground)] text-[10px] font-medium flex items-center justify-center tabular-nums">
                {requests.length}
              </span>
            )}
          </button>
        </div>

        <div className="flex flex-col items-center gap-2">
          <Link
            href="/notifications"
            title="Notifications"
            aria-label="Notifications"
            className="w-10 h-10 rounded-[12px] bg-[var(--surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-elevated)] flex items-center justify-center transition-colors"
          >
            <NotificationIcon size={18} strokeWidth={1.5} />
          </Link>
        </div>
      </aside>

      {/* 2. CONVERSATION LIST SIDEBAR (WhatsApp / Telegram / Discord DM list) */}
      <section
        className={`w-full md:w-72 lg:w-80 shrink-0 bg-[var(--surface)] md:border-r md:border-[var(--border-subtle)] flex-col overflow-hidden ${
          hasActiveChat ? 'hidden md:flex' : 'flex'
        }`}
      >
        {/* Sidebar Header */}
        <div className="px-4 py-3 border-b border-[var(--border-subtle)] space-y-3 shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Link
                href="/"
                className="md:hidden h-8 w-8 rounded-[8px] bg-[var(--surface-elevated)] border border-[var(--border-subtle)] text-[var(--text-secondary)] flex items-center justify-center"
                aria-label="Back to Discover"
              >
                <ArrowLeft size={15} strokeWidth={1.5} />
              </Link>
              <h1 className="text-base font-medium font-display text-[var(--text-primary)]">
                {subTab === 'dms' ? 'Messages' : subTab === 'groups' ? 'Groups' : 'Requests'}
              </h1>
            </div>
            <div className="flex items-center gap-1.5">
              {subTab === 'groups' && (
                <button
                  type="button"
                  onClick={() => setShowNewGroup((v) => !v)}
                  className="h-7 px-2.5 rounded-[8px] bg-[var(--surface-elevated)] border border-[var(--border)] text-xs font-medium text-[var(--text-primary)] inline-flex items-center gap-1 cursor-pointer"
                >
                  <Plus size={13} strokeWidth={1.5} />
                  <span>New</span>
                </button>
              )}
              <Link
                href="/notifications"
                className="md:hidden h-8 w-8 rounded-[8px] bg-[var(--surface-elevated)] border border-[var(--border-subtle)] text-[var(--text-secondary)] flex items-center justify-center"
                aria-label="Notifications"
              >
                <NotificationIcon size={16} strokeWidth={1.5} />
              </Link>
            </div>
          </div>

          {/* Mobile Mode Switcher (Direct / Groups / Requests) */}
          <div className="flex md:hidden items-center gap-1 bg-[var(--background)] p-1 rounded-[10px] border border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={() => setSubTab('dms')}
              className={`flex-1 h-7 rounded-[7px] text-xs font-medium cursor-pointer transition-colors tabular-nums ${
                subTab === 'dms'
                  ? 'bg-[var(--surface-elevated)] text-[var(--text-primary)]'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              Direct ({conversations.length})
            </button>
            <button
              type="button"
              onClick={() => setSubTab('groups')}
              className={`flex-1 h-7 rounded-[7px] text-xs font-medium cursor-pointer transition-colors tabular-nums ${
                subTab === 'groups'
                  ? 'bg-[var(--surface-elevated)] text-[var(--text-primary)]'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              Groups ({groups.length})
            </button>
            <button
              type="button"
              onClick={() => setSubTab('requests')}
              className={`flex-1 h-7 rounded-[7px] text-xs font-medium cursor-pointer transition-colors tabular-nums ${
                subTab === 'requests'
                  ? 'bg-[var(--surface-elevated)] text-[var(--text-primary)]'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              Requests ({requests.length})
            </button>
          </div>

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
                placeholder="Search or start a conversation"
                className="w-full h-9 bg-[var(--background)] border border-[var(--border-subtle)] focus:border-[var(--accent)] rounded-[8px] pl-8 pr-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none transition-colors"
              />
            </div>
          )}
        </div>

        {/* Scrollable Thread List */}
        <div className="flex-1 overflow-y-auto p-2 space-y-0.5">
          {subTab === 'dms' && (
            <>
              {userResults.length > 0 && (
                <div className="mb-2 pb-2 border-b border-[var(--border-subtle)] space-y-1">
                  <p className="px-2.5 text-[11px] text-[var(--text-muted)]">Start new chat</p>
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
                      className="w-full text-left px-2.5 py-2 rounded-[10px] hover:bg-[var(--surface-elevated)] flex items-center gap-3 text-xs text-[var(--text-primary)] cursor-pointer transition-colors"
                    >
                      <span className="w-9 h-9 rounded-full bg-[var(--background)] border border-[var(--border-subtle)] flex items-center justify-center text-xs font-medium shrink-0">
                        {u.username.slice(0, 2).toUpperCase()}
                      </span>
                      <span className="truncate font-medium">@{u.username}</span>
                    </button>
                  ))}
                </div>
              )}

              {conversations.length === 0 ? (
                <div className="py-16 px-4 text-center space-y-2">
                  <MessageSquare size={22} strokeWidth={1.5} className="mx-auto text-[var(--text-muted)]" />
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
                      className={`w-full text-left px-3 py-2.5 rounded-[10px] flex items-center gap-3 transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-[var(--surface-elevated)]'
                          : 'hover:bg-[var(--surface-elevated)]/60'
                      }`}
                    >
                      <div className="w-10 h-10 rounded-full bg-[var(--background)] border border-[var(--border-subtle)] flex items-center justify-center text-xs font-medium text-[var(--text-primary)] shrink-0">
                        {initials}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[13px] font-medium text-[var(--text-primary)] truncate">
                            @{c.peerUsername}
                          </span>
                          <span className="text-[11px] text-[var(--text-muted)] tabular-nums shrink-0">
                            {formatShortTime(c.lastAt)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2 mt-0.5">
                          <p className="text-xs text-[var(--text-secondary)] truncate">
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
                <p className="text-xs text-[var(--text-muted)] py-12 text-center">No pending requests</p>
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
                    <p className="text-xs text-[var(--text-secondary)] truncate">{r.lastMessage}</p>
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
            <div className="space-y-1">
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
                <p className="text-xs text-[var(--text-muted)] py-12 text-center">No group conversations yet</p>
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
                      className={`w-full text-left px-3 py-2.5 rounded-[10px] flex items-center gap-3 cursor-pointer transition-colors ${
                        isActive ? 'bg-[var(--surface-elevated)]' : 'hover:bg-[var(--surface-elevated)]/60'
                      }`}
                    >
                      <div className="w-10 h-10 rounded-[10px] bg-[var(--background)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--accent)] shrink-0">
                        <Hash size={16} strokeWidth={1.5} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between text-[13px]">
                          <span className="font-medium text-[var(--text-primary)] truncate">{g.name}</span>
                          <span className="text-[11px] text-[var(--text-muted)] tabular-nums shrink-0">
                            {g.members.length}
                          </span>
                        </div>
                        <p className="text-xs text-[var(--text-secondary)] truncate mt-0.5">{g.lastMessage}</p>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          )}
        </div>
      </section>

      {/* 3. MAIN FULL-HEIGHT CHAT CANVAS */}
      <main
        className={`flex-1 min-w-0 min-h-0 flex-col overflow-hidden bg-[var(--background)] ${
          hasActiveChat ? 'flex' : 'hidden md:flex'
        }`}
      >
        {!activePeer && !activeGroup ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-8 space-y-3 text-[var(--text-muted)]">
            <div className="w-14 h-14 rounded-full bg-[var(--surface)] border border-[var(--border-subtle)] flex items-center justify-center">
              <InboxSendIcon size={24} strokeWidth={1.5} className="text-[var(--accent)]" />
            </div>
            <div className="space-y-1">
              <p className="text-base font-medium font-display text-[var(--text-primary)]">
                CultPop Messages
              </p>
              <p className="text-xs text-[var(--text-secondary)] max-w-xs">
                Select a conversation or search a username on the left to start chatting
              </p>
            </div>
          </div>
        ) : (
          <>
            {/* Top Chat Bar */}
            <header className="h-14 px-4 bg-[var(--surface)] border-b border-[var(--border-subtle)] flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => {
                    setActivePeer(null);
                    setActiveGroup(null);
                  }}
                  aria-label="Back to conversations"
                  className="md:hidden h-8 w-8 rounded-[8px] bg-[var(--surface-elevated)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center justify-center cursor-pointer shrink-0"
                >
                  <ArrowLeft size={16} strokeWidth={1.5} />
                </button>

                <div className="w-9 h-9 rounded-full bg-[var(--surface-elevated)] border border-[var(--border-subtle)] flex items-center justify-center text-xs font-medium text-[var(--text-primary)] shrink-0">
                  {activePeer ? (
                    activePeer.username.slice(0, 2).toUpperCase()
                  ) : (
                    <Hash size={15} strokeWidth={1.5} className="text-[var(--accent)]" />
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

              <div className="flex items-center gap-2 shrink-0">
                {activePeer && (
                  <Link
                    href={`/u/${encodeURIComponent(activePeer.username)}`}
                    className="h-8 px-3 rounded-[8px] bg-[var(--surface-elevated)] border border-[var(--border-subtle)] hover:border-[var(--accent)]/50 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center transition-colors"
                  >
                    Profile
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() => setShowInfoDrawer((v) => !v)}
                  aria-label="Toggle conversation info"
                  className={`h-8 w-8 rounded-[8px] border flex items-center justify-center cursor-pointer transition-colors ${
                    showInfoDrawer
                      ? 'bg-[var(--surface-elevated)] border-[var(--accent)]/50 text-[var(--accent)]'
                      : 'bg-[var(--surface-elevated)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Info size={16} strokeWidth={1.5} />
                </button>
              </div>
            </header>

            {/* Chat Body + Optional Info Drawer */}
            <div className="flex-1 min-h-0 flex overflow-hidden">
              <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
                {/* Scrollable Message Area */}
                <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 py-4 space-y-1">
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
                        ? `rounded-[18px] ${sameSenderPrev ? 'rounded-tr-[6px]' : ''} ${sameSenderNext ? 'rounded-br-[6px]' : 'rounded-br-[4px]'}`
                        : `rounded-[18px] ${sameSenderPrev ? 'rounded-tl-[6px]' : ''} ${sameSenderNext ? 'rounded-bl-[6px]' : 'rounded-bl-[4px]'}`;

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
                            className={`group flex flex-col ${isMine ? 'items-end' : 'items-start'} ${
                              sameSenderPrev ? 'mt-0.5' : 'mt-3'
                            }`}
                          >
                            {!isMine && activeGroup && !sameSenderPrev && (
                              <span className="text-[11px] font-medium text-[var(--text-secondary)] mb-1 px-1">
                                @{m.senderUsername}
                              </span>
                            )}

                            {(() => {
                              const hasAttachment = Boolean(m.attachment?.dataUrl);
                              const isImage = Boolean(m.attachment?.mimeType?.startsWith('image/'));
                              const isAudio = Boolean(m.attachment?.mimeType?.startsWith('audio/'));
                              const hasRealText =
                                Boolean(m.text) &&
                                !(hasAttachment && typeof m.text === 'string' && m.text.startsWith('Sent '));

                              return (
                                <div className={`flex items-center gap-1.5 max-w-[85%] sm:max-w-[70%] ${isMine ? 'flex-row-reverse' : 'flex-row'}`}>
                                  <div className="flex flex-col gap-1 items-end">
                                    {hasAttachment && isImage && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setPreviewImage({
                                            src: m.attachment.dataUrl,
                                            name: m.attachment.name || 'image',
                                          })
                                        }
                                        className="block w-fit max-w-[260px] sm:max-w-[300px] rounded-[16px] overflow-hidden border border-[var(--border-subtle)] bg-[var(--surface)] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                                      >
                                        {/* eslint-disable-next-line @next/next/no-img-element */}
                                        <img
                                          src={m.attachment.dataUrl}
                                          alt={m.attachment.name}
                                          className="max-h-72 w-auto object-cover block"
                                        />
                                      </button>
                                    )}

                                    {(hasRealText || (hasAttachment && !isImage)) && (
                                      <div
                                        className={`px-3.5 py-2 ${bubbleRadius} text-xs sm:text-sm leading-relaxed break-words space-y-2 ${
                                          isMine
                                            ? 'bg-[var(--surface-elevated)] border border-[var(--accent)]/35 text-[var(--text-primary)]'
                                            : 'bg-[var(--surface)] border border-[var(--border-subtle)] text-[var(--text-primary)]'
                                        }`}
                                      >
                                        {hasAttachment && isAudio && (
                                          <VoiceNoteBubble id={String(m._id || idx)} src={m.attachment.dataUrl} />
                                        )}
                                        {hasAttachment && !isImage && !isAudio && (
                                          <a
                                            href={m.attachment.dataUrl}
                                            download={m.attachment.name}
                                            className="flex items-center gap-2 p-2 rounded-[8px] bg-[var(--background)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)]"
                                          >
                                            <FileText size={16} strokeWidth={1.5} className="text-[var(--accent)] shrink-0" />
                                            <span className="truncate flex-1">{m.attachment.name}</span>
                                            <Download size={14} strokeWidth={1.5} className="shrink-0 text-[var(--text-muted)]" />
                                          </a>
                                        )}
                                        {hasRealText && <p className="whitespace-pre-wrap">{m.text}</p>}
                                      </div>
                                    )}
                                  </div>

                                  <button
                                    type="button"
                                    onClick={() =>
                                      setReplyingTo({
                                        id: String(m._id || idx),
                                        sender: isMine ? 'You' : activePeer?.username || m.senderUsername || 'user',
                                        text: (hasRealText ? m.text : '') || m.attachment?.name || 'Attachment',
                                      })
                                    }
                                    aria-label="Reply to message"
                                    title="Reply"
                                    className="opacity-0 group-hover:opacity-100 focus:opacity-100 p-1 rounded-full text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-elevated)] transition-opacity cursor-pointer shrink-0"
                                  >
                                    <Reply size={13} strokeWidth={1.5} />
                                  </button>
                                </div>
                              );
                            })()}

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

                {/* WhatsApp / Telegram / Discord Mobile + Desktop Composer */}
                <div className="px-3 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6 sm:py-3.5 bg-[var(--surface)] border-t border-[var(--border-subtle)] shrink-0 space-y-2">
                  {/* Hidden Device File Inputs */}
                  <input
                    ref={imageInputRef}
                    type="file"
                    accept="image/*,audio/*"
                    onChange={handleFileSelect}
                    className="hidden"
                  />
                  <input
                    ref={fileInputRef}
                    type="file"
                    onChange={handleFileSelect}
                    className="hidden"
                  />

                  {/* Replying-to Quote Banner */}
                  {replyingTo && (
                    <div className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-[10px] bg-[var(--background)] border-l-2 border-[var(--accent)] text-xs">
                      <div className="min-w-0">
                        <span className="font-medium text-[var(--accent)]">@{replyingTo.sender}</span>
                        <p className="text-[var(--text-secondary)] truncate">{replyingTo.text}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setReplyingTo(null)}
                        className="p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer shrink-0"
                        aria-label="Cancel reply"
                      >
                        <X size={13} strokeWidth={1.5} />
                      </button>
                    </div>
                  )}

                  {/* Pending Attachment Preview */}
                  {pendingAttachment && (
                    <div className="flex items-center justify-between gap-2 p-2 rounded-[10px] bg-[var(--background)] border border-[var(--border-subtle)]">
                      <div className="flex items-center gap-2.5 min-w-0">
                        {pendingAttachment.mimeType.startsWith('image/') ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={pendingAttachment.dataUrl}
                            alt={pendingAttachment.name}
                            className="w-10 h-10 rounded-[6px] object-cover shrink-0"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-[6px] bg-[var(--surface-elevated)] flex items-center justify-center shrink-0">
                            <FileText size={16} strokeWidth={1.5} className="text-[var(--accent)]" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-[var(--text-primary)] truncate">
                            {pendingAttachment.name}
                          </p>
                          <p className="text-[10px] text-[var(--text-muted)] tabular-nums">
                            {Math.max(1, Math.round(pendingAttachment.size / 1024))} KB
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setPendingAttachment(null)}
                        className="p-1.5 rounded-[6px] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                        aria-label="Remove attachment"
                      >
                        <X size={14} strokeWidth={1.5} />
                      </button>
                    </div>
                  )}

                  {/* Attachment Action Sheet */}
                  {showAttachMenu && (
                    <div className="flex items-center gap-2 p-2 rounded-[12px] bg-[var(--background)] border border-[var(--border-subtle)] w-fit">
                      <button
                        type="button"
                        onClick={() => imageInputRef.current?.click()}
                        className="h-8 px-3 rounded-[8px] bg-[var(--surface)] border border-[var(--border-subtle)] hover:border-[var(--accent)]/50 text-xs font-medium text-[var(--text-primary)] inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <ImageIcon size={14} strokeWidth={1.5} className="text-[var(--accent)]" />
                        <span>Photo / Audio</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="h-8 px-3 rounded-[8px] bg-[var(--surface)] border border-[var(--border-subtle)] hover:border-[var(--accent)]/50 text-xs font-medium text-[var(--text-primary)] inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <FileText size={14} strokeWidth={1.5} className="text-[var(--text-secondary)]" />
                        <span>Document</span>
                      </button>
                    </div>
                  )}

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

                  {activePeer && dmClosedReason ? (
                    <div className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-[12px] bg-[var(--background)] border border-[var(--border-subtle)] text-xs text-[var(--text-secondary)]">
                      <Info size={14} strokeWidth={1.5} className="text-[var(--text-muted)] shrink-0" />
                      <span>{dmClosedReason}</span>
                    </div>
                  ) : isRecording ? (
                    <div className="flex items-center justify-between gap-3 h-10 px-3 rounded-full bg-[var(--background)] border border-[var(--accent)]/50">
                      <div className="flex items-center gap-2 text-xs text-[var(--text-primary)] tabular-nums">
                        <span className="w-2 h-2 rounded-full bg-[var(--error)]" />
                        <span>
                          Recording {Math.floor(recordingSeconds / 60)}:
                          {(recordingSeconds % 60).toString().padStart(2, '0')}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={cancelRecording}
                          className="h-7 px-2.5 rounded-full text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={stopAndAttachRecording}
                          className="h-7 px-3 rounded-full bg-[var(--accent)] text-[var(--accent-foreground)] text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Square size={11} strokeWidth={1.5} fill="currentColor" />
                          <span>Attach</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <form onSubmit={handleSend} className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setShowAttachMenu((v) => !v);
                          setShowEmojiPicker(false);
                        }}
                        aria-label="Attach file"
                        className={`h-10 w-10 rounded-full border flex items-center justify-center cursor-pointer transition-colors shrink-0 ${
                          showAttachMenu
                            ? 'bg-[var(--accent-soft)] border-[var(--accent)]/40 text-[var(--accent)]'
                            : 'bg-[var(--background)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        <Paperclip size={17} strokeWidth={1.5} />
                      </button>

                      <div className="flex-1 flex items-center gap-2 h-10 bg-[var(--background)] border border-[var(--border-subtle)] focus-within:border-[var(--accent)] rounded-full px-3.5 transition-colors">
                        <button
                          type="button"
                          onClick={() => {
                            setShowEmojiPicker((v) => !v);
                            setShowAttachMenu(false);
                          }}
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

                      {text.trim() || pendingAttachment ? (
                        <button
                          type="submit"
                          disabled={sending}
                          aria-label="Send message"
                          className="h-10 w-10 rounded-full bg-[var(--accent)] hover:bg-[var(--primary-hover)] text-[var(--accent-foreground)] flex items-center justify-center disabled:opacity-40 cursor-pointer transition-colors shrink-0"
                        >
                          <Send size={16} strokeWidth={1.5} />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={startRecording}
                          aria-label="Record voice note"
                          title="Record voice note"
                          className="h-10 w-10 rounded-full bg-[var(--surface-elevated)] border border-[var(--border-subtle)] hover:border-[var(--accent)]/50 text-[var(--text-secondary)] hover:text-[var(--accent)] flex items-center justify-center cursor-pointer transition-colors shrink-0"
                        >
                          <Mic size={17} strokeWidth={1.5} />
                        </button>
                      )}
                    </form>
                  )}
                </div>
              </div>

              {/* 4. OPTIONAL RIGHT INFO DRAWER (Discord / Telegram Member Panel) */}
              {showInfoDrawer && (
                <aside className="hidden lg:flex w-64 shrink-0 flex-col bg-[var(--surface)] border-l border-[var(--border-subtle)] p-4 space-y-4 overflow-y-auto">
                  <div className="flex items-center justify-between">
                    <h2 className="text-xs font-medium text-[var(--text-secondary)]">Details</h2>
                    <button
                      type="button"
                      onClick={() => setShowInfoDrawer(false)}
                      className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      <X size={14} strokeWidth={1.5} />
                    </button>
                  </div>

                  {activePeer ? (
                    <div className="space-y-3 text-center pt-2">
                      <div className="w-16 h-16 rounded-full bg-[var(--background)] border border-[var(--border-subtle)] flex items-center justify-center text-lg font-medium mx-auto">
                        {activePeer.username.slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-[var(--text-primary)]">
                          @{activePeer.username}
                        </p>
                        <p className="text-xs text-[var(--text-muted)]">Direct message</p>
                      </div>
                      <Link
                        href={`/u/${encodeURIComponent(activePeer.username)}`}
                        className="w-full h-9 rounded-[8px] bg-[var(--surface-elevated)] border border-[var(--border)] text-xs font-medium text-[var(--text-primary)] flex items-center justify-center"
                      >
                        View profile
                      </Link>
                    </div>
                  ) : activeGroup ? (
                    <div className="space-y-3">
                      <div>
                        <p className="text-sm font-medium text-[var(--text-primary)]">{activeGroup.name}</p>
                        <p className="text-xs text-[var(--text-muted)] tabular-nums">
                          {activeGroup.members.length} members
                        </p>
                      </div>
                      <div className="space-y-1.5 pt-2 border-t border-[var(--border-subtle)]">
                        {activeGroup.members.map((m) => (
                          <Link
                            key={m.id}
                            href={`/u/${encodeURIComponent(m.username)}`}
                            className="flex items-center gap-2 p-1.5 rounded-[8px] hover:bg-[var(--surface-elevated)] text-xs text-[var(--text-primary)]"
                          >
                            <span className="w-6 h-6 rounded-full bg-[var(--background)] border border-[var(--border-subtle)] flex items-center justify-center text-[10px]">
                              {m.username.slice(0, 2).toUpperCase()}
                            </span>
                            <span className="truncate">@{m.username}</span>
                          </Link>
                        ))}
                      </div>
                    </div>
                  ) : null}
                </aside>
              )}
            </div>
          </>
        )}
      </main>

      {/* In-Chat Image Lightbox Preview */}
      {previewImage && (
        <div
          className="fixed inset-0 z-50 bg-black/90 flex flex-col items-center justify-center p-4"
          onClick={() => setPreviewImage(null)}
        >
          <div
            className="w-full max-w-3xl flex items-center justify-between pb-3 text-white"
            onClick={(e) => e.stopPropagation()}
          >
            <span className="text-xs truncate max-w-xs opacity-80">{previewImage.name}</span>
            <div className="flex items-center gap-2">
              <a
                href={previewImage.src}
                download={previewImage.name}
                className="h-8 px-3 rounded-[8px] bg-white/10 hover:bg-white/20 text-xs font-medium inline-flex items-center gap-1.5"
              >
                <Download size={14} strokeWidth={1.5} />
                <span>Download</span>
              </a>
              <button
                type="button"
                onClick={() => setPreviewImage(null)}
                aria-label="Close preview"
                className="h-8 w-8 rounded-[8px] bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
              >
                <X size={16} strokeWidth={1.5} />
              </button>
            </div>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={previewImage.src}
            alt={previewImage.name}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[82vh] max-w-full rounded-[12px] object-contain"
          />
        </div>
      )}
    </div>
  );
}
