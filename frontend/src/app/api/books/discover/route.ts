import { NextRequest, NextResponse } from 'next/server';
import {
  CURATED_MASTERPIECE_BOOKS,
  BookItem,
  cleanBookDescription,
  enhanceBookCover,
} from '@/lib/booksUtil';
import { getNormalizedMedia } from '@/lib/db';
import { syncAllBooks } from '@/lib/sync/syncBooks';
import { NormalizedMediaItem } from '@/lib/types/mediaSchema';

function mapNormalizedToBookItem(item: NormalizedMediaItem): BookItem {
  return {
    id: item.id,
    title: item.title,
    author: item.creators.join(', ') || 'Verified Author',
    coverUrl: enhanceBookCover(item.cover),
    firstPublishYear: item.releaseDate ? item.releaseDate.split('-')[0] : '2024',
    subjects: item.extra?.categories || ['Literature', 'Bestseller'],
    description: cleanBookDescription(item.extra?.description || ''),
    pageCount: item.extra?.pageCount || 320,
    isComic: item.extra?.isComic || item.source === 'comicvine',
    rating: item.extra?.rating || 4.7,
    publisher: item.creators[0] || 'CultPop Press',
    seriesName: item.extra?.seriesName,
    issueNumber: item.extra?.issueNumber,
  };
}

export async function GET(request: NextRequest) {
  try {
    // 1. Read synced normalized rows from DB (Phase 1 Data Layer)
    let dbBooks = await getNormalizedMedia('books', { limit: 100 });

    if (!dbBooks || dbBooks.length === 0) {
      console.log('MongoDB media_books is empty. Triggering initial books sync...');
      await syncAllBooks();
      dbBooks = await getNormalizedMedia('books', { limit: 100 });
    }

    if (dbBooks && dbBooks.length > 0) {
      const bestsellersItems = dbBooks.filter(
        (b) => b.chart === 'bestsellers' || b.chart === 'trending-books'
      );
      const comicsItems = dbBooks.filter(
        (b) => b.chart === 'popular-comics' || b.source === 'comicvine'
      );

      const bestsellers =
        bestsellersItems.length > 0
          ? bestsellersItems.map(mapNormalizedToBookItem)
          : CURATED_MASTERPIECE_BOOKS.bestsellers;

      const comics =
        comicsItems.length > 0
          ? [
              ...comicsItems.map(mapNormalizedToBookItem),
              ...CURATED_MASTERPIECE_BOOKS.comics,
            ]
          : CURATED_MASTERPIECE_BOOKS.comics;

      return NextResponse.json({
        bestsellers,
        screenplays: CURATED_MASTERPIECE_BOOKS.screenplays,
        theory: CURATED_MASTERPIECE_BOOKS.theory,
        comics,
      });
    }
  } catch (dbErr) {
    console.warn('MongoDB books read error, falling back to curated:', dbErr);
  }

  // Fallback to Curated Masterpieces if DB is temporarily unreachable
  return NextResponse.json({
    bestsellers: CURATED_MASTERPIECE_BOOKS.bestsellers,
    screenplays: CURATED_MASTERPIECE_BOOKS.screenplays,
    theory: CURATED_MASTERPIECE_BOOKS.theory,
    comics: CURATED_MASTERPIECE_BOOKS.comics,
  });
}
