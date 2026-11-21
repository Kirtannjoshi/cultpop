import { NextRequest, NextResponse } from 'next/server';
import { searchComicVine } from '@/lib/services/comicVineService';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get('q') || '';
    const limit = parseInt(searchParams.get('limit') || '12', 10);

    if (!q.trim()) {
      return NextResponse.json({ success: true, results: [] });
    }

    const results = await searchComicVine(q, limit);
    return NextResponse.json({
      success: true,
      count: results.length,
      results,
    });
  } catch (error: any) {
    console.error('Comics search API error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to search Comic Vine', results: [] },
      { status: 500 }
    );
  }
}
