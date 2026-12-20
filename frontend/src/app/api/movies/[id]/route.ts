import { NextRequest, NextResponse } from 'next/server';

const TMDB_API_KEY = process.env.TMDB_API_KEY || '13bcc74d628998142ed24057c461d6a8';
const TMDB_TOKEN = process.env.TMDB_TOKEN;

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const numId = parseInt(id, 10);

  if (!id || isNaN(numId)) {
    return NextResponse.json({ error: 'Valid movie ID required' }, { status: 400 });
  }

  try {
    const headers: Record<string, string> = { accept: 'application/json' };
    if (TMDB_TOKEN) {
      headers['Authorization'] = `Bearer ${TMDB_TOKEN}`;
    }

    const tmdbUrl = TMDB_TOKEN
      ? `https://api.themoviedb.org/3/movie/${numId}?append_to_response=credits,videos,images,release_dates`
      : `https://api.themoviedb.org/3/movie/${numId}?api_key=${TMDB_API_KEY}&append_to_response=credits,videos,images,release_dates`;

    const res = await fetch(tmdbUrl, {
      headers,
      next: { revalidate: 3600 }, // Cache for 1 hour
    });

    if (res.ok) {
      const data = await res.json();
      const posterPath = data.poster_path
        ? (data.poster_path.startsWith('http')
            ? data.poster_path
            : `https://image.tmdb.org/t/p/w500${data.poster_path.startsWith('/') ? '' : '/'}${data.poster_path}`)
        : null;

      const backdropPath = data.backdrop_path
        ? (data.backdrop_path.startsWith('http')
            ? data.backdrop_path
            : `https://image.tmdb.org/t/p/w1280${data.backdrop_path.startsWith('/') ? '' : '/'}${data.backdrop_path}`)
        : null;

      // Pick best title logo image (English preferred, then highest-voted PNG/SVG)
      const logos: any[] = Array.isArray(data.images?.logos) ? data.images.logos : [];
      const bestLogo =
        logos.find((l) => l.iso_639_1 === 'en' && l.file_path) ||
        logos.find((l) => l.iso_639_1 === null && l.file_path) ||
        logos.find((l) => Boolean(l.file_path)) ||
        null;
      const logoUrl = bestLogo?.file_path
        ? `https://image.tmdb.org/t/p/w500${bestLogo.file_path}`
        : null;

      // Pick official YouTube trailer key if available
      const videos: any[] = Array.isArray(data.videos?.results) ? data.videos.results : [];
      const trailer =
        videos.find((v) => v.site === 'YouTube' && v.type === 'Trailer' && v.official) ||
        videos.find((v) => v.site === 'YouTube' && v.type === 'Trailer') ||
        videos.find((v) => v.site === 'YouTube' && v.type === 'Teaser') ||
        null;

      return NextResponse.json({
        id: data.id,
        title: data.title || data.original_title,
        poster_path: data.poster_path,
        posterUrl: posterPath,
        backdrop_path: data.backdrop_path,
        backdropUrl: backdropPath,
        logoUrl,
        trailerKey: trailer?.key || null,
        overview: data.overview || '',
        release_date: data.release_date || '',
        releaseYear: data.release_date ? new Date(data.release_date).getFullYear() : null,
        vote_average: data.vote_average || null,
        runtime: data.runtime || null,
        genres: data.genres || [],
        tagline: data.tagline || '',
      });
    }

    return NextResponse.json({ error: 'Movie not found on TMDB' }, { status: 404 });
  } catch (err: any) {
    console.error(`Error resolving movie ${id}:`, err);
    return NextResponse.json({ error: 'Failed to fetch movie details' }, { status: 500 });
  }
}
