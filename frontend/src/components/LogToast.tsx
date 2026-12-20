'use client';

import toast from 'react-hot-toast';
import { Film, Tv, Music2, BookOpen, Gamepad2, Undo2 } from 'lucide-react';

export interface LogToastOptions {
  title: string;
  mediaType?: 'movie' | 'tv' | 'music' | 'book' | 'game';
  posterUrl?: string | null;
  onUndo?: () => void;
}

const ICONS = {
  movie: Film,
  tv: Tv,
  music: Music2,
  book: BookOpen,
  game: Gamepad2,
};

/**
 * Polished accessible log confirmation toast with media-type icon,
 * poster thumbnail, optional Undo action, and auto-dismiss.
 */
export function showLogToast({ title, mediaType = 'movie', posterUrl, onUndo }: LogToastOptions) {
  const Icon = ICONS[mediaType] || Film;

  return toast.custom(
    (t) => (
      <div
        role="status"
        aria-live="polite"
        className={`flex items-center gap-3 max-w-sm w-full px-3.5 py-2.5 rounded-[12px] bg-[var(--surface-elevated)] border border-[var(--border)] shadow-xl text-[var(--text-primary)] transition-all duration-200 motion-reduce:transition-none ${
          t.visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2'
        }`}
      >
        <div className="w-9 h-12 rounded-[6px] overflow-hidden bg-[var(--surface)] border border-[var(--border-subtle)] flex items-center justify-center shrink-0">
          {posterUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={posterUrl} alt="" className="w-full h-full object-cover" />
          ) : (
            <Icon size={15} strokeWidth={1.5} className="text-[var(--accent)]" />
          )}
        </div>

        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-medium text-[var(--accent)] flex items-center gap-1">
            <Icon size={11} strokeWidth={1.75} />
            <span>Logged</span>
          </p>
          <p className="text-xs font-medium text-[var(--text-primary)] truncate">{title}</p>
        </div>

        {onUndo && (
          <button
            type="button"
            onClick={() => {
              onUndo();
              toast.dismiss(t.id);
            }}
            className="shrink-0 inline-flex items-center gap-1 h-7 px-2.5 rounded-[6px] bg-[var(--background)] border border-[var(--border)] hover:border-[var(--accent)] text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer transition-colors"
          >
            <Undo2 size={11} strokeWidth={1.5} />
            <span>Undo</span>
          </button>
        )}
      </div>
    ),
    { duration: 4000 }
  );
}

