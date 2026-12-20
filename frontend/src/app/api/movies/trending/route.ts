import { NextRequest, NextResponse } from 'next/server';

const RAW_BACKEND_URL = process.env.INTERNAL_API_URL || process.env.BACKEND_URL || '';
const HAS_EXTERNAL_BACKEND =
  /^https?:\/\//.test(RAW_BACKEND_URL) &&
  !RAW_BACKEND_URL.includes('localhost:5000') &&
  !RAW_BACKEND_URL.includes('127.0.0.1:5000');
const TMDB_API_KEY = process.env.TMDB_API_KEY || process.env.NEXT_PUBLIC_TMDB_API_KEY || '13bcc74d628998142ed24057c461d6a8';
const TMDB_TOKEN = process.env.TMDB_TOKEN;

export const revalidate = 1800;

export async function GET(request: NextRequest) {
  try {
    const rawPage = Number(request.nextUrl.searchParams.get('page') || '1');
    const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;

    // 1. Only hit external backend if explicitly configured (avoids dead localhost:5000 waterfall)
    if (HAS_EXTERNAL_BACKEND) {
      try {
        const res = await fetch(`${RAW_BACKEND_URL.replace(/\/$/, '')}/api/movies/trending?page=${page}`, {
          headers: { Accept: 'application/json' },
          next: { revalidate: 1800 },
        });
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data.results) && data.results.length > 0 && (page === 1 || data.page === page)) {
            return NextResponse.json(data, {
              headers: { 'Cache-Control': 'public, s-maxage=1800, stale-while-revalidate=3600' },
            });
          }
        }
      } catch {}
    }

    // 2. Direct TMDB fetch (cached with ISR revalidate)
    const headers: Record<string, string> = { Accept: 'application/json' };
    if (TMDB_TOKEN) {
      headers['Authorization'] = `Bearer ${TMDB_TOKEN}`;
    }

    const tmdbUrl = TMDB_TOKEN
      ? `https://api.themoviedb.org/3/trending/movie/week?page=${page}`
      : `https://api.themoviedb.org/3/trending/movie/week?api_key=${TMDB_API_KEY}&page=${page}`;

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3500);

    const res = await fetch(tmdbUrl, {
      headers,
      signal: controller.signal,
      next: { revalidate: 1800 },
    }).catch(() => null);

    clearTimeout(timeout);

    if (res && res.ok) {
      const data = await res.json();
      const filteredResults = Array.isArray(data.results)
        ? data.results.filter((m: any) => Boolean(m?.poster_path))
        : [];
      return NextResponse.json(
        { ...data, results: filteredResults },
        {
          headers: { 'Cache-Control': 'public, s-maxage=1800, stale-while-revalidate=3600' },
        }
      );
    }

    return NextResponse.json({ results: [] });
  } catch {
    return NextResponse.json({ results: [] }, { status: 500 });
  }
}

