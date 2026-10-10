import { NextRequest, NextResponse } from 'next/server';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    if (!id) {
      return NextResponse.json({ error: 'Book ID is required' }, { status: 400 });
    }

    // 1. Try Google Books API
    try {
      const apiKey = process.env.GOOGLE_BOOKS_API_KEY || process.env.YOUTUBE_API_KEY || process.env.NEXT_PUBLIC_GOOGLE_BOOKS_API_KEY;
      const url = `https://www.googleapis.com/books/v1/volumes/${id}${apiKey ? `?key=${apiKey}` : ''}`;
      const res = await fetch(url, { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        const info = data.volumeInfo || {};
        
        let coverUrl = info.imageLinks?.extraLarge || info.imageLinks?.large || info.imageLinks?.medium || info.imageLinks?.thumbnail || info.imageLinks?.smallThumbnail || null;
        if (coverUrl) {
          coverUrl = coverUrl.replace(/^http:/, 'https:');
        }

        const bookObj = {
          id: String(data.id),
          type: 'book' as const,
          title: info.title || 'Unknown Title',
          year: info.publishedDate ? info.publishedDate.split('-')[0] : undefined,
          coverUrl: coverUrl || `https://covers.openlibrary.org/b/id/10134704-L.jpg`,
          creators: info.authors || ['Unknown Author'],
          externalIds: { googleBooks: data.id },
          externalRating: info.averageRating ? { source: 'Google Books', value: info.averageRating } : undefined,
          overview: info.description || 'No description available for this book.',
          genres: info.categories || ['Literature'],

          // Backward compatibility fields
          authors: info.authors || ['Unknown Author'],
          publisher: info.publisher || 'Unknown Publisher',
          publishedDate: info.publishedDate || '',
          description: info.description || 'No description available for this book.',
          pageCount: info.pageCount || null,
          categories: info.categories || ['Literature'],
          previewLink: info.previewLink ? info.previewLink.replace(/^http:/, 'https:') : null,
          infoLink: info.infoLink ? info.infoLink.replace(/^http:/, 'https:') : null,
          buyLink: data.saleInfo?.buyLink || null,
          language: info.language || 'en',
          averageRating: info.averageRating || null,
          ratingsCount: info.ratingsCount || null
        };

        return NextResponse.json({
          ...bookObj,
          mediaItem: bookObj,
        });
      }
    } catch (e) {
      console.warn('Google Books API failed, falling back to OpenLibrary:', e);
    }

    // 2. OpenLibrary Fallback
    try {
      const olRes = await fetch(`https://openlibrary.org/works/${id}.json`, { cache: 'no-store' });
      if (olRes.ok) {
        const olData = await olRes.json();
        const coverId = olData.covers?.[0];
        const coverUrl = coverId ? `https://covers.openlibrary.org/b/id/${coverId}-L.jpg` : null;
        const descriptionStr = typeof olData.description === 'string' ? olData.description : olData.description?.value || 'No description available.';

        return NextResponse.json({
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
        });
      }
    } catch (olErr) {
      console.error('OpenLibrary fallback error:', olErr);
    }

    return NextResponse.json({ error: 'Book not found' }, { status: 404 });
  } catch (error: any) {
    console.error('Books Details API error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
