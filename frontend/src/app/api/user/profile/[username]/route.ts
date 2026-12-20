import { NextRequest, NextResponse } from 'next/server';
import { ObjectId } from 'mongodb';
import { getDb } from '@/lib/db';
import { resolveSessionUser } from '@/lib/auth/resolveSessionUser';
import { ensureCoreIndexes } from '@/lib/db/indexes';
import { canSendMessage, canViewResource, normalizePrivacy } from '@/lib/privacy';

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
    void ensureCoreIndexes(db);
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
    const privacy = normalizePrivacy(targetUser.privacy);

    const followersList: any[] = Array.isArray(targetUser.followers) ? targetUser.followers : [];
    const followingList: any[] = Array.isArray(targetUser.following) ? targetUser.following : [];
    const isFollowing = Boolean(
      auth && followersList.some((fid: any) => String(fid) === auth.userIdStr)
    );
    const targetFollowsViewer = Boolean(
      auth && followingList.some((fid: any) => String(fid) === auth.userIdStr)
    );
    const isFriend = isFollowing && targetFollowsViewer;

    const relation = { isSelf, isFriend, isBlocked: false };
    const canViewProfile = canViewResource(privacy.profileVisibility, relation);
    const canViewLogs = canViewProfile && canViewResource(privacy.logsVisibility, relation);
    const canViewLibrary = canViewProfile && canViewResource(privacy.libraryVisibility, relation);
    const canViewLines = canViewProfile && canViewResource(privacy.linesVisibility, relation);
    const dmAccess = canSendMessage(privacy.whoCanMessage, relation);

    const userIdMatch = ObjectId.isValid(targetIdStr)
      ? { $in: [targetIdStr, new ObjectId(targetIdStr)] }
      : targetIdStr;
    const escapedUser = targetUser.username.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

    // Run logs, diaries, Line posts, and collections in parallel (eliminates 3-step DB waterfall)
    const [unified, diaries, postDocs, colDocs] = await Promise.all([
      canViewLogs
        ? db.collection('entertainmentlogs').find({ userId: userIdMatch }).sort({ loggedAt: -1 }).limit(16).toArray().catch(() => [])
        : Promise.resolve([]),
      canViewLogs
        ? db.collection('diaries').find({ userId: userIdMatch }).sort({ watchedAt: -1 }).limit(12).toArray().catch(() => [])
        : Promise.resolve([]),
      canViewLines
        ? db
            .collection('social_posts')
            .find({
              $or: [
                { authorId: targetIdStr },
                { author: { $regex: `^${escapedUser}$`, $options: 'i' } },
              ],
            })
            .sort({ timestamp: -1, createdAt: -1 })
            .limit(12)
            .toArray()
            .catch(() => [])
        : Promise.resolve([]),
      canViewLibrary
        ? db
            .collection('collections')
            .find(
              isSelf
                ? { userId: userIdMatch }
                : {
                    userId: userIdMatch,
                    $or: [
                      { visibility: 'public' },
                      ...(isFriend ? [{ visibility: 'friends' }] : []),
                      { visibility: { $exists: false }, isPublic: { $ne: false } },
                    ],
                  }
            )
            .sort({ createdAt: -1 })
            .limit(12)
            .toArray()
            .catch(() => [])
        : Promise.resolve([]),
    ]);

    let recentLogs: any[] = [];
    if (canViewLogs) {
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

    const linePosts: any[] = canViewLines
      ? postDocs.map((p: any) => ({
          id: String(p._id),
          content: p.content || '',
          movieTitle: p.movieTitle || '',
          communityName: p.communityName || '',
          likes: typeof p.likes === 'number' ? p.likes : Array.isArray(p.likedBy) ? p.likedBy.length : 0,
          commentsCount: Array.isArray(p.comments) ? p.comments.length : 0,
          timestamp: p.timestamp || p.createdAt || new Date().toISOString(),
        }))
      : [];

    const collections: any[] = canViewLibrary
      ? colDocs.map((c: any) => ({
          id: String(c._id),
          name: c.name || 'Untitled shelf',
          description: c.description || '',
          visibility: c.visibility || (c.isPublic === false ? 'private' : 'public'),
          itemCount: Array.isArray(c.movies) ? c.movies.length : Array.isArray(c.items) ? c.items.length : 0,
          createdAt: c.createdAt || new Date().toISOString(),
        }))
      : [];

    return NextResponse.json({
      user: {
        _id: targetIdStr,
        username: targetUser.username,
        displayName: targetUser.displayName || targetUser.username,
        avatar: targetUser.avatar || '',
        bio: canViewProfile ? targetUser.bio || '' : '',
        bannerUrl: targetUser.bannerUrl || '',
        bannerGradient: targetUser.bannerGradient || '',
        appearance: targetUser.appearance || null,
        socialLinks: canViewProfile ? targetUser.socialLinks || {} : {},
        followedArtists: canViewProfile ? targetUser.followedArtists || [] : [],
        followersCount: followersList.length,
        followingCount: followingList.length,
        isPrivate: !canViewProfile,
      },
      isSelf,
      isFollowing,
      isFriend,
      permissions: {
        canViewProfile,
        canViewLogs,
        canViewLibrary,
        canViewLines,
        canMessage: dmAccess.allowed,
        dmClosedReason: dmAccess.reason || null,
      },
      recentLogs,
      linePosts,
      collections,
    });
  } catch (err: any) {
    console.error('[GET /api/user/profile]', err?.message);
    return NextResponse.json({ error: 'Failed to load profile' }, { status: 500 });
  }
}

