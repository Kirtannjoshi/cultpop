'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import { ExternalLink, Share2, Bookmark, Film, Newspaper, MessageCircle, Heart } from 'lucide-react';
import { SutraPost } from '@/types/sutra';

/* ── Source brand icons (neutral ramp, 1.5px stroke) ── */
function BrandAvatar({ source }: { source: string }) {
  const base =
    'w-9 h-9 rounded-full flex items-center justify-center shrink-0 bg-[var(--surface-elevated)] border border-[var(--border-subtle)] text-[var(--text-secondary)]';
  switch (source.toLowerCase()) {
    case 'youtube':
      return (
        <div className={base}>
          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
          </svg>
        </div>
      );
    case 'reddit':
      return (
        <div className={base}>
          <MessageCircle size={16} strokeWidth={1.5} />
        </div>
      );
    case 'letterboxd':
      return (
        <div className={base}>
          <Film size={16} strokeWidth={1.5} />
        </div>
      );
    case 'google':
    case 'news':
      return (
        <div className={base}>
          <Newspaper size={16} strokeWidth={1.5} />
        </div>
      );
    default:
      return (
        <div className={base}>
          <Image
            src="/brand/logo/mark-pop-dot-on-dark.svg"
            alt="CultPop"
            width={18}
            height={18}
            className="w-4.5 h-4.5 object-contain"
          />
        </div>
      );
  }
}

function sourceLabel(source: string) {
  switch (source.toLowerCase()) {
    case 'youtube': return 'YouTube';
    case 'reddit': return 'Reddit';
    case 'letterboxd': return 'Letterboxd';
    case 'google': case 'news': return 'News';
    default: return 'CultPop';
  }
}

