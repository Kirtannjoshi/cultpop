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
  const [bookmarked, setBookmarked] = useState(false);
  const [copied, setCopied] = useState(false);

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
    <article className="flex gap-3 px-4 py-4 border-b border-white/5 hover:bg-white/[0.02] transition-colors group">
      {/* Avatar column */}
      <div className="flex flex-col items-center gap-1 flex-shrink-0">
        <BrandAvatar source={post.source} />
        {/* Thread line below avatar */}
        <div className="w-px flex-1 min-h-[1.5rem] bg-white/8 rounded-full mt-1" />
      </div>

      {/* Content column */}
      <div className="flex-1 min-w-0 pb-1">
        {/* Top row: name · handle · time · external link */}
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <div className="flex items-center gap-1.5 text-xs min-w-0">
            <span className="font-bold text-white truncate">{label}</span>
            <span className="text-white/30">·</span>
            {post.author && (
              <>
                <span className="text-white/45 truncate max-w-[7rem]">@{post.author}</span>
                <span className="text-white/30">·</span>
              </>
            )}
            <span className="text-white/35 flex-shrink-0">{timeAgo(post.timestamp)}</span>
            {post.domain && (
              <>
                <span className="text-white/30">·</span>
                <span className="text-white/35 truncate max-w-[6rem]" title={post.domain}>{post.domain}</span>
              </>
            )}
            {entity && (
              <>
                <span className="text-white/30">·</span>
                <span className="bg-[#E8FF00]/10 text-[#E8FF00] text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded-sm flex-shrink-0">
                  {entity}
                </span>
              </>
            )}
          </div>
          <a
            href={post.url}
            target="_blank"
            rel="noopener noreferrer"
            className="opacity-0 group-hover:opacity-40 hover:!opacity-100 text-white transition-opacity flex-shrink-0"
          >
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>

        {/* Post body */}
        <a
          href={post.url}
          target="_blank"
          rel="noopener noreferrer"
          className="block text-[0.9rem] leading-[1.5] text-white/85 hover:text-white transition-colors mb-3 line-clamp-4"
        >
          {post.content}
        </a>

        {/* YouTube embed */}
        {post.source === 'youtube' && (
          <div className="relative aspect-video w-full rounded-xl overflow-hidden border border-white/8 mb-3 bg-black">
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

        {/* DeviantArt image embed */}
        {post.source === 'deviantart' && (
          <div
            className="relative aspect-video w-full rounded-xl overflow-hidden border border-white/8 mb-3 bg-black/40 cursor-pointer"
            onClick={() => window.open(post.url, '_blank')}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={post.url}
              alt={post.content}
              className="w-full h-full object-cover hover:scale-[1.02] transition-transform duration-500"
              loading="lazy"
            />
          </div>
        )}

        {/* Dynamic Image preview for standard posts / news / reddit */}
        {post.source !== 'youtube' && post.source !== 'deviantart' && post.image && (
          <div
            className="relative aspect-video w-full rounded-xl overflow-hidden border border-white/5 mb-3 bg-zinc-950/40 cursor-pointer"
            onClick={() => window.open(post.url, '_blank')}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={post.image}
              alt={post.content}
              className="w-full h-full object-cover hover:scale-[1.01] transition-transform duration-500"
              loading="lazy"
            />
          </div>
        )}

        {/* Tags / Subreddits (Reddit/Twitter informative style) */}
        {post.tags && post.tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-3">
            {post.tags.map((tag) => (
              <span
                key={tag}
                className="px-2 py-0.5 rounded-full bg-zinc-900 border border-white/5 text-[9px] font-bold text-zinc-400 hover:text-white transition-colors cursor-default"
              >
                {tag}
              </span>
            ))}
          </div>
        )}

        {/* Action row — Share + Bookmark only */}
        <div className="flex items-center gap-4 mt-1">
          {/* Share / copy link */}
          <button
            onClick={handleShare}
            className="flex items-center gap-1.5 text-white/35 hover:text-[#00BA7C] transition-colors group/btn"
          >
            <div className="p-1.5 rounded-full group-hover/btn:bg-[#00BA7C]/10 transition-colors">
              <Share2 className="w-4 h-4" strokeWidth={1.75} />
            </div>
            <span className="text-xs font-medium">{copied ? 'Copied!' : 'Share'}</span>
          </button>

          {/* Bookmark / Save */}
          <button
            onClick={() => setBookmarked((v) => !v)}
            className={`flex items-center gap-1.5 transition-colors group/btn ${
              bookmarked ? 'text-[#E8FF00]' : 'text-white/35 hover:text-[#E8FF00]'
            }`}
          >
            <div className="p-1.5 rounded-full group-hover/btn:bg-[#E8FF00]/10 transition-colors">
              <Bookmark className={`w-4 h-4 ${bookmarked ? 'fill-current' : ''}`} strokeWidth={bookmarked ? 0 : 1.75} />
            </div>
            <span className="text-xs font-medium">{bookmarked ? 'Saved' : 'Save'}</span>
          </button>

          {/* External link — rightmost */}
          <a
            href={post.url}
            target="_blank"
            rel="noopener noreferrer"
            className="ml-auto flex items-center gap-1.5 text-white/25 hover:text-white/60 transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>
    </article>
  );
}

/* Keep BrandIcon export for any legacy usage */
export { BrandAvatar as BrandIcon };
