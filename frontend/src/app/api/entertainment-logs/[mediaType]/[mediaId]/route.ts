import { NextRequest, NextResponse } from 'next/server';
import { ObjectId } from 'mongodb';
import { resolveSessionUser } from '@/lib/auth/resolveSessionUser';

export const dynamic = 'force-dynamic';

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ mediaType: string; mediaId: string }> }
) {
  try {
    const auth = await resolveSessionUser(request);
    if (!auth) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const { mediaType, mediaId } = await params;
    const { db, userIdStr } = auth;
    const userIdMatch = ObjectId.isValid(userIdStr)
      ? { $in: [userIdStr, new ObjectId(userIdStr)] }
      : userIdStr;

    const result = await db.collection('entertainmentlogs').deleteOne({
      userId: userIdMatch,
      mediaType: String(mediaType),
      mediaId: String(mediaId),
    });

    if (mediaType === 'movie' && /^\d+$/.test(String(mediaId))) {
      await db
        .collection('diaries')
        .deleteOne({ userId: userIdMatch, movieId: parseInt(String(mediaId), 10) })
        .catch(() => {});
    }

    if (result.deletedCount === 0) {
      return NextResponse.json({ error: 'Log entry not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('[DELETE /api/entertainment-logs]', error?.message);
    return NextResponse.json({ error: 'Failed to delete entertainment log' }, { status: 500 });
  }
}
