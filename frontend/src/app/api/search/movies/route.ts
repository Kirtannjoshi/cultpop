import { NextRequest, NextResponse } from 'next/server';

const API_BASE_URL = process.env.INTERNAL_API_URL || process.env.BACKEND_URL || 'http://localhost:5000';
const TMDB_TOKEN = process.env.TMDB_TOKEN || 'eyJhbGciOiJIUzI1NiJ9.eyJhdWQiOiIxM2JjYzc0ZDYyODk5ODE0MmVkMjQwNTdjNDYxZDZhOCIsIm5iZiI6MTc1OTU1NzA0Ny4xMDQsInN1YiI6IjY4ZTBiNWI3MjNhY2Y4ZDAxZGJkOGJjYiIsInNjb3BlcyI6WyJhcGlfcmVhZCJdLCJ2ZXJzaW9uIjoxfQ.HMt_WONhU8Lre2pgNWBqKQE6e1GqjCjgA8WuwYd59SI';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get('q') || '';

    if (!q.trim()) {
      return NextResponse.json({ results: [] });
    }

    // Try backend express server first
    try {
      const res = await fetch(`${API_BASE_URL}/api/search?q=${encodeURIComponent(q)}`, {
        headers: { Accept: 'application/json' },
        next: { revalidate: 60 }
      });

      if (res.ok) {
        const data = await res.json();
        if (data.results && data.results.length > 0) {
          return NextResponse.json({ results: data.results });
        }
      }
    } catch (backendErr) {
      console.warn('Backend search proxy unavailable, using direct TMDB fallback');
    }

    // Fallback: Direct TMDB Multi-Search API
    const tmdbRes = await fetch(
      `https://api.tmdb.org/3/search/multi?query=${encodeURIComponent(q)}&include_adult=false`,
      {
        headers: {
          Authorization: `Bearer ${TMDB_TOKEN}`,
          Accept: 'application/json'
        },
        next: { revalidate: 300 }
      }
    );

    if (tmdbRes.ok) {
      const tmdbData = await tmdbRes.json();
      const normalized = (tmdbData.results || [])
        .filter((item: any) => item.media_type === 'movie' || item.media_type === 'tv')
        .map((item: any) => ({
          id: String(item.id),
          type: item.media_type === 'tv' ? 'tv' : 'movie',
          title: item.title || item.name,
          year: (item.release_date || item.first_air_date || '').split('-')[0] || undefined,
          coverUrl: item.poster_path ? `https://image.tmdb.org/t/p/w500${item.poster_path}` : undefined,
          creators: [],
          externalIds: { tmdb: item.id },
          externalRating: item.vote_average ? { source: 'TMDB', value: Math.round(item.vote_average * 10) / 10 } : undefined,
          overview: item.overview,
          backdrop_path: item.backdrop_path,
          vote_average: item.vote_average,
          release_date: item.release_date || item.first_air_date,
          media_type: item.media_type,
          isTv: item.media_type === 'tv',
        }));

      return NextResponse.json({ results: normalized });
    }

    return NextResponse.json({ results: [] });
  } catch (error: any) {
    console.error('Movies search proxy error:', error);
    return NextResponse.json({ results: [] }, { status: 500 });
  }
}
