import { NextRequest, NextResponse } from 'next/server';
import { getToken } from 'next-auth/jwt';
import { getDb } from '@/lib/db';
import { canSendMessage, normalizePrivacy } from '@/lib/privacy';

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
      const escapedSearch = searchQ.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const filter =
        searchQ === '*'
          ? { isBanned: { $ne: true } }
          : {
              isBanned: { $ne: true },
              $or: [
                { username: { $regex: escapedSearch, $options: 'i' } },
                { displayName: { $regex: escapedSearch, $options: 'i' } },
              ],
            };
      const { ObjectId } = await import('mongodb');
      const blockedIds = new Set<string>();
      if (ObjectId.isValid(me.id)) {
        const meOid = new ObjectId(me.id);
        const blocks = await db
          .collection('blocks')
          .find({ $or: [{ blockerId: meOid }, { blockedId: meOid }] })
          .toArray()
          .catch(() => []);
        blocks.forEach((b: any) => {
          blockedIds.add(String(b.blockerId));
          blockedIds.add(String(b.blockedId));
        });
      }
      const users = await db
        .collection('users')
        .find(filter, {
          projection: {
            _id: 1,
            username: 1,
            displayName: 1,
            bio: 1,
            avatar: 1,
            followers: 1,
            following: 1,
            privacy: 1,
          },
        })
        .sort({ lastActiveAt: -1, createdAt: -1 })
        .limit(20)
        .toArray();
      return NextResponse.json({
        users: users
          .filter(
            (u: any) =>
              String(u._id) !== me.id &&
              u.username !== me.username &&
              !blockedIds.has(String(u._id))
          )
          .map((u: any) => {
            const isFriend =
              Array.isArray(u.following) &&
              u.following.map(String).includes(me.id) &&
              Array.isArray(u.followers) &&
              u.followers.map(String).includes(me.id);
            const dmAccess = canSendMessage(normalizePrivacy(u.privacy).whoCanMessage, {
              isSelf: false,
              isFriend,
              isBlocked: false,
            });
            return {
              id: String(u._id),
              username: u.username,
              displayName: u.displayName || u.username,
              bio: u.bio || '',
              avatar: u.avatar || '',
              followersCount: Array.isArray(u.followers) ? u.followers.length : 0,
              allowMessages: dmAccess.allowed,
            };
          }),
      });
    }

    const messagesCol = db.collection('messages');

    // If peerId is provided, return conversation history, mark incoming as read, and report DM eligibility
    if (peerId) {
      await messagesCol.updateMany(
        { senderId: peerId, recipientId: me.id, readAt: null },
        { $set: { readAt: new Date() } }
      );
      const { ObjectId } = await import('mongodb');
      let canMessage = true;
      let dmClosedReason: string | null = null;
      if (ObjectId.isValid(peerId)) {
        const peerOid = new ObjectId(peerId);
        if (ObjectId.isValid(me.id)) {
          const meOid = new ObjectId(me.id);
          const blocked = await db.collection('blocks').findOne({
            $or: [
              { blockerId: meOid, blockedId: peerOid },
              { blockerId: peerOid, blockedId: meOid },
            ],
          });
          if (blocked) {
            canMessage = false;
            dmClosedReason = 'This user isn\'t accepting messages';
          }
        }
        if (canMessage) {
          const peerUser = await db.collection('users').findOne(
            { _id: peerOid },
            { projection: { privacy: 1, following: 1, followers: 1 } }
          );
          if (peerUser) {
            const isFriend =
              Array.isArray(peerUser.following) &&
              peerUser.following.map(String).includes(me.id) &&
              Array.isArray(peerUser.followers) &&
              peerUser.followers.map(String).includes(me.id);
            const dmAccess = canSendMessage(normalizePrivacy(peerUser.privacy).whoCanMessage, {
              isSelf: false,
              isFriend,
              isBlocked: false,
            });
            if (!dmAccess.allowed) {
              canMessage = false;
              dmClosedReason = dmAccess.reason || "This user isn't accepting messages.";
            }
          }
        }
      }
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
        canMessage,
        dmClosedReason,
        messages: messages.map((m: any) => ({ ...m, _id: String(m._id) })),
      });
    }

    // Otherwise return conversation list + message requests + total unread count
    const { ObjectId } = await import('mongodb');
    const meUser = ObjectId.isValid(me.id)
      ? await db.collection('users').findOne(
          { _id: new ObjectId(me.id) },
          { projection: { following: 1, followers: 1, acceptedMessagePeers: 1 } }
        )
      : null;

    const connectedSet = new Set<string>([
      ...(Array.isArray(meUser?.following) ? meUser.following.map(String) : []),
      ...(Array.isArray(meUser?.followers) ? meUser.followers.map(String) : []),
      ...(Array.isArray(meUser?.acceptedMessagePeers) ? meUser.acceptedMessagePeers.map(String) : []),
    ]);

    const allMsgs = await messagesCol
      .find({ $or: [{ senderId: me.id }, { recipientId: me.id }] })
      .sort({ createdAt: -1 })
      .limit(300)
      .toArray();

    const convMap = new Map<string, any>();
    const sentToSet = new Set<string>();
    let unreadTotal = 0;

    for (const m of allMsgs) {
      if (m.senderId === me.id) sentToSet.add(String(m.recipientId));
      const isIncoming = m.recipientId === me.id;
      if (isIncoming && !m.readAt) unreadTotal += 1;
      const otherId = isIncoming ? m.senderId : m.recipientId;
      const otherUsername = isIncoming ? m.senderUsername : m.recipientUsername;

      if (!convMap.has(otherId)) {
        const preview =
          m.text ||
          (m.attachment?.mimeType?.startsWith('image/')
            ? 'Photo'
            : m.attachment?.mimeType?.startsWith('audio/')
            ? 'Voice note'
            : m.attachment?.name || 'Attachment');
        convMap.set(otherId, {
          peerId: otherId,
          peerUsername: otherUsername,
          lastMessage: preview,
          lastAt: m.createdAt,
          unreadCount: isIncoming && !m.readAt ? 1 : 0,
        });
      } else if (isIncoming && !m.readAt) {
        convMap.get(otherId).unreadCount += 1;
      }
    }

    const conversations: any[] = [];
    const requests: any[] = [];
    convMap.forEach((conv, peerKey) => {
      if (connectedSet.has(peerKey) || sentToSet.has(peerKey)) {
        conversations.push(conv);
      } else {
        requests.push(conv);
      }
    });

    return NextResponse.json({
      me,
      unreadTotal,
      conversations,
      requests,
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
    const body = await request.json();
    const db = await getDb();

    if (body?.action === 'acceptRequest' && body?.peerId) {
      const { ObjectId } = await import('mongodb');
      if (ObjectId.isValid(me.id)) {
        await db.collection('users').updateOne(
          { _id: new ObjectId(me.id) },
          { $addToSet: { acceptedMessagePeers: String(body.peerId) } }
        );
      }
      return NextResponse.json({ success: true });
    }

    if (body?.action === 'declineRequest' && body?.peerId) {
      await db.collection('messages').deleteMany({
        senderId: String(body.peerId),
        recipientId: me.id,
      });
      return NextResponse.json({ success: true });
    }

    const recipientId = body?.recipientId || body?.toUserId;
    const recipientUsername = body?.recipientUsername || 'user';
    const text = body?.text ? String(body.text).trim() : '';
    const rawAttachment = body?.attachment;
    const attachment =
      rawAttachment &&
      typeof rawAttachment === 'object' &&
      typeof rawAttachment.dataUrl === 'string' &&
      rawAttachment.dataUrl.length <= 3_500_000
        ? {
            name: String(rawAttachment.name || 'file').slice(0, 140),
            mimeType: String(rawAttachment.mimeType || 'application/octet-stream').slice(0, 100),
            size: Number(rawAttachment.size || 0),
            dataUrl: rawAttachment.dataUrl,
          }
        : null;

    if (!recipientId || (!text && !attachment)) {
      return NextResponse.json({ error: 'recipientId and message text or attachment are required' }, { status: 400 });
    }

    const { ObjectId } = await import('mongodb');
    if (ObjectId.isValid(String(recipientId))) {
      const recipientOid = new ObjectId(String(recipientId));
      if (ObjectId.isValid(me.id)) {
        const meOid = new ObjectId(me.id);
        const blocked = await db.collection('blocks').findOne({
          $or: [
            { blockerId: meOid, blockedId: recipientOid },
            { blockerId: recipientOid, blockedId: meOid },
          ],
        });
        if (blocked) {
          return NextResponse.json({ error: 'Messaging unavailable with this user' }, { status: 403 });
        }
      }
      const recipientUser = await db.collection('users').findOne(
        { _id: recipientOid },
        { projection: { privacy: 1, following: 1, followers: 1 } }
      );
      if (recipientUser) {
        const isFriend =
          Array.isArray(recipientUser.following) &&
          recipientUser.following.map(String).includes(me.id) &&
          Array.isArray(recipientUser.followers) &&
          recipientUser.followers.map(String).includes(me.id);
        const dmAccess = canSendMessage(normalizePrivacy(recipientUser.privacy).whoCanMessage, {
          isSelf: false,
          isFriend,
          isBlocked: false,
        });
        if (!dmAccess.allowed) {
          return NextResponse.json(
            { error: dmAccess.reason || "This user isn't accepting messages." },
            { status: 403 }
          );
        }
      }
    }

    const doc = {
      senderId: me.id,
      senderUsername: me.username,
      recipientId: String(recipientId),
      recipientUsername: String(recipientUsername || 'user'),
      text: text.slice(0, 2000),
      ...(attachment ? { attachment } : {}),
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

