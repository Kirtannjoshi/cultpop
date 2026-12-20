'use client';

import { useState, useEffect, useCallback } from 'react';
import { Users, Plus, Search, Check, X } from 'lucide-react';
import toast from 'react-hot-toast';

export interface CommunityItem {
  id: string;
  name: string;
  slug: string;
  description: string;
  category: 'cinema' | 'music' | 'books' | 'games' | 'general';
  visibility?: 'public' | 'private';
  creatorUsername: string;
  memberCount: number;
  joinedByMe: boolean;
  myRole?: 'owner' | 'moderator' | 'member' | null;
  requestedByMe?: boolean;
  pendingRequests?: Array<{ userId: string; username: string; requestedAt: string }>;
  pendingRequestCount?: number;
  createdAt: string;
}

interface CommunitiesPanelProps {
  selectedCommunityId: string | null;
  onSelectCommunity: (community: CommunityItem | null) => void;
}

const CATEGORIES = [
  { id: 'all', label: 'All' },
  { id: 'cinema', label: 'Cinema' },
  { id: 'music', label: 'Music' },
  { id: 'books', label: 'Books' },
  { id: 'games', label: 'Games' },
  { id: 'general', label: 'General' },
] as const;

export function CommunitiesPanel({
  selectedCommunityId,
  onSelectCommunity,
}: CommunitiesPanelProps) {
  const [communities, setCommunities] = useState<CommunityItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<string>('all');
  const [showCreate, setShowCreate] = useState(false);

  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newCategory, setNewCategory] = useState<'cinema' | 'music' | 'books' | 'games' | 'general'>('cinema');
  const [creating, setCreating] = useState(false);

  const loadCommunities = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('q', search.trim());
      if (category !== 'all') params.set('category', category);
      const res = await fetch(`/api/communities?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setCommunities(Array.isArray(data.communities) ? data.communities : []);
      }
    } catch {
    } finally {
      setLoading(false);
    }
  }, [search, category]);

  useEffect(() => {
    loadCommunities();
  }, [loadCommunities]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newName.trim().length < 3 || creating) return;
    setCreating(true);
    try {
      const res = await fetch('/api/communities', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create',
          name: newName.trim(),
          description: newDesc.trim(),
          category: newCategory,
        }),
      });
      if (res.status === 401) {
        window.dispatchEvent(new CustomEvent('open-login-modal'));
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        toast.error(data?.error || 'Could not create community');
        return;
      }
      if (data?.community) {
        setCommunities((prev) => [data.community, ...prev]);
        onSelectCommunity(data.community);
        setNewName('');
        setNewDesc('');
        setShowCreate(false);
        toast.success(`Created ${data.community.name}`);
      }
    } catch {
      toast.error('Could not create community');
    } finally {
      setCreating(false);
    }
  };

  const handleToggleJoin = async (c: CommunityItem) => {
    try {
      const res = await fetch('/api/communities', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'toggleJoin', communityId: c.id }),
      });
      if (res.status === 401) {
        window.dispatchEvent(new CustomEvent('open-login-modal'));
        return;
      }
      if (res.ok) {
        const data = await res.json();
        setCommunities((prev) =>
          prev.map((item) =>
            item.id === c.id
              ? { ...item, joinedByMe: Boolean(data.joined), memberCount: data.memberCount }
              : item
          )
        );
        toast.success(data.joined ? `Joined ${c.name}` : `Left ${c.name}`);
      }
    } catch {
      toast.error('Failed to update membership');
    }
  };

  return (
    <div className="p-4 rounded-2xl bg-[var(--surface)] border border-[var(--border-subtle)] space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-[var(--text-primary)] flex items-center gap-1.5">
          <Users size={14} strokeWidth={1.5} className="text-[var(--accent)]" />
          <span>Communities</span>
        </span>
        <button
          type="button"
          onClick={() => setShowCreate((v) => !v)}
          className="h-7 px-2.5 rounded-lg bg-[var(--surface-elevated)] border border-[var(--border)] text-[11px] font-medium text-[var(--text-primary)] inline-flex items-center gap-1 cursor-pointer"
        >
          {showCreate ? <X size={12} /> : <Plus size={12} />}
          <span>{showCreate ? 'Close' : 'New community'}</span>
        </button>
      </div>

      {showCreate && (
        <form onSubmit={handleCreate} className="p-3 rounded-xl bg-[var(--background)] border border-[var(--border)] space-y-2.5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Community name (e.g. A24 Club)"
              className="sm:col-span-2 h-9 bg-[var(--surface)] border border-[var(--border-subtle)] focus:border-[var(--accent)] rounded-lg px-3 text-xs text-[var(--text-primary)] outline-none"
            />
            <select
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value as any)}
              className="h-9 bg-[var(--surface)] border border-[var(--border-subtle)] rounded-lg px-2.5 text-xs text-[var(--text-primary)] outline-none"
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
            value={newDesc}
            onChange={(e) => setNewDesc(e.target.value)}
            placeholder="Short description..."
            className="w-full h-9 bg-[var(--surface)] border border-[var(--border-subtle)] focus:border-[var(--accent)] rounded-lg px-3 text-xs text-[var(--text-primary)] outline-none"
          />
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={newName.trim().length < 3 || creating}
              className="h-8 px-3.5 rounded-lg bg-[var(--accent)] text-[var(--accent-foreground)] text-xs font-medium disabled:opacity-40 cursor-pointer"
            >
              {creating ? 'Creating...' : 'Create community'}
            </button>
          </div>
        </form>
      )}

      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Discover communities..."
            className="w-full h-8 bg-[var(--background)] border border-[var(--border-subtle)] focus:border-[var(--accent)] rounded-lg pl-8 pr-3 text-xs text-[var(--text-primary)] outline-none"
          />
        </div>
        <div className="flex items-center gap-1 overflow-x-auto scrollbar-hide">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.id)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-medium shrink-0 cursor-pointer ${
                category === cat.id
                  ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="text-xs text-[var(--text-muted)] py-3 text-center">Loading communities...</div>
      ) : communities.length === 0 ? (
        <div className="text-xs text-[var(--text-muted)] py-3 text-center">
          No communities yet — create the first one above!
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-60 overflow-y-auto pr-1">
          {communities.map((c) => {
            const isSelected = selectedCommunityId === c.id;
            return (
              <div
                key={c.id}
                className={`p-3 rounded-xl border transition-colors flex items-start justify-between gap-2.5 ${
                  isSelected
                    ? 'bg-[var(--accent-soft)]/40 border-[var(--accent)]/50'
                    : 'bg-[var(--background)] border-[var(--border-subtle)]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectCommunity(isSelected ? null : c)}
                  className="text-left min-w-0 flex-1 space-y-0.5 cursor-pointer"
                >
                  <p className="text-xs font-medium text-[var(--text-primary)] truncate">{c.name}</p>
                  {c.description && (
                    <p className="text-[11px] text-[var(--text-secondary)] line-clamp-1">{c.description}</p>
                  )}
                  <p className="text-[10px] text-[var(--text-muted)] capitalize tabular-nums">
                    {c.category} · {c.memberCount} {c.memberCount === 1 ? 'member' : 'members'}
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleJoin(c)}
                  className={`h-7 px-2.5 rounded-lg text-[11px] font-medium inline-flex items-center gap-1 shrink-0 cursor-pointer ${
                    c.joinedByMe
                      ? 'bg-[var(--surface-elevated)] border border-[var(--border)] text-[var(--text-secondary)]'
                      : 'bg-[var(--accent)] text-[var(--accent-foreground)]'
                  }`}
                >
                  {c.joinedByMe ? <Check size={11} /> : <Plus size={11} />}
                  <span>{c.joinedByMe ? 'Joined' : 'Join'}</span>
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

