import { NextRequest, NextResponse } from 'next/server';
import { ObjectId } from 'mongodb';
import { resolveSessionUser } from '@/lib/auth/resolveSessionUser';

export const dynamic = 'force-dynamic';

const VALID_MEDIA_TYPES = new Set(['movie', 'tv', 'music', 'book', 'game']);
const VALID_STATUSES = new Set(['completed', 'in_progress', 'planned', 'dropped']);

export async function GET(request: NextRequest) {
  try {
    const auth = await resolveSessionUser(request);
    if (!auth) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const { db, userIdStr } = auth;
    const mediaType = request.nextUrl.searchParams.get('mediaType');
    const userIdMatch = ObjectId.isValid(userIdStr)
      ? { $in: [userIdStr, new ObjectId(userIdStr)] }
      : userIdStr;

    const query: Record<string, any> = { userId: userIdMatch };
    if (mediaType && VALID_MEDIA_TYPES.has(mediaType)) {
      query.mediaType = mediaType;
    }

    const [unifiedLogs, legacyDiaries] = await Promise.all([
      db.collection('entertainmentlogs').find(query).sort({ loggedAt: -1 }).toArray().catch(() => []),
      !mediaType || mediaType === 'movie'
        ? db.collection('diaries').find({ userId: userIdMatch }).sort({ watchedAt: -1 }).toArray().catch(() => [])
        : Promise.resolve([]),
    ]);

    // Merge legacy movie diaries without duplicating entries already in entertainmentlogs
    const seen = new Set(unifiedLogs.map((l: any) => `${l.mediaType}:${String(l.mediaId)}`));
    const normalizedLegacy = legacyDiaries
      .filter((d: any) => d.movieId && !seen.has(`movie:${String(d.movieId)}`))
      .map((d: any) => ({
        _id: String(d._id),
        userId: userIdStr,
        mediaId: String(d.movieId),
        mediaType: 'movie',
        title: d.title || 'Untitled',
        subtitle: '',
        posterUrl: d.poster_path
          ? String(d.poster_path).startsWith('http')
            ? d.poster_path
            : `https://image.tmdb.org/t/p/w500${d.poster_path}`
          : '',
        releaseYear: d.release_date ? String(d.release_date).slice(0, 4) : '',
        status: 'completed',
        rating: typeof d.userRating === 'number' ? d.userRating : undefined,
        review: d.reviewContent || '',
        isLiked: false,
        isRevisit: false,
        genres: Array.isArray(d.genres) ? d.genres.map((g: any) => (typeof g === 'string' ? g : g?.name)).filter(Boolean) : [],
        loggedAt: d.watchedAt || d.createdAt || new Date(),
      }));

    const logs = [...unifiedLogs, ...normalizedLegacy].sort(
      (a: any, b: any) => new Date(b.loggedAt || 0).getTime() - new Date(a.loggedAt || 0).getTime()
    );

    return NextResponse.json({ logs });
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

    if (!mediaId || !mediaType || !title || !VALID_MEDIA_TYPES.has(String(mediaType))) {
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

    const updateDoc: Record<string, any> = {
      title: String(title).trim(),
      subtitle: subtitle ? String(subtitle).trim() : '',
      posterUrl: posterUrl ? String(posterUrl) : '',
      releaseYear: releaseYear ? String(releaseYear) : '',
      status: status && VALID_STATUSES.has(String(status)) ? String(status) : 'completed',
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

    const userObjectId = ObjectId.isValid(userIdStr) ? new ObjectId(userIdStr) : userIdStr;
    const filter = {
      userId: ObjectId.isValid(userIdStr) ? { $in: [userIdStr, new ObjectId(userIdStr)] } : userIdStr,
      mediaType: String(mediaType),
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
          userId: ObjectId.isValid(userIdStr) ? { $in: [userIdStr, new ObjectId(userIdStr)] } : userIdStr,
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
