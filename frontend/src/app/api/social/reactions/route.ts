import { NextRequest, NextResponse } from 'next/server';
import { getToken } from 'next-auth/jwt';
import { getDb } from '@/lib/db';
import { resolveSessionUser } from '@/lib/auth/resolveSessionUser';

export const dynamic = 'force-dynamic';

const VALID_REACTIONS = new Set(['like', 'fire', 'mindblown', 'clap']);

async function summarizeReactions(db: any, targetId: string, myId: string | null) {
  const rows = await db
    .collection('social_reactions')
    .find({ targetId })
    .toArray();

  const counts: Record<string, number> = { like: 0, fire: 0, mindblown: 0, clap: 0 };
  const myReactions: string[] = [];

  rows.forEach((r: any) => {
    if (VALID_REACTIONS.has(r.reaction)) {
      counts[r.reaction] = (counts[r.reaction] || 0) + 1;
      if (myId && String(r.userId) === myId) {
        myReactions.push(r.reaction);
      }
    }
  });

  return { counts, myReactions };
}

export async function GET(request: NextRequest) {
  try {
    const targetId = request.nextUrl.searchParams.get('targetId')?.trim();
    if (!targetId) {
      return NextResponse.json({ error: 'targetId is required' }, { status: 400 });
    }

    const secret = process.env.NEXTAUTH_SECRET || process.env.AUTH_SECRET;
    const token = await getToken({ req: request, secret });
    const myId = token ? String(token.id || token.sub || token.email) : null;

    const db = await getDb();
    const summary = await summarizeReactions(db, targetId, myId);
    return NextResponse.json(summary);
  } catch (err: any) {
    console.error('[GET /api/social/reactions]', err?.message);
    return NextResponse.json({ error: 'Failed to load reactions' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await resolveSessionUser(request);
    if (!auth) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const body = await request.json();
    const targetId = String(body?.targetId || '').trim();
    const reaction = String(body?.reaction || '').trim();

    if (!targetId || !VALID_REACTIONS.has(reaction)) {
      return NextResponse.json({ error: 'Valid targetId and reaction required' }, { status: 400 });
    }

    const { db, user, userIdStr } = auth;
    const col = db.collection('social_reactions');
    const existing = await col.findOne({ targetId, userId: userIdStr, reaction });

    if (existing) {
      await col.deleteOne({ _id: existing._id });
    } else {
      await col.insertOne({
        targetId,
        reaction,
        userId: userIdStr,
        username: user.username || 'cinephile',
        createdAt: new Date(),
      });
    }

    const summary = await summarizeReactions(db, targetId, userIdStr);
    return NextResponse.json(summary);
  } catch (err: any) {
    console.error('[POST /api/social/reactions]', err?.message);
    return NextResponse.json({ error: 'Failed to toggle reaction' }, { status: 500 });
  }
}
