'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { BookOpen, Check, Bookmark } from 'lucide-react';
import toast from 'react-hot-toast';

interface Book {
  id: string;
  title: string;
  author: string;
  coverUrl: string | null;
  firstPublishYear: string;
  subjects: string[];
}

export function AuthorClientLayout({ initialBooks }: { initialBooks: Book[] }) {
  const [watchedBooks, setWatchedBooks] = useState<string[]>([]);

  useEffect(() => {
    const stored = localStorage.getItem('watched_books');
    if (stored) {
      try {
        setWatchedBooks(JSON.parse(stored));
      } catch {}
    }
  }, []);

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

  if (initialBooks.length === 0) {
    return (
      <div className="py-16 text-center text-zinc-500 text-sm">
        No books found for this author.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-6">
      {initialBooks.map((book) => {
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
}
