import { NextRequest, NextResponse } from 'next/server';
import { getMediaCollection } from '@/lib/db';
import { syncAllMusic } from '@/lib/sync/syncMusic';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const region = searchParams.get('region') || 'global';
    const chart = searchParams.get('chart') || 'top-songs';
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10));
    const limit = Math.min(50, Math.max(1, parseInt(searchParams.get('limit') || '20', 10)));
    const timeRange = searchParams.get('timeRange') || 'weekly';

    const collection = await getMediaCollection('music');

    // Build DB query
    const query: any = {};
    if (chart && chart !== 'all') {
      query.chart = chart;
    }
    if (region && region !== 'global') {
      query.region = region;
    }

    let total = await collection.countDocuments(query);
    let items = await collection
      .find(query)
      .sort({ rank: 1, fetchedAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .toArray();

    let isFallback = false;

    // If query returned 0 items, check if any items exist at all or trigger initial sync
    if (total === 0) {
      const overallCount = await collection.countDocuments();
      if (overallCount === 0) {
        try {
          await syncAllMusic();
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
        // Fall back to general music items
        items = await collection.find({}).sort({ rank: 1 }).limit(limit).toArray();
        total = items.length;
        isFallback = true;
      }
    }

    // Dedupe items by id and normalized title+artist, then assign clean sequential rank
    const seenIds = new Set<string>();
    const seenTitles = new Set<string>();
    const dedupedItems = items
      .filter((item) => {
        if (seenIds.has(item.id)) return false;
        const normKey = `${String(item.title || '').toLowerCase().trim()}::${String((item.creators || [])[0] || '').toLowerCase().trim()}`;
        if (seenTitles.has(normKey)) return false;
        seenIds.add(item.id);
        seenTitles.add(normKey);
        return true;
      })
      .map((item, idx) => ({
        ...item,
        rank: (page - 1) * limit + idx + 1,
      }));

    const latestFetchedAt = dedupedItems[0]?.fetchedAt || new Date();
    // Stale if older than 24 hours
    const isStale = Date.now() - new Date(latestFetchedAt).getTime() > 24 * 60 * 60 * 1000;

    return NextResponse.json({
      items: dedupedItems,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
      region,
      chart,
      timeRange,
      lastUpdated: new Date(latestFetchedAt).toISOString(),
      isFallback: isFallback || isStale,
      isStale,
    });
  } catch (error: any) {
    console.error('Music charts API error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to load music charts' },
      { status: 500 }
    );
  }
}

