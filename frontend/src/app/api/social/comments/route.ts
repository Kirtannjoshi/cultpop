import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { resolveSessionUser } from '@/lib/auth/resolveSessionUser';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const targetId = request.nextUrl.searchParams.get('targetId')?.trim();
    if (!targetId) {
      return NextResponse.json({ error: 'targetId is required' }, { status: 400 });
    }

    const db = await getDb();
    const docs = await db
      .collection('social_comments')
      .find({ targetId })
      .sort({ createdAt: 1 })
      .limit(100)
      .toArray();

    return NextResponse.json({
      comments: docs.map((c: any) => ({
        id: String(c._id),
        targetId: c.targetId,
        parentId: c.parentId || null,
        authorId: c.authorId,
        authorUsername: c.authorUsername || 'cinephile',
        authorAvatar: c.authorAvatar || '',
        content: c.content,
        createdAt: c.createdAt ? new Date(c.createdAt).toISOString() : new Date().toISOString(),
      })),
    });
  } catch (err: any) {
    console.error('[GET /api/social/comments]', err?.message);
    return NextResponse.json({ error: 'Failed to load comments' }, { status: 500 });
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
    const content = String(body?.content || '').trim();
    const parentId = body?.parentId ? String(body.parentId).trim() : null;

    if (!targetId || !content || content.length > 600) {
      return NextResponse.json(
        { error: 'targetId and content (1–600 chars) are required' },
        { status: 400 }
      );
    }

    const { db, user, userIdStr } = auth;
    const now = new Date();
    const doc = {
      targetId,
      parentId,
      authorId: userIdStr,
      authorUsername: user.username || 'cinephile',
      authorAvatar: user.avatar || '',
      content,
      createdAt: now,
    };

    const res = await db.collection('social_comments').insertOne(doc);
    return NextResponse.json({
      comment: {
        id: String(res.insertedId),
        ...doc,
        createdAt: now.toISOString(),
      },
    });
  } catch (err: any) {
    console.error('[POST /api/social/comments]', err?.message);
    return NextResponse.json({ error: 'Failed to add comment' }, { status: 500 });
  }
}
