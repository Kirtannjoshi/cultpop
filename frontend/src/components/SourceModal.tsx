'use client';

import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, Play } from 'lucide-react';

interface SourceModalProps {
  movieTitle: string;
  onConfirm: (url: string) => void;
  onClose: () => void;
}

export function SourceModal({ movieTitle, onConfirm, onClose }: SourceModalProps) {
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  if (!mounted) return null;

  const handleConfirm = () => {
    const trimmed = url.trim();
    if (!trimmed) {
      setError('Please paste a valid source URL.');
      return;
    }
    try {
      new URL(trimmed); // basic URL validation
    } catch {
      setError('That doesn\'t look like a valid URL.');
      return;
    }
    onConfirm(trimmed);
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[100] overflow-y-auto"
      role="dialog"
      aria-modal="true"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/85 backdrop-blur-md transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Centering frame */}
      <div className="flex min-h-full items-center justify-center p-3 sm:p-4 text-center">
        <div
          className="relative w-full max-w-lg transform rounded-2xl bg-[#141210] border border-[#241F1A] p-6 text-left shadow-2xl transition-all my-6 sm:my-8 space-y-5 animate-fadeIn"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-start justify-between border-b border-[#241F1A] pb-4">
            <div>
              <h2 className="text-[#F4EFEA] font-bold text-base sm:text-lg">Play from Source</h2>
              <p className="text-[#9E968B] text-xs mt-1 line-clamp-1">{movieTitle}</p>
            </div>
            <button
              onClick={onClose}
              className="p-1 rounded-lg text-[#9E968B] hover:text-[#F4EFEA] hover:bg-white/5 transition-colors cursor-pointer"
              aria-label="Close"
            >
              <X size={18} />
            </button>
          </div>

          {/* URL Input */}
          <div className="space-y-2">
            <label className="text-[#9E968B] text-xs uppercase tracking-wider font-semibold">Source URL</label>
            <input
              type="url"
              placeholder="https://example.com/movie.mp4"
              value={url}
              onChange={(e) => { setUrl(e.target.value); setError(''); }}
              onKeyDown={(e) => e.key === 'Enter' && handleConfirm()}
              className="w-full bg-[#0B0A09] border border-[#241F1A] focus:border-[#FF4B2B] text-[#F4EFEA] placeholder-[#9E968B]/40 px-3.5 py-2.5 rounded-xl text-xs outline-none transition-colors font-mono"
            />
            {error && <p className="text-red-400 text-xs">{error}</p>}
          </div>

          {/* Supported formats note */}
          <p className="text-[#9E968B]/70 text-[11px] leading-relaxed">
            Supports direct video links (MP4, WebM, MKV), HLS streams (.m3u8), and embeddable URLs (YouTube, Vimeo). Source selection is entirely your responsibility.
          </p>

          {/* Actions */}
          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-[#9E968B] hover:text-[#F4EFEA] transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              className="px-5 py-2 bg-[#FF4B2B] hover:bg-[#ff6245] text-[#0B0A09] font-bold text-xs uppercase tracking-wider rounded-xl transition-colors shadow-md shadow-[#FF4B2B]/20 flex items-center gap-1.5 cursor-pointer"
            >
              <Play size={12} fill="currentColor" /> Play Source
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
