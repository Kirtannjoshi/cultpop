'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { BookOpen, Check, Heart, Plus, Bookmark, ExternalLink, Globe } from 'lucide-react';
import toast from 'react-hot-toast';

interface Book {
  id: string;
  title: string;
  authors: string[];
  publisher: string;
  publishedDate: string;
  description: string;
  pageCount: number | null;
  categories: string[];
  coverUrl: string | null;
  previewLink: string | null;
  infoLink: string | null;
  buyLink: string | null;
  language: string;
  averageRating: number | null;
  ratingsCount: number | null;
}

interface Collection {
  _id: string;
  name: string;
}

export function BookDetailView({ book }: { book: Book }) {
  const router = useRouter();
  const [isRead, setIsRead] = useState(false);
  const [isLiked, setIsLiked] = useState(false);
  const [isTBR, setIsTBR] = useState(false);
  
  const [collections, setCollections] = useState<Collection[]>([]);
  const [showColPopover, setShowColPopover] = useState(false);
  const [newCollectionName, setNewCollectionName] = useState('');

  useEffect(() => {
    // Sync state with localstorage
    const read = JSON.parse(localStorage.getItem('watched_books') || '[]');
    setIsRead(read.includes(book.id));

    const liked = JSON.parse(localStorage.getItem('liked_books') || '[]');
    setIsLiked(liked.includes(book.id));

    const tbr = JSON.parse(localStorage.getItem('watchlist_books') || '[]');
    setIsTBR(tbr.includes(book.id));

    // Load custom collections
    const storedCols = JSON.parse(localStorage.getItem('collections') || '[]');
    setCollections(storedCols);
  }, [book.id]);

  const handleReadToggle = () => {
    const list = JSON.parse(localStorage.getItem('watched_books') || '[]');
    let updated;
    if (isRead) {
      updated = list.filter((id: string) => id !== book.id);
      toast.success('Removed book from read list');
    } else {
      updated = [...list, book.id];
      toast.success('Marked book as read');
    }
    localStorage.setItem('watched_books', JSON.stringify(updated));
    setIsRead(!isRead);
    window.dispatchEvent(new Event('storage'));
  };

  const handleLikeToggle = () => {
    const list = JSON.parse(localStorage.getItem('liked_books') || '[]');
    let updated;
    if (isLiked) {
      updated = list.filter((id: string) => id !== book.id);
      toast.success('Removed book from liked list');
    } else {
      updated = [...list, book.id];
      toast.success('Added book to liked list');
    }
    localStorage.setItem('liked_books', JSON.stringify(updated));
    setIsLiked(!isLiked);
    window.dispatchEvent(new Event('storage'));
  };

  const handleTBRToggle = () => {
    const list = JSON.parse(localStorage.getItem('watchlist_books') || '[]');
    let updated;
    if (isTBR) {
      updated = list.filter((id: string) => id !== book.id);
      toast.success('Removed book from To-Be-Read list');
    } else {
      updated = [...list, book.id];
      toast.success('Added book to To-Be-Read list');
    }
    localStorage.setItem('watchlist_books', JSON.stringify(updated));
    setIsTBR(!isTBR);
    window.dispatchEvent(new Event('storage'));
  };

  const handleAddToCollection = (colId: string) => {
    const storedCols = JSON.parse(localStorage.getItem('collections') || '[]');
    const updated = storedCols.map((col: any) => {
      if (col._id === colId) {
        const items = col.items || [];
        if (items.some((item: any) => item.id === book.id)) {
          toast.error('Book already in this collection');
          return col;
        }
        toast.success(`Added to ${col.name}`);
        return {
          ...col,
          items: [...items, { id: book.id, title: book.title, type: 'book', coverUrl: book.coverUrl }]
        };
      }
      return col;
    });
    localStorage.setItem('collections', JSON.stringify(updated));
    setCollections(updated);
    window.dispatchEvent(new Event('storage'));
  };

  const handleCreateInlineCollection = () => {
    if (!newCollectionName.trim()) return;
    const name = newCollectionName.trim();
    const storedCols = JSON.parse(localStorage.getItem('collections') || '[]');
    const newCol = {
      _id: Math.random().toString(36).substring(2, 11),
      name,
      items: [{ id: book.id, title: book.title, type: 'book', coverUrl: book.coverUrl }]
    };
    const updated = [...storedCols, newCol];
    localStorage.setItem('collections', JSON.stringify(updated));
    setCollections(updated);
    setNewCollectionName('');
    toast.success(`Created & added to collection: ${name}`);
    window.dispatchEvent(new Event('storage'));
  };

  // Clean html tags from descriptions
  const cleanDescription = book.description.replace(/<[^>]*>/g, '');

  return (
    <div className="min-h-screen bg-zinc-950 text-white relative">
      {/* Blurred Backdrop Cover */}
      <div className="absolute top-0 left-0 w-full h-[60vh] md:h-[70vh] pointer-events-none overflow-hidden z-0 opacity-15">
        {book.coverUrl && (
          <Image
            src={book.coverUrl}
            alt="backdrop cover"
            fill
            className="object-cover blur-[80px] scale-125"
            priority
          />
        )}
      </div>

      <div className="max-w-6xl mx-auto px-6 lg:px-12 pt-24 relative z-10 pb-20">
        {/* Back button */}
        <button
          onClick={() => router.back()}
          className="fixed top-[4.25rem] left-3 z-50 flex items-center gap-1.5 px-3 py-2 rounded-full bg-black/70 backdrop-blur-md border border-white/10 text-white/80 text-xs font-semibold hover:bg-black/90 active:scale-95 transition-all shadow-lg cursor-pointer"
          aria-label="Go back"
          style={{ WebkitTapHighlightColor: 'transparent' }}
        >
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
          Back
        </button>

        {/* Header Block: side-by-side poster and title details */}
        <div className="flex flex-row gap-6 md:gap-10 items-start">
          {/* Cover Art */}
          <div className="flex-shrink-0">
            <div className="w-28 sm:w-36 md:w-56">
              <div className="border border-white/10 shadow-2xl shadow-black/80 overflow-hidden bg-white/5 aspect-[2/3] relative rounded-md hover:border-white/20 transition-colors">
                {book.coverUrl ? (
                  <Image
                    src={book.coverUrl}
                    alt={book.title}
                    fill
                    sizes="(max-width: 640px) 112px, (max-width: 768px) 144px, 224px"
                    className="object-cover hover:scale-[1.02] transition-transform duration-500"
                    priority
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center">
                    <BookOpen className="w-12 h-12 text-zinc-700 mb-2" />
                    <span className="text-xs font-bold text-zinc-500 uppercase line-clamp-3">{book.title}</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Title Metadata Block */}
          <div className="flex flex-col justify-end gap-3 min-w-0">
            <h1 className="text-2xl sm:text-4xl md:text-5xl font-black text-white leading-tight">
              {book.title}
            </h1>

            <div className="flex flex-wrap items-center gap-2 text-sm text-white/70">
              <span className="font-semibold text-zinc-400">By</span>
              {book.authors.map((author, index) => (
                <Link
                  key={author}
                  href={`/author/${encodeURIComponent(author)}`}
                  className="font-bold text-[#E8FF00] hover:underline"
                >
                  {author}{index < book.authors.length - 1 ? ',' : ''}
                </Link>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs text-white/50 mt-1">
              {book.publishedDate && (
                <span>{book.publishedDate.split('-')[0]}</span>
              )}
              {book.publisher && (
                <span className="truncate max-w-[200px]" title={book.publisher}>
                  {book.publisher}
                </span>
              )}
              {book.pageCount && (
                <span>{book.pageCount} pages</span>
              )}
              {book.averageRating && (
                <span className="flex items-center gap-1 text-[#E8FF00] font-semibold">
                  ⭐ {book.averageRating}
                </span>
              )}
            </div>

            {book.categories && book.categories.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-2">
                {book.categories.map((cat) => (
                  <span
                    key={cat}
                    className="px-2.5 py-1 bg-white/5 border border-white/5 text-[9px] font-bold text-white/70 uppercase tracking-wider rounded"
                  >
                    {cat}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Details Block: Wraps full-width below the header on mobile */}
        <div className="flex flex-col gap-6 mt-8 pl-0 sm:pl-[164px] md:pl-[248px]">
          {/* Description */}
          <div className="space-y-2">
            <h3 className="text-[10px] font-black uppercase tracking-widest text-zinc-500">Synopsis</h3>
            <p className="text-zinc-300 text-sm md:text-base leading-relaxed max-w-2xl">
              {cleanDescription}
            </p>
          </div>

          {/* Action Row checklist buttons */}
          <div className="flex flex-wrap items-center gap-2.5 mt-2">
            {/* 1. Read check mark */}
            <button
              onClick={handleReadToggle}
              className="flex items-center gap-2 px-3.5 py-2 bg-zinc-900 hover:bg-zinc-800 border border-white/5 hover:border-white/10 rounded-lg text-xs font-semibold transition-all cursor-pointer"
            >
              <Check className={`w-4 h-4 ${isRead ? 'text-[#E8FF00]' : 'text-zinc-500'}`} strokeWidth={3} />
              {isRead ? 'Read' : 'Mark as Read'}
            </button>

            {/* 2. Like heart button */}
            <button
              onClick={handleLikeToggle}
              className="flex items-center gap-2 px-3.5 py-2 bg-zinc-900 hover:bg-zinc-800 border border-white/5 hover:border-white/10 rounded-lg text-xs font-semibold transition-all cursor-pointer"
            >
              <Heart className={`w-4 h-4 ${isLiked ? 'fill-pink-500 text-pink-500' : 'text-zinc-500'}`} />
              {isLiked ? 'Liked' : 'Like'}
            </button>

            {/* 3. Watchlist (To Be Read) */}
            <button
              onClick={handleTBRToggle}
              className="flex items-center gap-2 px-3.5 py-2 bg-zinc-900 hover:bg-zinc-800 border border-white/5 hover:border-white/10 rounded-lg text-xs font-semibold transition-all cursor-pointer"
            >
              <Plus className={`w-4 h-4 ${isTBR ? 'text-emerald-400' : 'text-zinc-500'}`} />
              {isTBR ? 'TBR List' : 'Add to TBR'}
            </button>

            {/* 4. Collections Popover */}
            <div className="relative">
              <button
                onClick={() => setShowColPopover(!showColPopover)}
                className="flex items-center justify-center p-2.5 bg-zinc-900 hover:bg-zinc-800 border border-white/5 hover:border-white/10 rounded-lg text-zinc-400 hover:text-white transition-colors cursor-pointer"
                title="Add to Collection"
              >
                <Bookmark className="w-4 h-4" />
              </button>

              {showColPopover && (
                <div className="absolute left-0 bottom-full mb-2 w-56 bg-zinc-950 border border-zinc-800 rounded-lg p-3 shadow-xl z-20">
                  <span className="text-[10px] font-black uppercase tracking-widest text-zinc-500 block mb-2">Select Collection</span>
                  <div className="max-h-32 overflow-y-auto space-y-1 scrollbar-hide">
                    {collections.length > 0 ? (
                      collections.map((col) => (
                        <button
                          key={col._id}
                          onClick={() => {
                            handleAddToCollection(col._id);
                            setShowColPopover(false);
                          }}
                          className="w-full text-left px-2 py-1.5 text-xs text-zinc-300 hover:text-white hover:bg-white/5 rounded transition-colors cursor-pointer"
                        >
                          {col.name}
                        </button>
                      ))
                    ) : (
                      <span className="text-[10px] text-zinc-600 block px-2">No collections found.</span>
                    )}
                  </div>
                  
                  <div className="flex items-center gap-2 mt-2 pt-2 border-t border-zinc-800">
                    <input 
                      type="text" 
                      placeholder="New collection..." 
                      value={newCollectionName} 
                      onChange={(e) => setNewCollectionName(e.target.value)}
                      className="w-full bg-zinc-900 border border-zinc-800 rounded-md px-2 py-1 text-xs text-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
                    />
                    <button 
                      onClick={() => {
                        handleCreateInlineCollection();
                        setShowColPopover(false);
                      }}
                      disabled={!newCollectionName.trim()}
                      className="p-1.5 bg-zinc-800 hover:bg-zinc-700 rounded-md text-white disabled:opacity-50 cursor-pointer"
                    >
                      <Plus size={14} />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Where to buy / read links */}
          <div className="mt-4 border-t border-white/5 pt-6 max-w-2xl">
            <h3 className="text-[10px] font-black uppercase tracking-widest text-zinc-500 mb-3">Google Books Platform</h3>
            <div className="flex flex-wrap items-center gap-3">
              {book.previewLink && (
                <a
                  href={book.previewLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 px-3 py-2 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 rounded-lg text-xs font-semibold text-zinc-300 hover:text-white transition-colors cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Preview Book</span>
                </a>
              )}
              {book.buyLink && (
                <a
                  href={book.buyLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 px-3 py-2 bg-[#E8FF00] hover:bg-[#E8FF00]/90 border border-transparent rounded-lg text-xs font-bold text-black transition-colors cursor-pointer"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Buy Play Book</span>
                </a>
              )}
              {book.infoLink && (
                <a
                  href={book.infoLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 px-3 py-2 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 rounded-lg text-xs font-semibold text-zinc-300 hover:text-white transition-colors cursor-pointer"
                >
                  <Globe className="w-3.5 h-3.5" />
                  <span>Google Books Store</span>
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
