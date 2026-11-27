import { NextRequest, NextResponse } from 'next/server';
import { getToken } from 'next-auth/jwt';
import { getDb } from '@/lib/db';

export const dynamic = 'force-dynamic';

async function getCurrentUser(request: NextRequest) {
  const secret = process.env.NEXTAUTH_SECRET || process.env.AUTH_SECRET;
  const token = await getToken({ req: request, secret });
  if (!token) return null;
  const id = String(token.id || token.sub || token.email || '');
  const username = String(token.username || token.name || (token.email ? String(token.email).split('@')[0] : 'user'));
  return { id, username };
}

export async function GET(request: NextRequest) {
  const me = await getCurrentUser(request);
  if (!me) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  try {
    const db = await getDb();
    const peerId = request.nextUrl.searchParams.get('peerId');
    const searchQ = (request.nextUrl.searchParams.get('searchUsers') || '').trim();

    if (searchQ) {
      const filter =
        searchQ === '*'
          ? {}
          : { username: { $regex: searchQ, $options: 'i' } };
      const users = await db
        .collection('users')
        .find(filter, { projection: { _id: 1, username: 1, displayName: 1, bio: 1, avatar: 1, followers: 1 } })
        .sort({ lastActiveAt: -1, createdAt: -1 })
        .limit(15)
        .toArray();
      return NextResponse.json({
        users: users
          .filter((u: any) => String(u._id) !== me.id && u.username !== me.username)
          .map((u: any) => ({
            id: String(u._id),
            username: u.username,
            displayName: u.displayName || u.username,
            bio: u.bio || '',
            avatar: u.avatar || '',
            followersCount: Array.isArray(u.followers) ? u.followers.length : 0,
          })),
      });
    }

    const messagesCol = db.collection('messages');

    // If peerId is provided, return conversation history and mark incoming as read
    if (peerId) {
      await messagesCol.updateMany(
        { senderId: peerId, recipientId: me.id, readAt: null },
        { $set: { readAt: new Date() } }
      );
      const messages = await messagesCol
        .find({
          $or: [
            { senderId: me.id, recipientId: peerId },
            { senderId: peerId, recipientId: me.id },
          ],
        })
        .sort({ createdAt: 1 })
        .limit(100)
        .toArray();

      return NextResponse.json({
        me,
        messages: messages.map((m: any) => ({ ...m, _id: String(m._id) })),
      });
    }

    // Otherwise return conversation list + total unread count
    const allMsgs = await messagesCol
      .find({ $or: [{ senderId: me.id }, { recipientId: me.id }] })
      .sort({ createdAt: -1 })
      .limit(300)
      .toArray();

    const convMap = new Map<string, any>();
    let unreadTotal = 0;

    for (const m of allMsgs) {
      const isIncoming = m.recipientId === me.id;
      if (isIncoming && !m.readAt) unreadTotal += 1;
      const otherId = isIncoming ? m.senderId : m.recipientId;
      const otherUsername = isIncoming ? m.senderUsername : m.recipientUsername;

      if (!convMap.has(otherId)) {
        convMap.set(otherId, {
          peerId: otherId,
          peerUsername: otherUsername,
          lastMessage: m.text,
          lastAt: m.createdAt,
          unreadCount: isIncoming && !m.readAt ? 1 : 0,
        });
      } else if (isIncoming && !m.readAt) {
        convMap.get(otherId).unreadCount += 1;
      }
    }

    return NextResponse.json({
      me,
      unreadTotal,
      conversations: Array.from(convMap.values()),
    });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Failed to load messages' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const me = await getCurrentUser(request);
  if (!me) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  try {
    const { recipientId, recipientUsername, text } = await request.json();
    if (!recipientId || !text || !String(text).trim()) {
      return NextResponse.json({ error: 'recipientId and text are required' }, { status: 400 });
    }

    const db = await getDb();
    const doc = {
      senderId: me.id,
      senderUsername: me.username,
      recipientId: String(recipientId),
      recipientUsername: String(recipientUsername || 'user'),
      text: String(text).trim().slice(0, 2000),
      readAt: null,
      createdAt: new Date(),
    };

    const result = await db.collection('messages').insertOne(doc);
    return NextResponse.json({
      success: true,
      message: { ...doc, _id: String(result.insertedId) },
    });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Failed to send message' }, { status: 500 });
  }
}

