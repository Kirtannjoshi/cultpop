import { NextRequest, NextResponse } from 'next/server';
import { fetchDiscoverGames } from '@/lib/igdb';

export async function GET(request: NextRequest) {
  try {
    const data = await fetchDiscoverGames();
    return NextResponse.json(data);
  } catch (error: any) {
    console.error('Games discover API error:', error);
    return NextResponse.json({ error: error.message || 'Failed to fetch IGDB games catalog' }, { status: 500 });
  }
}
