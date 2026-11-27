'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import { ExternalLink, Share2, Bookmark, Film, Newspaper, MessageCircle, Heart } from 'lucide-react';
import { SutraPost } from '@/types/sutra';

/* ── Source brand icons ── */
function BrandAvatar({ source }: { source: string }) {
  const base = 'w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 text-white';
  switch (source.toLowerCase()) {
    case 'youtube':
      return (
        <div className={`${base} bg-[#FF0000]/15 border border-[#FF0000]/25`}>
          <svg className="w-4 h-4 text-[#FF0000]" viewBox="0 0 24 24" fill="currentColor">
            <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
          </svg>
        </div>
      );
    case 'reddit':
      return (
        <div className={`${base} bg-[#FF4500]/15 border border-[#FF4500]/25`}>
          <MessageCircle className="w-4 h-4 text-[#FF4500]" />
        </div>
      );
    case 'letterboxd':
      return (
        <div className={`${base} bg-[#00E054]/10 border border-[#00E054]/25`}>
          <Film className="w-4 h-4 text-[#00E054]" />
        </div>
      );
    case 'google':
    case 'news':
      return (
        <div className={`${base} bg-[#4285F4]/10 border border-[#4285F4]/25`}>
          <Newspaper className="w-4 h-4 text-[#4285F4]" />
        </div>
      );
    default:
      return (
        <div className={`${base} bg-[var(--surface)] border border-[var(--border-subtle)]`}>
          <Image
            src="/brand/logo/mark-pop-dot-on-dark.svg"
            alt="CultPop"
            width={20}
            height={20}
            className="w-5 h-5 object-contain"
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
  const [repostCount, setRepostCount] = useState(3);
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
    <article className="group relative overflow-hidden rounded-[12px] border border-[var(--border-subtle)] bg-[var(--surface)] p-4 sm:p-5 transition-[border-color] duration-150 hover:border-[var(--border)] my-3">
      {/* Top Header Row: Source Avatar, Author Handle, Timestamp */}
      <div className="flex items-center justify-between gap-3 mb-3">
        <div className="flex items-center gap-3 min-w-0">
          <BrandAvatar source={post.source} />
          <div className="flex flex-col min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-medium text-sm text-[var(--text-primary)] truncate">{label}</span>
              {entity && (
                <span className="bg-[var(--accent-soft)] text-[var(--accent)] text-xs font-medium px-2 py-0.5 rounded-[4px] shrink-0">
                  {entity}
                </span>
              )}
            </div>
            <div className="flex items-center gap-1.5 text-xs text-[var(--text-muted)] truncate">
              {post.author && (
                <span className="font-medium text-[var(--text-secondary)] flex items-center gap-1">
                  @{post.author}
                  <Image
                    src="/brand/badges/static/badge-verified.svg"
                    alt="Verified"
                    width={14}
                    height={14}
                    className="w-3.5 h-3.5 inline-block shrink-0"
                    title="Verified Creator"
                  />
                </span>
              )}
              {post.author && <span>·</span>}
              <span className="font-mono">{timeAgo(post.timestamp)}</span>
              {post.domain && <span>·</span>}
              {post.domain && <span className="truncate max-w-[8rem]">{post.domain}</span>}
            </div>
          </div>
        </div>

        {/* External Link */}
        <div className="flex items-center gap-2 shrink-0">
          <a
            href={post.url}
            target="_blank"
            rel="noopener noreferrer"
            className="w-8 h-8 rounded-[8px] bg-[var(--surface-elevated)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border)] flex items-center justify-center transition-colors duration-150"
            title="Open original link"
          >
            <ExternalLink className="w-4 h-4" strokeWidth={1.5} />
          </a>
        </div>
      </div>

      {/* Post Text Body */}
      <a
        href={post.url}
        target="_blank"
        rel="noopener noreferrer"
        className="block text-sm sm:text-base leading-relaxed text-[var(--text-primary)] hover:text-[var(--accent)] transition-colors duration-150 mb-4"
      >
        {post.content}
      </a>

      {/* YouTube Video Embed */}
      {post.source === 'youtube' && (
        <div className="relative aspect-video w-full rounded-2xl overflow-hidden border border-[var(--border-subtle)] mb-4 bg-black shadow-xl">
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

      {/* DeviantArt Image Embed */}
      {post.source === 'deviantart' && (
        <div
          className="relative aspect-video w-full rounded-2xl overflow-hidden border border-[var(--border-subtle)] mb-4 bg-[var(--surface-elevated)] cursor-pointer group/img shadow-lg"
          onClick={() => window.open(post.url, '_blank')}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={post.url}
            alt={post.content}
            className="w-full h-full object-cover group-hover/img:scale-105 transition-transform duration-700"
            loading="lazy"
          />
        </div>
      )}

      {/* Dynamic Image Preview */}
      {post.source !== 'youtube' && post.source !== 'deviantart' && post.image && (
        <div
          className="relative aspect-video w-full rounded-2xl overflow-hidden border border-[var(--border-subtle)] mb-4 bg-[var(--surface-elevated)] cursor-pointer group/img shadow-lg"
          onClick={() => window.open(post.url, '_blank')}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={post.image}
            alt={post.content}
            className="w-full h-full object-cover group-hover/img:scale-105 transition-transform duration-700"
            loading="lazy"
          />
        </div>
      )}

      {/* Tags Pills */}
      {post.tags && post.tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-4">
          {post.tags.map((tag) => (
            <span
              key={tag}
              className="px-2 py-0.5 rounded-[4px] bg-[var(--surface-elevated)] border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-secondary)] cursor-default"
            >
              #{tag.replace(/^#+/, '')}
            </span>
          ))}
        </div>
      )}

      {/* Action Bar */}
      <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-3 text-xs text-[var(--text-secondary)] font-medium">
        <div className="flex items-center gap-5 sm:gap-6">
          {/* Reply / Comment */}
          <a
            href={post.url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 text-[var(--text-muted)] hover:text-[var(--accent)] transition-colors cursor-pointer group"
          >
            <MessageCircle className="w-4 h-4 group-hover:scale-110 transition-transform" />
            <span className="text-[11px] font-medium">12</span>
          </a>

          {/* Repost / Retweet */}
          <button
            onClick={handleRepostToggle}
            className={`flex items-center gap-1.5 transition-colors cursor-pointer group ${
              reposted ? 'text-emerald-500' : 'text-[var(--text-muted)] hover:text-emerald-500'
            }`}
          >
            <svg className="w-4 h-4 group-hover:scale-110 transition-transform" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 12c0-1.232-.046-2.453-.138-3.662a4.006 4.006 0 00-3.7-3.7 48.678 48.678 0 00-7.324 0 4.006 4.006 0 00-3.7 3.7c-.017.22-.032.441-.046.662M4.5 12c0 1.232.046 2.453.138 3.662a4.006 4.006 0 003.7 3.7 48.656 48.656 0 007.324 0 4.006 4.006 0 003.7-3.7c.017-.22.032-.441.046-.662M4.5 12l-3-3m3 3l-3 3m15-3l3-3m-3 3l3 3" />
            </svg>
            <span className="text-[11px] font-medium">{repostCount}</span>
          </button>

          {/* Like (Persistent Heart) */}
          <button
            onClick={handleLikeToggle}
            title={likedBy.length > 0 ? `Liked by ${likedBy.slice(0, 4).join(', ')}` : 'Like'}
            className={`flex items-center gap-1.5 transition-colors cursor-pointer group ${
              liked ? 'text-[var(--accent)]' : 'text-[var(--text-muted)] hover:text-[var(--accent)]'
            }`}
          >
            <Heart className={`w-4 h-4 ${liked ? 'fill-current' : ''}`} strokeWidth={1.75} />
            <span className="text-[11px] font-medium tabular-nums">{likeCount}</span>
          </button>

          {/* Bookmark */}
          <button
            onClick={() => setBookmarked(!bookmarked)}
            className={`flex items-center gap-1.5 transition-colors cursor-pointer ${
              bookmarked ? 'text-[var(--accent)]' : 'text-[var(--text-muted)] hover:text-[var(--accent)]'
            }`}
          >
            <Bookmark className={`w-4 h-4 ${bookmarked ? 'fill-current' : ''}`} strokeWidth={bookmarked ? 0 : 1.75} />
          </button>
        </div>

        {/* Share Link */}
        <button
          onClick={handleShare}
          className="flex items-center gap-1.5 text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
        >
          <Share2 className="w-4 h-4" />
          <span className="text-[11px] font-medium">{copied ? 'Copied!' : 'Share'}</span>
        </button>
      </div>
    </article>
  );
}

/* Keep BrandIcon export for any legacy usage */
export { BrandAvatar as BrandIcon };
