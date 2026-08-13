import { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import { API_URL } from '@/lib/config';
import { BookDetailView } from '@/components/BookDetailView';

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

async function getBook(id: string): Promise<Book | null> {
  try {
    const res = await fetch(`${API_URL}/api/books/${id}`, {
      cache: 'no-store'
    });
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const book = await getBook(id);
  if (!book) return { title: 'Book Not Found - CultPop' };

  const titleText = `${book.title} - CultPop`;
  const descText = book.description.replace(/<[^>]*>/g, '').slice(0, 160) || `Read details of ${book.title} on CultPop.`;
  const ogImageUrl = book.coverUrl || undefined;

  return {
    title: titleText,
    description: descText,
    openGraph: {
      title: titleText,
      description: descText,
      images: ogImageUrl ? [{ url: ogImageUrl }] : [],
      type: 'book'
    },
    twitter: {
      card: 'summary',
      title: titleText,
      description: descText,
      images: ogImageUrl ? [ogImageUrl] : []
    }
  };
}

export default async function BookPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const book = await getBook(id);

  if (!book) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen text-white/50 text-xl gap-4">
        <span>Book details not found.</span>
        <Link href="/" className="px-4 py-2 bg-zinc-900 border border-white/10 rounded-lg text-sm text-white hover:bg-zinc-800 transition-colors">
          Go Home
        </Link>
      </div>
    );
  }

  return <BookDetailView book={book} />;
}
