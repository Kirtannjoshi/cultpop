import { NextRequest, NextResponse } from 'next/server';

const TMDB_API_KEY = process.env.TMDB_API_KEY || process.env.NEXT_PUBLIC_TMDB_API_KEY || '13bcc74d628998142ed24057c461d6a8';
const TMDB_TOKEN = process.env.TMDB_TOKEN;

export const dynamic = 'force-dynamic';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    if (!id) {
      return NextResponse.json({ error: 'Person ID required' }, { status: 400 });
    }

    const headers: Record<string, string> = { accept: 'application/json' };
    if (TMDB_TOKEN) {
      headers['Authorization'] = `Bearer ${TMDB_TOKEN}`;
    }

    const tmdbUrl = TMDB_TOKEN
      ? `https://api.themoviedb.org/3/person/${id}?append_to_response=combined_credits,external_ids,images`
      : `https://api.themoviedb.org/3/person/${id}?api_key=${TMDB_API_KEY}&append_to_response=combined_credits,external_ids,images`;

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3500);

    const res = await fetch(tmdbUrl, {
      headers,
      signal: controller.signal,
      next: { revalidate: 3600 },
    }).catch(() => null);

    clearTimeout(timeout);

    if (!res || !res.ok) {
      return NextResponse.json(
        { error: 'Failed to fetch person details from TMDB' },
        { status: res ? res.status : 502 }
      );
    }

    const data = await res.json();
    return NextResponse.json(data);
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || 'Internal server error' },
      { status: 500 }
    );
  }
}

