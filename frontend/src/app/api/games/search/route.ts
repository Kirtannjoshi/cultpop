import { NextRequest, NextResponse } from 'next/server';
import { searchGames } from '@/lib/igdb';
import { mapGameToMediaItem, dedupeMediaItems } from '@/types/media';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get('q');
    if (!q) {
      return NextResponse.json({ results: [] });
    }

    const rawGames = await searchGames(q);
    const mediaItems = rawGames.map((g) => ({
      ...mapGameToMediaItem(g),
      // Retain raw object properties for backward compatibility
      ...g,
    }));

    const dedupedResults = dedupeMediaItems(mediaItems);
    return NextResponse.json({ results: dedupedResults });
  } catch (error: any) {
    console.error('Games search API error:', error);
    return NextResponse.json({ error: error.message || 'Search failed' }, { status: 500 });
  }
}
