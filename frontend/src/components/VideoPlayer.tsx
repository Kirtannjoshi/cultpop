'use client';

import { useState, useRef, useEffect } from 'react';

interface VideoPlayerProps {
  src: string;
  title: string;
  onClose: () => void;
  onChangeSource?: () => void;
}

function detectSourceType(url: string): 'video' | 'iframe' {
  try {
    const u = new URL(url);
    const host = u.hostname;
    // Embed-style sources
    if (
      host.includes('youtube.com') ||
      host.includes('youtu.be') ||
      host.includes('vimeo.com') ||
      host.includes('dailymotion.com') ||
      host.includes('streamtape.com') ||
      host.includes('doodstream.com') ||
      host.includes('mixdrop.co')
    ) {
      return 'iframe';
    }
    // Direct video file
    const path = u.pathname.toLowerCase();
    if (
      path.endsWith('.mp4') ||
      path.endsWith('.webm') ||
      path.endsWith('.mkv') ||
      path.endsWith('.m3u8') ||
      path.endsWith('.ogg') ||
      path.endsWith('.avi')
    ) {
      return 'video';
    }
  } catch { /* fall through */ }
  // Default: try as iframe
  return 'iframe';
}

function toEmbedUrl(url: string): string {
  try {
    const u = new URL(url);
    // YouTube
    if (u.hostname.includes('youtube.com') && u.searchParams.get('v')) {
      return `https://www.youtube.com/embed/${u.searchParams.get('v')}?autoplay=1`;
    }
    if (u.hostname.includes('youtu.be')) {
      return `https://www.youtube.com/embed${u.pathname}?autoplay=1`;
    }
    // Vimeo
    if (u.hostname.includes('vimeo.com')) {
      const id = u.pathname.replace('/', '');
      return `https://player.vimeo.com/video/${id}?autoplay=1`;
    }
  } catch { /* fall through */ }
  return url; // Return as-is for direct embed URLs
}

export function VideoPlayer({ src, title, onClose, onChangeSource }: VideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const sourceType = detectSourceType(src);
  const embedSrc = sourceType === 'iframe' ? toEmbedUrl(src) : src;

  useEffect(() => {
    setLoading(true);
    setError(false);
  }, [src]);

  return (
    <div className="w-full bg-black border border-white/10">
      {/* Player Topbar */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-white/5 bg-[#0a0a0a]">
        <div className="flex items-center gap-3">
          <div className="flex gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500/60" />
            <span className="w-2.5 h-2.5 rounded-full bg-yellow-500/60" />
            <span className="w-2.5 h-2.5 rounded-full bg-green-500/60" />
          </div>
          <span className="text-white/40 text-xs font-mono truncate max-w-[200px] sm:max-w-xs">{src}</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={onChangeSource}
            className="text-xs text-white/40 hover:text-[#FF4B2B] transition-colors px-2 py-1 border border-white/10 hover:border-[#FF4B2B]/40"
          >
            Change Source
          </button>
          <button
            onClick={onClose}
            className="text-white/40 hover:text-white transition-colors p-1"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>

      {/* Player Area */}
      <div className="relative w-full aspect-video bg-black">
        {loading && !error && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 z-10">
            <div className="w-8 h-8 border-2 border-[#FF4B2B]/30 border-t-[#FF4B2B] rounded-full animate-spin" />
            <span className="text-white/30 text-xs">Loading stream…</span>
          </div>
        )}

        {error && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 z-10">
            <svg className="w-10 h-10 text-white/20" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24">
              <path d="M12 9v4m0 4h.01M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
            </svg>
            <div className="text-center">
              <p className="text-white/50 text-sm">Couldn&apos;t load this source</p>
              <p className="text-white/25 text-xs mt-1">The URL may be restricted or invalid.</p>
            </div>
            <button
              onClick={onChangeSource}
              className="px-4 py-2 border border-[#FF4B2B]/40 text-[#FF4B2B] text-sm hover:bg-[#FF4B2B]/10 transition-colors"
            >
              Try Different Source
            </button>
          </div>
        )}

        {sourceType === 'video' ? (
          <video
            ref={videoRef}
            key={src}
            src={src}
            controls
            autoPlay
            className={`w-full h-full ${loading || error ? 'opacity-0' : 'opacity-100'} transition-opacity`}
            onCanPlay={() => setLoading(false)}
            onError={() => { setLoading(false); setError(true); }}
            title={title}
          />
        ) : (
          <iframe
            key={src}
            src={embedSrc}
            title={title}
            allow="autoplay; fullscreen; picture-in-picture"
            allowFullScreen
            className={`w-full h-full border-0 ${loading ? 'opacity-0' : 'opacity-100'} transition-opacity duration-500`}
            onLoad={() => setLoading(false)}
          />
        )}
      </div>

      {/* Source Tag */}
      <div className="px-4 py-2 bg-[#0a0a0a] border-t border-white/5 flex items-center gap-2">
        <span className="text-[10px] text-white/20 uppercase tracking-widest">
          {sourceType === 'video' ? '▶ Direct Stream' : '⊞ Embedded Frame'}
        </span>
        <span className="text-[10px] text-white/10 ml-auto">CultPop Player</span>
      </div>
    </div>
  );
}
