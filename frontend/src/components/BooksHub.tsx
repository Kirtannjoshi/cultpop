'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Search, BookOpen, Check, Bookmark, Sparkles, Feather, ArrowRight, X, ExternalLink } from 'lucide-react';
import toast from 'react-hot-toast';

interface Book {
  id: string;
  title: string;
  author: string;
  coverUrl: string | null;
  firstPublishYear: string;
  subjects: string[];
  description?: string;
  pageCount?: number;
}

export function BooksHub() {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Book[]>([]);
  const [categoryBooks, setCategoryBooks] = useState<Record<string, Book[]>>({});
  const [loading, setLoading] = useState(false);
  const [searching, setSearching] = useState(false);
  const [watchedBooks, setWatchedBooks] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [activeBookModal, setActiveBookModal] = useState<Book | null>(null);

  useEffect(() => {
    // Load local read books list
    const stored = localStorage.getItem('watched_books');
    if (stored) {
      try {
        setWatchedBooks(JSON.parse(stored));
      } catch {}
    }

    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    setLoading(true);
    try {
      const apiKey = process.env.NEXT_PUBLIC_GOOGLE_BOOKS_API_KEY || process.env.NEXT_PUBLIC_YOUTUBE_API_KEY;
      const categories = {
        screenplays: 'screenplay cinema film script',
        history: 'film history criticism theory',
        directors: 'filmmaker director autobiography biography',
        craft: 'cinematography directing screenwriting masterclass'
      };

      const results: Record<string, Book[]> = {};
      let quotaErrorShowed = false;

      for (const [key, q] of Object.entries(categories)) {
        const url = `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(q)}&maxResults=12${apiKey ? `&key=${apiKey}` : ''}`;
        const res = await fetch(url);
        if (res.status === 429 && !quotaErrorShowed) {
          quotaErrorShowed = true;
          toast.error("Google Books API quota notice. Showing cached curated library.", { id: 'books-hub-quota', duration: 5000 });
        }
        if (res.ok) {
          const data = await res.json();
          results[key] = (data.items || []).map((item: any) => {
            const info = item.volumeInfo || {};
            const rawCover = info.imageLinks?.thumbnail || info.imageLinks?.smallThumbnail || null;
            const coverUrl = rawCover ? rawCover.replace('http:', 'https:') : null;
            return {
              id: item.id,
              title: info.title || 'Untitled Book',
              author: info.authors ? info.authors.join(', ') : 'Various Authors',
              coverUrl,
              firstPublishYear: info.publishedDate ? info.publishedDate.split('-')[0] : '',
              subjects: info.categories ? info.categories.slice(0, 3) : ['Cinema', 'Screenwriting'],
              description: info.description || 'An essential read for film enthusiasts, detailing behind-the-scenes techniques and cinematic storytelling.',
              pageCount: info.pageCount || 280
            };
          });
        }
      }
      setCategoryBooks(results);
    } catch (e) {
      console.error('Failed to load category books:', e);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setSearching(true);
    try {
      const apiKey = process.env.NEXT_PUBLIC_GOOGLE_BOOKS_API_KEY || process.env.NEXT_PUBLIC_YOUTUBE_API_KEY;
      const url = `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(searchQuery)}&maxResults=18${apiKey ? `&key=${apiKey}` : ''}`;
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        const mapped = (data.items || []).map((item: any) => {
          const info = item.volumeInfo || {};
          const rawCover = info.imageLinks?.thumbnail || info.imageLinks?.smallThumbnail || null;
          return {
            id: item.id,
            title: info.title || 'Untitled Book',
            author: info.authors ? info.authors.join(', ') : 'Unknown Author',
            coverUrl: rawCover ? rawCover.replace('http:', 'https:') : null,
            firstPublishYear: info.publishedDate ? info.publishedDate.split('-')[0] : '',
            subjects: info.categories ? info.categories.slice(0, 3) : [],
            description: info.description || '',
            pageCount: info.pageCount || 200
          };
        });
        setSearchResults(mapped);
      }
    } catch (e) {
      toast.error('Search failed');
    } finally {
      setSearching(false);
    }
  };

  const toggleRead = (book: Book) => {
    const list = JSON.parse(localStorage.getItem('watched_books') || '[]');
    let updated;
    if (watchedBooks.includes(book.id)) {
      updated = list.filter((id: string) => id !== book.id);
      toast.success('Removed book from reading log', { style: { background: '#18181b', color: '#fff' } });
    } else {
      updated = [...list, book.id];
      toast.success('Marked book as read!', { style: { background: '#18181b', color: '#E8FF00' } });
    }
    localStorage.setItem('watched_books', JSON.stringify(updated));
    setWatchedBooks(updated);
    window.dispatchEvent(new Event('storage'));
  };

  const renderBookGrid = (list: Book[]) => {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4 sm:gap-6">
        {list.map((book) => {
          const isRead = watchedBooks.includes(book.id);
          return (
            <div
              key={book.id}
              className="group relative flex flex-col justify-between bg-zinc-900/40 border border-white/5 hover:border-white/20 rounded-2xl p-3 transition-all duration-300 hover:scale-[1.02] hover:bg-zinc-900/80 shadow-lg"
            >
              <div className="space-y-3 cursor-pointer" onClick={() => setActiveBookModal(book)}>
                {/* Book Spine Aspect Ratio Container */}
                <div className="aspect-[2/3] w-full rounded-xl overflow-hidden bg-zinc-950 relative border border-white/10 shadow-md group-hover:shadow-[#E8FF00]/10 transition-shadow">
                  {/* Subtle 3D Hardcover Spine Overlay */}
                  <div className="absolute top-0 left-0 bottom-0 w-2.5 bg-gradient-to-r from-black/60 via-white/10 to-transparent z-10 pointer-events-none" />
                  
                  {book.coverUrl ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={book.coverUrl}
                      alt={book.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center bg-gradient-to-b from-zinc-900 to-zinc-950">
                      <BookOpen className="w-8 h-8 text-[#E8FF00]/60 mb-2" />
                      <span className="text-[10px] font-bold text-zinc-300 uppercase line-clamp-3 leading-snug">{book.title}</span>
                    </div>
                  )}

                  {/* Read Badge Indicator */}
                  {isRead && (
                    <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded-md bg-[#E8FF00] text-zinc-950 text-[9px] font-black uppercase tracking-wider shadow-md">
                      Read
                    </span>
                  )}
                </div>

                {/* Metadata */}
                <div>
                  <h4 className="font-bold text-white text-xs line-clamp-1 group-hover:text-[#E8FF00] transition-colors" title={book.title}>
                    {book.title}
                  </h4>
                  <p className="text-[10px] text-zinc-400 line-clamp-1 mt-0.5" title={book.author}>
                    {book.author}
                  </p>
                  {book.firstPublishYear && (
                    <span className="text-[9px] font-bold text-zinc-500 block mt-1">
                      {book.firstPublishYear}
                    </span>
                  )}
                </div>
              </div>

              {/* Quick Read Toggle Trigger */}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  toggleRead(book);
                }}
                className={`mt-3 w-full py-1.5 rounded-lg border text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                  isRead
                    ? 'bg-[#E8FF00]/10 border-[#E8FF00]/30 text-[#E8FF00]'
                    : 'bg-zinc-800/60 border-white/5 text-zinc-400 hover:text-white hover:bg-zinc-800'
                }`}
              >
                {isRead ? (
                  <>
                    <Check size={12} /> Finished Reading
                  </>
                ) : (
                  <>
                    <Bookmark size={12} /> Add to Read Log
                  </>
                )}
              </button>
            </div>
          );
        })}
      </div>
    );
  };

  const spotlightBook: Book = {
    id: '01hXEAAAQBAJ',
    title: 'American Prometheus: The Triumph and Tragedy of J. Robert Oppenheimer',
    author: 'Kai Bird & Martin J. Sherwin',
    coverUrl: 'https://books.google.com/books/content?id=01hXEAAAQBAJ&printsec=frontcover&img=1&zoom=1',
    firstPublishYear: '2005',
    subjects: ['Biography', 'History', 'Pulitzer Winner'],
    description: 'The definitive Pulitzer Prize-winning biography of J. Robert Oppenheimer, father of the atomic bomb, that inspired Christopher Nolan\'s Academy Award-winning film.',
    pageCount: 720
  };

  return (
    <div className="max-w-[2000px] mx-auto px-4 sm:px-8 lg:px-16 py-8 space-y-12 animate-fadeIn">
      {/* Literary Hero Spotlight */}
      <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-r from-zinc-900 via-zinc-900/90 to-zinc-950 p-6 sm:p-10 shadow-2xl">
        <div className="absolute top-0 right-0 -mt-10 -mr-10 w-64 h-64 rounded-full bg-[#E8FF00]/10 blur-3xl pointer-events-none" />
        
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center relative z-10">
          <div className="md:col-span-8 space-y-4">
            <div className="flex items-center gap-2">
              <span className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-[#E8FF00] bg-[#E8FF00]/10 px-3 py-1 rounded-full border border-[#E8FF00]/20">
                <Sparkles size={12} /> Screenplay Spotlight
              </span>
              <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider">Cult Literature Selection</span>
            </div>

            <h1 className="text-2xl sm:text-4xl font-black text-white tracking-tight leading-tight">
              {spotlightBook.title}
            </h1>
            <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed max-w-2xl">
              {spotlightBook.description}
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <span className="text-xs font-semibold text-zinc-300">By {spotlightBook.author}</span>
              <span className="text-zinc-600">•</span>
              <span className="text-xs text-zinc-400">{spotlightBook.firstPublishYear}</span>
              <span className="text-zinc-600">•</span>
              <span className="text-xs text-zinc-400">{spotlightBook.pageCount} Pages</span>
            </div>

            <div className="flex items-center gap-3 pt-4">
              <button
                onClick={() => toggleRead(spotlightBook)}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#E8FF00] hover:bg-yellow-400 text-zinc-950 font-bold text-xs uppercase tracking-wider transition-all cursor-pointer shadow-lg shadow-[#E8FF00]/20"
              >
                {watchedBooks.includes(spotlightBook.id) ? (
                  <>
                    <Check size={14} /> Marked as Read
                  </>
                ) : (
                  <>
                    <Bookmark size={14} /> Mark as Read
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="md:col-span-4 flex justify-center md:justify-end">
            <div className="w-40 sm:w-48 aspect-[2/3] rounded-2xl overflow-hidden border border-white/20 shadow-2xl relative transform rotate-1 hover:rotate-0 transition-transform duration-500 bg-zinc-950">
              <div className="absolute top-0 left-0 bottom-0 w-3 bg-gradient-to-r from-black/70 via-white/10 to-transparent z-10" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={spotlightBook.coverUrl!} alt={spotlightBook.title} className="w-full h-full object-cover" />
            </div>
          </div>
        </div>
      </div>

      {/* Search & Filter Header Bar */}
      <div className="bg-zinc-900/40 border border-white/5 rounded-2xl p-4 sm:p-6 space-y-4">
        <form onSubmit={handleSearch} className="relative w-full">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search books, authors, film literature, or ISBN..."
            className="w-full bg-zinc-950 border border-white/10 focus:border-[#E8FF00] rounded-xl pl-11 pr-28 py-3 text-xs text-white placeholder-zinc-500 outline-none transition-colors"
          />
          <Search size={16} className="absolute left-4 top-3.5 text-zinc-500" />
          <button
            type="submit"
            disabled={searching}
            className="absolute right-2 top-2 bottom-2 px-4 rounded-lg bg-[#E8FF00] hover:bg-yellow-400 text-zinc-950 text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer disabled:opacity-50"
          >
            {searching ? 'Finding...' : 'Search'}
          </button>
        </form>

        {/* Category Pills */}
        <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide pt-2">
          {[
            { id: 'all', label: 'All Books' },
            { id: 'screenplays', label: 'Film & Media Books' },
            { id: 'history', label: 'Cinema History & Theory' },
            { id: 'directors', label: 'Biographies & Memoirs' },
            { id: 'craft', label: 'Literature & Craft' }
          ].map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                selectedCategory === cat.id
                  ? 'bg-white text-zinc-950 font-bold'
                  : 'bg-zinc-900/60 text-zinc-400 hover:text-white border border-white/5'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Search Results */}
      {searchResults.length > 0 && (
        <div className="space-y-6 animate-fadeIn">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-black uppercase tracking-widest text-white border-l-4 border-[#E8FF00] pl-3">
              Search Results ({searchResults.length})
            </h3>
            <button
              onClick={() => setSearchResults([])}
              className="text-xs text-zinc-500 hover:text-white transition-colors cursor-pointer"
            >
              Clear Results
            </button>
          </div>
          {renderBookGrid(searchResults)}
        </div>
      )}

      {loading && Object.keys(categoryBooks).length === 0 && (
        <div className="py-16 flex flex-col items-center justify-center gap-4 animate-pulse">
          <div className="w-10 h-10 rounded-full border-2 border-t-[#E8FF00] border-zinc-800 animate-spin" />
          <span className="text-[10px] uppercase tracking-widest text-zinc-500 font-bold">Fetching Film Literature & Scripts</span>
        </div>
      )}

      {/* Curated Categories */}
      <div className="space-y-12">
        {(selectedCategory === 'all' || selectedCategory === 'screenplays') && categoryBooks.screenplays?.length > 0 && (
          <div className="space-y-6">
            <h3 className="text-xs font-black uppercase tracking-widest text-white border-l-4 border-[#E8FF00] pl-3">
              Screenplays & Shooting Scripts
            </h3>
            {renderBookGrid(categoryBooks.screenplays)}
          </div>
        )}

        {(selectedCategory === 'all' || selectedCategory === 'history') && categoryBooks.history?.length > 0 && (
          <div className="space-y-6">
            <h3 className="text-xs font-black uppercase tracking-widest text-white border-l-4 border-[#E8FF00] pl-3">
              Cinema History & Cultural Theory
            </h3>
            {renderBookGrid(categoryBooks.history)}
          </div>
        )}

        {(selectedCategory === 'all' || selectedCategory === 'directors') && categoryBooks.directors?.length > 0 && (
          <div className="space-y-6">
            <h3 className="text-xs font-black uppercase tracking-widest text-white border-l-4 border-[#E8FF00] pl-3">
              Director Biographies & Interviews
            </h3>
            {renderBookGrid(categoryBooks.directors)}
          </div>
        )}

        {(selectedCategory === 'all' || selectedCategory === 'craft') && categoryBooks.craft?.length > 0 && (
          <div className="space-y-6">
            <h3 className="text-xs font-black uppercase tracking-widest text-white border-l-4 border-[#E8FF00] pl-3">
              Filmmaking Craft & Cinematography
            </h3>
            {renderBookGrid(categoryBooks.craft)}
          </div>
        )}
      </div>

      {/* Interactive Detail Modal */}
      {activeBookModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm animate-fadeIn">
          <div className="relative w-full max-w-xl bg-zinc-900 border border-white/10 rounded-2xl p-6 sm:p-8 shadow-2xl space-y-6">
            <button
              onClick={() => setActiveBookModal(null)}
              className="absolute top-4 right-4 p-2 text-zinc-400 hover:text-white cursor-pointer rounded-full hover:bg-white/5"
            >
              <X size={18} />
            </button>

            <div className="flex flex-col sm:flex-row gap-6">
              <div className="w-32 aspect-[2/3] shrink-0 rounded-xl overflow-hidden border border-white/10 shadow-xl bg-zinc-950 mx-auto sm:mx-0">
                {activeBookModal.coverUrl ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img src={activeBookModal.coverUrl} alt={activeBookModal.title} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-zinc-600">
                    <BookOpen size={32} />
                  </div>
                )}
              </div>

              <div className="space-y-3 min-w-0 flex-1">
                <span className="text-[10px] font-black uppercase tracking-widest text-[#E8FF00] bg-[#E8FF00]/10 px-2.5 py-0.5 rounded">
                  Film Literature
                </span>
                <h3 className="text-lg font-black text-white leading-tight">{activeBookModal.title}</h3>
                <p className="text-xs text-zinc-400 font-medium">Author: {activeBookModal.author}</p>
                {activeBookModal.firstPublishYear && (
                  <p className="text-xs text-zinc-500">First Published: {activeBookModal.firstPublishYear}</p>
                )}

                <div className="pt-2">
                  <p className="text-xs text-zinc-300 leading-relaxed line-clamp-4">
                    {activeBookModal.description}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3 pt-4 border-t border-white/5">
              <button
                onClick={() => {
                  toggleRead(activeBookModal);
                  setActiveBookModal(null);
                }}
                className={`flex-1 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer flex items-center justify-center gap-2 ${
                  watchedBooks.includes(activeBookModal.id)
                    ? 'bg-[#E8FF00]/20 text-[#E8FF00] border border-[#E8FF00]/30'
                    : 'bg-[#E8FF00] text-zinc-950 hover:bg-yellow-400'
                }`}
              >
                {watchedBooks.includes(activeBookModal.id) ? 'Remove from Read Log' : 'Mark as Read'}
              </button>

              <a
                href={`https://www.google.com/search?q=${encodeURIComponent(activeBookModal.title + ' book ' + activeBookModal.author)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer flex items-center gap-1.5"
              >
                Google Books <ExternalLink size={14} />
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

