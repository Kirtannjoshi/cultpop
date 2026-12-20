import { NextRequest, NextResponse } from 'next/server';
import { ObjectId } from 'mongodb';
import { getToken } from 'next-auth/jwt';
import { getDb } from '@/lib/db';
import { resolveSessionUser } from '@/lib/auth/resolveSessionUser';
import { createNotification } from '@/lib/notifications';

export const dynamic = 'force-dynamic';

const VALID_CATEGORIES = new Set(['cinema', 'music', 'books', 'games', 'general']);
type LineVisibility = 'public' | 'private';
type LineRole = 'owner' | 'moderator' | 'member';

function toSlug(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

function getRole(community: Record<string, any>, userId: string): LineRole | null {
  if (!userId) return null;
  if (String(community.ownerId || community.creatorId || '') === userId) return 'owner';
  const roles = community.roles && typeof community.roles === 'object' ? community.roles : {};
  const explicit = roles[userId];
  if (explicit === 'owner' || explicit === 'moderator' || explicit === 'member') return explicit;
  const members: string[] = Array.isArray(community.members) ? community.members.map(String) : [];
  return members.includes(userId) ? 'member' : null;
}

export async function GET(request: NextRequest) {
  try {
    const q = request.nextUrl.searchParams.get('q')?.trim() || '';
    const category = request.nextUrl.searchParams.get('category')?.trim() || '';
    const visibilityFilter = request.nextUrl.searchParams.get('visibility')?.trim() || '';

    const secret = process.env.NEXTAUTH_SECRET || process.env.AUTH_SECRET;
    const token = await getToken({ req: request, secret }).catch(() => null);
    const myId = token ? String(token.id || token.sub || token.email || '') : '';

    const db = await getDb();
    const query: Record<string, unknown> = {};
    if (category && VALID_CATEGORIES.has(category)) {
      query.category = category;
    }
    if (visibilityFilter === 'public' || visibilityFilter === 'private') {
      query.visibility = visibilityFilter === 'public' ? { $ne: 'private' } : 'private';
    }
    if (q) {
      const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      query.$or = [
        { name: { $regex: escaped, $options: 'i' } },
        { description: { $regex: escaped, $options: 'i' } },
      ];
    }

    const docs = await db
      .collection('communities')
      .find(query)
      .sort({ memberCount: -1, createdAt: -1 })
      .limit(40)
      .toArray();

    return NextResponse.json({
      communities: docs.map((c: any) => {
        const members: string[] = Array.isArray(c.members) ? c.members.map(String) : [];
        const joinRequests: Array<{ userId: string; username: string; requestedAt: string }> =
          Array.isArray(c.joinRequests) ? c.joinRequests : [];
        const visibility: LineVisibility = c.visibility === 'private' ? 'private' : 'public';
        const joinedByMe = Boolean(
          myId && (members.includes(myId) || (token?.email && members.includes(String(token.email))))
        );
        const myRole = getRole(c, myId);
        const requestedByMe = Boolean(myId && joinRequests.some((r) => String(r.userId) === myId));
        const canManage = myRole === 'owner' || myRole === 'moderator';

        return {
          id: String(c._id),
          name: c.name,
          slug: c.slug,
          description: c.description || '',
          category: c.category || 'general',
          visibility,
          ownerId: String(c.ownerId || c.creatorId || ''),
          creatorUsername: c.creatorUsername || 'cinephile',
          memberCount: typeof c.memberCount === 'number' ? c.memberCount : members.length,
          joinedByMe,
          myRole,
          requestedByMe,
          pendingRequests: canManage ? joinRequests : [],
          pendingRequestCount: canManage ? joinRequests.length : 0,
          createdAt: c.createdAt ? new Date(c.createdAt).toISOString() : new Date().toISOString(),
        };
      }),
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to load communities';
    console.error('[GET /api/communities]', message);
    return NextResponse.json({ error: 'Failed to load communities' }, { status: 500 });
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
    const action = String(body?.action || 'create');

    // Join / leave / toggleJoin / requestJoin
    if (action === 'toggleJoin' || action === 'join' || action === 'leave' || action === 'requestJoin') {
      const communityId = String(body?.communityId || '').trim();
      if (!ObjectId.isValid(communityId)) {
        return NextResponse.json({ error: 'Valid communityId required' }, { status: 400 });
      }
      const oid = new ObjectId(communityId);
      const existing = await db.collection('communities').findOne({ _id: oid });
      if (!existing) {
        return NextResponse.json({ error: 'Line not found' }, { status: 404 });
      }

      const visibility: LineVisibility = existing.visibility === 'private' ? 'private' : 'public';
      const ownerId = String(existing.ownerId || existing.creatorId || '');
      const members: string[] = Array.isArray(existing.members) ? existing.members.map(String) : [];
      const joinRequests: Array<{ userId: string; username: string; requestedAt: string }> =
        Array.isArray(existing.joinRequests) ? existing.joinRequests : [];
      const isMember = members.includes(userIdStr);

      if (action === 'leave' || (action === 'toggleJoin' && isMember)) {
        if (ownerId === userIdStr) {
          return NextResponse.json({ error: 'The Line owner cannot leave their own Line' }, { status: 400 });
        }
        const nextMembers = members.filter((m) => m !== userIdStr);
        await db.collection('communities').updateOne(
          { _id: oid },
          {
            $set: { members: nextMembers, memberCount: nextMembers.length, updatedAt: new Date() },
            $unset: { [`roles.${userIdStr}`]: '' },
          }
        );
        return NextResponse.json({ joined: false, requested: false, memberCount: nextMembers.length });
      }

      // Private Lines require approval via join request
      if (visibility === 'private' || action === 'requestJoin') {
        if (isMember) {
          return NextResponse.json({ joined: true, requested: false, memberCount: members.length });
        }
        const alreadyRequested = joinRequests.some((r) => String(r.userId) === userIdStr);
        if (!alreadyRequested) {
          const nextRequests = [
            ...joinRequests,
            {
              userId: userIdStr,
              username: user.username || 'user',
              requestedAt: new Date().toISOString(),
            },
          ];
          await db.collection('communities').updateOne(
            { _id: oid },
            { $set: { joinRequests: nextRequests, updatedAt: new Date() } }
          );
          if (ownerId) {
            await createNotification(db, {
              recipientId: ownerId,
              type: 'line_join_request',
              actorId: userIdStr,
              actorUsername: user.username || 'user',
              message: `@${user.username || 'user'} requested to join l/${existing.slug}`,
              targetType: 'line',
              targetId: communityId,
              targetUrl: '/lines',
            });
          }
        }
        return NextResponse.json({ joined: false, requested: true, memberCount: members.length });
      }

      // Public Line instant join
      const nextMembers = Array.from(new Set([...members, userIdStr]));
      await db.collection('communities').updateOne(
        { _id: oid },
        {
          $set: {
            members: nextMembers,
            memberCount: nextMembers.length,
            [`roles.${userIdStr}`]: 'member',
            updatedAt: new Date(),
          },
        }
      );
      return NextResponse.json({ joined: true, requested: false, memberCount: nextMembers.length });
    }

    // Approve or reject join request (owner/moderator only)
    if (action === 'approveRequest' || action === 'rejectRequest') {
      const communityId = String(body?.communityId || '').trim();
      const targetUserId = String(body?.targetUserId || '').trim();
      if (!ObjectId.isValid(communityId) || !targetUserId) {
        return NextResponse.json({ error: 'communityId and targetUserId required' }, { status: 400 });
      }
      const oid = new ObjectId(communityId);
      const existing = await db.collection('communities').findOne({ _id: oid });
      if (!existing) {
        return NextResponse.json({ error: 'Line not found' }, { status: 404 });
      }
      const role = getRole(existing, userIdStr);
      if (role !== 'owner' && role !== 'moderator') {
        return NextResponse.json({ error: 'Only owners or moderators can manage join requests' }, { status: 403 });
      }

      const members: string[] = Array.isArray(existing.members) ? existing.members.map(String) : [];
      const joinRequests: Array<{ userId: string; username: string; requestedAt: string }> =
        Array.isArray(existing.joinRequests) ? existing.joinRequests : [];
      const nextRequests = joinRequests.filter((r) => String(r.userId) !== targetUserId);
      const nextMembers =
        action === 'approveRequest' ? Array.from(new Set([...members, targetUserId])) : members;

      await db.collection('communities').updateOne(
        { _id: oid },
        {
          $set: {
            members: nextMembers,
            memberCount: nextMembers.length,
            joinRequests: nextRequests,
            ...(action === 'approveRequest' ? { [`roles.${targetUserId}`]: 'member' } : {}),
            updatedAt: new Date(),
          },
        }
      );

      if (action === 'approveRequest') {
        await createNotification(db, {
          recipientId: targetUserId,
          type: 'line_join_approved',
          actorId: userIdStr,
          actorUsername: user.username || 'owner',
          message: `You were approved to join l/${existing.slug}`,
          targetType: 'line',
          targetId: communityId,
          targetUrl: '/lines',
        });
      }

      return NextResponse.json({
        success: true,
        memberCount: nextMembers.length,
        pendingRequests: nextRequests,
      });
    }

    // Create Line
    const name = String(body?.name || '').trim();
    const description = String(body?.description || '').trim().slice(0, 280);
    const category = VALID_CATEGORIES.has(String(body?.category)) ? String(body.category) : 'general';
    const visibility: LineVisibility = body?.visibility === 'private' ? 'private' : 'public';

    if (name.length < 3 || name.length > 60) {
      return NextResponse.json({ error: 'Line name must be 3–60 characters' }, { status: 400 });
    }

    const baseSlug = toSlug(name) || `line-${Date.now()}`;
    const existingSlug = await db.collection('communities').findOne({ slug: baseSlug });
    const slug = existingSlug ? `${baseSlug}-${String(Date.now()).slice(-4)}` : baseSlug;
    const now = new Date();

    const doc = {
      name,
      slug,
      description,
      category,
      visibility,
      ownerId: userIdStr,
      creatorId: userIdStr,
      creatorUsername: user.username || 'cinephile',
      members: [userIdStr],
      roles: { [userIdStr]: 'owner' },
      joinRequests: [],
      memberCount: 1,
      createdAt: now,
      updatedAt: now,
    };

    const res = await db.collection('communities').insertOne(doc);
    return NextResponse.json({
      community: {
        id: String(res.insertedId),
        name: doc.name,
        slug: doc.slug,
        description: doc.description,
        category: doc.category,
        visibility: doc.visibility,
        ownerId: doc.ownerId,
        creatorUsername: doc.creatorUsername,
        memberCount: 1,
        joinedByMe: true,
        myRole: 'owner' as LineRole,
        requestedByMe: false,
        pendingRequests: [],
        pendingRequestCount: 0,
        createdAt: now.toISOString(),
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to update Line';
    console.error('[POST /api/communities]', message);
    return NextResponse.json({ error: 'Failed to update Line' }, { status: 500 });
  }
}
