import { NextRequest, NextResponse } from 'next/server';
import { verifyCronAuth } from '../auth';
import { syncAllMusic } from '@/lib/sync/syncMusic';

export const dynamic = 'force-dynamic';
export const maxDuration = 60; // 60 seconds max execution time for Vercel Cron

export async function GET(request: NextRequest) {
  if (!verifyCronAuth(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const startTime = Date.now();
    const result = await syncAllMusic();
    const durationMs = Date.now() - startTime;

    return NextResponse.json({
      success: true,
      mediaType: 'music',
      durationMs,
      ...result,
      timestamp: new Date().toISOString(),
    });
  } catch (error: any) {
    console.error('Music cron sync error:', error);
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

