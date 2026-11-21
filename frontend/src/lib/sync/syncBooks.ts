import { z } from 'zod';
import { fetchWithRetry } from '../apiClient';
import { NormalizedMediaItem } from '../types/mediaSchema';
import { upsertNormalizedMedia } from '../db';
import { fetchPopularComicReleases } from '../services/comicVineService';

// ─── NYT Bestsellers Schemas ──────────────────────────────────────────────────
const NYTBookSchema = z.object({
  rank: z.number(),
  title: z.string(),
  author: z.string(),
  description: z.string().optional(),
  book_image: z.string().optional(),
  primary_isbn13: z.string().optional(),
});

const NYTResponseSchema = z.object({
  results: z.object({
    books: z.array(NYTBookSchema),
  }),
});

// ─── Google Books Schemas ─────────────────────────────────────────────────────
const GoogleBookVolumeSchema = z.object({
  id: z.string(),
  volumeInfo: z.object({
    title: z.string(),
    authors: z.array(z.string()).optional(),
    publishedDate: z.string().optional(),
    description: z.string().optional(),
    imageLinks: z
      .object({
        thumbnail: z.string().optional(),
        smallThumbnail: z.string().optional(),
      })
      .optional(),
    categories: z.array(z.string()).optional(),
    averageRating: z.number().optional(),
    pageCount: z.number().optional(),
  }),
});

const GoogleBooksResponseSchema = z.object({
  items: z.array(GoogleBookVolumeSchema).optional(),
});

// ─── Open Library Schemas (Fallback) ──────────────────────────────────────────
const OpenLibraryWorkSchema = z.object({
  key: z.string(),
  title: z.string(),
  author_name: z.array(z.string()).optional(),
  first_publish_year: z.number().optional(),
  cover_i: z.number().optional(),
});

const OpenLibraryTrendingSchema = z.object({
  works: z.array(OpenLibraryWorkSchema).optional(),
});

/**
 * Fetch and normalize NYT Bestsellers
 */
export async function syncNYTBestsellers(): Promise<NormalizedMediaItem[]> {
  const apiKey = process.env.NYT_API_KEY;
  if (!apiKey) {
    return [];
  }

  const items: NormalizedMediaItem[] = [];
  try {
    const url = `https://api.nytimes.com/svc/books/v3/lists/current/hardcover-fiction.json?api-key=${apiKey}`;
    const data = await fetchWithRetry(
      url,
      { timeoutMs: 6000, source: 'nyt-bestsellers' },
      NYTResponseSchema
    );

    (data.results.books || []).forEach((b) => {
      items.push({
        id: `nyt-${b.primary_isbn13 || b.title.toLowerCase().replace(/[^a-z0-9]/g, '-')}`,
        source: 'nyt',
        title: b.title,
        creators: [b.author],
        cover: b.book_image || '',
        releaseDate: '',
        rank: b.rank,
        chart: 'bestsellers',
        region: 'us',
        fetchedAt: new Date(),
        extra: {
          isbn: b.primary_isbn13,
          description: b.description,
        },
      });
    });
  } catch (err) {
    console.warn('NYT Bestsellers sync warning:', err);
  }

  return items;
}

/**
 * Fetch Google Books with `fields` param, falling back automatically to Open Library
 */
