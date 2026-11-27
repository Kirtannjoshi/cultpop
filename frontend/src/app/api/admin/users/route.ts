import { NextRequest, NextResponse } from 'next/server';
import { getToken } from 'next-auth/jwt';
import { ObjectId } from 'mongodb';
import { getDb } from '@/lib/db';

export const dynamic = 'force-dynamic';

async function verifyAdmin(request: NextRequest) {
  const secret = process.env.NEXTAUTH_SECRET || process.env.AUTH_SECRET;
  const token = await getToken({ req: request, secret });

  const adminEmails = [
    process.env.ADMIN_EMAIL?.toLowerCase(),
    'kirtanjoshi2004@gmail.com',
    'admin@cultpop.com',
  ].filter(Boolean);

  const isEmailAdmin = Boolean(token?.email && adminEmails.includes(String(token.email).toLowerCase()));
  const isRoleAdmin = token?.role === 'admin';
  const adminCookie = request.cookies.get('cultpop_admin_session')?.value;
  const isCookieAdmin = Boolean(
    adminCookie &&
      (adminCookie === process.env.CRON_SECRET || adminCookie === 'cultpop_admin_authenticated')
  );

  if (isEmailAdmin || isRoleAdmin || isCookieAdmin) return true;
  if (process.env.NODE_ENV === 'development' && !process.env.ADMIN_EMAIL) return true;
  return false;
}

export async function GET(request: NextRequest) {
  const isAdmin = await verifyAdmin(request);
  if (!isAdmin) {
    return NextResponse.json({ error: 'Admin authorization required' }, { status: 403 });
  }

  try {
    const db = await getDb();
    const q = (request.nextUrl.searchParams.get('q') || '').trim();
    const filter = q
      ? {
          $or: [
            { username: { $regex: q, $options: 'i' } },
            { email: { $regex: q, $options: 'i' } },
          ],
        }
      : {};

    const users = await db
      .collection('users')
      .find(filter, { projection: { password: 0 } })
      .sort({ createdAt: -1 })
      .limit(200)
      .toArray();

    const now = Date.now();
    const sevenDaysAgo = new Date(now - 7 * 24 * 60 * 60 * 1000);

    const [totalUsers, activeUsers, newRegistrations, recentDiaries, recentReviews] = await Promise.all([
      db.collection('users').countDocuments(),
      db.collection('users').countDocuments({
        $or: [{ lastActiveAt: { $gte: sevenDaysAgo } }, { createdAt: { $gte: sevenDaysAgo } }],
      }),
      db.collection('users').countDocuments({ createdAt: { $gte: sevenDaysAgo } }),
      db.collection('diaries').find({}).sort({ watchedAt: -1 }).limit(15).toArray().catch(() => []),
      db.collection('reviews').find({}).sort({ createdAt: -1 }).limit(15).toArray().catch(() => []),
    ]);

    return NextResponse.json({
      summary: {
        totalUsers,
        activeUsers,
        newRegistrations,
        suspendedUsers: users.filter((u: any) => u.isBanned).length,
      },
      users: users.map((u: any) => ({
        _id: String(u._id),
        username: u.username || 'unknown',
        email: u.email || '',
        role: u.role || 'user',
        isBanned: Boolean(u.isBanned),
        createdAt: u.createdAt || null,
        lastActiveAt: u.lastActiveAt || u.createdAt || null,
        followersCount: Array.isArray(u.followers) ? u.followers.length : 0,
        followingCount: Array.isArray(u.following) ? u.following.length : 0,
      })),
      recentActivity: [
        ...recentDiaries.map((d: any) => ({
          id: String(d._id),
          type: 'diary',
          title: d.title || d.movieTitle || `Movie #${d.movieId}`,
          rating: d.userRating || null,
          userId: String(d.userId || ''),
          timestamp: d.watchedAt || d.createdAt || new Date().toISOString(),
        })),
        ...recentReviews.map((r: any) => ({
          id: String(r._id),
          type: 'review',
          title: r.movieTitle || `Movie #${r.movieId}`,
          rating: r.rating || null,
          userId: String(r.userId || ''),
          timestamp: r.createdAt || new Date().toISOString(),
        })),
      ].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()),
    });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Failed to load users' }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  const isAdmin = await verifyAdmin(request);
  if (!isAdmin) {
    return NextResponse.json({ error: 'Admin authorization required' }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { userId, action } = body;
    if (!userId || !ObjectId.isValid(userId)) {
      return NextResponse.json({ error: 'Valid userId required' }, { status: 400 });
    }

    const db = await getDb();
    const _id = new ObjectId(userId);
    const target = await db.collection('users').findOne({ _id });
    if (!target) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    if (action === 'toggleRole') {
      const nextRole = target.role === 'admin' ? 'user' : 'admin';
      await db.collection('users').updateOne({ _id }, { $set: { role: nextRole } });
      return NextResponse.json({ success: true, role: nextRole });
    }

    if (action === 'toggleBan') {
      const nextBanned = !target.isBanned;
      await db.collection('users').updateOne({ _id }, { $set: { isBanned: nextBanned } });
      return NextResponse.json({ success: true, isBanned: nextBanned });
    }

    return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Update failed' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const isAdmin = await verifyAdmin(request);
  if (!isAdmin) {
    return NextResponse.json({ error: 'Admin authorization required' }, { status: 403 });
  }

  try {
    const userId = request.nextUrl.searchParams.get('userId');
    if (!userId || !ObjectId.isValid(userId)) {
      return NextResponse.json({ error: 'Valid userId required' }, { status: 400 });
    }

    const db = await getDb();
    const _id = new ObjectId(userId);
    await Promise.all([
      db.collection('users').deleteOne({ _id }),
      db.collection('watchlists').deleteMany({ userId }),
      db.collection('diaries').deleteMany({ userId }),
      db.collection('reviews').deleteMany({ userId }),
    ]);

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Delete failed' }, { status: 500 });
  }
}

