import { NextRequest, NextResponse } from 'next/server';
import { ObjectId } from 'mongodb';
import { resolveSessionUser } from '@/lib/auth/resolveSessionUser';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const auth = await resolveSessionUser(request);
    if (!auth) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const { db, userIdStr } = auth;
    const groupId = request.nextUrl.searchParams.get('groupId')?.trim();

    if (groupId && ObjectId.isValid(groupId)) {
      const group = await db.collection('groupconversations').findOne({
        _id: new ObjectId(groupId),
        'members.id': userIdStr,
      });
      if (!group) {
        return NextResponse.json({ error: 'Group not found' }, { status: 404 });
      }
      return NextResponse.json({
        group: {
          id: String(group._id),
          name: group.name,
          members: group.members || [],
          messages: group.messages || [],
        },
      });
    }

    const groups = await db
      .collection('groupconversations')
      .find({ 'members.id': userIdStr })
      .sort({ lastMessageAt: -1 })
      .limit(25)
      .toArray();

    return NextResponse.json({
      groups: groups.map((g: any) => {
        const msgs = Array.isArray(g.messages) ? g.messages : [];
        const last = msgs[msgs.length - 1];
        return {
          id: String(g._id),
          name: g.name,
          members: g.members || [],
          lastMessage: last?.text || 'Group created',
          lastAt: last?.createdAt || g.lastMessageAt || g.createdAt,
        };
      }),
    });
  } catch (err: any) {
    console.error('[GET /api/messages/groups]', err?.message);
    return NextResponse.json({ error: 'Failed to load groups' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await resolveSessionUser(request);
    if (!auth) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const { db, user, userIdStr } = auth;
    const body = await request.json();
    const action = String(body?.action || 'send');

    if (action === 'create') {
      const name = String(body?.name || '').trim();
      const rawMembers = Array.isArray(body?.members) ? body.members : [];
      if (name.length < 2 || name.length > 60) {
        return NextResponse.json({ error: 'Group name must be 2–60 characters' }, { status: 400 });
      }

      const memberMap = new Map<string, { id: string; username: string }>();
      memberMap.set(userIdStr, { id: userIdStr, username: user.username || 'user' });
      rawMembers.forEach((m: any) => {
        if (m?.id && m?.username) {
          memberMap.set(String(m.id), { id: String(m.id), username: String(m.username) });
        }
      });

      const now = new Date();
      const doc = {
        name,
        creatorId: userIdStr,
        creatorUsername: user.username || 'user',
        members: Array.from(memberMap.values()),
        messages: [],
        lastMessageAt: now,
        createdAt: now,
        updatedAt: now,
      };
      const res = await db.collection('groupconversations').insertOne(doc);
      return NextResponse.json({
        group: {
          id: String(res.insertedId),
          name: doc.name,
          members: doc.members,
          lastMessage: 'Group created',
          lastAt: now.toISOString(),
        },
      });
    }

    const groupId = String(body?.groupId || '').trim();
    const text = String(body?.text || '').trim().slice(0, 2000);
    if (!ObjectId.isValid(groupId) || !text) {
      return NextResponse.json({ error: 'Valid groupId and text required' }, { status: 400 });
    }

    const now = new Date();
    const msg = {
      senderId: userIdStr,
      senderUsername: user.username || 'user',
      text,
      createdAt: now,
    };

    const updated = await db.collection('groupconversations').updateOne(
      { _id: new ObjectId(groupId), 'members.id': userIdStr },
      {
        $push: { messages: msg } as any,
        $set: { lastMessageAt: now, updatedAt: now },
      }
    );

    if (updated.matchedCount === 0) {
      return NextResponse.json({ error: 'Group not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, message: msg });
  } catch (err: any) {
    console.error('[POST /api/messages/groups]', err?.message);
    return NextResponse.json({ error: 'Failed to update group' }, { status: 500 });
  }
}

