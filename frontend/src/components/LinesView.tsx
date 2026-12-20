'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Hash,
  Plus,
  Users,
  Heart,
  MessageCircle,
  Share2,
  Film,
  Check,
  Search,
  Send,
  X,
  Trash2,
  Globe,
  Lock,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { CommunityItem } from '@/components/CommunitiesPanel';

interface LineComment {
  id: string;
  author: string;
  text: string;
  createdAt: string;
}

interface LinePost {
  id: string;
  author: string;
  authorId?: string;
  avatar?: string;
  content: string;
  movieTitle?: string;
  communityId?: string;
  communityName?: string;
  tags?: string[];
  timestamp: string;
  likes?: number;
  comments?: LineComment[];
}

type SortMode = 'new' | 'top' | 'discussed';

export function LinesView() {
  const [communities, setCommunities] = useState<CommunityItem[]>([]);
  const [selectedLine, setSelectedLine] = useState<CommunityItem | null>(null);
  const [loadingLines, setLoadingLines] = useState(true);
  const [lineSearch, setLineSearch] = useState('');

  const [posts, setPosts] = useState<LinePost[]>([]);
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [sortMode, setSortMode] = useState<SortMode>('new');

  // Composer state
  const MAX_POST_CHARS = 500;
  const [postContent, setPostContent] = useState('');
  const [postMediaTag, setPostMediaTag] = useState('');
  const [showMediaTag, setShowMediaTag] = useState(false);
  const [postVisibility, setPostVisibility] = useState<'public' | 'private'>('public');
  const [posting, setPosting] = useState(false);

  // Create Line modal/drawer state
  const [showCreateLine, setShowCreateLine] = useState(false);
  const [newLineName, setNewLineName] = useState('');
  const [newLineDesc, setNewLineDesc] = useState('');
  const [newLineCategory, setNewLineCategory] = useState<'cinema' | 'music' | 'books' | 'games' | 'general'>('cinema');
  const [creatingLine, setCreatingLine] = useState(false);

  // Local likes & replies state
  const [likedIds, setLikedIds] = useState<Record<string, boolean>>({});
  const [openCommentsId, setOpenCommentsId] = useState<string | null>(null);
  const [replyDraft, setReplyDraft] = useState('');
  const [myUsername, setMyUsername] = useState('');

  useEffect(() => {
    try {
      const saved = localStorage.getItem('cultpop_user');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed?.username) setMyUsername(String(parsed.username));
      }
    } catch {}
  }, []);

  const loadLines = useCallback(async () => {
    setLoadingLines(true);
    try {
      const params = new URLSearchParams();
      if (lineSearch.trim()) params.set('q', lineSearch.trim());
      const res = await fetch(`/api/communities?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setCommunities(Array.isArray(data.communities) ? data.communities : []);
      }
    } catch {
      // ignore
    } finally {
      setLoadingLines(false);
    }
  }, [lineSearch]);

  const loadPosts = useCallback(async () => {
    setLoadingPosts(true);
    try {
      const res = await fetch('/api/social/posts');
      if (res.ok) {
        const data = await res.json();
        setPosts(Array.isArray(data.posts) ? data.posts : []);
      }
    } catch {
      // ignore
    } finally {
      setLoadingPosts(false);
    }
  }, []);

  useEffect(() => {
    loadLines();
    loadPosts();
  }, [loadLines, loadPosts]);

  const handleToggleJoin = async (line: CommunityItem) => {
    try {
      const res = await fetch('/api/communities', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: line.joinedByMe ? 'leave' : 'join',
          communityId: line.id,
        }),
      });
      if (res.status === 401) {
        toast.error('Sign in to join a Line');
        return;
      }
      if (res.ok) {
        const nextJoined = !line.joinedByMe;
        setCommunities((prev) =>
          prev.map((c) =>
            c.id === line.id
              ? {
                  ...c,
                  joinedByMe: nextJoined,
                  memberCount: Math.max(0, c.memberCount + (nextJoined ? 1 : -1)),
                }
              : c
          )
        );
        if (selectedLine?.id === line.id) {
          setSelectedLine((prev) =>
            prev
              ? {
                  ...prev,
                  joinedByMe: nextJoined,
                  memberCount: Math.max(0, prev.memberCount + (nextJoined ? 1 : -1)),
                }
              : null
          );
        }
        toast.success(nextJoined ? `Joined l/${line.slug}` : `Left l/${line.slug}`);
      }
    } catch {
      toast.error('Failed to update membership');
    }
  };

  const handleCreateLine = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newLineName.trim().length < 3 || creatingLine) return;
    setCreatingLine(true);
    try {
      const res = await fetch('/api/communities', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create',
          name: newLineName.trim(),
          description: newLineDesc.trim(),
          category: newLineCategory,
        }),
      });
      if (res.status === 401) {
        toast.error('Sign in to create a Line');
        return;
      }
      if (res.ok) {
        const data = await res.json();
        toast.success(`Created l/${data.community?.slug || newLineName.trim()}`);
        setNewLineName('');
        setNewLineDesc('');
        setShowCreateLine(false);
        await loadLines();
        if (data.community) setSelectedLine(data.community);
      } else {
        const err = await res.json().catch(() => ({}));
        toast.error(err.error || 'Could not create Line');
      }
    } catch {
      toast.error('Could not create Line');
    } finally {
      setCreatingLine(false);
    }
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = postContent.trim();
    if (!trimmed || posting) return;

    const mediaTitle = postMediaTag.trim() || undefined;
    const tags = mediaTitle ? [mediaTitle.replace(/\s+/g, '')] : ['Lines'];
    const optimisticId = `optimistic-${Date.now()}`;
    const optimisticPost: LinePost = {
      id: optimisticId,
      author: myUsername || 'You',
      content: trimmed,
      movieTitle: mediaTitle,
      communityId: selectedLine?.id,
      communityName: selectedLine?.name,
      tags,
      timestamp: new Date().toISOString(),
      likes: 0,
      comments: [],
    };

    const prevContent = postContent;
    const prevMediaTag = postMediaTag;

    // Optimistic insert
    setPosting(true);
    setPosts((prev) => [optimisticPost, ...prev]);
    setPostContent('');
    setPostMediaTag('');
    setShowMediaTag(false);

    try {
      const res = await fetch('/api/social/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: trimmed,
          mediaTitle,
          tags,
          visibility: postVisibility,
          communityId: selectedLine?.id || undefined,
          communityName: selectedLine?.name || undefined,
        }),
      });
      if (res.status === 401) {
        setPosts((prev) => prev.filter((p) => p.id !== optimisticId));
        setPostContent(prevContent);
        setPostMediaTag(prevMediaTag);
        toast.error('Sign in to post to Lines');
        return;
      }
      if (res.ok) {
        const data = await res.json();
        if (data?.post) {
          setPosts((prev) => prev.map((p) => (p.id === optimisticId ? data.post : p)));
        }
        toast.success(selectedLine ? `Posted to l/${selectedLine.slug}` : 'Posted to Lines');
      } else {
        setPosts((prev) => prev.filter((p) => p.id !== optimisticId));
        setPostContent(prevContent);
        setPostMediaTag(prevMediaTag);
        toast.error('Could not publish post — restored draft');
      }
    } catch {
      setPosts((prev) => prev.filter((p) => p.id !== optimisticId));
      setPostContent(prevContent);
      setPostMediaTag(prevMediaTag);
      toast.error('Could not publish post — restored draft');
    } finally {
      setPosting(false);
    }
  };

  const handleToggleLike = (postId: string) => {
    setLikedIds((prev) => ({ ...prev, [postId]: !prev[postId] }));
  };

  const handleDeleteLinePost = async (postId: string) => {
    setPosts((prev) => prev.filter((p) => p.id !== postId));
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

  const handleAddReply = async (postId: string) => {
    const text = replyDraft.trim();
    if (!text) return;
    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId
          ? {
              ...p,
              comments: [
                ...(p.comments || []),
                {
                  id: `local-${Date.now()}`,
                  author: 'You',
                  text,
                  createdAt: new Date().toISOString(),
                },
              ],
            }
          : p
      )
    );
    setReplyDraft('');
    try {
      await fetch('/api/social/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ postId, text }),
      });
    } catch {}
  };

  const visiblePosts = useMemo(() => {
    const filtered = selectedLine
      ? posts.filter(
          (p) =>
            p.communityId === selectedLine.id ||
            (p.communityName && p.communityName.toLowerCase() === selectedLine.name.toLowerCase())
        )
      : posts;

    const sorted = [...filtered];
    if (sortMode === 'top') {
      sorted.sort((a, b) => (b.likes || 0) - (a.likes || 0));
    } else if (sortMode === 'discussed') {
      sorted.sort((a, b) => (b.comments?.length || 0) - (a.comments?.length || 0));
    } else {
      sorted.sort(
        (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
      );
    }
    return sorted;
  }, [posts, selectedLine, sortMode]);

  return (
    <div className="space-y-6">
      {/* Mobile & Tablet Horizontal Line Selector */}
      <div className="lg:hidden space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide pb-1">
            <button
              type="button"
              onClick={() => setSelectedLine(null)}
              className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                !selectedLine
                  ? 'bg-[var(--accent)] text-[var(--accent-foreground)] border-[var(--accent)]'
                  : 'bg-[var(--surface)] text-[var(--text-secondary)] border-[var(--border-subtle)]'
              }`}
            >
              All lines
            </button>
            {communities.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelectedLine(selectedLine?.id === c.id ? null : c)}
                className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer inline-flex items-center gap-1 ${
                  selectedLine?.id === c.id
                    ? 'bg-[var(--accent)] text-[var(--accent-foreground)] border-[var(--accent)]'
                    : 'bg-[var(--surface)] text-[var(--text-secondary)] border-[var(--border-subtle)]'
                }`}
              >
                <Hash size={12} strokeWidth={1.5} />
                <span>{c.name}</span>
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setShowCreateLine((v) => !v)}
            className="shrink-0 h-8 px-2.5 rounded-[8px] bg-[var(--surface)] border border-[var(--border)] text-xs font-medium text-[var(--text-primary)] inline-flex items-center gap-1 cursor-pointer"
          >
            <Plus size={14} strokeWidth={1.5} />
            <span>New</span>
          </button>
        </div>
      </div>

      {/* 3-Column Desktop Layout (Left Lines Rail + Center Thread Stream + Right Line Info) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT RAIL: LINES DIRECTORY */}
        <aside className="hidden lg:block lg:col-span-3 sticky top-20 space-y-3">
          <div className="rounded-[14px] bg-[var(--surface)] border border-[var(--border-subtle)] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-medium font-display text-[var(--text-primary)]">
                Lines
              </h2>
              <button
                type="button"
                onClick={() => setShowCreateLine((v) => !v)}
                className="h-7 px-2.5 rounded-[8px] bg-[var(--surface-elevated)] border border-[var(--border-subtle)] hover:border-[var(--accent)] text-xs font-medium text-[var(--text-primary)] inline-flex items-center gap-1 cursor-pointer transition-colors"
              >
                <Plus size={13} strokeWidth={1.5} />
                <span>Create</span>
              </button>
            </div>

            <div className="relative">
              <Search
                size={14}
                strokeWidth={1.5}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
              />
              <input
                type="text"
                value={lineSearch}
                onChange={(e) => setLineSearch(e.target.value)}
                placeholder="Find a line"
                className="w-full h-8 pl-8 pr-3 rounded-[8px] bg-[var(--background)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
              />
            </div>

            <div className="space-y-1 max-h-[420px] overflow-y-auto pr-1">
              <button
                type="button"
                onClick={() => setSelectedLine(null)}
                className={`w-full text-left px-3 py-2 rounded-[8px] text-xs font-medium flex items-center justify-between transition-colors cursor-pointer ${
                  !selectedLine
                    ? 'bg-[var(--surface-elevated)] text-[var(--text-primary)] border border-[var(--border-subtle)]'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--surface-elevated)]/60'
                }`}
              >
                <span className="inline-flex items-center gap-2">
                  <Hash size={14} strokeWidth={1.5} className="text-[var(--accent)]" />
                  <span>All lines</span>
                </span>
                <span className="text-[11px] text-[var(--text-muted)] tabular-nums">
                  {posts.length}
                </span>
              </button>

              {loadingLines ? (
                <p className="text-xs text-[var(--text-muted)] py-4 text-center">Loading lines...</p>
              ) : (
                communities.map((c) => {
                  const active = selectedLine?.id === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setSelectedLine(active ? null : c)}
                      className={`w-full text-left px-3 py-2 rounded-[8px] text-xs flex items-center justify-between transition-colors cursor-pointer ${
                        active
                          ? 'bg-[var(--surface-elevated)] text-[var(--text-primary)] font-medium border border-[var(--border-subtle)]'
                          : 'text-[var(--text-secondary)] hover:bg-[var(--surface-elevated)]/60'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2 min-w-0">
                        <Hash
                          size={14}
                          strokeWidth={1.5}
                          className={active ? 'text-[var(--accent)] shrink-0' : 'text-[var(--text-muted)] shrink-0'}
                        />
                        <span className="truncate">{c.name}</span>
                      </span>
                      <span className="text-[11px] text-[var(--text-muted)] tabular-nums shrink-0 ml-2">
                        {c.memberCount}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </aside>

        {/* CENTER STREAM: COMPOSER + THREADS/REDDIT FEED */}
        <div className="lg:col-span-6 space-y-4">
          {showCreateLine && (
            <form
              onSubmit={handleCreateLine}
              className="rounded-[14px] bg-[var(--surface)] border border-[var(--border)] p-4 space-y-3"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-medium text-[var(--text-primary)]">Create a new line</h3>
                <button
                  type="button"
                  onClick={() => setShowCreateLine(false)}
                  className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <X size={16} strokeWidth={1.5} />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={newLineName}
                  onChange={(e) => setNewLineName(e.target.value)}
                  placeholder="Line name (e.g. A24 Cinema)"
                  required
                  minLength={3}
                  className="h-9 px-3 rounded-[8px] bg-[var(--background)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
                />
                <select
                  value={newLineCategory}
                  onChange={(e) => setNewLineCategory(e.target.value as any)}
                  className="h-9 px-3 rounded-[8px] bg-[var(--background)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
                >
                  <option value="cinema">Cinema</option>
                  <option value="music">Music</option>
                  <option value="books">Books</option>
                  <option value="games">Games</option>
                  <option value="general">General</option>
                </select>
              </div>
              <input
                type="text"
                value={newLineDesc}
                onChange={(e) => setNewLineDesc(e.target.value)}
                placeholder="Short description of what this line is about"
                className="w-full h-9 px-3 rounded-[8px] bg-[var(--background)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
              />
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={creatingLine || newLineName.trim().length < 3}
                  className="h-8 px-4 rounded-[8px] bg-[var(--accent)] text-[var(--accent-foreground)] text-xs font-medium disabled:opacity-50 cursor-pointer"
                >
                  {creatingLine ? 'Creating...' : 'Create line'}
                </button>
              </div>
            </form>
          )}

          {/* Twitter/Reddit-style Composer with Avatar, Auto-Grow, Visibility & Optimistic Post */}
          <form
            onSubmit={handlePublish}
            className="rounded-[14px] bg-[var(--surface)] border border-[var(--border-subtle)] p-4 space-y-3"
          >
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-full bg-[var(--surface-elevated)] border border-[var(--border)] flex items-center justify-center text-xs font-medium text-[var(--accent)] shrink-0 mt-0.5">
                {(myUsername || 'U').slice(0, 2).toUpperCase()}
              </div>

              <div className="flex-1 min-w-0 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-xs font-medium text-[var(--text-secondary)] inline-flex items-center gap-1 truncate">
                      <Hash size={13} strokeWidth={1.5} className="text-[var(--accent)] shrink-0" />
                      <span className="truncate">
                        {selectedLine ? `l/${selectedLine.slug}` : 'All lines'}
                      </span>
                    </span>
                    {selectedLine && (
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[var(--background)] border border-[var(--border-subtle)] text-[10px] text-[var(--text-muted)] capitalize shrink-0">
                        {selectedLine.visibility === 'private' ? <Lock size={10} /> : <Globe size={10} />}
                        {selectedLine.visibility || 'public'}
                      </span>
                    )}
                  </div>
                  {selectedLine && (
                    <button
                      type="button"
                      onClick={() => setSelectedLine(null)}
                      className="text-[11px] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </div>

                <textarea
                  value={postContent}
                  maxLength={MAX_POST_CHARS}
                  onChange={(e) => {
                    setPostContent(e.target.value);
                    e.target.style.height = 'auto';
                    e.target.style.height = `${Math.min(220, e.target.scrollHeight)}px`;
                  }}
                  rows={2}
                  placeholder="Start a thread, drop a hot take, or tag a movie or album..."
                  className="w-full min-h-[56px] rounded-[10px] bg-[var(--background)] border border-[var(--border-subtle)] px-3 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)] resize-none leading-relaxed"
                />

                {showMediaTag && (
                  <div className="relative">
                    <Film
                      size={14}
                      strokeWidth={1.5}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
                    />
                    <input
                      type="text"
                      value={postMediaTag}
                      onChange={(e) => setPostMediaTag(e.target.value)}
                      placeholder="Tag a movie, album, book, or game"
                      className="w-full h-8 pl-8 pr-8 rounded-[8px] bg-[var(--background)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setPostMediaTag('');
                        setShowMediaTag(false);
                      }}
                      aria-label="Remove tag"
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      <X size={13} />
                    </button>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[var(--border-subtle)]">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setShowMediaTag((v) => !v)}
                      className={`h-7 px-2.5 rounded-[7px] border text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer transition-colors ${
                        showMediaTag || postMediaTag
                          ? 'bg-[var(--accent)]/15 border-[var(--accent)]/40 text-[var(--accent)]'
                          : 'bg-[var(--background)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <Film size={12} strokeWidth={1.5} />
                      <span>Tag media</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setPostVisibility((v) => (v === 'public' ? 'private' : 'public'))}
                      title="Toggle post visibility"
                      className="h-7 px-2.5 rounded-[7px] bg-[var(--background)] border border-[var(--border-subtle)] text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center gap-1 cursor-pointer transition-colors capitalize"
                    >
                      {postVisibility === 'private' ? <Lock size={12} strokeWidth={1.5} /> : <Globe size={12} strokeWidth={1.5} />}
                      <span>{postVisibility}</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <span
                      className={`text-[11px] tabular-nums ${
                        postContent.length >= MAX_POST_CHARS - 40
                          ? 'text-[var(--accent)] font-medium'
                          : 'text-[var(--text-muted)]'
                      }`}
                    >
                      {postContent.length}/{MAX_POST_CHARS}
                    </span>
                    <button
                      type="submit"
                      disabled={posting || !postContent.trim()}
                      className="h-8 px-4 rounded-full bg-[var(--accent)] hover:bg-[var(--primary-hover)] text-[var(--accent-foreground)] text-xs font-medium inline-flex items-center justify-center gap-1.5 disabled:opacity-40 cursor-pointer transition-colors"
                    >
                      <Send size={13} strokeWidth={1.5} />
                      <span>{posting ? 'Posting…' : 'Post'}</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </form>

          {/* Sort Bar */}
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2.5">
            <div className="flex items-center gap-1">
              {(['new', 'top', 'discussed'] as SortMode[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setSortMode(mode)}
                  className={`px-3 py-1 rounded-[8px] text-xs font-medium capitalize cursor-pointer transition-colors ${
                    sortMode === mode
                      ? 'bg-[var(--surface-elevated)] text-[var(--text-primary)] border border-[var(--border-subtle)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
            <span className="text-xs text-[var(--text-muted)] tabular-nums">
              {visiblePosts.length} {visiblePosts.length === 1 ? 'post' : 'posts'}
            </span>
          </div>

          {/* Thread Feed (Meta Threads hairline stream with vertical thread connector) */}
          {loadingPosts ? (
            <div className="divide-y divide-[var(--border-subtle)]">
              {[1, 2, 3].map((i) => (
                <div key={i} className="py-5 space-y-2.5">
                  <div className="h-4 w-36 bg-[var(--surface)] rounded" />
                  <div className="h-4 w-full bg-[var(--surface)] rounded" />
                  <div className="h-4 w-2/3 bg-[var(--surface)] rounded" />
                </div>
              ))}
            </div>
          ) : visiblePosts.length === 0 ? (
            <div className="py-14 text-center rounded-[14px] bg-[var(--surface)] border border-[var(--border-subtle)] space-y-2 px-4">
              <Hash size={24} strokeWidth={1.5} className="mx-auto text-[var(--text-muted)]" />
              <p className="text-sm font-medium text-[var(--text-primary)]">
                {selectedLine ? `No posts in l/${selectedLine.slug} yet` : 'No posts yet'}
              </p>
              <p className="text-xs text-[var(--text-muted)]">
                Start a thread in this line
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[var(--border-subtle)]">
              {visiblePosts.map((post) => {
                const isLiked = !!likedIds[post.id];
                const likeCount = (post.likes || 0) + (isLiked ? 1 : 0);
                const commentCount = post.comments?.length || 0;
                const initial = (post.author || 'U').charAt(0).toUpperCase();
                const isCommentsOpen = openCommentsId === post.id;

                return (
                  <article key={post.id} className="py-5 px-1 sm:px-2">
                    <div className="flex items-stretch gap-3">
                      {/* Avatar + Threads vertical connector line when replies open */}
                      <div className="flex flex-col items-center shrink-0">
                        <div className="w-9 h-9 rounded-full overflow-hidden bg-[var(--surface-elevated)] border border-[var(--border-subtle)] flex items-center justify-center shrink-0">
                          {post.avatar ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={post.avatar} alt={post.author} className="w-full h-full object-cover" />
                          ) : (
                            <span className="text-xs font-medium text-[var(--text-secondary)]">
                              {initial}
                            </span>
                          )}
                        </div>
                        {isCommentsOpen && (
                          <div className="w-0.5 flex-1 bg-[var(--border-subtle)] mt-2 rounded-full" />
                        )}
                      </div>

                      <div className="flex-1 min-w-0 space-y-2">
                        {/* Meta Line */}
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0">
                            <span className="font-medium text-sm text-[var(--text-primary)]">
                              @{post.author}
                            </span>
                            {post.communityName && (
                              <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-[var(--surface)] border border-[var(--border-subtle)] text-[11px] text-[var(--text-secondary)]">
                                <Hash size={10} strokeWidth={1.5} className="text-[var(--accent)]" />
                                {post.communityName}
                              </span>
                            )}
                            <span className="text-[var(--text-muted)] tabular-nums">
                              {new Date(post.timestamp).toLocaleDateString()}
                            </span>
                          </div>
                          {myUsername && post.author?.toLowerCase() === myUsername.toLowerCase() && (
                            <button
                              type="button"
                              onClick={() => handleDeleteLinePost(post.id)}
                              aria-label="Delete post"
                              title="Delete post"
                              className="p-1 rounded-[6px] text-[var(--text-muted)] hover:text-[var(--error)] hover:bg-[var(--surface-elevated)] transition-colors cursor-pointer shrink-0"
                            >
                              <Trash2 size={14} strokeWidth={1.5} />
                            </button>
                          )}
                        </div>

                        {/* Body */}
                        <p className="text-sm sm:text-[15px] text-[var(--text-primary)] leading-relaxed whitespace-pre-wrap">
                          {post.content}
                        </p>

                        {/* Tagged Media */}
                        {post.movieTitle && (
                          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[8px] bg-[var(--surface)] border border-[var(--border-subtle)] text-xs text-[var(--text-secondary)]">
                            <Film size={13} strokeWidth={1.5} className="text-[var(--accent)]" />
                            <span>{post.movieTitle}</span>
                          </div>
                        )}

                        {/* Actions */}
                        <div className="flex items-center gap-5 pt-1 text-[var(--text-muted)]">
                          <button
                            type="button"
                            onClick={() => handleToggleLike(post.id)}
                            className={`inline-flex items-center gap-1.5 text-xs cursor-pointer transition-colors tabular-nums ${
                              isLiked
                                ? 'text-[var(--accent)]'
                                : 'hover:text-[var(--text-primary)]'
                            }`}
                          >
                            <Heart
                              size={16}
                              strokeWidth={1.5}
                              fill={isLiked ? 'currentColor' : 'none'}
                            />
                            <span>{likeCount}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              setOpenCommentsId(isCommentsOpen ? null : post.id)
                            }
                            className="inline-flex items-center gap-1.5 text-xs hover:text-[var(--text-primary)] cursor-pointer transition-colors tabular-nums"
                          >
                            <MessageCircle size={16} strokeWidth={1.5} />
                            <span>{commentCount}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              if (typeof navigator !== 'undefined' && navigator.clipboard) {
                                navigator.clipboard.writeText(window.location.href);
                                toast.success('Link copied');
                              }
                            }}
                            aria-label="Share"
                            className="inline-flex items-center gap-1.5 text-xs hover:text-[var(--text-primary)] cursor-pointer transition-colors"
                          >
                            <Share2 size={15} strokeWidth={1.5} />
                          </button>
                        </div>

                        {/* Inline Thread Replies */}
                        {isCommentsOpen && (
                          <div className="pt-3 space-y-2.5">
                            {(post.comments || []).map((c) => (
                              <div key={c.id} className="text-xs space-y-0.5 py-1.5 px-3 rounded-[10px] bg-[var(--surface)] border border-[var(--border-subtle)]">
                                <span className="font-medium text-[var(--text-primary)]">
                                  @{c.author}
                                </span>
                                <p className="text-[var(--text-secondary)] mt-0.5">{c.text}</p>
                              </div>
                            ))}
                            <div className="flex items-center gap-2">
                              <input
                                type="text"
                                value={replyDraft}
                                onChange={(e) => setReplyDraft(e.target.value)}
                                placeholder="Write a reply"
                                className="flex-1 h-9 px-3 rounded-full bg-[var(--surface)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
                              />
                              <button
                                type="button"
                                onClick={() => handleAddReply(post.id)}
                                className="h-9 px-4 rounded-full bg-[var(--accent)] text-[var(--accent-foreground)] text-xs font-medium cursor-pointer"
                              >
                                Reply
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>

        {/* RIGHT RAIL: ACTIVE LINE INFO / TRENDING LINES */}
        <aside className="hidden lg:block lg:col-span-3 sticky top-20 space-y-4">
          {selectedLine ? (
            <div className="rounded-[14px] bg-[var(--surface)] border border-[var(--border-subtle)] p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-medium font-display text-[var(--text-primary)] flex items-center gap-1">
                    <Hash size={14} strokeWidth={1.5} className="text-[var(--accent)]" />
                    <span>{selectedLine.name}</span>
                  </h3>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    l/{selectedLine.slug} · {selectedLine.category}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleToggleJoin(selectedLine)}
                  className={`h-8 px-3 rounded-[8px] text-xs font-medium inline-flex items-center gap-1 cursor-pointer transition-colors ${
                    selectedLine.joinedByMe
                      ? 'bg-[var(--surface-elevated)] border border-[var(--border)] text-[var(--text-primary)]'
                      : 'bg-[var(--accent)] text-[var(--accent-foreground)]'
                  }`}
                >
                  {selectedLine.joinedByMe && <Check size={12} strokeWidth={1.5} />}
                  <span>{selectedLine.joinedByMe ? 'Joined' : 'Join'}</span>
                </button>
              </div>
              {selectedLine.description && (
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  {selectedLine.description}
                </p>
              )}
              <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center gap-1.5 text-xs text-[var(--text-muted)] tabular-nums">
                <Users size={14} strokeWidth={1.5} />
                <span>{selectedLine.memberCount} members</span>
              </div>
            </div>
          ) : (
            <div className="rounded-[14px] bg-[var(--surface)] border border-[var(--border-subtle)] p-4 space-y-2.5">
              <h3 className="text-sm font-medium font-display text-[var(--text-primary)]">
                About Lines
              </h3>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                Lines are topic communities for cinema, music, books, and games. Pick a line on the left to filter threads or post your own take.
              </p>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

