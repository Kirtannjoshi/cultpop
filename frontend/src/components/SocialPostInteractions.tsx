'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Heart, Flame, Sparkles, MessageCircle, CornerDownRight, Send } from 'lucide-react';
import toast from 'react-hot-toast';

export interface SocialCommentItem {
  id: string;
  targetId: string;
  parentId: string | null;
  authorId: string;
  authorUsername: string;
  authorAvatar?: string;
  content: string;
  createdAt: string;
}

const REACTION_DEFS = [
  { key: 'like', label: 'Like', icon: Heart },
  { key: 'fire', label: 'Fire', icon: Flame },
  { key: 'mindblown', label: 'Mindblown', icon: Sparkles },
] as const;

export function SocialPostInteractions({ targetId }: { targetId: string }) {
  const [counts, setCounts] = useState<Record<string, number>>({ like: 0, fire: 0, mindblown: 0 });
  const [myReactions, setMyReactions] = useState<string[]>([]);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [comments, setComments] = useState<SocialCommentItem[]>([]);
  const [commentsLoaded, setCommentsLoaded] = useState(false);
  const [loadingComments, setLoadingComments] = useState(false);
  const [newComment, setNewComment] = useState('');
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/social/reactions?targetId=${encodeURIComponent(targetId)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!cancelled && d?.counts) {
          setCounts(d.counts);
          setMyReactions(Array.isArray(d.myReactions) ? d.myReactions : []);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [targetId]);

  const loadComments = async () => {
    if (commentsLoaded) return;
    setLoadingComments(true);
    try {
      const res = await fetch(`/api/social/comments?targetId=${encodeURIComponent(targetId)}`);
      if (res.ok) {
        const data = await res.json();
        setComments(Array.isArray(data.comments) ? data.comments : []);
        setCommentsLoaded(true);
      }
    } catch {
    } finally {
      setLoadingComments(false);
    }
  };

  const handleToggleComments = () => {
    const next = !commentsOpen;
    setCommentsOpen(next);
    if (next && !commentsLoaded) {
      loadComments();
    }
  };

  const handleToggleReaction = async (reaction: string) => {
    const wasActive = myReactions.includes(reaction);
    setMyReactions((prev) => (wasActive ? prev.filter((r) => r !== reaction) : [...prev, reaction]));
    setCounts((prev) => ({
      ...prev,
      [reaction]: Math.max(0, (prev[reaction] || 0) + (wasActive ? -1 : 1)),
    }));

    try {
      const res = await fetch('/api/social/reactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targetId, reaction }),
      });
      if (res.status === 401) {
        setMyReactions((prev) => (wasActive ? [...prev, reaction] : prev.filter((r) => r !== reaction)));
        setCounts((prev) => ({
          ...prev,
          [reaction]: Math.max(0, (prev[reaction] || 0) + (wasActive ? 1 : -1)),
        }));
        window.dispatchEvent(new CustomEvent('open-login-modal'));
        return;
      }
      if (res.ok) {
        const data = await res.json();
        if (data?.counts) setCounts(data.counts);
        if (Array.isArray(data?.myReactions)) setMyReactions(data.myReactions);
      }
    } catch {}
  };

  const handleSubmitComment = async (e: React.FormEvent, parentId: string | null = null) => {
    e.preventDefault();
    const text = (parentId ? replyText : newComment).trim();
    if (!text || submitting) return;

    setSubmitting(true);
    try {
      const res = await fetch('/api/social/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targetId, content: text, parentId }),
      });
      if (res.status === 401) {
        window.dispatchEvent(new CustomEvent('open-login-modal'));
        return;
      }
      if (res.ok) {
        const data = await res.json();
        if (data.comment) {
          setComments((prev) => [...prev, data.comment]);
          setCommentsLoaded(true);
        }
        if (parentId) {
          setReplyText('');
          setReplyingTo(null);
        } else {
          setNewComment('');
        }
      } else {
        toast.error('Could not post comment');
      }
    } catch {
      toast.error('Could not post comment');
    } finally {
      setSubmitting(false);
    }
  };

  const topLevel = comments.filter((c) => !c.parentId);
  const repliesByParent = new Map<string, SocialCommentItem[]>();
  comments
    .filter((c) => c.parentId)
    .forEach((reply) => {
      const pid = String(reply.parentId);
      const list = repliesByParent.get(pid) || [];
      list.push(reply);
      repliesByParent.set(pid, list);
    });

  return (
    <div className="pt-2 border-t border-[var(--border-subtle)] space-y-2.5">
      <div className="flex flex-wrap items-center gap-1.5">
        {REACTION_DEFS.map(({ key, label, icon: Icon }) => {
          const active = myReactions.includes(key);
          const count = counts[key] || 0;
          return (
            <button
              key={key}
              type="button"
              onClick={() => handleToggleReaction(key)}
              aria-label={`${label} (${count})`}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors cursor-pointer ${
                active
                  ? 'bg-[var(--accent-soft)] border-[var(--accent)]/40 text-[var(--accent)]'
                  : 'bg-[var(--background)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border)]'
              }`}
            >
              <Icon size={12} strokeWidth={1.5} fill={active && key === 'like' ? 'currentColor' : 'none'} />
              {count > 0 && <span className="tabular-nums">{count}</span>}
            </button>
          );
        })}

        <button
          type="button"
          onClick={handleToggleComments}
          aria-expanded={commentsOpen}
          className="ml-auto inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium bg-[var(--background)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border)] transition-colors cursor-pointer"
        >
          <MessageCircle size={12} strokeWidth={1.5} />
          <span>{comments.length > 0 ? `${comments.length} Replies` : 'Reply'}</span>
        </button>
      </div>

      {commentsOpen && (
        <div className="space-y-3 pt-1">
          {loadingComments ? (
            <div className="text-xs text-[var(--text-muted)] py-2">Loading replies...</div>
          ) : (
            <div className="space-y-2.5">
              {topLevel.map((comment) => {
                const nested = repliesByParent.get(comment.id) || [];
                return (
                  <div key={comment.id} className="space-y-2">
                    <div className="p-2.5 rounded-xl bg-[var(--background)] border border-[var(--border-subtle)] space-y-1">
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <Link
                          href={`/u/${encodeURIComponent(comment.authorUsername)}`}
                          className="font-medium text-[var(--text-primary)] hover:text-[var(--accent)]"
                        >
                          @{comment.authorUsername}
                        </Link>
                        <span className="text-[var(--text-muted)]">
                          {new Date(comment.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <p className="text-xs text-[var(--text-primary)] leading-relaxed">{comment.content}</p>
                      <button
                        type="button"
                        onClick={() => setReplyingTo(replyingTo === comment.id ? null : comment.id)}
                        className="text-[11px] font-medium text-[var(--text-muted)] hover:text-[var(--accent)] cursor-pointer"
                      >
                        {replyingTo === comment.id ? 'Cancel' : 'Reply'}
                      </button>

                      {replyingTo === comment.id && (
                        <form onSubmit={(e) => handleSubmitComment(e, comment.id)} className="flex items-center gap-2 pt-1.5">
                          <input
                            type="text"
                            value={replyText}
                            onChange={(e) => setReplyText(e.target.value)}
                            placeholder={`Reply to @${comment.authorUsername}...`}
                            className="flex-1 bg-[var(--surface)] border border-[var(--border-subtle)] focus:border-[var(--accent)] rounded-lg px-2.5 py-1.5 text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none"
                          />
                          <button
                            type="submit"
                            disabled={!replyText.trim() || submitting}
                            className="h-7 px-2.5 rounded-lg bg-[var(--accent)] text-[var(--accent-foreground)] text-[11px] font-medium disabled:opacity-40 cursor-pointer"
                          >
                            Send
                          </button>
                        </form>
                      )}
                    </div>

                    {nested.length > 0 && (
                      <div className="pl-4 border-l border-[var(--border-subtle)] space-y-1.5">
                        {nested.map((reply) => (
                          <div
                            key={reply.id}
                            className="p-2 rounded-lg bg-[var(--background)] border border-[var(--border-subtle)] space-y-0.5"
                          >
                            <div className="flex items-center gap-1.5 text-[11px]">
                              <CornerDownRight size={11} className="text-[var(--text-muted)]" />
                              <Link
                                href={`/u/${encodeURIComponent(reply.authorUsername)}`}
                                className="font-medium text-[var(--text-primary)] hover:text-[var(--accent)]"
                              >
                                @{reply.authorUsername}
                              </Link>
                              <span className="text-[var(--text-muted)] ml-auto">
                                {new Date(reply.createdAt).toLocaleDateString()}
                              </span>
                            </div>
                            <p className="text-xs text-[var(--text-secondary)] pl-4">{reply.content}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          <form onSubmit={(e) => handleSubmitComment(e, null)} className="flex items-center gap-2">
            <input
              type="text"
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              placeholder="Write a comment..."
              className="flex-1 bg-[var(--background)] border border-[var(--border-subtle)] focus:border-[var(--accent)] rounded-lg px-3 py-1.5 text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none"
            />
            <button
              type="submit"
              disabled={!newComment.trim() || submitting}
              className="h-8 px-3 rounded-lg bg-[var(--accent)] text-[var(--accent-foreground)] text-xs font-medium inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer"
            >
              <Send size={12} strokeWidth={1.5} />
              <span>Reply</span>
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