export async function syncGoogleBooksTrending(): Promise<NormalizedMediaItem[]> {
  const items: NormalizedMediaItem[] = [];
  const apiKey =
    process.env.GOOGLE_BOOKS_API_KEY ||
    process.env.NEXT_PUBLIC_GOOGLE_BOOKS_API_KEY ||
    '';

  let success = false;

  if (apiKey) {
    try {
      // Use query with optimized `fields` param per instructions
      const fields = encodeURIComponent(
        'items(id,volumeInfo(title,authors,publishedDate,description,imageLinks,categories,averageRating,pageCount))'
      );
      const url = `https://www.googleapis.com/books/v1/volumes?q=subject:fiction+orderBy=newest&maxResults=30&fields=${fields}&key=${apiKey}`;

      const data = await fetchWithRetry(
        url,
        { timeoutMs: 7000, source: 'google-books-api' },
        GoogleBooksResponseSchema
      );

      (data.items || []).forEach((item, idx) => {
        const info = item.volumeInfo;
        const thumbnail = info.imageLinks?.thumbnail || info.imageLinks?.smallThumbnail || '';
        const secureCover = thumbnail.replace(/^http:\/\//i, 'https://');

        items.push({
          id: `googlebooks-${item.id}`,
          source: 'googlebooks',
          title: info.title,
          creators: info.authors || ['Unknown Author'],
          cover: secureCover,
          releaseDate: info.publishedDate || '',
          rank: idx + 1,
          chart: 'trending-books',
          region: 'global',
          fetchedAt: new Date(),
          extra: {
            googleBooksId: item.id,
            description: info.description,
            categories: info.categories || [],
            pageCount: info.pageCount,
            rating: info.averageRating,
          },
        });
      });

      if (items.length > 0) {
        success = true;
      }
    } catch (err) {
      console.warn('Google Books sync failed, falling back to Open Library:', err);
    }
  }

  // Automatic Fallback to Open Library if Google Books is unavailable or empty
  if (!success || items.length === 0) {
    try {
      const openLibUrl = 'https://openlibrary.org/trending/daily.json';
      const openLibData = await fetchWithRetry(
        openLibUrl,
        { timeoutMs: 7000, source: 'open-library-trending' },
        OpenLibraryTrendingSchema
      );

      (openLibData.works || []).slice(0, 30).forEach((work, idx) => {
        const coverUrl = work.cover_i
          ? `https://covers.openlibrary.org/b/id/${work.cover_i}-L.jpg`
          : '';

        items.push({
          id: `openlibrary-${work.key.replace(/\//g, '-')}`,
          source: 'openlibrary',
          title: work.title,
          creators: work.author_name || ['Unknown Author'],
          cover: coverUrl,
          releaseDate: work.first_publish_year ? String(work.first_publish_year) : '',
          rank: idx + 1,
          chart: 'trending-books',
          region: 'global',
          fetchedAt: new Date(),
          extra: {
            openLibraryKey: work.key,
          },
        });
      });
    } catch (fallbackErr) {
      console.warn('Open Library fallback sync warning:', fallbackErr);
    }
  }

  return items;
}

/**
 * Fetch and normalize Popular Comics from Comic Vine
 */
export async function syncComicVineComics(): Promise<NormalizedMediaItem[]> {
  const items: NormalizedMediaItem[] = [];

  try {
    const rawComics = await fetchPopularComicReleases(24, true);
    rawComics.forEach((c, idx) => {
      items.push({
        id: `comicvine-${c.id}`,
        source: 'comicvine',
        title: c.title,
        creators: [c.publisher || 'Comic Vine Verified'],
        cover: c.coverUrl || '',
        releaseDate: c.year ? String(c.year) : '',
        rank: idx + 1,
        chart: 'popular-comics',
        region: 'global',
        fetchedAt: new Date(),
        extra: {
          comicVineId: c.id,
          seriesName: c.seriesName,
          issueNumber: c.issueNumber,
          description: c.deck || c.description,
          isComic: true,
        },
      });
    });
  } catch (err) {
    console.warn('Comic Vine sync warning:', err);
  }

  return items;
}

/**
 * Main Books Sync Entry Point: NYT, Google Books (w/ Open Library fallback), Comic Vine
 * and stores normalized rows in DB.
 */
export async function syncAllBooks(): Promise<{
  totalSynced: number;
  nytCount: number;
  booksCount: number;
  comicsCount: number;
}> {
  const [nytItems, booksItems, comicsItems] = await Promise.all([
    syncNYTBestsellers(),
    syncGoogleBooksTrending(),
    syncComicVineComics(),
  ]);

  const allItems: NormalizedMediaItem[] = [...nytItems, ...booksItems, ...comicsItems];

  if (allItems.length > 0) {
    await upsertNormalizedMedia('books', allItems);
  }

  return {
    totalSynced: allItems.length,
    nytCount: nytItems.length,
    booksCount: booksItems.length,
    comicsCount: comicsItems.length,
  };
}

