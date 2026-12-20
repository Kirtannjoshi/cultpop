import { NextRequest, NextResponse } from 'next/server';
import { getToken } from 'next-auth/jwt';
import { ObjectId } from 'mongodb';
import { getDb } from '@/lib/db';
import {
  DEFAULT_NOTIFICATIONS,
  DEFAULT_PRIVACY,
  normalizeNotifications,
  normalizePrivacy,
} from '@/lib/privacy';

export const dynamic = 'force-dynamic';

function buildUserQuery(token: Record<string, unknown>) {
  return token.email
    ? { email: String(token.email).toLowerCase() }
    : ObjectId.isValid(String(token.id || ''))
      ? { _id: new ObjectId(String(token.id)) }
      : { username: String(token.username || token.name || '') };
}

export async function GET(request: NextRequest) {
  try {
    const secret = process.env.NEXTAUTH_SECRET || process.env.AUTH_SECRET;
    const token = await getToken({ req: request, secret });
    if (!token) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }
    const db = await getDb();
    const user = await db
      .collection('users')
      .findOne(buildUserQuery(token as Record<string, unknown>), { projection: { password: 0 } });

    if (!user) {
      return NextResponse.json({
        country: 'IN',
        privacy: DEFAULT_PRIVACY,
        notifications: DEFAULT_NOTIFICATIONS,
      });
    }

    return NextResponse.json({
      username: user.username,
      email: user.email,
      displayName: user.displayName || user.username,
      bio: user.bio || '',
      country: typeof user.country === 'string' && user.country.trim() ? user.country.trim().toUpperCase() : 'IN',
      privacy: normalizePrivacy(user.privacy),
      notifications: normalizeNotifications(user.notifications),
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to load settings';
    return NextResponse.json({ error: message }, { status: 500 });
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
    const query = buildUserQuery(token as Record<string, unknown>);

    const update: Record<string, unknown> = { lastActiveAt: new Date() };
    if (body.displayName !== undefined) update.displayName = String(body.displayName).slice(0, 60);
    if (body.bio !== undefined) update.bio = String(body.bio).slice(0, 280);
    if (typeof body.country === 'string' && /^[A-Za-z]{2}$/.test(body.country.trim())) {
      update.country = body.country.trim().toUpperCase();
    }
    if (body.privacy && typeof body.privacy === 'object') {
      update.privacy = normalizePrivacy(body.privacy as Record<string, unknown>);
    }
    if (body.notifications && typeof body.notifications === 'object') {
      update.notifications = normalizeNotifications(body.notifications as Record<string, unknown>);
    }
    if (body.deactivate === true) update.isBanned = true;

    await db.collection('users').updateOne(query, { $set: update });
    return NextResponse.json({
      success: true,
      ...(update.privacy ? { privacy: update.privacy } : {}),
      ...(update.notifications ? { notifications: update.notifications } : {}),
      ...(update.country ? { country: update.country } : {}),
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to save settings';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
