import { NextRequest, NextResponse } from 'next/server';
import { getToken } from 'next-auth/jwt';
import { ObjectId } from 'mongodb';
import { getDb } from '@/lib/db';

export const dynamic = 'force-dynamic';

async function getCurrentUser(request: NextRequest, db: any) {
  const secret = process.env.NEXTAUTH_SECRET || process.env.AUTH_SECRET;
  const token = await getToken({ req: request, secret });
  if (!token) return null;
  const email = token.email ? String(token.email).toLowerCase() : null;
  const user = email
    ? await db.collection('users').findOne({ email }, { projection: { _id: 1, username: 1, email: 1 } })
    : null;
  const id = user ? String(user._id) : String(token.id || token.sub || email || '');
  const username = user?.username || String(token.username || token.name || 'user');
  return { id, username };
}

export async function GET(request: NextRequest) {
  try {
    const db = await getDb();
    const me = await getCurrentUser(request, db);
    if (!me) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const [notifications, friendRequests, sentRequests] = await Promise.all([
      db
        .collection('notifications')
        .find({ recipientId: me.id })
        .sort({ createdAt: -1 })
        .limit(50)
        .toArray()
        .catch(() => []),
      db
        .collection('friend_requests')
        .find({ toUserId: me.id, status: 'pending' })
        .sort({ createdAt: -1 })
        .toArray()
        .catch(() => []),
      db
        .collection('friend_requests')
        .find({ fromUserId: me.id, status: 'pending' })
        .sort({ createdAt: -1 })
        .toArray()
        .catch(() => []),
    ]);

    const unreadNotifications = notifications.filter((n: any) => !n.readAt).length;
    const unreadCount = unreadNotifications + friendRequests.length;

    return NextResponse.json({
      me,
      unreadCount,
      notifications: notifications.map((n: any) => ({ ...n, _id: String(n._id) })),
      friendRequests: friendRequests.map((r: any) => ({ ...r, _id: String(r._id) })),
      sentRequests: sentRequests.map((r: any) => ({ ...r, _id: String(r._id) })),
    });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Failed to load inbox' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const db = await getDb();
    const me = await getCurrentUser(request, db);
    if (!me) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const body = await request.json();
    const { action } = body;

    // Send a friend request
    if (action === 'sendFriendRequest') {
      const { toUserId, toUsername } = body;
      if (!toUserId || toUserId === me.id) {
        return NextResponse.json({ error: 'Valid target user required' }, { status: 400 });
      }
      const existing = await db.collection('friend_requests').findOne({
        fromUserId: me.id,
        toUserId: String(toUserId),
        status: 'pending',
      });
      if (existing) {
        return NextResponse.json({ success: true, alreadySent: true });
      }
      await db.collection('friend_requests').insertOne({
        fromUserId: me.id,
        fromUsername: me.username,
        toUserId: String(toUserId),
        toUsername: String(toUsername || 'user'),
        status: 'pending',
        createdAt: new Date(),
      });
      await db.collection('notifications').insertOne({
        recipientId: String(toUserId),
        type: 'friend_request',
        actorId: me.id,
        actorUsername: me.username,
        message: `@${me.username} sent you a friend request`,
        readAt: null,
        createdAt: new Date(),
      });
      return NextResponse.json({ success: true });
    }

    // Accept or decline a friend request
    if (action === 'respondFriendRequest') {
      const { requestId, decision } = body;
      if (!requestId || !ObjectId.isValid(requestId) || !['accepted', 'declined'].includes(decision)) {
        return NextResponse.json({ error: 'Invalid requestId or decision' }, { status: 400 });
      }
      const reqDoc = await db.collection('friend_requests').findOne({ _id: new ObjectId(requestId) });
      if (!reqDoc || reqDoc.toUserId !== me.id) {
        return NextResponse.json({ error: 'Friend request not found' }, { status: 404 });
      }
      await db.collection('friend_requests').updateOne(
        { _id: reqDoc._id },
        { $set: { status: decision, respondedAt: new Date() } }
      );

      if (decision === 'accepted') {
        const meObj = ObjectId.isValid(me.id) ? new ObjectId(me.id) : me.id;
        const fromObj = ObjectId.isValid(reqDoc.fromUserId) ? new ObjectId(reqDoc.fromUserId) : reqDoc.fromUserId;
        await Promise.all([
          db.collection('users').updateOne({ _id: meObj as any }, { $addToSet: { following: fromObj, followers: fromObj } }),
          db.collection('users').updateOne({ _id: fromObj as any }, { $addToSet: { following: meObj, followers: meObj } }),
          db.collection('notifications').insertOne({
            recipientId: reqDoc.fromUserId,
            type: 'friend_accepted',
            actorId: me.id,
            actorUsername: me.username,
            message: `@${me.username} accepted your friend request`,
            readAt: null,
            createdAt: new Date(),
          }),
        ]);
      }
      return NextResponse.json({ success: true, decision });
    }

    // Mark all notifications as read
    if (action === 'markAllRead') {
      await db.collection('notifications').updateMany(
        { recipientId: me.id, readAt: null },
        { $set: { readAt: new Date() } }
      );
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Failed to update inbox' }, { status: 500 });
  }
}
