'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { BookOpen, Check, Heart, Plus, Bookmark, ExternalLink, Globe, Headphones, Play, ShoppingBag, Library, Sparkles } from 'lucide-react';
import toast from 'react-hot-toast';
import { VideoPlayer } from './VideoPlayer';
import { FranchiseEcosystem } from './FranchiseEcosystem';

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
  const [showAudiobookModal, setShowAudiobookModal] = useState(false);
  const [youtubeVideoId, setYoutubeVideoId] = useState<string | null>(null);
  
  const [collections, setCollections] = useState<Collection[]>([]);
  const [showColPopover, setShowColPopover] = useState(false);
  const [newCollectionName, setNewCollectionName] = useState('');

  const primaryAuthor = book.authors[0] || '';
  const searchAuthorQuery = encodeURIComponent(`${book.title} ${primaryAuthor}`.trim());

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
      } catch (e) {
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
      toast.success('Removed book from read list', { style: { background: '#18181b', color: '#fff' } });
    } else {
      updated = [...list, book.id];
      toast.success('Marked book as read!', { style: { background: '#18181b', color: '#E8FF00' } });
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
      toast.success('Removed book from liked list', { style: { background: '#18181b', color: '#fff' } });
    } else {
      updated = [...list, book.id];
      toast.success('Added book to liked list', { style: { background: '#18181b', color: '#E8FF00' } });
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
      toast.success('Removed from TBR list', { style: { background: '#18181b', color: '#fff' } });
    } else {
      updated = [...list, book.id];
      toast.success('Added to To-Be-Read list!', { style: { background: '#18181b', color: '#E8FF00' } });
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
  const cleanDescription = book.description ? book.description.replace(/<[^>]*>/g, '') : 'No detailed synopsis available for this title.';

  return (
    <div className="min-h-screen bg-zinc-950 text-white relative pb-24">
      {/* Blurred Ambient Cover Backdrop */}
      <div className="absolute top-0 left-0 w-full h-[65vh] md:h-[80vh] pointer-events-none overflow-hidden z-0 opacity-20">
        {book.coverUrl && (
          <Image
            src={book.coverUrl}
            alt="backdrop cover"
            fill
            className="object-cover blur-[90px] scale-125"
            priority
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/80 to-transparent" />
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-8 lg:px-12 pt-20 md:pt-24 relative z-10 space-y-10">
        {/* Back button */}
        <button
          onClick={() => router.back()}
          className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-zinc-400 hover:text-white group transition-colors cursor-pointer outline-none"
        >
          <span className="group-hover:-translate-x-1 transition-transform">←</span> Back
        </button>

        {/* Hero Section */}
        <div className="flex flex-col md:flex-row items-center md:items-end gap-8 md:gap-12">
          {/* Hardcover Book Artwork */}
          <div className="w-44 sm:w-56 aspect-[2/3] rounded-2xl overflow-hidden bg-zinc-900 border border-white/10 shadow-2xl shrink-0 relative group">
            <div className="absolute top-0 left-0 bottom-0 w-3 bg-gradient-to-r from-black/70 via-white/10 to-transparent z-10 pointer-events-none" />
            {book.coverUrl ? (
              <Image
                src={book.coverUrl}
                alt={book.title}
                fill
                sizes="(max-width: 640px) 176px, 224px"
                className="object-cover group-hover:scale-105 transition-transform duration-500"
                priority
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center bg-zinc-900">
                <BookOpen className="w-12 h-12 text-[#E8FF00]/60 mb-2" />
                <span className="text-xs font-bold text-zinc-400 uppercase line-clamp-3">{book.title}</span>
              </div>
            )}
          </div>

          {/* Title Metadata Block */}
          <div className="flex-1 text-center md:text-left space-y-3">
            <span className="text-[10px] font-black uppercase tracking-widest text-[#E8FF00] bg-[#E8FF00]/10 px-3 py-1 rounded-md border border-[#E8FF00]/20">
              Literature & Script
            </span>

            <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight leading-tight mt-2">
              {book.title}
            </h1>

            <div className="flex flex-wrap items-center justify-center md:justify-start gap-2 text-sm text-zinc-300">
              <span className="font-medium text-zinc-500">By</span>
              {book.authors.map((author, index) => (
                <Link
                  key={author}
                  href={`/author/${encodeURIComponent(author)}`}
                  className="font-bold text-white hover:text-[#E8FF00] transition-colors"
                >
                  {author}{index < book.authors.length - 1 ? ',' : ''}
                </Link>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-center md:justify-start gap-3 text-xs text-zinc-400 pt-1">
              {book.publishedDate && <span>First Published: {book.publishedDate.split('-')[0]}</span>}
              <span>•</span>
              {book.publisher && <span className="truncate max-w-[200px]">{book.publisher}</span>}
              {book.pageCount && (
                <>
                  <span>•</span>
                  <span>{book.pageCount} Pages</span>
                </>
              )}
              {book.averageRating && (
                <>
                  <span>•</span>
                  <span className="flex items-center gap-1 text-[#E8FF00] font-bold">
                    ★ {book.averageRating}
                  </span>
                </>
              )}
            </div>

            {book.categories && book.categories.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-2 justify-center md:justify-start">
                {book.categories.slice(0, 4).map((cat) => (
                  <span
                    key={cat}
                    className="px-2.5 py-1 bg-zinc-900 border border-white/10 text-[9px] font-bold text-zinc-400 uppercase tracking-wider rounded-lg"
                  >
                    {cat}
                  </span>
                ))}
              </div>
            )}

            {/* Persistent Action Bar directly under title */}
            <div className="flex flex-wrap items-center gap-2.5 my-3">
              <button
                onClick={handleReadToggle}
                className={`px-4 py-2 font-semibold text-xs rounded-[8px] transition-colors flex items-center gap-1.5 cursor-pointer ${
                  isRead ? 'bg-[#D4F000] text-[#0B0B0C]' : 'bg-[#141416] text-[#F2F2F0] border border-[#26262A] hover:border-[#D4F000]'
                }`}
              >
                <Check size={14} /> {isRead ? 'Read' : 'Log'}
              </button>
              <button
                onClick={handleReadToggle}
                className="px-4 py-2 bg-[#141416] text-[#F2F2F0] border border-[#26262A] hover:border-[#D4F000] font-medium text-xs rounded-[8px] transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                ★ Rate
              </button>
              <button
                onClick={handleTBRToggle}
                className={`px-4 py-2 font-medium text-xs rounded-[8px] transition-colors flex items-center gap-1.5 cursor-pointer ${
                  isTBR ? 'bg-[#D4F000] text-[#0B0B0C]' : 'bg-[#141416] text-[#F2F2F0] border border-[#26262A] hover:border-[#D4F000]'
                }`}
              >
                <Plus size={14} /> {isTBR ? 'In TBR' : 'Watchlist'}
              </button>
              <button
                onClick={handleReadToggle}
                className="px-4 py-2 bg-[#141416] text-[#F2F2F0] border border-[#26262A] hover:border-[#D4F000] font-medium text-xs rounded-[8px] transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                ✎ Review
              </button>
              <div className="relative inline-block ml-2">
                <button
                  onClick={() => setShowColPopover(!showColPopover)}
                  className="p-2 rounded-[8px] bg-[#141416] border border-[#26262A] text-[#A1A1A6] hover:text-[#F2F2F0] hover:border-[#D4F000] transition-colors cursor-pointer"
                  title="Add to Collection"
                >
                  <Bookmark size={14} />
                </button>

                {showColPopover && (
                  <div className="absolute left-0 bottom-full mb-2 w-56 bg-zinc-950 border border-zinc-800 rounded-xl p-3 shadow-2xl z-30">
                    <span className="text-[10px] font-black uppercase tracking-widest text-zinc-500 block mb-2">Save to Collection</span>
                    <div className="max-h-32 overflow-y-auto space-y-1 scrollbar-hide">
                      {collections.length > 0 ? (
                        collections.map((col) => (
                          <button
                            key={col._id}
                            onClick={() => {
                              handleAddToCollection(col._id);
                              setShowColPopover(false);
                            }}
                            className="w-full text-left px-2 py-1.5 text-xs text-zinc-300 hover:text-white hover:bg-white/5 rounded-lg transition-colors cursor-pointer"
                          >
                            {col.name}
                          </button>
                        ))
                      ) : (
                        <span className="text-[10px] text-zinc-600 block px-2">No collections yet.</span>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Synopsis Block */}
        <div className="bg-zinc-900/30 border border-white/5 rounded-2xl p-6 md:p-8 space-y-3">
          <h3 className="text-xs font-black uppercase tracking-widest text-zinc-500">Synopsis & Context</h3>
          <p className="text-zinc-300 text-sm md:text-base leading-relaxed">
            {cleanDescription}
          </p>
        </div>

        {/* Where to Read & Listen Section */}
        <div className="bg-zinc-900/40 border border-white/10 rounded-2xl p-6 md:p-8 space-y-6">
          <div className="flex items-center gap-3 border-b border-white/5 pb-4">
            <div className="p-2.5 rounded-xl bg-[#E8FF00]/10 text-[#E8FF00] border border-[#E8FF00]/20">
              <Headphones size={20} />
            </div>
            <div>
              <span className="text-[10px] font-black uppercase tracking-widest text-[#E8FF00]">Multi-Source Literary Hub</span>
              <h3 className="text-lg font-black text-white">Where to Read & Listen</h3>
            </div>
          </div>

          {/* Audiobooks Subsection */}
          <div className="space-y-4">
            <h4 className="text-xs font-black uppercase tracking-widest text-zinc-400 flex items-center gap-2">
              <Play size={12} className="text-[#E8FF00]" /> Audiobook Sources
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {/* YouTube Free Audiobook */}
              <div className="bg-zinc-950/80 border border-white/10 rounded-xl p-4 flex flex-col justify-between space-y-3 hover:border-white/20 transition-all">
                <div className="space-y-1">
                  <span className="text-[9px] font-black text-red-500 uppercase tracking-widest bg-red-500/10 px-2 py-0.5 rounded">Free on YouTube</span>
                  <h5 className="text-sm font-bold text-white mt-1">Full YouTube Audiobook</h5>
                  <p className="text-xs text-zinc-400">Stream free unabridged narration videos directly on YouTube</p>
                </div>
                <div className="pt-2 flex items-center gap-2">
                  {youtubeVideoId && (
                    <button
                      onClick={() => setShowAudiobookModal(!showAudiobookModal)}
                      className="flex-1 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <Play size={12} fill="white" /> {showAudiobookModal ? 'Close Player' : 'Play Video'}
                    </button>
                  )}
                  <a
                    href={`https://www.youtube.com/results?search_query=${searchAuthorQuery}+full+audiobook`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="py-2 px-3 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-bold transition-colors cursor-pointer flex items-center justify-center gap-1"
                  >
                    Search <ExternalLink size={12} />
                  </a>
                </div>
              </div>

              {/* Audible */}
              <div className="bg-zinc-950/80 border border-white/10 rounded-xl p-4 flex flex-col justify-between space-y-3 hover:border-white/20 transition-all">
                <div className="space-y-1">
                  <span className="text-[9px] font-black text-amber-400 uppercase tracking-widest bg-amber-400/10 px-2 py-0.5 rounded">Audible</span>
                  <h5 className="text-sm font-bold text-white mt-1">Audible Audiobook</h5>
                  <p className="text-xs text-zinc-400">Official audio edition performed by professional voice cast</p>
                </div>
                <a
                  href={`https://www.audible.com/search?keywords=${searchAuthorQuery}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer text-center flex items-center justify-center gap-1.5"
                >
                  Find on Audible <ExternalLink size={12} />
                </a>
              </div>

              {/* Spotify Audiobooks */}
              <div className="bg-zinc-950/80 border border-white/10 rounded-xl p-4 flex flex-col justify-between space-y-3 hover:border-white/20 transition-all">
                <div className="space-y-1">
                  <span className="text-[9px] font-black text-[#1DB954] uppercase tracking-widest bg-[#1DB954]/10 px-2 py-0.5 rounded">Spotify</span>
                  <h5 className="text-sm font-bold text-white mt-1">Spotify Audiobooks</h5>
                  <p className="text-xs text-zinc-400">Stream audiobooks included with Spotify Premium membership</p>
                </div>
                <a
                  href={`https://open.spotify.com/search/${encodeURIComponent(book.title + ' audiobook')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="py-2 rounded-lg bg-[#1DB954] hover:bg-[#1db954]/90 text-zinc-950 font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer text-center flex items-center justify-center gap-1.5"
                >
                  Spotify Stream <ExternalLink size={12} />
                </a>
              </div>
            </div>
          </div>

          {/* Embedded YouTube Audiobook Modal */}
          {showAudiobookModal && youtubeVideoId && (
            <div className="rounded-2xl overflow-hidden shadow-2xl border border-white/10 animate-fadeIn">
              <VideoPlayer
                src={`https://www.youtube.com/watch?v=${youtubeVideoId}`}
                title={`${book.title} - Full Audiobook Stream`}
                onClose={() => setShowAudiobookModal(false)}
                onChangeSource={() => {
                  window.open(`https://www.youtube.com/results?search_query=${searchAuthorQuery}+full+audiobook`, '_blank');
                }}
              />
            </div>
          )}

          {/* E-Book & Print Subsection */}
          <div className="space-y-4 pt-4 border-t border-white/5">
            <h4 className="text-xs font-black uppercase tracking-widest text-zinc-400 flex items-center gap-2">
              <BookOpen size={12} className="text-[#E8FF00]" /> E-Book & Print Edition
            </h4>

            <div className="flex flex-wrap gap-3">
              {book.previewLink && (
                <a
                  href={book.previewLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-zinc-950 hover:bg-zinc-800 border border-white/10 text-xs font-bold text-white transition-colors cursor-pointer"
                >
                  <BookOpen size={14} className="text-[#E8FF00]" />
                  Google Books Sample
                </a>
              )}

              <a
                href={`https://openlibrary.org/search?q=${searchAuthorQuery}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-zinc-950 hover:bg-zinc-800 border border-white/10 text-xs font-bold text-white transition-colors cursor-pointer"
              >
                <Library size={14} className="text-[#E8FF00]" />
                Borrow on Open Library
              </a>

              <a
                href={`https://www.amazon.com/s?k=${searchAuthorQuery}+book`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#E8FF00] hover:bg-yellow-400 text-zinc-950 text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
              >
                <ShoppingBag size={14} />
                Buy Hardcover / Kindle
              </a>
            </div>
          </div>
        </div>

        {/* Cross-Media Franchise Ecosystem */}
        <FranchiseEcosystem title={book.title} currentType="book" currentId={book.id} />
      </div>
    </div>
  );
}

