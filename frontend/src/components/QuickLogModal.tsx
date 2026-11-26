'use client';

import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Star, Heart, Check, Plus, Bookmark, X, Film, Disc3, BookOpen, Gamepad2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { MediaType } from '@/types/media';
import { trackingService, TrackedItem, UnifiedCollection } from '@/lib/services/trackingService';

interface QuickLogModalProps {
  isOpen: boolean;
  onClose: () => void;
  item: {
    id: string | number;
    title: string;
    type: MediaType;
    posterUrl?: string | null;
    releaseYear?: string | number | null;
    subtitle?: string | null;
  } | null;
}

export function QuickLogModal({ isOpen, onClose, item }: QuickLogModalProps) {
  const [rating, setRating] = useState<number>(0);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [isLogged, setIsLogged] = useState<boolean>(false);
  const [inBacklog, setInBacklog] = useState<boolean>(false);
  const [isLiked, setIsLiked] = useState<boolean>(false);
  const [review, setReview] = useState<string>('');
  const [collections, setCollections] = useState<UnifiedCollection[]>([]);
  const [selectedColId, setSelectedColId] = useState<string>('');
  const [newColName, setNewColName] = useState<string>('');
  const [showCreateCol, setShowCreateCol] = useState<boolean>(false);
  const [saving, setSaving] = useState<boolean>(false);
  const [mounted, setMounted] = useState<boolean>(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Lock body scroll and listen for Escape key when modal is open
  useEffect(() => {
    if (isOpen) {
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
    }
  }, [isOpen, onClose]);

  useEffect(() => {
    if (item && isOpen) {
      const status = trackingService.getItemStatus(item.id, item.type);
      setIsLogged(status.isLogged);
      setInBacklog(status.inBacklog);
      setIsLiked(status.isLiked);
      setRating(status.userRating || 0);

      const reviewKey = 'cultpop_reviews';
      const reviews = JSON.parse(localStorage.getItem(reviewKey) || '{}');
      const savedReview = reviews[`${item.type}_${item.id}`];
      setReview(savedReview ? savedReview.review : '');

      setCollections(trackingService.getCollections());
      setSelectedColId('');
      setShowCreateCol(false);
      setNewColName('');
    }
  }, [item, isOpen]);

  if (!isOpen || !item || !mounted) return null;

  const TypeIcon = {
    movie: Film,
    tv: Film,
    music: Disc3,
    book: BookOpen,
    game: Gamepad2,
  }[item.type] || Film;

  const typeLabel = {
    movie: 'Movie',
    tv: 'TV Series',
    music: 'Music Album',
    book: 'Book',
    game: 'Video Game',
  }[item.type] || 'Media';

  const completedLabel = {
    movie: 'Watched',
    tv: 'Watched',
    music: 'Listened',
    book: 'Read',
    game: 'Played',
  }[item.type] || 'Logged';

  const backlogLabel = {
    movie: 'Watchlist',
    tv: 'Watchlist',
    music: 'Want to Listen',
    book: 'To-Be-Read (TBR)',
    game: 'Game Backlog',
  }[item.type] || 'Backlog';

  const handleSave = async () => {
    setSaving(true);
    try {
      const trackedItem: TrackedItem = {
        id: item.id,
        title: item.title,
        type: item.type,
        posterUrl: item.posterUrl,
        releaseYear: item.releaseYear,
        subtitle: item.subtitle,
      };

      if (isLogged) {
        await trackingService.logMedia(trackedItem, rating || undefined, review.trim() || undefined);
      } else {
        await trackingService.unlogMedia(item.id, item.type);
      }

      const currentStatus = trackingService.getItemStatus(item.id, item.type);
      if (currentStatus.inBacklog !== inBacklog) {
        await trackingService.toggleBacklog(trackedItem);
      }

      if (currentStatus.isLiked !== isLiked) {
        await trackingService.toggleLike(trackedItem);
      }

      if (selectedColId) {
        trackingService.addItemToCollection(selectedColId, trackedItem);
      }

      toast.success(`Saved "${item.title}"`);
      window.dispatchEvent(new Event('cultpop_tracking_update'));
      onClose();
    } catch {
      toast.error('Failed to save log');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateShelf = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newColName.trim()) return;
    const newCol = trackingService.createCollection(newColName.trim());
    setCollections(trackingService.getCollections());
    setSelectedColId(newCol._id);
    setNewColName('');
    setShowCreateCol(false);
    toast.success(`Created shelf "${newCol.name}"`);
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

      {/* Centering and scroll wrapper: bottom sheet drawer on mobile (<sm), centered modal on desktop (sm+) */}
      <div className="flex min-h-full items-end sm:items-center justify-center p-0 sm:p-4 text-center">
        <div
          className="relative w-full max-w-lg transform rounded-t-[20px] sm:rounded-[16px] bg-[var(--surface)] border-t sm:border border-[var(--border)] p-5 sm:p-7 text-left shadow-xl space-y-5 animate-slideUp sm:animate-fadeIn max-h-[90vh] overflow-y-auto"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Mobile Sheet Handle */}
          <div className="w-10 h-1 bg-[var(--border)] rounded-full mx-auto -mt-1 mb-2 sm:hidden" />
          {/* Header / Media Snapshot */}
          <div className="flex items-start justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
            <div className="flex items-center gap-3.5">
              <div className="w-14 h-20 sm:w-16 sm:h-24 rounded-[8px] overflow-hidden bg-[var(--surface-deepest)] border border-[var(--border-subtle)] shrink-0 relative">
                {item.posterUrl ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img src={item.posterUrl} alt={item.title} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-[var(--accent)]">
                    <TypeIcon size={20} strokeWidth={1.5} />
                  </div>
                )}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-[var(--accent)] bg-[var(--accent-soft)] px-2 py-0.5 rounded-[4px]">
                    {typeLabel}
                  </span>
                  {item.releaseYear && (
                    <span className="text-xs text-[var(--text-muted)] font-mono tabular-nums">{item.releaseYear}</span>
                  )}
                </div>
                <h3 className="text-base sm:text-lg font-medium text-[var(--text-primary)] font-display mt-1 line-clamp-2 leading-tight">
                  {item.title}
                </h3>
                {item.subtitle && (
                  <p className="text-xs text-[var(--text-secondary)] line-clamp-1 mt-0.5">{item.subtitle}</p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-[8px] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-elevated)] transition-colors duration-150 cursor-pointer shrink-0"
              aria-label="Close"
            >
              <X size={18} strokeWidth={1.5} />
            </button>
          </div>

          {/* Quick Status Buttons */}
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => {
                setIsLogged(!isLogged);
                if (!isLogged && inBacklog) setInBacklog(false);
              }}
              className={`h-9 px-2.5 rounded-[8px] text-xs font-medium flex items-center justify-center gap-1.5 transition-colors duration-150 border cursor-pointer ${
                isLogged
                  ? 'bg-[var(--accent)] text-[var(--accent-foreground)] border-[var(--accent)]'
                  : 'bg-[var(--background)] text-[var(--text-secondary)] border-[var(--border)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Check size={14} strokeWidth={1.5} />
              {completedLabel}
            </button>

            <button
              type="button"
              onClick={() => {
                setInBacklog(!inBacklog);
                if (!inBacklog && isLogged) setIsLogged(false);
              }}
              className={`h-9 px-2.5 rounded-[8px] text-xs font-medium flex items-center justify-center gap-1.5 transition-colors duration-150 border cursor-pointer ${
                inBacklog
                  ? 'bg-[var(--accent)] text-[var(--accent-foreground)] border-[var(--accent)]'
                  : 'bg-[var(--background)] text-[var(--text-secondary)] border-[var(--border)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Plus size={14} strokeWidth={1.5} />
              {backlogLabel}
            </button>

            <button
              type="button"
              onClick={() => setIsLiked(!isLiked)}
              className={`h-9 px-2.5 rounded-[8px] text-xs font-medium flex items-center justify-center gap-1.5 transition-colors duration-150 border cursor-pointer ${
                isLiked
                  ? 'bg-[var(--accent-soft)] text-[var(--accent)] border-[var(--accent)]/40'
                  : 'bg-[var(--background)] text-[var(--text-secondary)] border-[var(--border)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Heart size={14} strokeWidth={1.5} className={isLiked ? 'fill-[var(--accent)] text-[var(--accent)]' : ''} />
              Favorite
            </button>
          </div>

          {/* Rating Stars (1 to 5) */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[var(--text-secondary)]">Rating</span>
              {rating > 0 && (
                <span className="text-xs font-medium text-[var(--rating)] font-mono tabular-nums">
                  {rating} / 5 stars
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 py-0.5">
              {[1, 2, 3, 4, 5].map((star) => {
                const active = hoverRating ? hoverRating >= star : rating >= star;
                return (
                  <button
                    key={star}
                    type="button"
                    onMouseEnter={() => setHoverRating(star)}
                    onMouseLeave={() => setHoverRating(0)}
                    onClick={() => {
                      setRating(rating === star ? 0 : star);
                      if (!isLogged) setIsLogged(true);
                    }}
                    className="p-1 transition-colors duration-150 cursor-pointer text-[var(--border)] hover:text-[var(--rating)]"
                  >
                    <Star
                      size={24}
                      strokeWidth={1.5}
                      className={active ? 'fill-[var(--rating)] text-[var(--rating)]' : 'text-[var(--text-muted)]/40'}
                    />
                  </button>
                );
              })}
              {rating > 0 && (
                <button
                  type="button"
                  onClick={() => setRating(0)}
                  className="text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] ml-2 underline cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          {/* Journal Review / Thoughts */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[var(--text-secondary)] block">
              Log notes & review
            </label>
            <textarea
              rows={3}
              value={review}
              onChange={(e) => {
                setReview(e.target.value);
                if (!isLogged && e.target.value.trim()) setIsLogged(true);
              }}
              placeholder="Record your thoughts, review, or impressions..."
              className="w-full bg-[var(--background)] border border-[var(--border)] focus:border-[var(--accent)] rounded-[8px] p-3 text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none transition-colors duration-150 resize-none"
            />
          </div>

          {/* Add to Shelf */}
          <div className="space-y-2 border-t border-[var(--border-subtle)] pt-3.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[var(--text-secondary)] flex items-center gap-1.5">
                <Bookmark size={14} strokeWidth={1.5} /> Curated shelf
              </span>
              <button
                type="button"
                onClick={() => setShowCreateCol(!showCreateCol)}
                className="text-xs font-medium text-[var(--accent)] hover:underline cursor-pointer"
              >
                + New shelf
              </button>
            </div>

            {showCreateCol ? (
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Shelf name..."
                  value={newColName}
                  onChange={(e) => setNewColName(e.target.value)}
                  className="flex-1 h-9 bg-[var(--background)] border border-[var(--border)] focus:border-[var(--accent)] rounded-[8px] px-3 text-xs text-[var(--text-primary)] outline-none"
                />
                <button
                  type="button"
                  onClick={handleCreateShelf}
                  className="h-9 px-3.5 bg-[var(--accent)] text-[var(--accent-foreground)] font-medium text-xs rounded-[8px] cursor-pointer"
                >
                  Create
                </button>
              </div>
            ) : (
              <select
                value={selectedColId}
                onChange={(e) => setSelectedColId(e.target.value)}
                className="w-full h-9 bg-[var(--background)] border border-[var(--border)] focus:border-[var(--accent)] rounded-[8px] px-3 text-xs text-[var(--text-primary)] outline-none cursor-pointer"
              >
                <option value="">None</option>
                {collections.map((col) => (
                  <option key={col._id} value={col._id}>
                    {col.name} ({col.items?.length || 0} items)
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-4 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors duration-150 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handleSave}
              className="h-9 px-5 bg-[var(--accent)] hover:bg-[var(--primary-hover)] text-[var(--accent-foreground)] font-medium text-xs rounded-[8px] transition-colors duration-150 cursor-pointer disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save entry'}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
