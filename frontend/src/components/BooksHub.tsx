'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Search, BookOpen, Check, Bookmark } from 'lucide-react';
import toast from 'react-hot-toast';

interface Book {
  id: string;
  title: string;
  author: string;
  coverUrl: string | null;
  firstPublishYear: string;
  subjects: string[];
}

export function BooksHub() {
  const [searchQuery, setSearchQuery] = useState('');
  const [books, setBooks] = useState<Book[]>([]);
  const [categoryBooks, setCategoryBooks] = useState<Record<string, Book[]>>({});
  const [loading, setLoading] = useState(false);
  const [watchedBooks, setWatchedBooks] = useState<string[]>([]);

  useEffect(() => {
    // Load local read books list
    const stored = localStorage.getItem('watched_books');
    if (stored) {
      try {
        setWatchedBooks(JSON.parse(stored));
      } catch {}
    }

    // Load initial curated categories
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    setLoading(true);
    try {
      const categories = {
        screenplays: 'screenplay film',
        history: 'film history criticism',
        directors: 'filmmaker biography'
      };

      const results: Record<string, Book[]> = {};
      for (const [key, q] of Object.entries(categories)) {
        const res = await fetch(`/api/books/search?q=${encodeURIComponent(q)}`);
        if (res.ok) {
          const json = await res.json();
          results[key] = json.results || [];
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
    setLoading(true);
    try {
      const res = await fetch(`/api/books/search?q=${encodeURIComponent(searchQuery)}`);
      if (res.ok) {
        const json = await res.json();
        setBooks(json.results || []);
      }
    } catch (e) {
      toast.error('Failed to search books');
    } finally {
      setLoading(false);
    }
  };

  const toggleRead = (book: Book) => {
    const list = JSON.parse(localStorage.getItem('watched_books') || '[]');
    let updated;
    if (watchedBooks.includes(book.id)) {
      updated = list.filter((id: string) => id !== book.id);
      toast.success('Removed book from read list');
    } else {
      updated = [...list, book.id];
      toast.success('Marked book as read');
    }
    localStorage.setItem('watched_books', JSON.stringify(updated));
    setWatchedBooks(updated);
    window.dispatchEvent(new Event('storage'));
  };

  const renderBookGrid = (list: Book[]) => {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-6">
        {list.map((book) => {
          const isRead = watchedBooks.includes(book.id);
          return (
            <div key={book.id} className="group relative flex flex-col justify-between bg-zinc-900/30 border border-white/5 hover:border-white/10 rounded-xl p-3 transition-all duration-300">
              <div className="space-y-3">
                <Link href={`/book/${book.id}`} className="block space-y-3 cursor-pointer">
                  {/* Cover Image */}
                  <div className="aspect-[2/3] w-full rounded-lg overflow-hidden bg-black/40 relative border border-white/5">
                    {book.coverUrl ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={book.coverUrl}
                        alt={book.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center">
                        <BookOpen className="w-8 h-8 text-zinc-600 mb-2" />
                        <span className="text-[10px] font-bold text-zinc-500 uppercase line-clamp-3">{book.title}</span>
                      </div>
                    )}
                  </div>

                  {/* Metadata */}
                  <div>
                    <h4 className="font-bold text-white text-xs truncate group-hover:text-[#E8FF00] transition-colors" title={book.title}>
                      {book.title}
                    </h4>
                    <p className="text-[10px] text-zinc-400 truncate mt-0.5" title={book.author}>
                      {book.author}
                    </p>
                    {book.firstPublishYear && (
                      <span className="text-[9px] font-bold text-zinc-600 block mt-1">
                        {book.firstPublishYear}
                      </span>
                    )}
                  </div>
                </Link>

                {/* Read Overlay Trigger */}
                <button
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    toggleRead(book);
                  }}
                  className={`absolute top-5 right-5 p-1.5 rounded-full border backdrop-blur-md transition-all cursor-pointer z-10 ${
                    isRead
                      ? 'bg-[#E8FF00] border-[#E8FF00] text-black'
                      : 'bg-black/60 border-white/10 text-white hover:bg-black/80 hover:scale-105'
                  }`}
                  title={isRead ? 'Mark as Unread' : 'Mark as Read'}
                >
                  {isRead ? <Check size={12} strokeWidth={3} /> : <Bookmark size={12} />}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="max-w-[2000px] mx-auto px-6 sm:px-8 lg:px-16 py-8 space-y-12">
      {/* Search Bar */}
      <div className="max-w-xl mx-auto">
        <form onSubmit={handleSearch} className="relative">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search films books, screenplays, and directors..."
            className="w-full bg-zinc-900/50 border border-white/5 focus:border-[#E8FF00]/50 rounded-full py-3 pl-12 pr-6 text-sm text-white placeholder-zinc-500 outline-none transition-colors"
          />
          <Search className="absolute left-4 top-3.5 w-4 h-4 text-zinc-500" />
        </form>
      </div>

      {loading && books.length === 0 && (
        <div className="py-12 flex flex-col items-center justify-center gap-4">
          <div className="w-10 h-10 rounded-full border-2 border-t-[#E8FF00] border-zinc-800 animate-spin" />
          <span className="text-[10px] uppercase tracking-widest text-zinc-500 font-bold">Querying Google Books</span>
        </div>
      )}

      {/* Search Results */}
      {books.length > 0 && (
        <div className="space-y-6">
          <div className="flex justify-between items-center border-b border-white/5 pb-3">
            <h3 className="text-xs font-black uppercase tracking-widest text-white">Search Results</h3>
            <button
              onClick={() => {
                setBooks([]);
                setSearchQuery('');
              }}
              className="text-[10px] font-bold uppercase text-zinc-500 hover:text-white transition-colors"
            >
              Clear Results
            </button>
          </div>
          {renderBookGrid(books)}
        </div>
      )}

      {/* Curated Categories */}
      {books.length === 0 && (
        <div className="space-y-12">
          {/* Category: Screenplays */}
          {categoryBooks.screenplays?.length > 0 && (
            <div className="space-y-6">
              <h3 className="text-xs font-black uppercase tracking-widest text-white border-l-4 border-[#E8FF00] pl-3">
                Screenplays & Scripts
              </h3>
              {renderBookGrid(categoryBooks.screenplays)}
            </div>
          )}

          {/* Category: Cinema History & Criticism */}
          {categoryBooks.history?.length > 0 && (
            <div className="space-y-6">
              <h3 className="text-xs font-black uppercase tracking-widest text-white border-l-4 border-[#E8FF00] pl-3">
                Film History & Theory
              </h3>
              {renderBookGrid(categoryBooks.history)}
            </div>
          )}

          {/* Category: Directors & Filmmakers */}
          {categoryBooks.directors?.length > 0 && (
            <div className="space-y-6">
              <h3 className="text-xs font-black uppercase tracking-widest text-white border-l-4 border-[#E8FF00] pl-3">
                Biographies & Interviews
              </h3>
              {renderBookGrid(categoryBooks.directors)}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
