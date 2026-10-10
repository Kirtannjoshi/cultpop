import { NextRequest, NextResponse } from 'next/server';
import { MediaItem } from '@/types/media';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get('q') || '';
    if (!q.trim()) {
      return NextResponse.json({ results: [] });
    }

    const res = await fetch(`https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(q)}&maxResults=12`, { cache: 'no-store' });
    let results: MediaItem[] = [];
    if (res.ok) {
      const data = await res.json();
      results = (data.items || []).map((item: any): MediaItem => {
        const info = item.volumeInfo || {};
        let coverUrl = info.imageLinks?.thumbnail || info.imageLinks?.smallThumbnail || undefined;
        if (coverUrl) {
          coverUrl = coverUrl.replace(/^http:/, 'https:');
        }
        const authors = info.authors || (info.author ? [info.author] : []);
        const year = info.publishedDate ? info.publishedDate.split('-')[0] : undefined;

        return {
          id: String(item.id),
          type: 'book',
          title: info.title || 'Unknown Title',
          year,
          coverUrl,
          creators: authors,
          externalIds: { googleBooks: item.id },
          externalRating: info.averageRating ? { source: 'Google Books', value: info.averageRating } : undefined,
          overview: info.description,
          genres: info.categories,
          // Legacy backward compatibility
          author: authors[0] || 'Unknown Author',
          firstPublishYear: year || '',
          subjects: info.categories ? info.categories.slice(0, 3) : []
        } as MediaItem;
      });
    }

    return NextResponse.json({ results });
  } catch (error: any) {
    console.error('Books Search API error:', error);
    return NextResponse.json({ results: [] });
  }
}
