import { NextRequest, NextResponse } from 'next/server';
import { resolveSessionUser } from '@/lib/auth/resolveSessionUser';
import { dbCollections } from '@/lib/db/collections';
import { requireObjectId, toObjectId } from '@/lib/db/validators';
import { resolvePerson } from '@/lib/db/resolvers';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const auth = await resolveSessionUser(request);
    if (!auth) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const followerId = requireObjectId(auth.userIdStr, 'userId');
    const targetType = request.nextUrl.searchParams.get('targetType');
    const query: Record<string, any> = { followerId };
    if (targetType === 'user' || targetType === 'person') {
      query.targetType = targetType;
    }

    const followsCol = await dbCollections.follows();
    const rows = await followsCol.find(query).sort({ createdAt: -1 }).limit(200).toArray();

    return NextResponse.json({
      follows: rows.map((r) => ({
        ...r,
        _id: String(r._id),
        followerId: String(r.followerId),
      })),
    });
  } catch (err: any) {
    console.error('[GET /api/follows]', err?.message);
    return NextResponse.json({ error: 'Failed to load follows' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await resolveSessionUser(request);
    if (!auth) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const body = await request.json();
    const targetType = body?.targetType === 'user' ? 'user' : body?.targetType === 'person' ? 'person' : null;
    const rawTargetId = String(body?.targetId || '').trim();
    const source = body?.source ? String(body.source).trim().toLowerCase() : undefined;

    if (!targetType || !rawTargetId) {
      return NextResponse.json({ error: 'targetType (user|person) and targetId are required' }, { status: 400 });
    }

    const followerId = requireObjectId(auth.userIdStr, 'userId');
    let canonicalTargetId = rawTargetId;

    if (targetType === 'person' && !rawTargetId.includes(':')) {
      const src = source === 'itunes' || source === 'openlibrary' ? source : 'tmdb';
      canonicalTargetId = `${src}:${rawTargetId}`;
      resolvePerson(rawTargetId, { source: src, nameHint: body?.name }).catch(() => {});
    }

    // Enforce blocks when following a user
    if (targetType === 'user') {
      const targetOid = toObjectId(rawTargetId);
      if (!targetOid) {
        return NextResponse.json({ error: 'Valid user ObjectId required' }, { status: 400 });
      }
      const blocksCol = await dbCollections.blocks();
      const blocked = await blocksCol
        .findOne({
          $or: [
            { blockerId: followerId, blockedId: targetOid },
            { blockerId: targetOid, blockedId: followerId },
          ],
        })
        .catch(() => null);
      if (blocked) {
        return NextResponse.json({ error: 'Cannot follow blocked user' }, { status: 403 });
      }
      canonicalTargetId = String(targetOid);
    }

    const followsCol = await dbCollections.follows();
    const existing = await followsCol.findOne({ followerId, targetType, targetId: canonicalTargetId });

    let following = false;
    if (existing) {
      await followsCol.deleteOne({ _id: existing._id });
      following = false;
    } else {
      await followsCol.insertOne({
        followerId,
        targetType,
        targetId: canonicalTargetId,
        createdAt: new Date(),
      });
      following = true;

      // Emit notification for user follow
      if (targetType === 'user' && canonicalTargetId !== auth.userIdStr) {
        const notifsCol = await dbCollections.notifications();
        await notifsCol
          .insertOne({
            userId: requireObjectId(canonicalTargetId, 'recipientId'),
            recipientId: canonicalTargetId,
            type: 'follow',
            actorId: auth.userIdStr,
            actorUsername: auth.user.username || 'user',
            targetType: 'user',
            targetId: canonicalTargetId,
            message: `@${auth.user.username || 'Someone'} started following you`,
            readAt: null,
            createdAt: new Date(),
          })
          .catch(() => {});
      }
    }

    return NextResponse.json({ following, targetType, targetId: canonicalTargetId });
  } catch (err: any) {
    console.error('[POST /api/follows]', err?.message);
    return NextResponse.json({ error: 'Failed to toggle follow' }, { status: 500 });
  }
}
