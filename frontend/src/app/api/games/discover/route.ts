import { NextRequest, NextResponse } from 'next/server';
import { fetchDiscoverGames } from '@/lib/igdb';
import { mapGameToMediaItem, dedupeMediaItems } from '@/types/media';

export async function GET(request: NextRequest) {
  try {
    const data = await fetchDiscoverGames();
    const mapItems = (items: any[]) =>
      dedupeMediaItems(
        (items || []).map((item) => ({
          ...mapGameToMediaItem(item),
          ...item,
        }))
      );

    return NextResponse.json({
      trending: mapItems(data.trending),
      newReleases: mapItems(data.newReleases),
      masterpieces: mapItems(data.masterpieces),
    });
  } catch (error: any) {
    console.error('Games discover API error:', error);
    return NextResponse.json({ error: error.message || 'Failed to fetch IGDB games catalog' }, { status: 500 });
  }
}
