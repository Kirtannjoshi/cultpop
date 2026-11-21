import { NextRequest, NextResponse } from 'next/server';
import { verifyCronAuth } from '../auth';
import { syncAllGames } from '@/lib/sync/syncGames';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function GET(request: NextRequest) {
  if (!verifyCronAuth(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const startTime = Date.now();
    const result = await syncAllGames();
    const durationMs = Date.now() - startTime;

    return NextResponse.json({
      success: true,
      mediaType: 'games',
      durationMs,
      ...result,
      timestamp: new Date().toISOString(),
    });
  } catch (error: any) {
    console.error('Games cron sync error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Internal sync failure',
      },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  return GET(request);
}

