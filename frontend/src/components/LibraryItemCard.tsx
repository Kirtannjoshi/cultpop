'use client';

import Link from 'next/link';
import { BookOpen, Film, Gamepad2, Music, Star } from 'lucide-react';
import { MediaType } from '@/types/media';

export interface LibraryCardItem {
  id: string | number;
  type: MediaType;
  title: string;
  posterUrl?: string | null;
  releaseYear?: string | number | null;
  subtitle?: string | null;
  status: 'completed' | 'backlog';
  userRating?: number | null;
}

export interface LibraryEditTarget {
  id: string | number;
  title: string;
  type: MediaType;
  posterUrl?: string | null;
  subtitle?: string | null;
}

interface LibraryItemCardProps {
  item: LibraryCardItem;
  href: string;
  categoryColorClass: string;
  onEdit: (target: LibraryEditTarget) => void;
}

function getAspectClass(type: MediaType): string {
  if (type === 'music') return 'aspect-square';
  if (type === 'game') return 'aspect-[3/4]';
  return 'aspect-[2/3]';
}

function getThumbSizeClass(type: MediaType): string {
  if (type === 'music') return 'w-11 h-11';
  if (type === 'game') return 'w-10 aspect-[3/4]';
  return 'w-10 aspect-[2/3]';
}

function getTypeIcon(type: MediaType) {
  if (type === 'game') return Gamepad2;
  if (type === 'music') return Music;
  if (type === 'book') return BookOpen;
  return Film;
}

export function LibraryItemCard({
  item,
  href,
  categoryColorClass,
  onEdit,
}: LibraryItemCardProps) {
  const TypeIcon = getTypeIcon(item.type);
  const aspectClass = getAspectClass(item.type);

  return (
    <div className="group relative flex flex-col">
      <div
        className={`relative ${aspectClass} w-full rounded-lg overflow-hidden bg-[var(--surface)] border border-[var(--border-subtle)] group-hover:border-[var(--accent)]/60 transition-colors`}
      >
        <Link href={href} className="w-full h-full block">
          {item.posterUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={item.posterUrl}
              alt={item.title}
              className="w-full h-full object-cover"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
                const fallback = e.currentTarget.parentElement?.querySelector('.fallback-tile');
                if (fallback) (fallback as HTMLElement).style.display = 'flex';
              }}
            />
          ) : null}
          <div
            className={`fallback-tile w-full h-full flex flex-col items-center justify-between p-3 text-center bg-[var(--surface-elevated)] select-none ${
              item.posterUrl ? 'hidden' : 'flex'
            }`}
          >
            <div className="w-full flex justify-end">
              <TypeIcon size={16} strokeWidth={1.5} className="text-[var(--accent)] opacity-75" />
            </div>
            <div className="space-y-1 my-auto">
              <span className="text-[11px] font-semibold text-[var(--text-primary)] line-clamp-3 leading-snug tracking-tight">
                {item.title}
              </span>
              {item.releaseYear && (
                <span className="text-[10px] text-[var(--text-secondary)] font-mono block opacity-80">
                  {item.releaseYear}
                </span>
              )}
            </div>
            <div className="w-full text-center">
              <span className="text-[9px] font-mono uppercase tracking-wider text-[var(--text-muted)]">
                {item.subtitle || item.type}
              </span>
            </div>
          </div>
        </Link>

        <div className="absolute top-1.5 left-1.5 pointer-events-none">
          <span
            className={`text-[9px] font-semibold uppercase px-1.5 py-0.5 rounded border backdrop-blur-md ${categoryColorClass}`}
          >
            {item.type === 'movie' ? 'Film' : item.type}
          </span>
        </div>

        <button
          onClick={() =>
            onEdit({
              id: item.id,
              title: item.title,
              type: item.type,
              posterUrl: item.posterUrl,
              subtitle: item.subtitle,
            })
          }
          className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/70 hover:bg-[var(--accent)] text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
          title="Rate or edit"
        >
          <Star size={11} strokeWidth={1.5} fill="currentColor" />
        </button>
      </div>

      <div className="mt-1.5 px-0.5">
        <Link
          href={href}
          className="text-xs font-medium text-[var(--text-primary)] hover:text-[var(--accent)] transition-colors truncate block leading-tight"
          title={item.title}
        >
          {item.title}
        </Link>
        <div className="flex items-center justify-between text-[11px] text-[var(--text-secondary)] mt-0.5">
          <span className="truncate max-w-[96px]">
            {item.subtitle || (item.status === 'completed' ? 'Logged' : 'Queue')}
          </span>
          {item.userRating && (
            <span className="text-[var(--accent)] font-medium inline-flex items-center gap-0.5 shrink-0 tabular-nums">
              <Star size={10} strokeWidth={1.5} fill="currentColor" />
              {item.userRating}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

export function LibraryListRow({
  item,
  href,
  categoryColorClass,
  onEdit,
}: LibraryItemCardProps) {
  const thumbClass = getThumbSizeClass(item.type);

  return (
    <div className="flex items-center justify-between p-2.5 sm:p-3 hover:bg-[var(--surface-elevated)] transition-colors group">
      <div className="flex items-center gap-3 min-w-0">
        <Link
          href={href}
          className={`${thumbClass} rounded overflow-hidden bg-[var(--background)] border border-[var(--border-subtle)] shrink-0 block`}
        >
          {item.posterUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={item.posterUrl} alt="" className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-[9px] text-[var(--text-secondary)]">
              {item.type}
            </div>
          )}
        </Link>

        <div className="min-w-0">
          <Link
            href={href}
            className="text-xs sm:text-sm font-medium text-[var(--text-primary)] hover:text-[var(--accent)] transition-colors truncate block"
          >
            {item.title}
          </Link>
          <div className="flex items-center gap-2 mt-0.5">
            <span
              className={`text-[9px] font-semibold uppercase px-1.5 py-0.2 rounded border ${categoryColorClass}`}
            >
              {item.type === 'movie' ? 'Film' : item.type}
            </span>
            {item.subtitle && (
              <span className="text-[11px] text-[var(--text-secondary)] truncate max-w-[150px] sm:max-w-xs">
                {item.subtitle}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3 shrink-0">
        {item.userRating ? (
          <span className="text-xs font-medium text-[var(--accent)] inline-flex items-center gap-1 tabular-nums">
            <Star size={11} strokeWidth={1.5} fill="currentColor" />
            {item.userRating}
          </span>
        ) : (
          <span className="text-[11px] text-[var(--text-secondary)] capitalize">
            {item.status}
          </span>
        )}

        <button
          onClick={() =>
            onEdit({
              id: item.id,
              title: item.title,
              type: item.type,
              posterUrl: item.posterUrl,
              subtitle: item.subtitle,
            })
          }
          className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--accent)] hover:bg-[var(--surface-elevated)] transition-colors cursor-pointer"
          title="Rate or edit"
        >
          <Star size={14} strokeWidth={1.5} />
        </button>
      </div>
    </div>
  );
}
