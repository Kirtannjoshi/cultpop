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

    const [entertainmentLogs, collections] = await Promise.all([
      db.collection('entertainmentlogs').find({ userId: userIdMatch }).sort({ loggedAt: -1 }).limit(200).toArray().catch(() => []),
      db.collection('collections').find({ userId: userIdMatch }).sort({ createdAt: -1 }).limit(50).toArray().catch(() => []),
    ]);

    // Derive backwards-compatible watchlist & diary arrays from unified entertainmentlogs
    const watchlist = entertainmentLogs
      .filter((l: any) => l.status === 'planned')
      .map((l: any) => ({
        _id: String(l._id),
        movieId: /^\d+$/.test(String(l.mediaId)) ? Number(l.mediaId) : l.mediaId,
        mediaType: l.mediaType,
        title: l.title,
        poster_path: l.posterUrl || '',
        release_date: l.releaseYear || '',
        listType: 'watchlist',
        addedAt: l.loggedAt,
      }));

    const diary = entertainmentLogs
      .filter((l: any) => l.status === 'completed' || !l.status)
      .map((l: any) => ({
        _id: String(l._id),
        movieId: /^\d+$/.test(String(l.mediaId)) ? Number(l.mediaId) : l.mediaId,
        mediaType: l.mediaType,
        title: l.title,
        poster_path: l.posterUrl || '',
        release_date: l.releaseYear || '',
        userRating: l.rating,
        reviewContent: l.review || '',
        genres: l.genres || [],
        watchedAt: l.loggedAt,
      }));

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
        socialLinks: user.socialLinks || {},
        bannerUrl: user.bannerUrl || '',
        bannerGradient: user.bannerGradient || '',
        profileBgPattern: user.profileBgPattern || 'doodle',
        profileBgOpacity: typeof user.profileBgOpacity === 'number' ? user.profileBgOpacity : 0.08,
      },
      followedArtists: user.followedArtists || [],
      following: followingUsers.map((u: any) => ({ _id: String(u._id), username: u.username, avatar: u.avatar || '', role: u.role })),
      followers: followerUsers.map((u: any) => ({ _id: String(u._id), username: u.username, avatar: u.avatar || '', role: u.role })),
      watchlist,
      diary,
      entertainmentLogs,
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

    if (action === 'updateProfile' && body.profile) {
      const p = body.profile;
      const updateFields: Record<string, any> = { lastActiveAt: new Date() };
      if (p.username) updateFields.username = String(p.username).trim().slice(0, 40);
      if (p.bio !== undefined) updateFields.bio = String(p.bio).slice(0, 280);
      if (p.socialLinks && typeof p.socialLinks === 'object') {
        updateFields.socialLinks = {
          instagram: String(p.socialLinks.instagram || '').trim().slice(0, 120),
          twitter: String(p.socialLinks.twitter || '').trim().slice(0, 120),
          letterboxd: String(p.socialLinks.letterboxd || '').trim().slice(0, 120),
          spotify: String(p.socialLinks.spotify || '').trim().slice(0, 180),
          website: String(p.socialLinks.website || '').trim().slice(0, 180),
        };
      }
      if (p.avatar !== undefined) updateFields.avatar = String(p.avatar);
      if (p.bannerUrl !== undefined) updateFields.bannerUrl = String(p.bannerUrl || '');
      if (p.bannerGradient !== undefined) updateFields.bannerGradient = String(p.bannerGradient || '');
      if (p.profileBgPattern !== undefined) updateFields.profileBgPattern = String(p.profileBgPattern);
      if (typeof p.profileBgOpacity === 'number') updateFields.profileBgOpacity = p.profileBgOpacity;
      await db.collection('users').updateOne({ _id: user._id }, { $set: updateFields });
      return NextResponse.json({ success: true });
    }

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

