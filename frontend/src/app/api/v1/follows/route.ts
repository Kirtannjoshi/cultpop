import { NextRequest } from 'next/server';
import { apiOk, apiError } from '@/lib/api/v1Response';
import { GET as legacyGet, POST as legacyPost } from '@/app/api/follows/route';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const res = await legacyGet(request);
  const body = await res.json();
  return res.ok
    ? apiOk(body, res.status)
    : apiError('FOLLOWS_ERROR', body?.error || 'Request failed', res.status);
}

export async function POST(request: NextRequest) {
  const res = await legacyPost(request);
  const body = await res.json();
  return res.ok
    ? apiOk(body, res.status)
    : apiError('FOLLOWS_ERROR', body?.error || 'Request failed', res.status);
}

