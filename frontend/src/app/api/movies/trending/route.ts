import { NextRequest, NextResponse } from 'next/server';
import { tmdbFetch } from '@/lib/tmdb/client';

export const revalidate = 1800;

export async function GET(request: NextRequest) {
  const rawPage = Number(request.nextUrl.searchParams.get('page') || '1');
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;

  const result = await tmdbFetch<any>(`/trending/movie/week?page=${page}`, {
    timeoutMs: 4000,
    retries: 2,
    ttlMs: 30 * 60 * 1000,
    revalidate: 1800,
  });

  if (!result.data) {
    return NextResponse.json(
      { results: [], stale: false, retryable: true, error: 'TMDB temporarily unreachable' },
      { status: 503 }
    );
  }

  const filteredResults = Array.isArray(result.data.results)
    ? result.data.results.filter((m: any) => Boolean(m?.poster_path))
    : [];

  return NextResponse.json(
    { ...result.data, results: filteredResults, stale: result.stale },
    {
      headers: {
        'Cache-Control': result.stale
          ? 'public, s-maxage=60, stale-while-revalidate=300'
          : 'public, s-maxage=1800, stale-while-revalidate=3600',
      },
    }
  );
}
