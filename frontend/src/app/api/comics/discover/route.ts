import { NextRequest, NextResponse } from 'next/server';
import { fetchPopularComicReleases } from '@/lib/services/comicVineService';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const limit = parseInt(searchParams.get('limit') || '18', 10);
    const refresh = searchParams.get('refresh') === 'true';

    const comics = await fetchPopularComicReleases(limit, refresh);
    return NextResponse.json({
      success: true,
      count: comics.length,
      comics,
    });
  } catch (error: any) {
    console.error('Comics discover API error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch Comic Vine releases', comics: [] },
      { status: 500 }
    );
  }
}
