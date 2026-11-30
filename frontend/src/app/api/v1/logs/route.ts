import { NextRequest } from 'next/server';
import { apiOk, apiError } from '@/lib/api/v1Response';
import { resolveSessionUser } from '@/lib/auth/resolveSessionUser';
import { dbCollections } from '@/lib/db/collections';
import {
  inferMediaSource,
  parseLogStatus,
  parseMediaKind,
  parseMediaSource,
  requireObjectId,
  userIdFilter,
} from '@/lib/db/validators';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const auth = await resolveSessionUser(request);
    if (!auth) return apiError('UNAUTHORIZED', 'Authentication required', 401);

    const rawType = request.nextUrl.searchParams.get('mediaType');
    const mediaType = rawType ? parseMediaKind(rawType) : null;
    if (rawType && !mediaType) {
      return apiError('INVALID_INPUT', 'Invalid mediaType parameter', 400);
    }

    const limit = Math.min(200, Math.max(1, Number(request.nextUrl.searchParams.get('limit') || '50')));
    const skip = Math.max(0, Number(request.nextUrl.searchParams.get('skip') || '0'));

    const query: Record<string, any> = { userId: userIdFilter(auth.userIdStr) };
    if (mediaType) query.mediaType = mediaType;

    const col = await dbCollections.logs();
    const logs = await col.find(query).sort({ loggedAt: -1 }).skip(skip).limit(limit).toArray();

    return apiOk({
      logs: logs.map((l) => ({ ...l, _id: String(l._id), userId: String(l.userId) })),
      pagination: { limit, skip, count: logs.length },
    });
  } catch (err: any) {
    return apiError('INTERNAL_ERROR', err?.message || 'Failed to fetch logs', 500);
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await resolveSessionUser(request);
    if (!auth) return apiError('UNAUTHORIZED', 'Authentication required', 401);

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return apiError('INVALID_INPUT', 'JSON body required', 400);
    }

    const mediaId = String(body.mediaId || '').trim();
    const mediaType = parseMediaKind(body.mediaType);
    const title = String(body.title || '').trim();
    if (!mediaId || !mediaType || !title) {
      return apiError('INVALID_INPUT', 'mediaId, valid mediaType, and title are required', 400);
    }

    const rating = body.rating;
    if (rating !== undefined && (typeof rating !== 'number' || rating < 0.5 || rating > 5)) {
      return apiError('INVALID_INPUT', 'rating must be between 0.5 and 5', 400);
    }

    const userId = requireObjectId(auth.userIdStr, 'userId');
    const source = body.source ? parseMediaSource(body.source) : inferMediaSource(mediaType, mediaId);
    const now = new Date();

    const updateDoc: Record<string, any> = {
      source,
      mediaKey: `${source}:${mediaId}`,
      title,
      subtitle: body.subtitle ? String(body.subtitle).trim() : '',
      posterUrl: body.posterUrl ? String(body.posterUrl) : '',
      releaseYear: body.releaseYear ? String(body.releaseYear) : '',
      status: parseLogStatus(body.status, 'completed'),
      isLiked: Boolean(body.isLiked),
      isRevisit: Boolean(body.isRevisit),
      genres: Array.isArray(body.genres) ? body.genres.map(String).filter(Boolean) : [],
      loggedAt: now,
      updatedAt: now,
    };
    if (typeof rating === 'number') updateDoc.rating = rating;
    if (typeof body.review === 'string') updateDoc.review = body.review.slice(0, 5000);

    const col = await dbCollections.logs();
    await col.updateOne(
      { userId: userIdFilter(auth.userIdStr), mediaType, mediaId },
      { $set: updateDoc, $setOnInsert: { userId, mediaType, mediaId, createdAt: now } },
      { upsert: true }
    );

    return apiOk({ log: { userId: String(userId), mediaId, mediaType, ...updateDoc } });
  } catch (err: any) {
    return apiError('INTERNAL_ERROR', err?.message || 'Failed to save log', 500);
  }
}

