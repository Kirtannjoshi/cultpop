import { NextRequest, NextResponse } from 'next/server';
import { getToken } from 'next-auth/jwt';
import { ObjectId } from 'mongodb';
import { getDb } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const secret = process.env.NEXTAUTH_SECRET || process.env.AUTH_SECRET;
    const token = await getToken({ req: request, secret });
    if (!token) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }
    const db = await getDb();
    const query = token.email
      ? { email: String(token.email).toLowerCase() }
      : ObjectId.isValid(String(token.id || ''))
      ? { _id: new ObjectId(String(token.id)) }
      : { username: String(token.username || token.name || '') };

    const user = await db.collection('users').findOne(query, { projection: { password: 0 } });
    if (!user) {
      return NextResponse.json({
        privacy: { isPublicProfile: true, showActivity: true, showWatchlist: true, allowMessages: true },
        notifications: { likes: true, followers: true, messages: true, friendRequests: true, announcements: true },
      });
    }
    return NextResponse.json({
      username: user.username,
      email: user.email,
      displayName: user.displayName || user.username,
      bio: user.bio || '',
      privacy: user.privacy || {
        isPublicProfile: true,
        showActivity: true,
        showWatchlist: true,
        allowMessages: true,
      },
      notifications: user.notifications || {
        likes: true,
        followers: true,
        messages: true,
        friendRequests: true,
        announcements: true,
      },
    });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Failed to load settings' }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const secret = process.env.NEXTAUTH_SECRET || process.env.AUTH_SECRET;
    const token = await getToken({ req: request, secret });
    if (!token) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }
    const body = await request.json();
    const db = await getDb();
    const query = token.email
      ? { email: String(token.email).toLowerCase() }
      : ObjectId.isValid(String(token.id || ''))
      ? { _id: new ObjectId(String(token.id)) }
      : { username: String(token.username || token.name || '') };

    const update: Record<string, any> = { lastActiveAt: new Date() };
    if (body.displayName !== undefined) update.displayName = String(body.displayName).slice(0, 60);
    if (body.bio !== undefined) update.bio = String(body.bio).slice(0, 280);
    if (body.privacy) update.privacy = body.privacy;
    if (body.notifications) update.notifications = body.notifications;
    if (body.deactivate === true) update.isBanned = true;

    await db.collection('users').updateOne(query, { $set: update });
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Failed to save settings' }, { status: 500 });
  }
}

