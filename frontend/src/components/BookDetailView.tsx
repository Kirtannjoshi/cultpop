'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  BookOpen,
  Check,
  Heart,
  Plus,
  Bookmark,
  ExternalLink,
  Globe,
  Headphones,
  Play,
  ShoppingBag,
  Library,
  Star,
  Share2,
  Calendar,
  Layers
} from 'lucide-react';
import toast from 'react-hot-toast';
import { VideoPlayer } from './VideoPlayer';
import { FranchiseEcosystem } from './FranchiseEcosystem';
import { cleanBookDescription, enhanceBookCover } from '@/lib/booksUtil';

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
  isComic?: boolean;
  comicVine?: {
    id: number;
    resourceType: string;
    issueNumber?: string;
    seriesName?: string;
    siteDetailUrl?: string;
  };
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
  const [userRating, setUserRating] = useState<number | null>(null);
  const [showAudiobookModal, setShowAudiobookModal] = useState(false);
  const [youtubeVideoId, setYoutubeVideoId] = useState<string | null>(null);
  
  const [collections, setCollections] = useState<Collection[]>([]);
  const [showColPopover, setShowColPopover] = useState(false);

  const primaryAuthor = book.authors[0] || '';
  const searchAuthorQuery = encodeURIComponent(`${book.title} ${primaryAuthor}`.trim());
  const cleanDescription = cleanBookDescription(book.description);
  const highResCover = enhanceBookCover(book.coverUrl);

  useEffect(() => {
    // Sync state with localstorage
    try {
      const read = JSON.parse(localStorage.getItem('watched_books') || '[]');
      setIsRead(read.includes(book.id));

      const liked = JSON.parse(localStorage.getItem('liked_books') || '[]');
      setIsLiked(liked.includes(book.id));

      const tbr = JSON.parse(localStorage.getItem('watchlist_books') || '[]');
      setIsTBR(tbr.includes(book.id));

      const ratingsMap = JSON.parse(localStorage.getItem('rated_books') || '{}');
      if (ratingsMap[book.id]) {
        setUserRating(ratingsMap[book.id]);
      }

      const storedCols = JSON.parse(localStorage.getItem('collections') || '[]');
      setCollections(storedCols);
    } catch {}
  }, [book.id]);

  useEffect(() => {
    // Attempt to fetch YouTube audiobook video ID
    async function fetchYouTubeAudiobook() {
      const apiKey = process.env.NEXT_PUBLIC_YOUTUBE_API_KEY;
      if (!apiKey) return;
      try {
        const query = `${book.title} ${primaryAuthor} full audiobook`;
        const res = await fetch(`https://www.googleapis.com/youtube/v3/search?part=snippet&q=${encodeURIComponent(query)}&type=video&maxResults=1&key=${apiKey}`);
        if (res.ok) {
          const data = await res.json();
          if (data.items?.[0]?.id?.videoId) {
            setYoutubeVideoId(data.items[0].id.videoId);
          }
        }
      } catch {
        // fail silently
      }
    }
    fetchYouTubeAudiobook();
  }, [book.title, primaryAuthor]);

  const handleReadToggle = () => {
    const list = JSON.parse(localStorage.getItem('watched_books') || '[]');
    let updated;
    if (isRead) {
      updated = list.filter((id: string) => id !== book.id);
      toast.success('Removed book from read list');
    } else {
      updated = [...list, book.id];
      const metaStore = JSON.parse(localStorage.getItem('cultpop_media_metadata') || '{}');
      metaStore[book.id] = {
        id: book.id,
        title: book.title,
        posterUrl: highResCover,
        releaseYear: book.publishedDate ? book.publishedDate.split('-')[0] : null,
        subtitle: primaryAuthor,
        type: 'book'
      };
      localStorage.setItem('cultpop_media_metadata', JSON.stringify(metaStore));
      toast.success('Marked book as read!');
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
      toast.success('Removed from favorites');
    } else {
      updated = [...list, book.id];
      toast.success('Added to favorites!');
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
      toast.success('Removed from reading list');
    } else {
      updated = [...list, book.id];
      toast.success('Added to Want to Read list!');
    }
    localStorage.setItem('watchlist_books', JSON.stringify(updated));
    setIsTBR(!isTBR);
    window.dispatchEvent(new Event('storage'));
  };

  const handleRateBook = (stars: number) => {
    const ratingsMap = JSON.parse(localStorage.getItem('rated_books') || '{}');
    ratingsMap[book.id] = stars;
    localStorage.setItem('rated_books', JSON.stringify(ratingsMap));
    setUserRating(stars);
    toast.success(`Rated ${book.title} ${stars}/5 Stars!`);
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
          items: [...items, { id: book.id, title: book.title, type: 'book', coverUrl: highResCover }]
        };
      }
      return col;
    });
    localStorage.setItem('collections', JSON.stringify(updated));
    setCollections(updated);
    window.dispatchEvent(new Event('storage'));
  };

  const handleBack = () => {
    if (typeof window !== 'undefined' && window.history.length > 1) {
      router.back();
    } else {
      router.push('/books');
    }
  };

  return (
    <div className="min-h-screen bg-[#0A0908] text-[#F4EFEA] relative pb-24">
      {/* Blurred Ambient Cover Backdrop */}
      <div className="absolute top-0 left-0 w-full h-[60vh] md:h-[75vh] pointer-events-none overflow-hidden z-0 opacity-20">
        {highResCover && (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={highResCover}
            alt="backdrop cover"
            className="w-full h-full object-cover blur-[90px] scale-125"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0A0908] via-[#0A0908]/80 to-transparent" />
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 md:pt-20 relative z-10 space-y-10">
        
        {/* Navigation Breadcrumb */}
        <div className="flex items-center justify-between">
          <button
            onClick={handleBack}
            className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#141210] hover:bg-[#1E1B17] border border-[#241F1A] text-xs font-semibold text-[#9E968B] hover:text-[#F4EFEA] transition-all cursor-pointer outline-none active:scale-95"
          >
            ← Back to Books
          </button>

          <button
            onClick={() => {
              if (navigator.share) {
                navigator.share({ title: book.title, url: window.location.href });
              } else {
                navigator.clipboard.writeText(window.location.href);
                toast.success('Link copied to clipboard!');
              }
            }}
            className="p-2 rounded-xl bg-[#141210] border border-[#241F1A] text-[#9E968B] hover:text-[#F4EFEA] transition-colors cursor-pointer"
            title="Share"
          >
            <Share2 size={15} />
          </button>
        </div>

        {/* Hero Section */}
        <div className="flex flex-col md:flex-row items-center md:items-end gap-6 md:gap-10">
          
          {/* Hardcover Book Artwork with 3D Spine Effect */}
          <div className="w-44 sm:w-56 aspect-[2/3] rounded-2xl overflow-hidden bg-[#141210] border border-[#241F1A] shadow-2xl shrink-0 relative group">
            <div className="absolute top-0 left-0 bottom-0 w-3 bg-gradient-to-r from-black/80 via-white/10 to-transparent z-10 pointer-events-none" />
            {highResCover ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={highResCover}
                alt={book.title}
                className="w-full h-full object-cover group-hover:scale-104 transition-transform duration-500"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center bg-[#141210]">
                <BookOpen className="w-12 h-12 text-[#FF8000]/60 mb-2" />
                <span className="text-xs font-bold text-[#9E968B] uppercase line-clamp-3">{book.title}</span>
              </div>
            )}
          </div>

          {/* Title Metadata Block */}
          <div className="flex-1 text-center md:text-left space-y-3">
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
              <span className="text-[10px] font-bold uppercase tracking-widest text-[#FF8000] bg-[#FF8000]/10 px-2.5 py-0.5 rounded-full border border-[#FF8000]/20">
                {book.id.startsWith('cv-') || book.isComic ? '💥 Graphic Novel / Comic Vine' : 'Literature & Screenplay'}
              </span>

              {book.averageRating && (
                <span className="text-[11px] font-bold text-amber-400 bg-amber-400/10 px-2.5 py-0.5 rounded-full border border-amber-400/20 flex items-center gap-1 font-mono">
                  <Star size={11} fill="currentColor" /> {book.averageRating.toFixed(1)} Rating
                </span>
              )}
            </div>

            <h1 className="text-3xl sm:text-5xl font-extrabold text-[#F4EFEA] font-display tracking-tight leading-tight mt-1">
              {book.title}
            </h1>

            <div className="flex flex-wrap items-center justify-center md:justify-start gap-2 text-sm text-[#9E968B]">
              <span className="font-medium text-[#9E968B]">By</span>
              {book.authors.map((author, index) => (
                <Link
                  key={author}
                  href={`/author/${encodeURIComponent(author)}`}
                  className="font-semibold text-[#F4EFEA] hover:text-[#FF8000] transition-colors"
                >
                  {author}{index < book.authors.length - 1 ? ',' : ''}
                </Link>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-center md:justify-start gap-3 text-xs text-[#9E968B] pt-1 font-mono">
              {book.publishedDate && (
                <span className="flex items-center gap-1">
                  <Calendar size={12} className="text-[#FF8000]" /> Published: {book.publishedDate.split('-')[0]}
                </span>
              )}
              {book.publisher && (
                <>
                  <span>•</span>
                  <span className="truncate max-w-[200px]">{book.publisher}</span>
                </>
              )}
              {book.pageCount && (
                <>
                  <span>•</span>
                  <span>{book.pageCount} Pages</span>
                </>
              )}
            </div>

            {book.categories && book.categories.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1.5 justify-center md:justify-start">
                {book.categories.slice(0, 4).map((cat) => (
                  <span
                    key={cat}
                    className="px-2.5 py-1 bg-[#141210] border border-[#241F1A] text-[10px] font-medium text-[#9E968B] rounded-lg"
                  >
                    {cat}
                  </span>
                ))}
              </div>
            )}

            {/* Letterboxd-Style Action Dock */}
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-2 pt-3">
              <button
                onClick={handleReadToggle}
                className={`px-4 py-2 font-bold text-xs rounded-xl transition-all flex items-center gap-1.5 cursor-pointer active:scale-95 shadow-sm ${
                  isRead
                    ? 'bg-[#FF8000] text-black border border-[#FF8000]'
                    : 'bg-[#141210] text-[#F4EFEA] border border-[#241F1A] hover:border-[#FF8000]'
                }`}
              >
                <Check size={14} /> {isRead ? 'Finished' : 'Log Read'}
              </button>

              <button
                onClick={handleLikeToggle}
                className={`px-4 py-2 font-bold text-xs rounded-xl transition-all flex items-center gap-1.5 cursor-pointer active:scale-95 shadow-sm ${
                  isLiked
                    ? 'bg-rose-500/20 text-rose-400 border border-rose-500/40'
                    : 'bg-[#141210] text-[#9E968B] hover:text-[#F4EFEA] border border-[#241F1A] hover:border-rose-400'
                }`}
              >
                <Heart size={14} className={isLiked ? 'fill-rose-500 text-rose-500' : ''} /> {isLiked ? 'Liked' : 'Like'}
              </button>

              <button
                onClick={handleTBRToggle}
                className={`px-4 py-2 font-bold text-xs rounded-xl transition-all flex items-center gap-1.5 cursor-pointer active:scale-95 shadow-sm ${
                  isTBR
                    ? 'bg-[#FF8000]/20 text-[#FF8000] border border-[#FF8000]'
                    : 'bg-[#141210] text-[#F4EFEA] border border-[#241F1A] hover:border-[#FF8000]'
                }`}
              >
                <Plus size={14} /> {isTBR ? 'In Want to Read' : 'Want to Read'}
              </button>

              {/* Star Rating */}
              <div className="flex items-center gap-1 px-3 py-1.5 bg-[#141210] border border-[#241F1A] rounded-xl">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    onClick={() => handleRateBook(star)}
                    className="p-0.5 text-[#9E968B] hover:text-amber-400 transition-colors cursor-pointer"
                    title={`Rate ${star} star`}
                  >
                    <Star
                      size={14}
                      className={userRating && userRating >= star ? 'fill-amber-400 text-amber-400' : ''}
                    />
                  </button>
                ))}
              </div>

              {/* Collections Bookmark Popover */}
              <div className="relative">
                <button
                  onClick={() => setShowColPopover(!showColPopover)}
                  className="p-2.5 rounded-xl bg-[#141210] hover:bg-[#1E1B17] border border-[#241F1A] text-[#9E968B] hover:text-[#F4EFEA] hover:border-[#FF8000] transition-all cursor-pointer shadow-sm"
                  title="Add to Collection"
                >
                  <Bookmark size={15} />
                </button>

                {showColPopover && (
                  <div className="absolute left-0 bottom-full mb-2 w-56 bg-[#161311] border border-[#241F1A] rounded-xl p-3 shadow-2xl z-30">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-[#9E968B] block mb-2">Save to List</span>
                    <div className="max-h-36 overflow-y-auto space-y-1 scrollbar-hide">
                      {collections.length > 0 ? (
                        collections.map((col) => (
                          <button
                            key={col._id}
                            onClick={() => {
                              handleAddToCollection(col._id);
                              setShowColPopover(false);
                            }}
                            className="w-full text-left px-2 py-1.5 text-xs text-[#9E968B] hover:text-[#F4EFEA] hover:bg-white/5 rounded-lg transition-colors cursor-pointer"
                          >
                            {col.name}
                          </button>
                        ))
                      ) : (
                        <span className="text-[10px] text-[#9E968B] block px-2">No collections yet.</span>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Synopsis & Literary Blurb */}
        <div className="bg-[#141210] border border-[#241F1A] rounded-2xl p-6 md:p-8 space-y-3 shadow-lg">
          <h3 className="text-xs font-bold uppercase tracking-widest text-[#9E968B]">Synopsis & Context</h3>
          <p className="text-[#D8D0C5] text-sm md:text-base leading-relaxed">
            {cleanDescription}
          </p>
        </div>

        {/* Where to Read & Listen Section */}
        <div className="bg-[#141210] border border-[#241F1A] rounded-2xl p-5 sm:p-6 space-y-5 shadow-lg">
          <div className="flex items-center gap-3 border-b border-[#241F1A] pb-3">
            <div className="p-2.5 rounded-xl bg-[#FF8000]/10 text-[#FF8000] border border-[#FF8000]/20">
              <Headphones size={18} />
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase tracking-widest text-[#FF8000]">Multi-Platform Reader Hub</span>
              <h3 className="text-base font-bold text-[#F4EFEA]">Where to Read & Listen</h3>
            </div>
          </div>

          {/* Reading Editions Dock */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-widest text-[#9E968B] flex items-center gap-2">
              <BookOpen size={13} className="text-[#FF8000]" /> Editions & Access
            </h4>

            <div className="flex flex-wrap gap-2.5">
              {(book.id.startsWith('cv-') || book.isComic) && (
                <a
                  href={book.comicVine?.siteDetailUrl || book.infoLink || `https://comicvine.gamespot.com/issue/4000-${book.id.replace('cv-issue-', '')}/`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#1C1815] hover:bg-[#26201B] border border-rose-500/30 text-rose-300 font-bold text-xs tracking-wider transition-all cursor-pointer"
                >
                  <ExternalLink size={12} /> Comic Vine Issue Details
                </a>
              )}

              {book.previewLink && !book.id.startsWith('cv-') && (
                <a
                  href={book.previewLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#1C1815] hover:bg-[#26201B] border border-[#241F1A] hover:border-white/40 text-[#F4EFEA] font-bold text-xs tracking-wider transition-all cursor-pointer"
                >
                  <BookOpen size={12} className="text-[#FF8000]" /> Google Books Sample
                </a>
              )}

              <a
                href={`https://openlibrary.org/search?q=${searchAuthorQuery}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#1C1815] hover:bg-[#26201B] border border-[#241F1A] hover:border-white/40 text-[#F4EFEA] font-bold text-xs tracking-wider transition-all cursor-pointer"
              >
                <Library size={12} className="text-[#FF8000]" /> Open Library
              </a>

              <a
                href={`https://www.amazon.com/s?k=${searchAuthorQuery}+book`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#FF8000] hover:bg-[#ff9020] text-black font-bold text-xs uppercase tracking-wider transition-all cursor-pointer shadow-sm active:scale-95"
              >
                <ShoppingBag size={12} /> Buy Edition
              </a>
            </div>
          </div>

          {/* Audiobooks Subsection */}
          <div className="space-y-3 pt-3 border-t border-[#241F1A]">
            <h4 className="text-xs font-bold uppercase tracking-widest text-[#9E968B] flex items-center gap-2">
              <Headphones size={13} className="text-[#FF8000]" /> Audio Editions & Narration
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* YouTube Audiobook */}
              <div className="bg-[#0F0D0B] border border-[#241F1A] rounded-xl p-3.5 space-y-2.5 flex flex-col justify-between">
                <div>
                  <span className="text-[9px] font-bold text-red-400 uppercase tracking-wider bg-red-500/10 px-2 py-0.5 rounded">
                    YouTube Stream
                  </span>
                  <h5 className="text-xs font-bold text-[#F4EFEA] mt-1.5">Free YouTube Audiobook</h5>
                </div>
                <div className="flex items-center gap-2 pt-1">
                  {youtubeVideoId && (
                    <button
                      onClick={() => setShowAudiobookModal(!showAudiobookModal)}
                      className="flex-1 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-white font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer flex items-center justify-center gap-1"
                    >
                      <Play size={11} fill="white" /> {showAudiobookModal ? 'Hide' : 'Listen'}
                    </button>
                  )}
                  <a
                    href={`https://www.youtube.com/results?search_query=${searchAuthorQuery}+full+audiobook`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-1.5 rounded-lg bg-[#1E1B17] hover:bg-[#26201B] text-[#9E968B] hover:text-[#F4EFEA] text-xs font-bold transition-colors cursor-pointer"
                    title="Search YouTube"
                  >
                    <ExternalLink size={12} />
                  </a>
                </div>
              </div>

              {/* Audible */}
              <div className="bg-[#0F0D0B] border border-[#241F1A] rounded-xl p-3.5 space-y-2.5 flex flex-col justify-between">
                <div>
                  <span className="text-[9px] font-bold text-amber-400 uppercase tracking-wider bg-amber-400/10 px-2 py-0.5 rounded">
                    Audible
                  </span>
                  <h5 className="text-xs font-bold text-[#F4EFEA] mt-1.5">Audible Unabridged</h5>
                </div>
                <a
                  href={`https://www.audible.com/search?keywords=${searchAuthorQuery}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="py-1.5 rounded-lg bg-[#1E1B17] hover:bg-[#26201B] border border-[#241F1A] text-amber-300 font-bold text-xs uppercase tracking-wider transition-colors text-center flex items-center justify-center gap-1"
                >
                  Audible Store <ExternalLink size={11} />
                </a>
              </div>

              {/* Spotify Audiobooks */}
              <div className="bg-[#0F0D0B] border border-[#241F1A] rounded-xl p-3.5 space-y-2.5 flex flex-col justify-between">
                <div>
                  <span className="text-[9px] font-bold text-[#1ED760] uppercase tracking-wider bg-[#1ED760]/10 px-2 py-0.5 rounded">
                    Spotify
                  </span>
                  <h5 className="text-xs font-bold text-[#F4EFEA] mt-1.5">Spotify Audiobook</h5>
                </div>
                <a
                  href={`https://open.spotify.com/search/${encodeURIComponent(book.title + ' audiobook')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="py-1.5 rounded-lg bg-[#1E1B17] hover:bg-[#26201B] border border-[#241F1A] text-[#1ED760] font-bold text-xs uppercase tracking-wider transition-colors text-center flex items-center justify-center gap-1"
                >
                  Spotify Stream <ExternalLink size={11} />
                </a>
              </div>
            </div>
          </div>

          {/* Embedded YouTube Player Modal */}
          {showAudiobookModal && youtubeVideoId && (
            <div className="rounded-2xl overflow-hidden shadow-2xl border border-[#241F1A] animate-fadeIn mt-4">
              <VideoPlayer
                src={`https://www.youtube.com/watch?v=${youtubeVideoId}`}
                title={`${book.title} - Audiobook Stream`}
                onClose={() => setShowAudiobookModal(false)}
                onChangeSource={() => {
                  window.open(`https://www.youtube.com/results?search_query=${searchAuthorQuery}+full+audiobook`, '_blank');
                }}
              />
            </div>
          )}
        </div>

        {/* Cross-Media Franchise Ecosystem */}
        <FranchiseEcosystem title={book.title} currentType="book" currentId={book.id} />
      </div>
    </div>
  );
}
