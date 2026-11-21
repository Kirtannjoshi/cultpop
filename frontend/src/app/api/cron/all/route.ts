import { NextRequest, NextResponse } from 'next/server';
import { verifyCronAuth } from '../auth';
import { syncAllMusic } from '@/lib/sync/syncMusic';
import { syncAllGames } from '@/lib/sync/syncGames';
import { syncAllBooks } from '@/lib/sync/syncBooks';

export const dynamic = 'force-dynamic';
export const maxDuration = 300; // 5 minutes max duration

export async function GET(request: NextRequest) {
  if (!verifyCronAuth(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const startTime = Date.now();
  const summary: Record<string, any> = {};

  try {
    summary.music = await syncAllMusic();
  } catch (err: any) {
    console.error('Music sync failed in cron/all:', err);
    summary.music = { error: err.message };
  }

  try {
    summary.games = await syncAllGames();
  } catch (err: any) {
    console.error('Games sync failed in cron/all:', err);
    summary.games = { error: err.message };
  }

  try {
    summary.books = await syncAllBooks();
  } catch (err: any) {
    console.error('Books sync failed in cron/all:', err);
    summary.books = { error: err.message };
  }

  return NextResponse.json({
    success: true,
    durationMs: Date.now() - startTime,
    results: summary,
    timestamp: new Date().toISOString(),
  });
}

export async function POST(request: NextRequest) {
  return GET(request);
}

