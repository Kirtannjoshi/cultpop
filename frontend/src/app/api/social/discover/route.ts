import { NextRequest, NextResponse } from 'next/server';
import { ObjectId } from 'mongodb';
import { getDb } from '@/lib/db';
import { resolveSessionUser } from '@/lib/auth/resolveSessionUser';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const db = await getDb();
    const auth = await resolveSessionUser(request).catch(() => null);

    const myId = auth?.userIdStr || '';
    const myArtists = new Set<string>(
      Array.isArray(auth?.user?.followedArtists)
        ? auth!.user.followedArtists.map((a: any) => String(a?.name || '').toLowerCase().trim()).filter(Boolean)
        : []
    );

    const myGenres = new Set<string>(
      auth?.user?.genreAffinities && typeof auth.user.genreAffinities === 'object'
        ? Object.keys(auth.user.genreAffinities)
        : []
    );

    const myLogs = auth
      ? await db
          .collection('entertainmentlogs')
          .find({
            userId: ObjectId.isValid(myId) ? { $in: [myId, new ObjectId(myId)] } : myId,
          })
          .limit(30)
          .toArray()
          .catch(() => [])
      : [];
    const myTitles = new Set<string>(
      myLogs.map((l: any) => String(l.title || '').toLowerCase().trim()).filter(Boolean)
    );

    const users = await db
      .collection('users')
      .find(
        { isBanned: { $ne: true }, 'privacy.isPublicProfile': { $ne: false } },
        {
          projection: {
            _id: 1,
            username: 1,
            avatar: 1,
            bio: 1,
            followedArtists: 1,
            genreAffinities: 1,
            followers: 1,
          },
        }
      )
      .sort({ lastActiveAt: -1 })
      .limit(25)
      .toArray();

    const blockedIds = new Set<string>();
    if (auth && ObjectId.isValid(myId)) {
      const myOid = new ObjectId(myId);
      const blocks = await db
        .collection('blocks')
        .find({ $or: [{ blockerId: myOid }, { blockedId: myOid }] })
        .toArray()
        .catch(() => []);
      blocks.forEach((b: any) => {
        blockedIds.add(String(b.blockerId));
        blockedIds.add(String(b.blockedId));
      });
    }

    const matches = users
      .filter((u: any) => String(u._id) !== myId && !blockedIds.has(String(u._id)))
      .map((u: any) => {
        const theirArtists: string[] = Array.isArray(u.followedArtists)
          ? u.followedArtists.map((a: any) => String(a?.name || '').trim()).filter(Boolean)
          : [];
        const sharedArtists = theirArtists.filter((name) => myArtists.has(name.toLowerCase()));

        const theirGenres =
          u.genreAffinities && typeof u.genreAffinities === 'object'
            ? Object.keys(u.genreAffinities)
            : [];
        const sharedGenreCount = theirGenres.filter((g) => myGenres.has(g)).length;

        const score = sharedArtists.length * 25 + sharedGenreCount * 10 + (theirArtists.length > 0 ? 15 : 5);
        const tasteMatchPct = myId ? Math.min(98, Math.max(18, score)) : Math.min(85, 25 + theirArtists.length * 8);

        return {
          id: String(u._id),
          username: u.username,
          avatar: u.avatar || '',
          bio: u.bio || '',
          followersCount: Array.isArray(u.followers) ? u.followers.length : 0,
          sharedArtists: sharedArtists.slice(0, 3),
          topArtists: theirArtists.slice(0, 3),
          tasteMatchPct,
          sharedTitleCount: myTitles.size > 0 ? Math.min(3, sharedGenreCount) : 0,
        };
      })
      .sort((a, b) => b.tasteMatchPct - a.tasteMatchPct)
      .slice(0, 8);

    return NextResponse.json({ matches });
  } catch (err: any) {
    console.error('[GET /api/social/discover]', err?.message);
    return NextResponse.json({ error: 'Failed to load taste-overlap discovery' }, { status: 500 });
  }
}

