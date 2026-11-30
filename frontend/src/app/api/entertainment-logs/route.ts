import { NextRequest, NextResponse } from 'next/server';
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
    if (!auth) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const { userIdStr } = auth;
    const rawType = request.nextUrl.searchParams.get('mediaType');
    const mediaType = rawType ? parseMediaKind(rawType) : null;
    const limit = Math.min(200, Math.max(1, Number(request.nextUrl.searchParams.get('limit') || '100')));
    const skip = Math.max(0, Number(request.nextUrl.searchParams.get('skip') || '0'));

    const query: Record<string, any> = { userId: userIdFilter(userIdStr) };
    if (mediaType) {
      query.mediaType = mediaType;
    }

    const logsCol = await dbCollections.logs();
    const logs = await logsCol
      .find(query)
      .sort({ loggedAt: -1 })
      .skip(skip)
      .limit(limit)
      .toArray();

    return NextResponse.json({
      logs: logs.map((l: any) => ({ ...l, _id: String(l._id), userId: String(l.userId) })),
    });
  } catch (error: any) {
    console.error('[GET /api/entertainment-logs]', error?.message);
    return NextResponse.json({ error: 'Failed to fetch entertainment logs' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await resolveSessionUser(request);
    if (!auth) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const body = await request.json();
    const {
      mediaId,
      mediaType,
      title,
      subtitle,
      posterUrl,
      releaseYear,
      status,
      rating,
      review,
      isLiked,
      isRevisit,
      genres,
      externalIds,
    } = body || {};

    const parsedKind = parseMediaKind(mediaType);
    if (!mediaId || !parsedKind || !title) {
      return NextResponse.json(
        { error: 'Valid mediaId, mediaType, and title are required' },
        { status: 400 }
      );
    }

    const { db, user, userIdStr } = auth;
    const now = new Date();
    const normalizedGenres = Array.isArray(genres)
      ? genres.map((g: any) => (typeof g === 'string' ? g : g?.name)).filter(Boolean)
      : [];
    const resolvedSource = body?.source
      ? parseMediaSource(body.source, inferMediaSource(parsedKind, String(mediaId)))
      : inferMediaSource(parsedKind, String(mediaId));

    const updateDoc: Record<string, any> = {
      source: resolvedSource,
      mediaKey: `${resolvedSource}:${String(mediaId).trim()}`,
      title: String(title).trim(),
      subtitle: subtitle ? String(subtitle).trim() : '',
      posterUrl: posterUrl ? String(posterUrl) : '',
      releaseYear: releaseYear ? String(releaseYear) : '',
      status: parseLogStatus(status, 'completed'),
      isLiked: Boolean(isLiked),
      isRevisit: Boolean(isRevisit),
      genres: normalizedGenres,
      externalIds: externalIds && typeof externalIds === 'object' ? externalIds : {},
      loggedAt: now,
      updatedAt: now,
    };

    if (typeof rating === 'number' && rating >= 0.5 && rating <= 5) {
      updateDoc.rating = rating;
    }
    if (typeof review === 'string') {
      updateDoc.review = review;
    }

    const userObjectId = requireObjectId(userIdStr, 'userId');
    const filter = {
      userId: userIdFilter(userIdStr),
      mediaType: parsedKind,
      mediaId: String(mediaId),
    };

    await db.collection('entertainmentlogs').updateOne(
      filter,
      {
        $set: updateDoc,
        $setOnInsert: {
          userId: userObjectId,
          mediaType: String(mediaType),
          mediaId: String(mediaId),
          createdAt: now,
        },
      },
      { upsert: true }
    );

    // Dual-write numeric movie IDs to legacy diaries collection for backwards compatibility
    if (mediaType === 'movie' && /^\d+$/.test(String(mediaId))) {
      const movieIdNum = parseInt(String(mediaId), 10);
      await db.collection('diaries').updateOne(
        {
          userId: userIdFilter(userIdStr),
          movieId: movieIdNum,
        },
        {
          $set: {
            title: updateDoc.title,
            poster_path: updateDoc.posterUrl,
            release_date: updateDoc.releaseYear,
            username: user.username || 'User',
            ...(updateDoc.rating !== undefined ? { userRating: updateDoc.rating } : {}),
            ...(updateDoc.review !== undefined ? { reviewContent: updateDoc.review } : {}),
            watchedAt: now,
          },
          $setOnInsert: { userId: userObjectId, movieId: movieIdNum },
        },
        { upsert: true }
      ).catch(() => {});
    }

    return NextResponse.json({
      success: true,
      log: { userId: userIdStr, mediaId: String(mediaId), mediaType: String(mediaType), ...updateDoc },
    });
  } catch (error: any) {
    console.error('[POST /api/entertainment-logs]', error?.message);
    return NextResponse.json({ error: 'Failed to save entertainment log' }, { status: 500 });
  }
}

