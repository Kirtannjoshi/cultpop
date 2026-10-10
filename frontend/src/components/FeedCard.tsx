'use client';

import { useState } from 'react';
import { ExternalLink, Share2, Bookmark, Film, Newspaper, Globe, MessageCircle } from 'lucide-react';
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
        <div className={`${base} bg-[#E8FF00]/10 border border-[#E8FF00]/20`}>
          <Globe className="w-4 h-4 text-[#E8FF00]" />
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
  const [likeCount, setLikeCount] = useState(Math.floor(Math.random() * 42) + 14);
  const [reposted, setReposted] = useState(false);
  const [repostCount, setRepostCount] = useState(Math.floor(Math.random() * 18) + 3);
  const [bookmarked, setBookmarked] = useState(false);
  const [copied, setCopied] = useState(false);

  // Compute DOOM Score for post (70-98%)
  const doomScore = Math.min(99, Math.max(72, (post.content.length * 7 + (post.author ? post.author.length * 13 : 42)) % 28 + 72));

  const handleLikeToggle = () => {
    if (liked) {
      setLiked(false);
      setLikeCount(prev => prev - 1);
    } else {
      setLiked(true);
      setLikeCount(prev => prev + 1);
    }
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
    <article className="group relative overflow-hidden rounded-2xl border border-white/10 bg-[#090a0f]/95 backdrop-blur-xl p-4 sm:p-5 transition-all duration-300 hover:border-white/20 hover:shadow-[0_16px_50px_rgba(0,0,0,0.85)] my-3">
      {/* Top Header Row: Source Avatar, Author Handle, Timestamp, DOOM Score */}
      <div className="flex items-center justify-between gap-3 mb-3">
        <div className="flex items-center gap-3 min-w-0">
          <BrandAvatar source={post.source} />
          <div className="flex flex-col min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-black text-sm text-white truncate">{label}</span>
              {entity && (
                <span className="bg-[#E8FF00]/15 text-[#E8FF00] text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full border border-[#E8FF00]/30 shrink-0">
                  {entity}
                </span>
              )}
            </div>
            <div className="flex items-center gap-1.5 text-[11px] text-zinc-400 font-medium truncate">
              {post.author && <span className="font-semibold text-zinc-300">@{post.author}</span>}
              {post.author && <span className="text-zinc-600">•</span>}
              <span className="font-mono text-zinc-400">{timeAgo(post.timestamp)}</span>
              {post.domain && <span className="text-zinc-600">•</span>}
              {post.domain && <span className="truncate max-w-[8rem] text-zinc-500">{post.domain}</span>}
            </div>
          </div>
        </div>

        {/* DOOM Score Pill + External Link */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center gap-1 bg-red-500/10 border border-red-500/25 px-2.5 py-1 rounded-full text-[10px] font-black text-red-400 shadow-sm" title="CultPop DOOM Score Index">
            <span>💀</span>
            <span>{doomScore}% DOOM</span>
          </div>

          <a
            href={post.url}
            target="_blank"
            rel="noopener noreferrer"
            className="p-2 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-400 hover:text-white transition-all"
            title="Open original link"
          >
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      {/* Post Text Body */}
      <a
        href={post.url}
        target="_blank"
        rel="noopener noreferrer"
        className="block text-sm sm:text-base leading-relaxed text-zinc-200 hover:text-white transition-colors mb-4 font-normal tracking-wide"
      >
        {post.content}
      </a>

      {/* YouTube Video Embed */}
      {post.source === 'youtube' && (
        <div className="relative aspect-video w-full rounded-2xl overflow-hidden border border-white/10 mb-4 bg-black shadow-2xl">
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
          className="relative aspect-video w-full rounded-2xl overflow-hidden border border-white/10 mb-4 bg-black/60 cursor-pointer group/img shadow-2xl"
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
          className="relative aspect-video w-full rounded-2xl overflow-hidden border border-white/10 mb-4 bg-zinc-950/60 cursor-pointer group/img shadow-2xl"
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
              className="px-2.5 py-0.5 rounded-full bg-zinc-900 border border-white/10 text-[10px] font-extrabold text-zinc-400 hover:text-[#E8FF00] hover:border-[#E8FF00]/30 transition-colors cursor-default"
            >
              #{tag}
            </span>
          ))}
        </div>
      )}

      {/* Action Bar (Twitter/X + Letterboxd hybrid) */}
      <div className="flex items-center justify-between border-t border-white/10 pt-3 text-xs text-zinc-400 font-semibold">
        <div className="flex items-center gap-5 sm:gap-6">
          {/* Reply / Comment */}
          <a
            href={post.url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 text-zinc-400 hover:text-sky-400 transition-colors cursor-pointer group"
          >
            <MessageCircle className="w-4 h-4 group-hover:scale-110 transition-transform" />
            <span className="text-[11px] font-bold">12</span>
          </a>

          {/* Repost / Retweet */}
          <button
            onClick={handleRepostToggle}
            className={`flex items-center gap-1.5 transition-colors cursor-pointer group ${
              reposted ? 'text-emerald-400' : 'hover:text-emerald-400'
            }`}
          >
            <svg className="w-4 h-4 group-hover:scale-110 transition-transform" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 12c0-1.232-.046-2.453-.138-3.662a4.006 4.006 0 00-3.7-3.7 48.678 48.678 0 00-7.324 0 4.006 4.006 0 00-3.7 3.7c-.017.22-.032.441-.046.662M4.5 12c0 1.232.046 2.453.138 3.662a4.006 4.006 0 003.7 3.7 48.656 48.656 0 007.324 0 4.006 4.006 0 003.7-3.7c.017-.22.032-.441.046-.662M4.5 12l-3-3m3 3l-3 3m15-3l3-3m-3 3l3 3" />
            </svg>
            <span className="text-[11px] font-black">{repostCount}</span>
          </button>

          {/* Like */}
          <button
            onClick={handleLikeToggle}
            className={`flex items-center gap-1.5 transition-colors cursor-pointer group ${
              liked ? 'text-pink-500' : 'hover:text-pink-400'
            }`}
          >
            <span className={`text-sm ${liked ? 'scale-125' : 'group-hover:scale-110'} transition-transform`}>
              {liked ? '❤️' : '🤍'}
            </span>
            <span className="text-[11px] font-black">{likeCount}</span>
          </button>

          {/* Bookmark */}
          <button
            onClick={() => setBookmarked(!bookmarked)}
            className={`flex items-center gap-1.5 transition-colors cursor-pointer ${
              bookmarked ? 'text-[#E8FF00]' : 'hover:text-[#E8FF00]'
            }`}
          >
            <Bookmark className={`w-4 h-4 ${bookmarked ? 'fill-current' : ''}`} strokeWidth={bookmarked ? 0 : 1.75} />
          </button>
        </div>

        {/* Share Link */}
        <button
          onClick={handleShare}
          className="flex items-center gap-1.5 text-zinc-400 hover:text-white transition-colors cursor-pointer"
        >
          <Share2 className="w-4 h-4" />
          <span className="text-[11px] font-bold">{copied ? 'Copied!' : 'Share'}</span>
        </button>
      </div>
    </article>
  );
}

/* Keep BrandIcon export for any legacy usage */
export { BrandAvatar as BrandIcon };
