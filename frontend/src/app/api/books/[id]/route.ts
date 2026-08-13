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

    const res = await fetch(`https://www.googleapis.com/books/v1/volumes/${id}`, { cache: 'no-store' });
    if (!res.ok) {
      return NextResponse.json({ error: 'Book not found' }, { status: 404 });
    }

    const data = await res.json();
    const info = data.volumeInfo || {};
    
    // Choose best resolution cover artwork
    const coverUrl = info.imageLinks?.large || info.imageLinks?.medium || info.imageLinks?.thumbnail || info.imageLinks?.smallThumbnail || null;
    
    return NextResponse.json({
      id: data.id,
      title: info.title || 'Unknown Title',
      authors: info.authors || ['Unknown Author'],
      publisher: info.publisher || 'Unknown Publisher',
      publishedDate: info.publishedDate || '',
      description: info.description || 'No description available for this book.',
      pageCount: info.pageCount || null,
      categories: info.categories || [],
      coverUrl,
      previewLink: info.previewLink || null,
      infoLink: info.infoLink || null,
      buyLink: data.saleInfo?.buyLink || null,
      language: info.language || 'en',
      averageRating: info.averageRating || null,
      ratingsCount: info.ratingsCount || null
    });
  } catch (error: any) {
    console.error('Books Details API error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
