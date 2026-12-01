import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { resolveSessionUser } from '@/lib/auth/resolveSessionUser';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const db = await getDb();
    const communityId = request.nextUrl.searchParams.get('communityId');
    const query: Record<string, any> = {};
    if (communityId) query.communityId = communityId;

    const posts = await db
      .collection('social_posts')
      .find(query)
      .sort({ createdAt: -1 })
      .limit(40)
      .toArray();

    return NextResponse.json({
      posts: posts.map((p: any) => ({
        id: String(p._id),
        author: p.authorUsername || 'cinephile',
        authorId: p.authorId || '',
        avatar: p.authorAvatar || '',
        content: p.content || '',
        movieTitle: p.mediaTitle || undefined,
        communityId: p.communityId || undefined,
        communityName: p.communityName || undefined,
        tags: Array.isArray(p.tags) ? p.tags : [],
        timestamp: p.createdAt ? new Date(p.createdAt).toISOString() : new Date().toISOString(),
      })),
    });
  } catch (err: any) {
    console.error('[GET /api/social/posts]', err?.message);
    return NextResponse.json({ error: 'Failed to load posts' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await resolveSessionUser(request);
    if (!auth) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const body = await request.json();
    const content = String(body?.content || '').trim();
    if (!content || content.length > 1000) {
      return NextResponse.json({ error: 'Post content must be 1–1000 characters' }, { status: 400 });
    }

    const { db, user, userIdStr } = auth;
    const now = new Date();
    const doc = {
      authorId: userIdStr,
      authorUsername: user.username || 'cinephile',
      authorAvatar: user.avatar || '',
      content,
      mediaTitle: body?.mediaTitle ? String(body.mediaTitle).trim().slice(0, 120) : '',
      communityId: body?.communityId ? String(body.communityId).trim() : '',
      communityName: body?.communityName ? String(body.communityName).trim() : '',
      tags: Array.isArray(body?.tags) ? body.tags.map(String).slice(0, 6) : [],
      createdAt: now,
    };

    const res = await db.collection('social_posts').insertOne(doc);
    return NextResponse.json({
      post: {
        id: String(res.insertedId),
        author: doc.authorUsername,
        authorId: doc.authorId,
        avatar: doc.authorAvatar,
        content: doc.content,
        movieTitle: doc.mediaTitle || undefined,
        communityId: doc.communityId || undefined,
        communityName: doc.communityName || undefined,
        tags: doc.tags,
        timestamp: now.toISOString(),
      },
    });
  } catch (err: any) {
    console.error('[POST /api/social/posts]', err?.message);
    return NextResponse.json({ error: 'Failed to publish post' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const auth = await resolveSessionUser(request);
    if (!auth) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const postId = request.nextUrl.searchParams.get('id');
    if (!postId) {
      return NextResponse.json({ error: 'Post id is required' }, { status: 400 });
    }

    const { ObjectId } = await import('mongodb');
    if (!ObjectId.isValid(postId)) {
      return NextResponse.json({ error: 'Invalid post id' }, { status: 400 });
    }

    const { db, userIdStr } = auth;
    const res = await db.collection('social_posts').deleteOne({
      _id: new ObjectId(postId),
      authorId: userIdStr,
    });

    if (res.deletedCount === 0) {
      return NextResponse.json({ error: 'Post not found or not owned by user' }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error('[DELETE /api/social/posts]', err?.message);
    return NextResponse.json({ error: 'Failed to delete post' }, { status: 500 });
  }
}
