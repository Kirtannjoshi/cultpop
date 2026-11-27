import { NextRequest, NextResponse } from 'next/server';
import { getToken } from 'next-auth/jwt';
import { ObjectId } from 'mongodb';
import { getDb } from '@/lib/db';

export const dynamic = 'force-dynamic';

async function resolveUser(request: NextRequest, db: any) {
  const secret = process.env.NEXTAUTH_SECRET || process.env.AUTH_SECRET;
  const token = await getToken({ req: request, secret });
  if (!token) return null;

  const email = token.email ? String(token.email).toLowerCase() : null;
  const username = String(token.username || token.name || (email ? email.split('@')[0] : 'user'));

  let user = email
    ? await db.collection('users').findOne({ email }, { projection: { password: 0 } })
    : null;

  if (!user && token.id && ObjectId.isValid(String(token.id))) {
    user = await db
      .collection('users')
      .findOne({ _id: new ObjectId(String(token.id)) }, { projection: { password: 0 } });
  }

  // Auto-provision Google user in MongoDB if first time on this DB
  if (!user && email) {
    const newUser = {
      username,
      email,
      password: 'oauth_google_user',
      role: email === 'kirtanjoshi2004@gmail.com' ? 'admin' : 'user',
      isBanned: false,
      followedArtists: [],
      following: [],
      followers: [],
      createdAt: new Date(),
      lastActiveAt: new Date(),
    };
    const res = await db.collection('users').insertOne(newUser);
    user = { ...newUser, _id: res.insertedId };
  } else if (user) {
    await db
      .collection('users')
      .updateOne({ _id: user._id }, { $set: { lastActiveAt: new Date() } })
      .catch(() => {});
  }

  return user;
}

export async function GET(request: NextRequest) {
  try {
    const db = await getDb();
    const user = await resolveUser(request, db);
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const userIdStr = String(user._id);
    const userIdMatch = ObjectId.isValid(userIdStr)
      ? { $in: [userIdStr, new ObjectId(userIdStr)] }
      : userIdStr;

    const [watchlist, diary, collections] = await Promise.all([
      db.collection('watchlists').find({ userId: userIdMatch, listType: { $ne: 'likes' } }).sort({ addedAt: -1 }).toArray().catch(() => []),
      db.collection('diaries').find({ userId: userIdMatch }).sort({ watchedAt: -1 }).toArray().catch(() => []),
      db.collection('collections').find({ userId: userIdMatch }).sort({ createdAt: -1 }).toArray().catch(() => []),
    ]);

    const followingIds = (user.following || []).map((id: any) =>
      ObjectId.isValid(String(id)) ? new ObjectId(String(id)) : String(id)
    );
    const followerIds = (user.followers || []).map((id: any) =>
      ObjectId.isValid(String(id)) ? new ObjectId(String(id)) : String(id)
    );

    const [followingUsers, followerUsers] = await Promise.all([
      followingIds.length > 0
        ? db.collection('users').find({ _id: { $in: followingIds } }, { projection: { _id: 1, username: 1, avatar: 1, role: 1 } }).toArray()
        : Promise.resolve([]),
      followerIds.length > 0
        ? db.collection('users').find({ _id: { $in: followerIds } }, { projection: { _id: 1, username: 1, avatar: 1, role: 1 } }).toArray()
        : Promise.resolve([]),
    ]);

    return NextResponse.json({
      user: {
        _id: userIdStr,
        username: user.username,
        email: user.email,
        role: user.role || 'user',
        avatar: user.avatar || '',
        displayName: user.displayName || user.username,
        bio: user.bio || '',
      },
      followedArtists: user.followedArtists || [],
      following: followingUsers.map((u: any) => ({ _id: String(u._id), username: u.username, avatar: u.avatar || '', role: u.role })),
      followers: followerUsers.map((u: any) => ({ _id: String(u._id), username: u.username, avatar: u.avatar || '', role: u.role })),
      watchlist,
      diary,
      collections,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Sync failed' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const db = await getDb();
    const user = await resolveUser(request, db);
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const body = await request.json();
    const { action } = body;

    if (action === 'toggleFollowArtist' && body.artist) {
      const artistId = String(body.artist.id);
      const current: any[] = Array.isArray(user.followedArtists) ? user.followedArtists : [];
      const exists = current.some((a) => String(a.id) === artistId);
      const next = exists
        ? current.filter((a) => String(a.id) !== artistId)
        : [
            {
              id: artistId,
              name: String(body.artist.name || 'Artist'),
              role: String(body.artist.role || 'Artist'),
              profile_path: String(body.artist.profile_path || ''),
              followedAt: new Date(),
            },
            ...current,
          ];
      await db.collection('users').updateOne({ _id: user._id }, { $set: { followedArtists: next } });
      return NextResponse.json({ followed: !exists, followedArtists: next });
    }

    if (action === 'toggleWatchlist' && body.movie) {
      const userIdStr = String(user._id);
      const movieId = Number(body.movie.movieId);
      const listType = body.listType || 'watchlist';
      const col = db.collection('watchlists');
      const existing = await col.findOne({ userId: userIdStr, movieId, listType });
      if (existing) {
        await col.deleteOne({ _id: existing._id });
        return NextResponse.json({ active: false });
      }
      await col.insertOne({
        userId: userIdStr,
        movieId,
        title: body.movie.title,
        poster_path: body.movie.poster_path || null,
        vote_average: body.movie.vote_average || 0,
        release_date: body.movie.release_date || '',
        listType,
        addedAt: new Date(),
      });
      return NextResponse.json({ active: true });
    }

    if (action === 'saveDiary' && body.entry) {
      const userIdStr = String(user._id);
      const movieId = Number(body.entry.movieId);
      const col = db.collection('diaries');
      const doc = {
        userId: userIdStr,
        movieId,
        title: body.entry.title,
        poster_path: body.entry.poster_path || null,
        vote_average: body.entry.vote_average || 0,
        release_date: body.entry.release_date || '',
        genres: body.entry.genres || [],
        userRating: body.entry.userRating || null,
        reviewContent: body.entry.reviewContent || '',
        watchedAt: new Date(),
      };
      await col.updateOne({ userId: userIdStr, movieId }, { $set: doc }, { upsert: true });
      return NextResponse.json({ success: true, entry: doc });
    }

    return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Sync update failed' }, { status: 500 });
  }
}

