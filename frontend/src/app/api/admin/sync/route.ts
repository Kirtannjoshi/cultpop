import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { syncAllMusic } from '@/lib/sync/syncMusic';
import { syncAllGames } from '@/lib/sync/syncGames';
import { syncAllBooks } from '@/lib/sync/syncBooks';

export const dynamic = 'force-dynamic';
export const maxDuration = 120; // 2 minutes

export async function POST(request: NextRequest) {
  const startTime = Date.now();
  let mediaType = 'all';

  try {
    const body = await request.json().catch(() => ({}));
    mediaType = body.mediaType || 'all';

    const db = await getDb();
    let result: any = null;
    let itemCount = 0;

    if (mediaType === 'music') {
      result = await syncAllMusic();
      itemCount = result.totalSynced;
    } else if (mediaType === 'games') {
      result = await syncAllGames();
      itemCount = result.totalSynced;
    } else if (mediaType === 'books') {
      result = await syncAllBooks();
      itemCount = result.totalSynced;
    } else {
      // Sync all 3 in parallel
      const [music, games, books] = await Promise.all([
        syncAllMusic(),
        syncAllGames(),
        syncAllBooks(),
      ]);
      result = { music, games, books };
      itemCount = music.totalSynced + games.totalSynced + books.totalSynced;
    }

    const durationMs = Date.now() - startTime;

    // Log sync operation to database audit log
    await db.collection('sync_logs').insertOne({
      mediaType,
      status: 'success',
      durationMs,
      itemCount,
      details: result,
      timestamp: new Date(),
    });

    return NextResponse.json({
      success: true,
      mediaType,
      durationMs,
      itemCount,
      details: result,
      timestamp: new Date().toISOString(),
    });
  } catch (error: any) {
    const durationMs = Date.now() - startTime;
    console.error(`Admin manual sync failed for ${mediaType}:`, error);

    try {
      const db = await getDb();
      await db.collection('sync_logs').insertOne({
        mediaType,
        status: 'failed',
        durationMs,
        itemCount: 0,
        error: error.message || 'Unknown sync error',
        timestamp: new Date(),
      });
    } catch {}

    return NextResponse.json(
      {
        success: false,
        mediaType,
        durationMs,
        error: error.message || 'Sync failed',
      },
      { status: 500 }
    );
  }
}

