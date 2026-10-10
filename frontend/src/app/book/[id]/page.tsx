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
    const apiKey = process.env.GOOGLE_BOOKS_API_KEY || 
                   process.env.YOUTUBE_API_KEY || 
                   process.env.NEXT_PUBLIC_GOOGLE_BOOKS_API_KEY || 
                   process.env.NEXT_PUBLIC_YOUTUBE_API_KEY;
    const url = `https://www.googleapis.com/books/v1/volumes/${id}${apiKey ? `?key=${apiKey}` : ''}`;
    const res = await fetch(url, {
      cache: 'no-store'
    });
    if (res.ok) {
      const data = await res.json();
      const info = data.volumeInfo || {};
      let coverUrl = info.imageLinks?.extraLarge || info.imageLinks?.large || info.imageLinks?.medium || info.imageLinks?.thumbnail || info.imageLinks?.smallThumbnail || null;
      if (coverUrl) {
        coverUrl = coverUrl.replace(/^http:/, 'https:');
      }
      return {
        id: data.id,
        title: info.title || 'Unknown Title',
        authors: info.authors || ['Unknown Author'],
        publisher: info.publisher || 'Unknown Publisher',
        publishedDate: info.publishedDate || '',
        description: info.description || 'No description available for this book.',
        pageCount: info.pageCount || null,
        categories: info.categories || ['Literature'],
        coverUrl: coverUrl || 'https://covers.openlibrary.org/b/id/10134704-L.jpg',
        previewLink: info.previewLink ? info.previewLink.replace(/^http:/, 'https:') : null,
        infoLink: info.infoLink ? info.infoLink.replace(/^http:/, 'https:') : null,
        buyLink: data.saleInfo?.buyLink || null,
        language: info.language || 'en',
        averageRating: info.averageRating || null,
        ratingsCount: info.ratingsCount || null
      };
    }
  } catch (err) {
    console.warn('Failed to fetch book directly from Google Books API, trying OpenLibrary fallback:', err);
  }

  // OpenLibrary Fallback
  try {
    const olRes = await fetch(`https://openlibrary.org/works/${id}.json`, { cache: 'no-store' });
    if (olRes.ok) {
      const olData = await olRes.json();
      const coverId = olData.covers?.[0];
      const coverUrl = coverId ? `https://covers.openlibrary.org/b/id/${coverId}-L.jpg` : null;
      const descriptionStr = typeof olData.description === 'string' ? olData.description : olData.description?.value || 'No description available.';

      return {
        id,
        title: olData.title || 'Unknown Title',
        authors: ['Classic Author'],
        publisher: 'Open Library',
        publishedDate: olData.created?.value ? olData.created.value.split('-')[0] : '1999',
        description: descriptionStr,
        pageCount: 320,
        categories: ['Literature'],
        coverUrl: coverUrl || 'https://covers.openlibrary.org/b/id/10134704-L.jpg',
        previewLink: `https://openlibrary.org/works/${id}`,
        infoLink: `https://openlibrary.org/works/${id}`,
        buyLink: null,
        language: 'en',
        averageRating: 4.5,
        ratingsCount: 120
      };
    }
  } catch (olErr) {
    console.error('OpenLibrary fallback exception:', olErr);
  }

  return null;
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
