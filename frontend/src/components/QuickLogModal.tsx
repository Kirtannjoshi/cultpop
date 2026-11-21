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
          className="relative w-full max-w-lg transform rounded-t-3xl sm:rounded-2xl bg-[#141210] border-t sm:border border-[#241F1A] p-5 sm:p-7 text-left shadow-2xl transition-all space-y-5 animate-slideUp sm:animate-fadeIn max-h-[90vh] overflow-y-auto"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Mobile Sheet Handle (Ten Ten / Snapchat / Instagram drawer style) */}
          <div className="w-10 h-1 bg-white/20 rounded-full mx-auto -mt-1 mb-2 sm:hidden" />
          {/* Header / Media Snapshot */}
          <div className="flex items-start justify-between gap-4 border-b border-[#241F1A] pb-4">
            <div className="flex items-center gap-3.5">
              <div className="w-14 h-20 sm:w-16 sm:h-24 rounded-lg overflow-hidden bg-[#0B0A09] border border-[#241F1A] shrink-0 relative">
                {item.posterUrl ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img src={item.posterUrl} alt={item.title} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-[#FF4B2B]">
                    <TypeIcon size={24} />
                  </div>
                )}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#FF4B2B] bg-[#FF4B2B]/10 px-2 py-0.5 rounded border border-[#FF4B2B]/20">
                    {typeLabel}
                  </span>
                  {item.releaseYear && (
                    <span className="text-xs text-[#9E968B] font-mono">{item.releaseYear}</span>
                  )}
                </div>
                <h3 className="text-base sm:text-lg font-bold text-[#F4EFEA] font-display mt-1 line-clamp-2 leading-tight">
                  {item.title}
                </h3>
                {item.subtitle && (
                  <p className="text-xs text-[#9E968B] line-clamp-1 mt-0.5">{item.subtitle}</p>
                )}
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-[#9E968B] hover:text-[#F4EFEA] hover:bg-white/5 transition-colors cursor-pointer shrink-0"
              aria-label="Close"
            >
              <X size={18} />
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
              className={`py-2 px-2.5 rounded-xl text-xs font-semibold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all border cursor-pointer ${
                isLogged
                  ? 'bg-[#FF4B2B] text-[#0B0A09] border-[#FF4B2B] font-bold shadow-md shadow-[#FF4B2B]/20'
                  : 'bg-[#0B0A09] text-[#9E968B] border-[#241F1A] hover:text-[#F4EFEA] hover:border-white/20'
              }`}
            >
              <Check size={13} className={isLogged ? 'stroke-[3]' : ''} />
              {completedLabel}
            </button>

            <button
              type="button"
              onClick={() => {
                setInBacklog(!inBacklog);
                if (!inBacklog && isLogged) setIsLogged(false);
              }}
              className={`py-2 px-2.5 rounded-xl text-xs font-semibold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all border cursor-pointer ${
                inBacklog
                  ? 'bg-[#FF4B2B] text-[#0B0A09] border-[#FF4B2B] font-bold shadow-md shadow-[#FF4B2B]/20'
                  : 'bg-[#0B0A09] text-[#9E968B] border-[#241F1A] hover:text-[#F4EFEA] hover:border-white/20'
              }`}
            >
              <Plus size={13} className={inBacklog ? 'stroke-[3]' : ''} />
              {backlogLabel}
            </button>

            <button
              type="button"
              onClick={() => setIsLiked(!isLiked)}
              className={`py-2 px-2.5 rounded-xl text-xs font-semibold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all border cursor-pointer ${
                isLiked
                  ? 'bg-[#FF4B2B]/15 text-[#FF4B2B] border-[#FF4B2B]/40 font-bold'
                  : 'bg-[#0B0A09] text-[#9E968B] border-[#241F1A] hover:text-[#F4EFEA] hover:border-white/20'
              }`}
            >
              <Heart size={13} className={isLiked ? 'fill-[#FF4B2B] text-[#FF4B2B]' : ''} />
              Favorite
            </button>
          </div>

          {/* Rating Stars (1 to 5) */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs uppercase tracking-wider font-semibold text-[#9E968B]">Rating</span>
              {rating > 0 && (
                <span className="text-xs font-bold text-[#FF4B2B] font-mono">
                  {rating} / 5 Stars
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
                    className="p-1 transition-transform hover:scale-110 cursor-pointer text-[#241F1A] hover:text-[#FF4B2B]"
                  >
                    <Star
                      size={26}
                      className={active ? 'fill-[#FF4B2B] text-[#FF4B2B]' : 'text-[#241F1A]'}
                    />
                  </button>
                );
              })}
              {rating > 0 && (
                <button
                  type="button"
                  onClick={() => setRating(0)}
                  className="text-[10px] text-[#9E968B] hover:text-[#F4EFEA] ml-2 underline cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          {/* Journal Review / Thoughts */}
          <div className="space-y-1.5">
            <label className="text-xs uppercase tracking-wider font-semibold text-[#9E968B]">
              Log Notes & Review
            </label>
            <textarea
              rows={3}
              value={review}
              onChange={(e) => {
                setReview(e.target.value);
                if (!isLogged && e.target.value.trim()) setIsLogged(true);
              }}
              placeholder="Record your thoughts, review, or impressions..."
              className="w-full bg-[#0B0A09] border border-[#241F1A] focus:border-[#FF4B2B] rounded-xl p-3 text-xs text-[#F4EFEA] placeholder-[#9E968B] outline-none transition-colors resize-none"
            />
          </div>

          {/* Add to Shelf */}
          <div className="space-y-1.5 border-t border-[#241F1A] pt-3.5">
            <div className="flex items-center justify-between">
              <span className="text-xs uppercase tracking-wider font-semibold text-[#9E968B] flex items-center gap-1.5">
                <Bookmark size={12} /> Curated Shelf
              </span>
              <button
                type="button"
                onClick={() => setShowCreateCol(!showCreateCol)}
                className="text-[11px] font-semibold text-[#FF4B2B] hover:underline cursor-pointer"
              >
                + New Shelf
              </button>
            </div>

            {showCreateCol ? (
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Shelf name (e.g. Cyberpunk Noir)..."
                  value={newColName}
                  onChange={(e) => setNewColName(e.target.value)}
                  className="flex-1 bg-[#0B0A09] border border-[#241F1A] focus:border-[#FF4B2B] rounded-xl px-3 py-1.5 text-xs text-[#F4EFEA] outline-none"
                />
                <button
                  type="button"
                  onClick={handleCreateShelf}
                  className="px-3.5 py-1.5 bg-[#FF4B2B] text-[#0B0A09] font-bold text-xs rounded-xl cursor-pointer"
                >
                  Create
                </button>
              </div>
            ) : (
              <select
                value={selectedColId}
                onChange={(e) => setSelectedColId(e.target.value)}
                className="w-full bg-[#0B0A09] border border-[#241F1A] focus:border-[#FF4B2B] rounded-xl p-2.5 text-xs text-[#F4EFEA] outline-none cursor-pointer"
              >
                <option value="">(None - Don't add to shelf)</option>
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
              className="px-4 py-2 text-xs font-semibold text-[#9E968B] hover:text-[#F4EFEA] transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handleSave}
              className="px-5 py-2 bg-[#FF4B2B] hover:bg-[#ff6245] text-[#0B0A09] font-bold text-xs uppercase tracking-wider rounded-xl transition-colors shadow-md shadow-[#FF4B2B]/20 cursor-pointer disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save Entry'}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
