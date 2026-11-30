import { NextRequest, NextResponse } from 'next/server';
import { getToken } from 'next-auth/jwt';
import { ObjectId } from 'mongodb';
import { getDb } from '@/lib/db';
import { resolveSessionUser } from '@/lib/auth/resolveSessionUser';
import { parseSocialTargetType, parseReactionType } from '@/lib/db/validators';

export const dynamic = 'force-dynamic';

function inferTargetType(targetId: string, explicit?: unknown) {
  if (explicit) return parseSocialTargetType(explicit, 'post');
  if (targetId.startsWith('act:')) return 'activity';
  if (targetId.startsWith('rev:')) return 'review';
  return 'post';
}

async function summarizeReactions(db: any, targetId: string, myId: string | null) {
  const rows = await db
    .collection('social_reactions')
    .find({ targetId })
    .toArray();

  const counts: Record<string, number> = { like: 0, fire: 0, mindblown: 0, clap: 0 };
  const myReactions: string[] = [];

  rows.forEach((r: any) => {
    if (parseReactionType(r.reaction)) {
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
    const reaction = parseReactionType(body?.reaction);
    const targetType = inferTargetType(targetId, body?.targetType);

    if (!targetId || !reaction) {
      return NextResponse.json({ error: 'Valid targetId and reaction required' }, { status: 400 });
    }

    const { db, user, userIdStr } = auth;
    const col = db.collection('social_reactions');
    const existing = await col.findOne({ targetId, userId: userIdStr, reaction });

    if (existing) {
      await col.deleteOne({ _id: existing._id });
    } else {
      await col.insertOne({
        targetType,
        targetId,
        reaction,
        userId: userIdStr,
        username: user.username || 'cinephile',
        createdAt: new Date(),
      });

      // Emit reaction notification for post owners
      const rawPostId = targetId.startsWith('post:') ? targetId.slice(5) : targetId;
      if (targetType === 'post' && ObjectId.isValid(rawPostId)) {
        const post = await db.collection('social_posts').findOne({ _id: new ObjectId(rawPostId) }).catch(() => null);
        if (post?.authorId && String(post.authorId) !== userIdStr) {
          await db.collection('notifications').insertOne({
            recipientId: String(post.authorId),
            type: 'reaction',
            actorId: userIdStr,
            actorUsername: user.username || 'cinephile',
            targetType,
            targetId,
            message: `@${user.username || 'Someone'} reacted to your post`,
            readAt: null,
            createdAt: new Date(),
          }).catch(() => {});
        }
      }
    }

    const summary = await summarizeReactions(db, targetId, userIdStr);
    return NextResponse.json(summary);
  } catch (err: any) {
    console.error('[POST /api/social/reactions]', err?.message);
    return NextResponse.json({ error: 'Failed to toggle reaction' }, { status: 500 });
  }
}

