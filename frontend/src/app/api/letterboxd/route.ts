import { NextRequest, NextResponse } from 'next/server';
import Parser from 'rss-parser';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const username = searchParams.get('username');

  if (!username) {
    return NextResponse.json({ error: 'Letterboxd username is required' }, { status: 400 });
  }

  try {
    const parser = new Parser({
      customFields: {
        item: ['letterboxd:memberRating'],
      },
    });

    const feed = await parser.parseURL(`https://letterboxd.com/${username}/rss/`);
    const items = feed.items.map(item => {
      // 1. Clean Title & Year Extraction
      const rawTitle = item.title || "";
      const cleanTitle = rawTitle.split(/,\s*\d{4}/)[0].trim();
      const yearMatch = rawTitle.match(/\b(19|20)\d{2}\b/);
      const releaseYear = yearMatch ? yearMatch[0] : "";

      // 2. Extract Poster Image from Description
      const imgRegex = /src=["']([^"']+)["']/;
      const imageMatch = item.content ? item.content.match(imgRegex) : (item as any).description?.match(imgRegex);
      const posterUrl = imageMatch ? imageMatch[1] : null;

      return {
        title: cleanTitle,
        year: releaseYear,
        link: item.link,
        pubDate: item.pubDate,
        rating: item['letterboxd:memberRating'] || null,
        poster: posterUrl,
      };
    });

    return NextResponse.json(items);
  } catch (error) {
    console.error('Error fetching Letterboxd RSS:', error);
    return NextResponse.json({ error: 'Failed to fetch Letterboxd data' }, { status: 500 });
  }
}
