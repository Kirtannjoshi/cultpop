'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Search,
  BookOpen,
  Check,
  Bookmark,
  Sparkles,
  Star,
  ArrowRight,
  X,
  ExternalLink,
  Flame,
  Film,
  Layers,
  Plus,
  Award
} from 'lucide-react';
import toast from 'react-hot-toast';
import { BookItem } from '@/lib/booksUtil';
import { MediaChartsView } from './MediaChartsView';

export function BooksHub() {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<BookItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [watchedBooks, setWatchedBooks] = useState<string[]>([]);
  const [selectedShelf, setSelectedShelf] = useState<'all' | 'charts' | 'bestsellers' | 'screenplays' | 'comics' | 'theory'>('all');

  const [bestsellers, setBestsellers] = useState<BookItem[]>([]);
  const [screenplays, setScreenplays] = useState<BookItem[]>([]);
  const [comics, setComics] = useState<BookItem[]>([]);
  const [theory, setTheory] = useState<BookItem[]>([]);

  useEffect(() => {
    // Load local reading log
    try {
      const stored = localStorage.getItem('watched_books');
      if (stored) {
        setWatchedBooks(JSON.parse(stored));
      }
    } catch {}

    async function fetchBooksCatalog() {
      setLoading(true);
      try {
        const res = await fetch('/api/books/discover');
        if (res.ok) {
          const data = await res.json();
          setBestsellers(data.bestsellers || []);
          setScreenplays(data.screenplays || []);
          setComics(data.comics || []);
          setTheory(data.theory || []);
        }
      } catch (err) {
        console.warn('Failed to load books catalog:', err);
      } finally {
        setLoading(false);
      }
    }

    fetchBooksCatalog();
  }, []);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setSearching(true);
    try {
      const res = await fetch(`/api/books/search?q=${encodeURIComponent(searchQuery)}`);
      if (res.ok) {
        const data = await res.json();
        const mapped = (data.results || []).map((item: any) => ({
          id: item.id,
          title: item.title,
          author: item.author || (item.creators ? item.creators.join(', ') : 'Unknown Author'),
          coverUrl: item.coverUrl || 'https://covers.openlibrary.org/b/id/10134704-L.jpg',
          firstPublishYear: item.firstPublishYear || item.year || '',
          subjects: item.subjects || item.genres || ['Literature'],
          description: item.overview || 'A prominent cultural text curated for CultPop readers.',
          pageCount: 320,
          rating: item.externalRating?.value || 4.5,
          isComic: item.id?.startsWith('cv-') || item.genres?.some((g: string) => g.toLowerCase().includes('comic')) || false
        }));
        setSearchResults(mapped);
      }
    } catch {
      toast.error('Search request failed');
    } finally {
      setSearching(false);
    }
  };

  const clearSearch = () => {
    setSearchQuery('');
    setSearchResults([]);
  };

  const toggleRead = (book: BookItem, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    const list = JSON.parse(localStorage.getItem('watched_books') || '[]');
    let updated: string[];
    if (watchedBooks.includes(book.id)) {
      updated = list.filter((id: string) => id !== book.id);
      toast.success(`Removed "${book.title}" from read list`);
    } else {
      updated = [...list, book.id];
      const metaStore = JSON.parse(localStorage.getItem('cultpop_media_metadata') || '{}');
      metaStore[book.id] = {
        id: book.id,
        title: book.title,
        posterUrl: book.coverUrl,
        releaseYear: book.firstPublishYear,
        subtitle: book.author,
        type: 'book'
      };
      localStorage.setItem('cultpop_media_metadata', JSON.stringify(metaStore));
      toast.success(`Logged "${book.title}" as Read!`);
    }
    localStorage.setItem('watched_books', JSON.stringify(updated));
    setWatchedBooks(updated);
    window.dispatchEvent(new Event('storage'));
  };

  const spotlightBook = bestsellers[0] || {
    id: 'dune-frank-herbert',
    title: 'Dune',
    author: 'Frank Herbert',
    coverUrl: 'https://covers.openlibrary.org/b/isbn/9780441172719-L.jpg',
    firstPublishYear: '1965',
    subjects: ['Science Fiction', 'Hugo & Nebula Winner'],
    description: 'Set on the desert planet Arrakis, Dune is the story of Paul Atreides—who will become the mysterious man known as Muad’Dib—as he pledges to avenge the traitorous plot against his noble family.',
    pageCount: 688,
    rating: 4.8
  };

  const renderBookGrid = (books: BookItem[]) => (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4 sm:gap-5">
      {books.map((book) => {
        const isRead = watchedBooks.includes(book.id);
        return (
          <div
            key={book.id}
            className="group relative flex flex-col justify-between bg-[#141210] border border-[#241F1A] hover:border-[#FF8000]/60 rounded-2xl p-3 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl shadow-md cursor-pointer"
          >
            <Link href={`/book/${book.id}`} className="block focus:outline-none space-y-3">
              {/* 3D Book Spine Cover */}
              <div className="aspect-[2/3] w-full rounded-xl overflow-hidden bg-[#0A0908] relative border border-[#241F1A] shadow-md">
                {/* Book Spine Highlight Overlay */}
                <div className="absolute top-0 left-0 bottom-0 w-2.5 bg-gradient-to-r from-black/80 via-white/10 to-transparent z-10 pointer-events-none" />

                {book.coverUrl ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={book.coverUrl}
                    alt={book.title}
                    loading="lazy"
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-104"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center bg-[#141210]">
                    <BookOpen className="w-8 h-8 text-[#FF8000]/60 mb-2" />
                    <span className="text-[10px] font-bold text-[#F4EFEA] uppercase line-clamp-3 leading-snug">
                      {book.title}
                    </span>
                  </div>
                )}

                {/* Rating Badge */}
                {book.rating && (
                  <span className="absolute top-2 right-2 z-20 bg-black/90 text-amber-400 text-[10px] font-bold px-1.5 py-0.5 rounded-md border border-white/10 flex items-center gap-0.5 shadow-sm">
                    <Star size={9} fill="currentColor" /> {book.rating.toFixed(1)}
                  </span>
                )}

                {/* Read Badge */}
                {isRead && (
                  <span className="absolute bottom-2 right-2 z-20 px-2 py-0.5 rounded-md bg-[#FF8000] text-black text-[9px] font-black uppercase tracking-wider shadow-md">
                    Read
                  </span>
                )}

                {/* Comic / Graphic Novel Badge */}
                {book.isComic && (
                  <span className="absolute top-2 left-2.5 z-20 text-[8px] font-black uppercase tracking-wider text-rose-400 bg-black/90 px-1.5 py-0.5 rounded border border-rose-500/30">
                    Graphic Novel
                  </span>
                )}
              </div>

              {/* Metadata */}
              <div>
                <h4 className="font-bold text-[#F4EFEA] text-xs line-clamp-1 group-hover:text-[#FF8000] transition-colors" title={book.title}>
                  {book.title}
                </h4>
                <p className="text-[10px] text-[#9E968B] line-clamp-1 mt-0.5" title={book.author}>
                  {book.author}
                </p>
                {book.firstPublishYear && (
                  <span className="text-[9px] font-mono text-[#9E968B] block mt-0.5">
                    {book.firstPublishYear}
                  </span>
                )}
              </div>
            </Link>

            {/* Quick Action Button */}
            <button
              onClick={(e) => toggleRead(book, e)}
              className={`mt-2.5 w-full py-1.5 rounded-lg border text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-1.5 active:scale-95 ${
                isRead
                  ? 'bg-[#FF8000]/15 border-[#FF8000]/40 text-[#FF8000]'
                  : 'bg-[#1E1B17] border-[#241F1A] text-[#9E968B] hover:text-[#F4EFEA] hover:bg-[#26201B]'
              }`}
            >
              {isRead ? (
                <>
                  <Check size={11} /> Finished
                </>
              ) : selectedShelf === 'charts' ? (
        <div className="pt-2">
          <MediaChartsView
            mediaType="books"
            title="Literary Bestsellers & Graphic Novel Leaderboard"
            subtitle="Ranked lists and jacket cover grids from The New York Times, Google Books Fiction, and Comic Vine"
            chartOptions={[
              { id: 'bestsellers', label: 'NYT Bestsellers', icon: <Award className="w-3.5 h-3.5" /> },
              { id: 'trending-books', label: 'Google Books / Fiction', icon: <BookOpen className="w-3.5 h-3.5" /> },
              { id: 'popular-comics', label: 'Graphic Novels & Comics', icon: <Layers className="w-3.5 h-3.5" /> },
            ]}
            defaultChart="bestsellers"
            regionOptions={[
              { id: 'us', label: 'United States', flag: '🇺🇸' },
              { id: 'global', label: 'Global', flag: '🌍' },
            ]}
            defaultRegion="us"
          />
        </div>
      ) : (
                <>
                  <Bookmark size={11} /> Log Read
                </>
              )}
            </button>
          </div>
        );
      })}
    </div>
  );

  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-12 animate-fadeIn relative pb-28 text-[#F4EFEA]">
      
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#241F1A] pb-5">
        <div className="space-y-1">
          <span className="text-[10px] font-mono uppercase tracking-widest text-[#9E968B]">
            Publications & Graphic Novels
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight font-display text-[#F4EFEA]">
            Books
          </h1>
        </div>
      </div>

      {/* Spotlight Hero Book */}
      {spotlightBook && !searchQuery && (
        <div className="relative overflow-hidden rounded-3xl border border-[#241F1A] bg-[#141210] p-6 sm:p-8 shadow-2xl">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center relative z-10">
            <div className="md:col-span-8 space-y-4">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono uppercase tracking-widest text-[#FF8000]">
                  Spotlight
                </span>
              </div>

              <h2 className="text-2xl sm:text-4xl font-extrabold text-[#F4EFEA] font-display tracking-tight leading-tight">
                {spotlightBook.title}
              </h2>

              <p className="text-sm text-[#FF8000] font-semibold">
                By {spotlightBook.author}
              </p>

              <p className="text-xs sm:text-sm text-[#9E968B] leading-relaxed max-w-2xl line-clamp-3">
                {spotlightBook.description}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  href={`/book/${spotlightBook.id}`}
                  className="px-5 py-2.5 rounded-xl bg-[#FF8000] hover:bg-[#ff9020] text-black font-extrabold text-xs uppercase tracking-wider transition-all shadow-md active:scale-95 flex items-center gap-2"
                >
                  <BookOpen size={14} /> View Reader Details
                </Link>

                <button
                  onClick={(e) => toggleRead(spotlightBook, e)}
                  className={`px-4 py-2.5 rounded-xl border text-xs font-bold uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1.5 active:scale-95 ${
                    watchedBooks.includes(spotlightBook.id)
                      ? 'bg-[#FF8000]/15 border-[#FF8000]/40 text-[#FF8000]'
                      : 'bg-[#1E1B17] border-[#241F1A] text-[#F4EFEA] hover:bg-[#26201B]'
                  }`}
                >
                  <Bookmark size={14} /> {watchedBooks.includes(spotlightBook.id) ? 'Logged as Read' : 'Log Book'}
                </button>
              </div>
            </div>

            {/* Book Poster Preview */}
            <div className="md:col-span-4 flex justify-center md:justify-end">
              <Link href={`/book/${spotlightBook.id}`} className="group block focus:outline-none">
                <div className="w-40 sm:w-48 aspect-[2/3] rounded-2xl overflow-hidden bg-[#0A0908] border border-[#241F1A] shadow-2xl relative group-hover:scale-104 transition-transform duration-500">
                  <div className="absolute top-0 left-0 bottom-0 w-3 bg-gradient-to-r from-black/80 via-white/10 to-transparent z-10 pointer-events-none" />
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={spotlightBook.coverUrl}
                    alt={spotlightBook.title}
                    className="w-full h-full object-cover"
                  />
                </div>
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════ */}
      {/* 📚 SEARCH & SHELF NAVIGATION                           */}
      {/* ═══════════════════════════════════════════════════════ */}
      <div className="space-y-4">
        {/* Search Bar */}
        <form onSubmit={handleSearch} className="relative w-full">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search books, authors, screenplays, graphic novels..."
            className="w-full bg-[#141210] border border-[#241F1A] focus:border-[#FF8000] rounded-2xl pl-11 pr-24 py-3 text-xs sm:text-sm text-[#F4EFEA] placeholder-[#9E968B] outline-none transition-colors"
          />
          <Search size={16} className="absolute left-4 top-3.5 text-[#9E968B]" />

          {searchQuery && (
            <button
              type="button"
              onClick={clearSearch}
              className="absolute right-16 top-3 text-[#9E968B] hover:text-[#F4EFEA] p-1 text-xs"
            >
              <X size={14} />
            </button>
          )}

          <button
            type="submit"
            disabled={searching}
            className="absolute right-2.5 top-2 px-3.5 py-1.5 bg-[#FF8000] hover:bg-[#ff9020] text-black font-bold text-xs uppercase tracking-wider rounded-xl transition-all cursor-pointer disabled:opacity-50"
          >
            {searching ? '...' : 'Search'}
          </button>
        </form>

        {/* Shelf Tabs */}
        {!searchQuery && (
          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-hide py-1">
            {[
              { id: 'all', label: 'All Curated Works' },
              { id: 'charts', label: '📊 NYT & Literary Charts' },
              { id: 'bestsellers', label: '★ Fiction Masterworks' },
              { id: 'screenplays', label: '🎬 Screenplays & Cinema' },
              { id: 'comics', label: '💥 Graphic Novels & Comics' },
              { id: 'theory', label: '👁 Cultural Theory & Non-Fiction' },
            ].map((shelf) => (
              <button
                key={shelf.id}
                onClick={() => setSelectedShelf(shelf.id as any)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                  selectedShelf === shelf.id
                    ? 'bg-[#FF8000] text-black shadow-sm'
                    : 'bg-[#141210] text-[#9E968B] hover:text-[#F4EFEA] border border-[#241F1A]'
                }`}
              >
                {shelf.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* ═══════════════════════════════════════════════════════ */}
      {/* 📚 SEARCH RESULTS OR CURATED SHELVES                   */}
      {/* ═══════════════════════════════════════════════════════ */}
      {searchResults.length > 0 ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between border-b border-[#241F1A] pb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[#9E968B]">
              Search Results for "{searchQuery}" ({searchResults.length})
            </span>
            <button
              onClick={clearSearch}
              className="text-xs text-[#FF8000] hover:underline cursor-pointer font-bold"
            >
              Clear Search
            </button>
          </div>
          {renderBookGrid(searchResults)}
        </div>
      ) : searching ? (
        <div className="py-20 text-center text-xs text-[#9E968B] space-y-2">
          <div className="w-8 h-8 rounded-full border-2 border-t-[#FF8000] border-[#241F1A] animate-spin mx-auto" />
          <span>Searching Google Books & Comic Vine...</span>
        </div>
      ) : selectedShelf === 'charts' ? (
        <div className="pt-2">
          <MediaChartsView
            mediaType="books"
            title="Literary Bestsellers & Graphic Novel Leaderboard"
            subtitle="Ranked lists and jacket cover grids from The New York Times, Google Books Fiction, and Comic Vine"
            chartOptions={[
              { id: 'bestsellers', label: 'NYT Bestsellers', icon: <Award className="w-3.5 h-3.5" /> },
              { id: 'trending-books', label: 'Google Books / Fiction', icon: <BookOpen className="w-3.5 h-3.5" /> },
              { id: 'popular-comics', label: 'Graphic Novels & Comics', icon: <Layers className="w-3.5 h-3.5" /> },
            ]}
            defaultChart="bestsellers"
            regionOptions={[
              { id: 'us', label: 'United States', flag: '🇺🇸' },
              { id: 'global', label: 'Global', flag: '🌍' },
            ]}
            defaultRegion="us"
          />
        </div>
      ) : (
        <div className="space-y-12">
          {(selectedShelf === 'all' || selectedShelf === 'bestsellers') && (
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-[#241F1A] pb-2">
                <span className="text-xs font-bold uppercase tracking-wider text-[#9E968B]">
                  Fiction & Sci-Fi Masterworks
                </span>
              </div>
              {renderBookGrid(bestsellers)}
            </div>
          )}

          {(selectedShelf === 'all' || selectedShelf === 'comics') && (
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-[#241F1A] pb-2">
                <span className="text-xs font-bold uppercase tracking-wider text-[#9E968B]">
                  Graphic Novels & Sequential Art (Comic Vine Verified)
                </span>
              </div>
              {renderBookGrid(comics)}
            </div>
          )}

          {(selectedShelf === 'all' || selectedShelf === 'screenplays') && (
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-[#241F1A] pb-2">
                <span className="text-xs font-bold uppercase tracking-wider text-[#9E968B]">
                  Screenplays, Cinema History & Directing Craft
                </span>
              </div>
              {renderBookGrid(screenplays)}
            </div>
          )}

          {(selectedShelf === 'all' || selectedShelf === 'theory') && (
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-[#241F1A] pb-2">
                <span className="text-xs font-bold uppercase tracking-wider text-[#9E968B]">
                  Cultural Theory, Philosophy & Aesthetics
                </span>
              </div>
              {renderBookGrid(theory)}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
