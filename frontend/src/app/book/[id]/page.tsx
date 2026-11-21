export const dynamic = 'force-dynamic';

import { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { isCategoryEnabled } from '@/config/features';
import { BookDetailView } from '@/components/BookDetailView';
import { BookErrorState } from '@/components/BookErrorState';
import { cleanBookDescription, enhanceBookCover, CURATED_MASTERPIECE_BOOKS } from '@/lib/booksUtil';
import { getMediaCollection } from '@/lib/db';
import { NormalizedMediaItem } from '@/lib/types/mediaSchema';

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

function getGoogleApiKey(): string {
  return (
    process.env.GOOGLE_BOOKS_API_KEY ||
    process.env.YOUTUBE_API_KEY ||
    process.env.NEXT_PUBLIC_GOOGLE_BOOKS_API_KEY ||
    process.env.NEXT_PUBLIC_YOUTUBE_API_KEY ||
    ''
  );
}

function mapGoogleVolume(data: any, originalId: string): Book {
  const info = data.volumeInfo || {};
  const isbns = (info.industryIdentifiers || []).map((i: any) => i.identifier);
  const isbn = isbns[0] || null;

  const rawCover =
    info.imageLinks?.extraLarge ||
    info.imageLinks?.large ||
    info.imageLinks?.medium ||
    info.imageLinks?.thumbnail ||
    info.imageLinks?.smallThumbnail ||
    null;

  const coverUrl = enhanceBookCover(rawCover, isbn);
  const cleanDesc = cleanBookDescription(info.description);

  return {
    id: originalId,
    title: info.title || 'Unknown Title',
    authors: info.authors || ['Unknown Author'],
    publisher: info.publisher || 'Published Edition',
    publishedDate: info.publishedDate || '',
    description: cleanDesc,
    pageCount: info.pageCount || null,
    categories: info.categories || ['Literature'],
    coverUrl,
    previewLink: info.previewLink ? info.previewLink.replace(/^http:/, 'https:') : null,
    infoLink: info.infoLink ? info.infoLink.replace(/^http:/, 'https:') : null,
    buyLink: data.saleInfo?.buyLink || null,
    language: info.language || 'en',
    averageRating: info.averageRating || null,
    ratingsCount: info.ratingsCount || null,
  };
}

function mapOpenLibraryWork(olData: any, originalId: string, fallbackTitle?: string): Book {
  const coverId = olData.covers?.[0];
  const coverUrl = coverId
    ? `https://covers.openlibrary.org/b/id/${coverId}-L.jpg`
    : 'https://covers.openlibrary.org/b/id/10134704-L.jpg';
  const rawDesc =
    typeof olData.description === 'string'
      ? olData.description
      : olData.description?.value || '';
  const cleanDesc = cleanBookDescription(rawDesc);

  return {
    id: originalId,
    title: olData.title || fallbackTitle || 'Unknown Title',
    authors: ['Celebrated Author'],
    publisher: 'Open Library Edition',
    publishedDate: olData.created?.value ? olData.created.value.split('-')[0] : '2020',
    description: cleanDesc,
    pageCount: 320,
    categories: Array.isArray(olData.subjects) ? olData.subjects.slice(0, 5) : ['Literature'],
    coverUrl,
    previewLink: `https://openlibrary.org/works/${originalId.replace(/^(openlibrary-|ol-)(?:works-)?/, '')}`,
    infoLink: `https://openlibrary.org/works/${originalId.replace(/^(openlibrary-|ol-)(?:works-)?/, '')}`,
    buyLink: null,
    language: 'en',
    averageRating: 4.5,
    ratingsCount: 150,
  };
}

function mapNormalizedItemToBook(item: NormalizedMediaItem): Book {
  return {
    id: item.id,
    title: item.title,
    authors: item.creators.length > 0 ? item.creators : ['Verified Author'],
    publisher: item.creators[0] || 'CultPop Press',
    publishedDate: item.releaseDate || '',
    description: cleanBookDescription(item.extra?.description || ''),
    pageCount: item.extra?.pageCount || 320,
    categories: item.extra?.categories || ['Literature'],
    coverUrl: enhanceBookCover(item.cover),
    previewLink: null,
    infoLink: null,
    buyLink: null,
    language: 'en',
    averageRating: item.extra?.rating || 4.7,
    ratingsCount: 220,
    isComic: Boolean(item.extra?.isComic || item.source === 'comicvine'),
  };
}

async function fetchGoogleVolumeById(volumeId: string, originalId: string): Promise<Book | null> {
  const apiKey = getGoogleApiKey();
  const url = `https://www.googleapis.com/books/v1/volumes/${volumeId}${apiKey ? `?key=${apiKey}` : ''}`;
  try {
    const res = await fetch(url, { cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      if (data && data.id) {
        return mapGoogleVolume(data, originalId);
      }
    }
  } catch (err) {
    console.warn(`Google Books volume fetch failed for ${volumeId}:`, err);
  }
  return null;
}

async function searchGoogleBooks(query: string, originalId: string): Promise<Book | null> {
  const apiKey = getGoogleApiKey();
  const url = `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(query)}&maxResults=1${
    apiKey ? `&key=${apiKey}` : ''
  }`;
  try {
    const res = await fetch(url, { cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      if (data && Array.isArray(data.items) && data.items.length > 0) {
        return mapGoogleVolume(data.items[0], originalId);
      }
    }
  } catch (err) {
    console.warn(`Google Books search failed for ${query}:`, err);
  }
  return null;
}

async function fetchOpenLibraryWorkById(workKey: string, originalId: string): Promise<Book | null> {
  try {
    const cleanKey = workKey.replace(/^(openlibrary-|ol-)(?:works-)?/, '').replace(/^\/+/, '');
    const olRes = await fetch(`https://openlibrary.org/works/${cleanKey}.json`, { cache: 'no-store' });
    if (olRes.ok) {
      const olData = await olRes.json();
      if (olData && (olData.title || olData.key)) {
        return mapOpenLibraryWork(olData, originalId);
      }
    }
  } catch (err) {
    console.warn(`Open Library fetch failed for ${workKey}:`, err);
  }
  return null;
}

async function searchOpenLibrary(query: string, originalId: string): Promise<Book | null> {
  try {
    const url = `https://openlibrary.org/search.json?q=${encodeURIComponent(query)}&limit=1`;
    const res = await fetch(url, { cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      if (data && Array.isArray(data.docs) && data.docs.length > 0) {
        const doc = data.docs[0];
        const coverUrl = doc.cover_i
          ? `https://covers.openlibrary.org/b/id/${doc.cover_i}-L.jpg`
          : 'https://covers.openlibrary.org/b/id/10134704-L.jpg';

        return {
          id: originalId,
          title: doc.title || 'Unknown Title',
          authors: doc.author_name || ['Celebrated Author'],
          publisher: doc.publisher?.[0] || 'Open Library',
          publishedDate: doc.first_publish_year ? String(doc.first_publish_year) : '',
          description: cleanBookDescription(doc.first_sentence?.[0] || ''),
          pageCount: doc.number_of_pages_median || 320,
          categories: (doc.subject || []).slice(0, 5),
          coverUrl,
          previewLink: doc.key ? `https://openlibrary.org${doc.key}` : null,
          infoLink: doc.key ? `https://openlibrary.org${doc.key}` : null,
          buyLink: null,
          language: 'en',
          averageRating: doc.ratings_average ? Number(doc.ratings_average.toFixed(1)) : 4.5,
          ratingsCount: doc.ratings_count || 100,
        };
      }
    }
  } catch (err) {
    console.warn(`Open Library search failed for ${query}:`, err);
  }
  return null;
}

async function getBook(id: string): Promise<Book | null> {
  if (!id) return null;

  // ── Step 0: Check Curated Masterpiece Books (instant match) ────────────────
  const allCurated = [
    ...CURATED_MASTERPIECE_BOOKS.bestsellers,
    ...CURATED_MASTERPIECE_BOOKS.screenplays,
    ...CURATED_MASTERPIECE_BOOKS.comics,
    ...CURATED_MASTERPIECE_BOOKS.theory,
  ];

  const curatedMatch = allCurated.find((b) => b.id === id);
  if (curatedMatch) {
    return {
      id: curatedMatch.id,
      title: curatedMatch.title,
      authors: [curatedMatch.author],
      publisher: curatedMatch.publisher || 'Masterwork Edition',
      publishedDate: curatedMatch.firstPublishYear,
      description: curatedMatch.description,
      pageCount: curatedMatch.pageCount,
      categories: curatedMatch.subjects,
      coverUrl: curatedMatch.coverUrl,
      previewLink: null,
      infoLink: null,
      buyLink: null,
      language: 'en',
      averageRating: curatedMatch.rating || 4.8,
      ratingsCount: 250,
      isComic: curatedMatch.isComic || false,
    };
  }

  // ── Step 1: Check Local Synced MongoDB media_books Collection ──────────────
  let dbItem: NormalizedMediaItem | null = null;
  try {
    const collection = await getMediaCollection('books');
    dbItem = await collection.findOne({ id });
  } catch (dbErr) {
    console.warn('MongoDB media_books lookup failed:', dbErr);
  }

  // ── Step 2: Resolve by Source-Prefixed ID with Mutual Fallback ──────────────

  // A. Google Books: 'google-' or 'googlebooks-'
  if (id.startsWith('google-') || id.startsWith('googlebooks-')) {
    const rawVolumeId = id.replace(/^(googlebooks-|google-)/i, '');
    const googleBook = await fetchGoogleVolumeById(rawVolumeId, id);
    if (googleBook) return googleBook;

    // Fallback: If DB has metadata or Open Library search
    if (dbItem?.title) {
      const openLibFallback = await searchOpenLibrary(dbItem.title, id);
      if (openLibFallback) return openLibFallback;
    }
    if (dbItem) return mapNormalizedItemToBook(dbItem);
  }

  // B. Comic Vine: 'comicvine-' or 'cv-'
  if (id.startsWith('comicvine-') || id.startsWith('cv-')) {
    try {
      const { fetchComicVineDetails } = await import('@/lib/services/comicVineService');
      const comic = await fetchComicVineDetails(id);
      if (comic) {
        return {
          ...comic,
          id,
          isComic: true,
          coverUrl: enhanceBookCover(comic.coverUrl),
          description: cleanBookDescription(comic.description),
        };
      }
    } catch (cvErr) {
      console.warn('Comic Vine detail fetch failed:', cvErr);
    }

    // Fallback: Check DB item or search Google Books
    if (dbItem?.title) {
      const googleFallback = await searchGoogleBooks(dbItem.title, id);
      if (googleFallback) return { ...googleFallback, isComic: true };
    }
    if (dbItem) return mapNormalizedItemToBook(dbItem);
  }

  // C. NYT Bestsellers: 'nyt-'
  if (id.startsWith('nyt-')) {
    const rawKey = id.replace(/^nyt-/i, '');
    // If rawKey is numeric (ISBN-10 or ISBN-13)
    const isIsbn = /^\d{9,13}[0-9X]?$/i.test(rawKey);

    if (isIsbn) {
      const googleBook = await searchGoogleBooks(`isbn:${rawKey}`, id);
      if (googleBook) return googleBook;

      const olBook = await searchOpenLibrary(`isbn:${rawKey}`, id);
      if (olBook) return olBook;
    } else {
      // Title slug fallback
      const readableTitle = dbItem?.title || rawKey.replace(/-/g, ' ');
      const googleBook = await searchGoogleBooks(`intitle:${readableTitle}`, id);
      if (googleBook) return googleBook;

      const olBook = await searchOpenLibrary(readableTitle, id);
      if (olBook) return olBook;
    }

    // Fallback to synced database item
    if (dbItem) return mapNormalizedItemToBook(dbItem);
  }

  // D. Open Library: 'openlibrary-' or 'ol-'
  if (id.startsWith('openlibrary-') || id.startsWith('ol-')) {
    const rawWorkKey = id.replace(/^(openlibrary-|ol-)(?:works-)?/i, '');
    const olBook = await fetchOpenLibraryWorkById(rawWorkKey, id);
    if (olBook) return olBook;

    // Fallback to Google Books search
    const searchTarget = dbItem?.title || rawWorkKey.replace(/-/g, ' ');
    const googleFallback = await searchGoogleBooks(searchTarget, id);
    if (googleFallback) return googleFallback;

    if (dbItem) return mapNormalizedItemToBook(dbItem);
  }

  // ── Step 3: Generic Unprefixed ID Fallbacks ─────────────────────────────────
  // If id is not prefixed, try direct volume ID on Google Books
  const directGoogle = await fetchGoogleVolumeById(id, id);
  if (directGoogle) return directGoogle;

  // Try Open Library works
  const directOl = await fetchOpenLibraryWorkById(id, id);
  if (directOl) return directOl;

  // Check if DB stored it
  if (dbItem) return mapNormalizedItemToBook(dbItem);

  // Final search fallback on Google Books
  const searchGoogle = await searchGoogleBooks(id.replace(/-/g, ' '), id);
  if (searchGoogle) return searchGoogle;

  return null;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const book = await getBook(id);
  if (!book) {
    return {
      title: 'Book Details Unavailable — CultPop',
      description: 'The requested book or graphic novel details could not be found on CultPop.',
    };
  }

  const titleText = `${book.title} — CultPop`;
  const descText =
    book.description.slice(0, 160) || `Read details and logs for ${book.title} on CultPop.`;
  const ogImageUrl = book.coverUrl || undefined;

  return {
    title: titleText,
    description: descText,
    openGraph: {
      title: titleText,
      description: descText,
      images: ogImageUrl ? [{ url: ogImageUrl }] : [],
      type: 'book',
    },
    twitter: {
      card: 'summary',
      title: titleText,
      description: descText,
      images: ogImageUrl ? [ogImageUrl] : [],
    },
  };
}

export default async function BookPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  if (!isCategoryEnabled('books')) {
    redirect('/');
  }

  const { id } = await params;
  const book = await getBook(id);

  if (!book) {
    return <BookErrorState id={id} />;
  }

  return <BookDetailView book={book} />;
}
