import { NextRequest, NextResponse } from 'next/server';
import { MediaItem } from '@/types/media';
import { cleanBookDescription, enhanceBookCover, CURATED_MASTERPIECE_BOOKS } from '@/lib/booksUtil';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const q = (searchParams.get('q') || '').trim();
    if (!q) {
      return NextResponse.json({ results: [] });
    }

    const apiKey = process.env.GOOGLE_BOOKS_API_KEY ||
                   process.env.YOUTUBE_API_KEY ||
                   process.env.NEXT_PUBLIC_GOOGLE_BOOKS_API_KEY ||
                   process.env.NEXT_PUBLIC_YOUTUBE_API_KEY;

    // Fetch from Google Books and Comic Vine in parallel
    const [googleRes, cvResults] = await Promise.all([
      fetch(
        `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(q)}&printType=books&maxResults=12${apiKey ? `&key=${apiKey}` : ''}`,
        { cache: 'no-store' }
      ).catch(() => null),
      (async () => {
        try {
          const { searchComicVine } = await import('@/lib/services/comicVineService');
          return await searchComicVine(q, 6);
        } catch {
          return [];
        }
      })()
    ]);

    let results: MediaItem[] = [];

    // 1. Process Google Books results with noise filtering
    if (googleRes && googleRes.ok) {
      const data = await googleRes.json();
      results = (data.items || [])
        .filter((item: any) => {
          const title = (item.volumeInfo?.title || '').toLowerCase();
          // Filter study guides, workbooks, test prep pamphlets
          return (
            !title.startsWith('summary of') &&
            !title.startsWith('study guide:') &&
            !title.startsWith('workbook for') &&
            !title.includes('teacher guide') &&
            !title.includes('cliffnotes')
          );
        })
        .map((item: any): MediaItem => {
          const info = item.volumeInfo || {};
          const isbns = (info.industryIdentifiers || []).map((id: any) => id.identifier);
          const isbn = isbns[0] || null;

          let rawCover = info.imageLinks?.extraLarge ||
                         info.imageLinks?.large ||
                         info.imageLinks?.medium ||
                         info.imageLinks?.thumbnail ||
                         info.imageLinks?.smallThumbnail || null;

          const coverUrl = enhanceBookCover(rawCover, isbn);
          const authors = info.authors || (info.author ? [info.author] : ['Unknown Author']);
          const year = info.publishedDate ? info.publishedDate.split('-')[0] : undefined;
          const cleanDesc = cleanBookDescription(info.description);

          return {
            id: String(item.id),
            type: 'book',
            title: info.title || 'Unknown Title',
            year,
            coverUrl,
            creators: authors,
            externalIds: { googleBooks: item.id },
            externalRating: info.averageRating ? { source: 'Google Books', value: info.averageRating } : undefined,
            overview: cleanDesc,
            genres: info.categories || ['Literature'],
            // Backward compatibility
            author: authors[0] || 'Unknown Author',
            firstPublishYear: year || '',
            subjects: (info.categories || ['Literature']).slice(0, 3)
          } as MediaItem;
        });
    }

    // 2. Interleave Comic Vine graphic novels
    if (cvResults && cvResults.length > 0) {
      const comicMediaItems: MediaItem[] = cvResults.map(cv => ({
        id: cv.id,
        type: 'book',
        title: cv.title,
        year: cv.year,
        coverUrl: enhanceBookCover(cv.coverUrl),
        creators: cv.creators,
        externalRating: { source: 'Comic Vine', value: 4.8 },
        overview: cleanBookDescription(cv.description || cv.deck),
        genres: ['Comics & Graphic Novels', cv.seriesName],
        author: cv.publisher || 'Comic Vine Verified',
        firstPublishYear: cv.year || '',
        subjects: ['Comics', 'Graphic Novels', cv.seriesName]
      } as MediaItem));

      results = [...comicMediaItems, ...results];
    }

    // 3. Fallback search against curated list if external searches returned empty
    if (results.length === 0) {
      const qLower = q.toLowerCase();
      const allCurated = [
        ...CURATED_MASTERPIECE_BOOKS.bestsellers,
        ...CURATED_MASTERPIECE_BOOKS.screenplays,
        ...CURATED_MASTERPIECE_BOOKS.comics,
        ...CURATED_MASTERPIECE_BOOKS.theory
      ];

      const matchedCurated = allCurated.filter(b =>
        b.title.toLowerCase().includes(qLower) ||
        b.author.toLowerCase().includes(qLower) ||
        b.subjects.some(s => s.toLowerCase().includes(qLower))
      );

      results = matchedCurated.map(b => ({
        id: b.id,
        type: 'book',
        title: b.title,
        year: b.firstPublishYear,
        coverUrl: b.coverUrl,
        creators: [b.author],
        externalRating: b.rating ? { source: 'CultPop', value: b.rating } : undefined,
        overview: b.description,
        genres: b.subjects,
        author: b.author,
        firstPublishYear: b.firstPublishYear,
        subjects: b.subjects
      } as MediaItem));
    }

    return NextResponse.json({ results });
  } catch (error: any) {
    console.warn('Books Search API error:', error);
    return NextResponse.json({ results: [] });
  }
}
