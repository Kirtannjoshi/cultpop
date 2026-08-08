'use client';

import { useState } from 'react';

interface SourceModalProps {
  movieTitle: string;
  onConfirm: (url: string) => void;
  onClose: () => void;
}

export function SourceModal({ movieTitle, onConfirm, onClose }: SourceModalProps) {
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');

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

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="w-full max-w-lg mx-4 bg-[#1a1a1a] border border-white/10 p-6">
        {/* Header */}
        <div className="flex items-start justify-between mb-6">
          <div>
            <h2 className="text-white font-bold text-lg">Play from Source</h2>
            <p className="text-white/40 text-sm mt-1 line-clamp-1">{movieTitle}</p>
          </div>
          <button
            onClick={onClose}
            className="text-white/40 hover:text-white transition-colors p-1"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* URL Input */}
        <div className="space-y-3">
          <label className="text-white/60 text-xs uppercase tracking-wider">Source URL</label>
          <input
            type="url"
            autoFocus
            placeholder="https://example.com/movie.mp4"
            value={url}
            onChange={(e) => { setUrl(e.target.value); setError(''); }}
            onKeyDown={(e) => e.key === 'Enter' && handleConfirm()}
            className="w-full bg-black/40 border border-white/10 focus:border-[#E8FF00] text-white placeholder-white/20 px-4 py-3 text-sm outline-none transition-colors font-mono"
          />
          {error && <p className="text-red-400 text-xs">{error}</p>}
        </div>

        {/* Supported formats note */}
        <p className="text-white/25 text-xs mt-3 leading-relaxed">
          Supports direct video links (MP4, WebM, MKV), HLS streams (.m3u8), and embeddable URLs (YouTube, Vimeo). Source selection is entirely your responsibility.
        </p>

        {/* Actions */}
        <div className="flex gap-3 mt-6">
          <button
            onClick={onClose}
            className="flex-1 py-3 border border-white/20 text-white/60 text-sm hover:border-white/40 hover:text-white transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleConfirm}
            className="flex-1 py-3 bg-[#E8FF00] text-[#111111] font-bold text-sm hover:bg-[#E8FF00]/90 transition-colors"
          >
            ▶ Play
          </button>
        </div>
      </div>
    </div>
  );
}
