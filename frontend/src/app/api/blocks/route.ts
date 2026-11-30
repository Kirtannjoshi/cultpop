import { NextRequest, NextResponse } from 'next/server';
import { resolveSessionUser } from '@/lib/auth/resolveSessionUser';
import { dbCollections } from '@/lib/db/collections';
import { requireObjectId } from '@/lib/db/validators';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const auth = await resolveSessionUser(request);
    if (!auth) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const blockerId = requireObjectId(auth.userIdStr, 'blockerId');
    const blocksCol = await dbCollections.blocks();
    const rows = await blocksCol.find({ blockerId }).sort({ createdAt: -1 }).toArray();

    return NextResponse.json({
      blockedIds: rows.map((r) => String(r.blockedId)),
    });
  } catch (err: any) {
    console.error('[GET /api/blocks]', err?.message);
    return NextResponse.json({ error: 'Failed to load blocked users' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await resolveSessionUser(request);
    if (!auth) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const body = await request.json();
    const blockerId = requireObjectId(auth.userIdStr, 'blockerId');
    const blockedId = requireObjectId(body?.targetUserId, 'targetUserId');

    if (String(blockerId) === String(blockedId)) {
      return NextResponse.json({ error: 'Cannot block yourself' }, { status: 400 });
    }

    const blocksCol = await dbCollections.blocks();
    const existing = await blocksCol.findOne({ blockerId, blockedId });

    if (existing) {
      await blocksCol.deleteOne({ _id: existing._id });
      return NextResponse.json({ blocked: false, targetUserId: String(blockedId) });
    }

    await blocksCol.insertOne({ blockerId, blockedId, createdAt: new Date() });

    // Remove any follows between the two users
    const followsCol = await dbCollections.follows();
    await followsCol
      .deleteMany({
        $or: [
          { followerId: blockerId, targetType: 'user', targetId: String(blockedId) },
          { followerId: blockedId, targetType: 'user', targetId: String(blockerId) },
        ],
      })
      .catch(() => {});

    return NextResponse.json({ blocked: true, targetUserId: String(blockedId) });
  } catch (err: any) {
    console.error('[POST /api/blocks]', err?.message);
    return NextResponse.json({ error: err?.message || 'Failed to update block status' }, { status: 400 });
  }
}
