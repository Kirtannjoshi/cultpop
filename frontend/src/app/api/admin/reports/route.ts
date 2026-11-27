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
  if (token?.email && adminEmails.includes(String(token.email).toLowerCase())) return true;
  if (token?.role === 'admin') return true;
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
    const reports = await db
      .collection('reports')
      .find({})
      .sort({ createdAt: -1 })
      .limit(100)
      .toArray();
    return NextResponse.json({
      reports: reports.map((r: any) => ({ ...r, _id: String(r._id) })),
    });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Failed to fetch reports' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const secret = process.env.NEXTAUTH_SECRET || process.env.AUTH_SECRET;
    const token = await getToken({ req: request, secret });
    if (!token) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }
    const body = await request.json();
    const { targetType, targetId, reason, details } = body;
    if (!targetType || !targetId || !reason) {
      return NextResponse.json({ error: 'targetType, targetId, and reason are required' }, { status: 400 });
    }
    const db = await getDb();
    const doc = {
      reporterId: String(token.id || token.sub || token.email),
      reporterUsername: String(token.username || token.name || 'user'),
      targetType,
      targetId: String(targetId),
      reason: String(reason),
      details: String(details || ''),
      status: 'open',
      createdAt: new Date(),
      resolvedAt: null,
    };
    const result = await db.collection('reports').insertOne(doc);
    return NextResponse.json({ success: true, id: String(result.insertedId) });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Failed to submit report' }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  const isAdmin = await verifyAdmin(request);
  if (!isAdmin) {
    return NextResponse.json({ error: 'Admin authorization required' }, { status: 403 });
  }
  try {
    const { reportId, status } = await request.json();
    if (!reportId || !ObjectId.isValid(reportId) || !['resolved', 'dismissed', 'open'].includes(status)) {
      return NextResponse.json({ error: 'Invalid reportId or status' }, { status: 400 });
    }
    const db = await getDb();
    await db.collection('reports').updateOne(
      { _id: new ObjectId(reportId) },
      { $set: { status, resolvedAt: status === 'open' ? null : new Date() } }
    );
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Failed to update report' }, { status: 500 });
  }
}

