import { NextRequest, NextResponse } from 'next/server';
import { fetchDiscoverGames } from '@/lib/igdb';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const data = await fetchDiscoverGames();

    return NextResponse.json({
      trending: data.trending || [],
      topSellers: data.topSellers || data.masterpieces || [],
      epicFree: data.epicFree || [],
      ps5NewReleases: data.ps5NewReleases || [],
      explorerGames: data.explorerGames || [],
      // Backward compatibility
      newReleases: data.newReleases || data.ps5NewReleases || [],
      masterpieces: data.masterpieces || data.topSellers || [],
    });
  } catch (error: any) {
    console.error('Games discover API error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch gaming catalog' },
      { status: 500 }
    );
  }
}
