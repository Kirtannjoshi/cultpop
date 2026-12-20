import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { resolveSessionUser } from '@/lib/auth/resolveSessionUser';

export const dynamic = 'force-dynamic';

/**
 * Records recommendation impression and click events per row/variant so
 * ranking variants can be compared objectively over time.
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    const eventType = body?.event === 'click' ? 'click' : body?.event === 'impression' ? 'impression' : null;
    const itemId = typeof body?.itemId === 'string' ? body.itemId.trim().slice(0, 80) : '';
    const mediaType = typeof body?.mediaType === 'string' ? body.mediaType.trim().slice(0, 24) : 'movie';
    const row = typeof body?.row === 'string' ? body.row.trim().slice(0, 60) : 'for_you';
    const variant = typeof body?.variant === 'string' ? body.variant.trim().slice(0, 40) : 'india_first';

    if (!eventType || !itemId) {
      return NextResponse.json({ error: 'event (impression|click) and itemId required' }, { status: 400 });
    }

    const auth = await resolveSessionUser(request).catch(() => null);
    const db = await getDb();

    await db.collection('recommendation_events').insertOne({
      event: eventType,
      userId: auth?.userIdStr || null,
      itemId,
      mediaType,
      row,
      variant,
      country: typeof body?.country === 'string' ? body.country.toUpperCase().slice(0, 2) : 'IN',
      createdAt: new Date(),
    });

    return NextResponse.json({ ok: true });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to record event';
    console.error('[POST /api/recommendations/events]', message);
    return NextResponse.json({ error: 'Failed to record event' }, { status: 500 });
  }
}

