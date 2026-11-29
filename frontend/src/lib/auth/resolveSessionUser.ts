import { NextRequest } from 'next/server';
import { getToken } from 'next-auth/jwt';
import { ObjectId } from 'mongodb';
import { getDb } from '@/lib/db';

export async function resolveSessionUser(request: NextRequest) {
  const secret = process.env.NEXTAUTH_SECRET || process.env.AUTH_SECRET;
  const token = await getToken({ req: request, secret });
  if (!token) return null;

  const db = await getDb();
  const email = token.email ? String(token.email).toLowerCase() : null;
  let user = email
    ? await db.collection('users').findOne({ email }, { projection: { password: 0 } })
    : null;

  if (!user && token.id && ObjectId.isValid(String(token.id))) {
    user = await db
      .collection('users')
      .findOne({ _id: new ObjectId(String(token.id)) }, { projection: { password: 0 } });
  }

  if (!user) return null;
  return { db, user, userIdStr: String(user._id) };
}
