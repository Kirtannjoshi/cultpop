import { NextRequest, NextResponse } from 'next/server';
import { ObjectId } from 'mongodb';
import { getDb } from '@/lib/db';
import { resolveSessionUser } from '@/lib/auth/resolveSessionUser';

export const dynamic = 'force-dynamic';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ username: string }> }
) {
  try {
    const { username } = await params;
    const decoded = decodeURIComponent(username || '').trim();
    if (!decoded) {
      return NextResponse.json({ error: 'Username required' }, { status: 400 });
    }

    const db = await getDb();
    const escaped = decoded.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const targetUser = await db.collection('users').findOne(
      { username: { $regex: `^${escaped}$`, $options: 'i' } },
      { projection: { password: 0, email: 0 } }
    );

    if (!targetUser) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    const auth = await resolveSessionUser(request).catch(() => null);
    const targetIdStr = String(targetUser._id);
    const isSelf = auth?.userIdStr === targetIdStr;
    const isPublic = targetUser.privacy?.isPublicProfile !== false;
    const showActivity = isSelf || targetUser.privacy?.showActivity !== false;

    const followersList: any[] = Array.isArray(targetUser.followers) ? targetUser.followers : [];
    const followingList: any[] = Array.isArray(targetUser.following) ? targetUser.following : [];
    const isFollowing = Boolean(
      auth && followersList.some((fid: any) => String(fid) === auth.userIdStr)
    );

    let recentLogs: any[] = [];
    if ((isPublic || isSelf) && showActivity) {
      const userIdMatch = ObjectId.isValid(targetIdStr)
        ? { $in: [targetIdStr, new ObjectId(targetIdStr)] }
        : targetIdStr;

      const [unified, diaries] = await Promise.all([
        db.collection('entertainmentlogs').find({ userId: userIdMatch }).sort({ loggedAt: -1 }).limit(16).toArray().catch(() => []),
        db.collection('diaries').find({ userId: userIdMatch }).sort({ watchedAt: -1 }).limit(12).toArray().catch(() => []),
      ]);

      const seen = new Set<string>();
      unified.forEach((l: any) => {
        const key = `${l.mediaType}:${String(l.mediaId)}`;
        if (seen.has(key)) return;
        seen.add(key);
        recentLogs.push({
          id: String(l._id),
          mediaId: String(l.mediaId),
          type: l.mediaType === 'album' ? 'music' : l.mediaType || 'movie',
          title: l.title || 'Untitled',
          subtitle: l.subtitle || '',
          posterUrl: l.posterUrl || '',
          rating: l.rating || null,
          review: l.review || '',
          loggedAt: l.loggedAt || new Date(),
        });
      });

      diaries.forEach((d: any) => {
        const isMusic =
          d.mediaType === 'music' ||
          String(d.poster_path || '').includes('mzstatic.com') ||
          (Array.isArray(d.genres) && d.genres.some((g: any) => Number(g?.id) === 9999));
        const t = isMusic ? 'music' : 'movie';
        const key = `${t}:${String(d.movieId)}`;
        if (seen.has(key)) return;
        seen.add(key);
        recentLogs.push({
          id: String(d._id),
          mediaId: String(d.movieId),
          type: t,
          title: d.title || 'Untitled',
          subtitle: '',
          posterUrl: d.poster_path
            ? String(d.poster_path).startsWith('http')
              ? d.poster_path
              : `https://image.tmdb.org/t/p/w342${d.poster_path}`
            : '',
          rating: d.userRating || null,
          review: d.reviewContent || '',
          loggedAt: d.watchedAt || new Date(),
        });
      });

      recentLogs = recentLogs
        .sort((a, b) => new Date(b.loggedAt).getTime() - new Date(a.loggedAt).getTime())
        .slice(0, 16);
    }

    return NextResponse.json({
      user: {
        _id: targetIdStr,
        username: targetUser.username,
        displayName: targetUser.displayName || targetUser.username,
        avatar: targetUser.avatar || '',
        bio: isPublic || isSelf ? targetUser.bio || '' : '',
        bannerUrl: targetUser.bannerUrl || '',
        bannerGradient: targetUser.bannerGradient || '',
        socialLinks: isPublic || isSelf ? targetUser.socialLinks || {} : {},
        followedArtists: isPublic || isSelf ? targetUser.followedArtists || [] : [],
        followersCount: followersList.length,
        followingCount: followingList.length,
        isPrivate: !isPublic && !isSelf,
      },
      isSelf,
      isFollowing,
      recentLogs,
    });
  } catch (err: any) {
    console.error('[GET /api/user/profile]', err?.message);
    return NextResponse.json({ error: 'Failed to load profile' }, { status: 500 });
  }
}