function timeAgo(timestamp: string): string {
  if (!timestamp) return '';
  // If it already looks like "2h ago" style, return as-is
  if (/\d+[smhd]/.test(timestamp)) return timestamp;
  const d = new Date(timestamp);
  if (isNaN(d.getTime())) return timestamp;
  const diff = Math.floor((Date.now() - d.getTime()) / 1000);
  if (diff < 60) return `${diff}s`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h`;
  return `${Math.floor(diff / 86400)}d`;
}

export function FeedCard({ post }: { post: SutraPost }) {
  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const [likedBy, setLikedBy] = useState<string[]>([]);
  const [reposted, setReposted] = useState(false);
  const [repostCount, setRepostCount] = useState(0);
  const [bookmarked, setBookmarked] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/social/likes?targetId=${encodeURIComponent(post.id)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d && !cancelled) {
          setLiked(Boolean(d.likedByMe));
          setLikeCount(Number(d.count || 0));
          setLikedBy((d.likedBy || []).map((x: any) => x.username));
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [post.id]);

  const handleLikeToggle = async () => {
    const prevLiked = liked;
    const prevCount = likeCount;
    setLiked(!prevLiked);
    setLikeCount(prevLiked ? Math.max(0, prevCount - 1) : prevCount + 1);
    try {
      const res = await fetch('/api/social/likes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targetId: post.id, targetType: 'post' }),
      });
      if (res.ok) {
        const data = await res.json();
        setLiked(Boolean(data.liked));
        setLikeCount(Number(data.count || 0));
        setLikedBy((data.likedBy || []).map((x: any) => x.username));
      }
    } catch {}
  };

  const handleRepostToggle = () => {
    if (reposted) {
      setReposted(false);
      setRepostCount(prev => prev - 1);
    } else {
      setReposted(true);
      setRepostCount(prev => prev + 1);
    }
  };

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(post.url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  const label = sourceLabel(post.source);
  const entity = (post as any).entityTag;

  return (
    <article className="py-5 px-1 sm:px-2 transition-colors">
      {/* Top Header Row: Source Avatar, Author Handle, Timestamp */}
      <div className="flex items-start gap-3">
        <BrandAvatar source={post.source} />

        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0 text-xs">
              <span className="font-medium text-sm text-[var(--text-primary)] truncate">{label}</span>
              {post.author && (
                <span className="text-[var(--text-secondary)] truncate">@{post.author}</span>
              )}
              <span className="text-[var(--text-muted)] tabular-nums">· {timeAgo(post.timestamp)}</span>
              {entity && (
                <span className="bg-[var(--accent-soft)] text-[var(--accent)] text-[11px] font-medium px-2 py-0.5 rounded-[4px] shrink-0">
                  {entity}
                </span>
              )}
            </div>

            <a
              href={post.url}
              target="_blank"
              rel="noopener noreferrer"
              className="h-7 w-7 rounded-[6px] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-elevated)] flex items-center justify-center transition-colors shrink-0"
              title="Open original link"
              aria-label="Open original link"
            >
              <ExternalLink size={14} strokeWidth={1.5} />
            </a>
          </div>

          {/* Post Text Body */}
          <a
            href={post.url}
            target="_blank"
            rel="noopener noreferrer"
            className="block text-sm sm:text-[15px] leading-relaxed text-[var(--text-primary)] hover:text-[var(--accent)] transition-colors mb-3"
          >
            {post.content}
          </a>

          {/* YouTube Video Embed */}
          {post.source === 'youtube' && (
            <div className="relative aspect-video w-full rounded-[12px] overflow-hidden border border-[var(--border-subtle)] mb-3 bg-black">
              {post.videoId ? (
                <iframe
                  src={`https://www.youtube.com/embed/${post.videoId}?autoplay=0&rel=0`}
                  title={post.content}
                  className="absolute inset-0 w-full h-full border-none"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  loading="lazy"
                />
              ) : (
                <iframe
                  src={`https://www.youtube.com/embed?listType=search&list=${encodeURIComponent(post.content + ' breakdown')}`}
                  title={post.content}
                  className="absolute inset-0 w-full h-full border-none"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  loading="lazy"
                />
              )}
            </div>
          )}

          {/* DeviantArt / Dynamic Image Preview */}
          {(post.source === 'deviantart' || (post.source !== 'youtube' && post.image)) && (
            <div
              className="relative aspect-video w-full rounded-[12px] overflow-hidden border border-[var(--border-subtle)] mb-3 bg-[var(--surface-elevated)] cursor-pointer"
              onClick={() => window.open(post.url, '_blank')}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={post.source === 'deviantart' ? post.url : post.image}
                alt={post.content}
                className="w-full h-full object-cover"
                loading="lazy"
              />
            </div>
          )}

          {/* Tags */}
          {post.tags && post.tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mb-3">
              {post.tags.map((tag) => (
                <span
                  key={tag}
                  className="text-xs text-[var(--text-muted)]"
                >
                  #{tag.replace(/^#+/, '')}
                </span>
              ))}
            </div>
          )}

          {/* Threads-style Action Row */}
          <div className="flex items-center justify-between pt-1 text-xs text-[var(--text-muted)]">
            <div className="flex items-center gap-5">
              <a
                href={post.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 hover:text-[var(--text-primary)] transition-colors"
              >
                <MessageCircle size={16} strokeWidth={1.5} />
                <span className="text-[11px] tabular-nums">{post.comments || 0}</span>
              </a>

              <button
                type="button"
                onClick={handleRepostToggle}
                className={`inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  reposted ? 'text-[var(--accent)]' : 'hover:text-[var(--text-primary)]'
                }`}
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 12c0-1.232-.046-2.453-.138-3.662a4.006 4.006 0 00-3.7-3.7 48.678 48.678 0 00-7.324 0 4.006 4.006 0 00-3.7 3.7c-.017.22-.032.441-.046.662M4.5 12c0 1.232.046 2.453.138 3.662a4.006 4.006 0 003.7 3.7 48.656 48.656 0 007.324 0 4.006 4.006 0 003.7-3.7c.017-.22.032-.441.046-.662M4.5 12l-3-3m3 3l-3 3m15-3l3-3m-3 3l3 3" />
                </svg>
                <span className="text-[11px] tabular-nums">{repostCount}</span>
              </button>

              <button
                type="button"
                onClick={handleLikeToggle}
                title={likedBy.length > 0 ? `Liked by ${likedBy.slice(0, 4).join(', ')}` : 'Like'}
                className={`inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  liked ? 'text-[var(--accent)]' : 'hover:text-[var(--text-primary)]'
                }`}
              >
                <Heart size={16} strokeWidth={1.5} fill={liked ? 'currentColor' : 'none'} />
                <span className="text-[11px] tabular-nums">{likeCount}</span>
              </button>

              <button
                type="button"
                onClick={() => setBookmarked(!bookmarked)}
                aria-label="Bookmark"
                className={`inline-flex items-center transition-colors cursor-pointer ${
                  bookmarked ? 'text-[var(--accent)]' : 'hover:text-[var(--text-primary)]'
                }`}
              >
                <Bookmark size={16} strokeWidth={1.5} fill={bookmarked ? 'currentColor' : 'none'} />
              </button>
            </div>

            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center gap-1.5 hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              <Share2 size={15} strokeWidth={1.5} />
              <span className="text-[11px]">{copied ? 'Copied' : 'Share'}</span>
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}

/* Keep BrandIcon export for any legacy usage */
export { BrandAvatar as BrandIcon };
