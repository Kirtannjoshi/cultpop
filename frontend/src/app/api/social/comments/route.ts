import { NextRequest, NextResponse } from 'next/server';
import { ObjectId } from 'mongodb';
import { getDb } from '@/lib/db';
import { resolveSessionUser } from '@/lib/auth/resolveSessionUser';
import { parseSocialTargetType } from '@/lib/db/validators';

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
    const targetType = parseSocialTargetType(
      body?.targetType,
      targetId.startsWith('act:') ? 'activity' : targetId.startsWith('rev:') ? 'review' : 'post'
    );

    if (!targetId || !content || content.length > 600) {
      return NextResponse.json(
        { error: 'targetId and content (1–600 chars) are required' },
        { status: 400 }
      );
    }

    const { db, user, userIdStr } = auth;
    const now = new Date();
    const doc = {
      targetType,
      targetId,
      parentId,
      authorId: userIdStr,
      authorUsername: user.username || 'cinephile',
      authorAvatar: user.avatar || '',
      content,
      createdAt: now,
    };

    const res = await db.collection('social_comments').insertOne(doc);

    // Emit comment/reply notification to post or parent comment author
    const rawPostId = targetId.startsWith('post:') ? targetId.slice(5) : targetId;
    if (parentId && ObjectId.isValid(parentId)) {
      const parentComment = await db.collection('social_comments').findOne({ _id: new ObjectId(parentId) }).catch(() => null);
      if (parentComment?.authorId && String(parentComment.authorId) !== userIdStr) {
        await db.collection('notifications').insertOne({
          recipientId: String(parentComment.authorId),
          type: 'reply',
          actorId: userIdStr,
          actorUsername: user.username || 'cinephile',
          targetType: 'comment',
          targetId: parentId,
          message: `@${user.username || 'Someone'} replied to your comment`,
          readAt: null,
          createdAt: now,
        }).catch(() => {});
      }
    } else if (targetType === 'post' && ObjectId.isValid(rawPostId)) {
      const post = await db.collection('social_posts').findOne({ _id: new ObjectId(rawPostId) }).catch(() => null);
      if (post?.authorId && String(post.authorId) !== userIdStr) {
        await db.collection('notifications').insertOne({
          recipientId: String(post.authorId),
          type: 'comment',
          actorId: userIdStr,
          actorUsername: user.username || 'cinephile',
          targetType,
          targetId,
          message: `@${user.username || 'Someone'} commented on your post`,
          readAt: null,
          createdAt: now,
        }).catch(() => {});
      }
    }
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

