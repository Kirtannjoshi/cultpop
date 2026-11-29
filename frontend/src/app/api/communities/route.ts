import { NextRequest, NextResponse } from 'next/server';
import { ObjectId } from 'mongodb';
import { getToken } from 'next-auth/jwt';
import { getDb } from '@/lib/db';
import { resolveSessionUser } from '@/lib/auth/resolveSessionUser';

export const dynamic = 'force-dynamic';

const VALID_CATEGORIES = new Set(['cinema', 'music', 'books', 'games', 'general']);

function toSlug(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

export async function GET(request: NextRequest) {
  try {
    const q = request.nextUrl.searchParams.get('q')?.trim() || '';
    const category = request.nextUrl.searchParams.get('category')?.trim() || '';

    const secret = process.env.NEXTAUTH_SECRET || process.env.AUTH_SECRET;
    const token = await getToken({ req: request, secret }).catch(() => null);
    const myId = token ? String(token.id || token.sub || token.email || '') : '';

    const db = await getDb();
    const query: Record<string, any> = {};
    if (category && VALID_CATEGORIES.has(category)) {
      query.category = category;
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
      .limit(30)
      .toArray();

    return NextResponse.json({
      communities: docs.map((c: any) => {
        const members: string[] = Array.isArray(c.members) ? c.members.map(String) : [];
        return {
          id: String(c._id),
          name: c.name,
          slug: c.slug,
          description: c.description || '',
          category: c.category || 'general',
          creatorUsername: c.creatorUsername || 'cinephile',
          memberCount: typeof c.memberCount === 'number' ? c.memberCount : members.length,
          joinedByMe: Boolean(myId && (members.includes(myId) || (token?.email && members.includes(String(token.email))))),
          createdAt: c.createdAt ? new Date(c.createdAt).toISOString() : new Date().toISOString(),
        };
      }),
    });
  } catch (err: any) {
    console.error('[GET /api/communities]', err?.message);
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

    if (action === 'toggleJoin') {
      const communityId = String(body?.communityId || '').trim();
      if (!ObjectId.isValid(communityId)) {
        return NextResponse.json({ error: 'Valid communityId required' }, { status: 400 });
      }
      const oid = new ObjectId(communityId);
      const existing = await db.collection('communities').findOne({ _id: oid });
      if (!existing) {
        return NextResponse.json({ error: 'Community not found' }, { status: 404 });
      }

      const members: string[] = Array.isArray(existing.members) ? existing.members.map(String) : [];
      const isMember = members.includes(userIdStr);
      const nextMembers = isMember
        ? members.filter((m) => m !== userIdStr)
        : Array.from(new Set([...members, userIdStr]));

      await db.collection('communities').updateOne(
        { _id: oid },
        { $set: { members: nextMembers, memberCount: nextMembers.length, updatedAt: new Date() } }
      );

      return NextResponse.json({
        joined: !isMember,
        memberCount: nextMembers.length,
      });
    }

    // Create community
    const name = String(body?.name || '').trim();
    const description = String(body?.description || '').trim().slice(0, 280);
    const category = VALID_CATEGORIES.has(String(body?.category)) ? String(body.category) : 'general';

    if (name.length < 3 || name.length > 60) {
      return NextResponse.json({ error: 'Community name must be 3–60 characters' }, { status: 400 });
    }

    const baseSlug = toSlug(name) || `community-${Date.now()}`;
    const existingSlug = await db.collection('communities').findOne({ slug: baseSlug });
    const slug = existingSlug ? `${baseSlug}-${String(Date.now()).slice(-4)}` : baseSlug;
    const now = new Date();

    const doc = {
      name,
      slug,
      description,
      category,
      creatorId: userIdStr,
      creatorUsername: user.username || 'cinephile',
      members: [userIdStr],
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
        creatorUsername: doc.creatorUsername,
        memberCount: 1,
        joinedByMe: true,
        createdAt: now.toISOString(),
      },
    });
  } catch (err: any) {
    console.error('[POST /api/communities]', err?.message);
    return NextResponse.json({ error: 'Failed to update community' }, { status: 500 });
  }
}

