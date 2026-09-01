import { NextRequest, NextResponse } from 'next/server';
import { searchGames } from '@/lib/igdb';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get('q');
    if (!q) {
      return NextResponse.json({ results: [] });
    }

    const results = await searchGames(q);
    return NextResponse.json({ results });
  } catch (error: any) {
    console.error('Games search API error:', error);
    return NextResponse.json({ error: error.message || 'Search failed' }, { status: 500 });
  }
}
