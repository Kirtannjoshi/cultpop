import { NextRequest, NextResponse } from 'next/server';
import { getToken } from 'next-auth/jwt';
import { getDb } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const targetId = request.nextUrl.searchParams.get('targetId');
    if (!targetId) {
      return NextResponse.json({ error: 'targetId required' }, { status: 400 });
    }
    const secret = process.env.NEXTAUTH_SECRET || process.env.AUTH_SECRET;
    const token = await getToken({ req: request, secret });
    const myId = token ? String(token.id || token.sub || token.email) : null;

    const db = await getDb();
    const likes = await db
      .collection('social_likes')
      .find({ targetId })
      .sort({ createdAt: -1 })
      .limit(100)
      .toArray();

    return NextResponse.json({
      count: likes.length,
      likedByMe: Boolean(myId && likes.some((l: any) => l.userId === myId)),
      likedBy: likes.map((l: any) => ({
        userId: l.userId,
        username: l.username,
        createdAt: l.createdAt,
      })),
    });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Failed to load likes' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const secret = process.env.NEXTAUTH_SECRET || process.env.AUTH_SECRET;
    const token = await getToken({ req: request, secret });
    if (!token) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }
    const userId = String(token.id || token.sub || token.email);
    const username = String(token.username || token.name || 'user');
    const { targetId, targetType = 'post' } = await request.json();
    if (!targetId) {
      return NextResponse.json({ error: 'targetId required' }, { status: 400 });
    }

    const db = await getDb();
    const col = db.collection('social_likes');
    const existing = await col.findOne({ targetId: String(targetId), userId });

    let liked = false;
    if (existing) {
      await col.deleteOne({ _id: existing._id });
      liked = false;
    } else {
      await col.insertOne({
        targetId: String(targetId),
        targetType,
        userId,
        username,
        createdAt: new Date(),
      });
      liked = true;
    }

    const likes = await col.find({ targetId: String(targetId) }).sort({ createdAt: -1 }).toArray();
    return NextResponse.json({
      liked,
      count: likes.length,
      likedBy: likes.map((l: any) => ({ userId: l.userId, username: l.username })),
    });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Failed to toggle like' }, { status: 500 });
  }
}

