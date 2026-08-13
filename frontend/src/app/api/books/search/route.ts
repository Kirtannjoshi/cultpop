import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get('q') || '';
    if (!q.trim()) {
      return NextResponse.json({ results: [] });
    }

    const res = await fetch(`https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(q)}&maxResults=12`, { cache: 'no-store' });
    let results = [];
    if (res.ok) {
      const data = await res.json();
      results = (data.items || []).map((item: any) => {
        const info = item.volumeInfo || {};
        const coverUrl = info.imageLinks?.thumbnail || info.imageLinks?.smallThumbnail || null;
        return {
          id: item.id,
          title: info.title || 'Unknown Title',
          author: info.authors ? info.authors[0] : 'Unknown Author',
          coverUrl,
          firstPublishYear: info.publishedDate ? info.publishedDate.split('-')[0] : '',
          subjects: info.categories ? info.categories.slice(0, 3) : []
        };
      });
    }

    return NextResponse.json({ results });
  } catch (error: any) {
    console.error('Books Search API error:', error);
    return NextResponse.json({ results: [] });
  }
}
