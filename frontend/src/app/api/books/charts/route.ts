import { NextRequest, NextResponse } from 'next/server';
import { getMediaCollection } from '@/lib/db';
import { syncAllBooks } from '@/lib/sync/syncBooks';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const chart = searchParams.get('chart') || 'bestsellers';
    const timeRange = searchParams.get('timeRange') || 'weekly';
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10));
    const limit = Math.min(50, Math.max(1, parseInt(searchParams.get('limit') || '20', 10)));

    const collection = await getMediaCollection('books');

    const query: any = {};
    if (chart && chart !== 'all') {
      query.chart = chart;
    }

    let total = await collection.countDocuments(query);
    let items = await collection
      .find(query)
      .sort({ rank: 1, fetchedAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .toArray();

    let isFallback = false;

    if (total === 0) {
      const overallCount = await collection.countDocuments();
      if (overallCount === 0) {
        try {
          await syncAllBooks();
          total = await collection.countDocuments(query);
          items = await collection
            .find(query)
            .sort({ rank: 1, fetchedAt: -1 })
            .skip((page - 1) * limit)
            .limit(limit)
            .toArray();
        } catch {
          isFallback = true;
        }
      } else {
        items = await collection.find({}).sort({ rank: 1 }).limit(limit).toArray();
        total = items.length;
        isFallback = true;
      }
    }

    const latestFetchedAt = items[0]?.fetchedAt || new Date();
    const isStale = Date.now() - new Date(latestFetchedAt).getTime() > 24 * 60 * 60 * 1000;

    return NextResponse.json({
      items,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
      chart,
      timeRange,
      lastUpdated: new Date(latestFetchedAt).toISOString(),
      isFallback: isFallback || isStale,
      isStale,
    });
  } catch (error: any) {
    console.error('Books charts API error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to load books charts' },
      { status: 500 }
    );
  }
}

