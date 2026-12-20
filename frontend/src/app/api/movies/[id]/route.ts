import { NextRequest, NextResponse } from 'next/server';
import { tmdbFetch, selectUserPoster } from '@/lib/tmdb/client';

const INDIA_RELEASE_TYPES = new Set([1, 2, 3, 4]); // Premiere, Theatrical (limited), Theatrical, Digital

function computeReleaseInfo(data: any): {
  status: string;
  isReleased: boolean;
  displayDate: string;
  dateConfirmed: boolean;
} {
  const status = String(data?.status || 'Released');
  const rawDate = typeof data?.release_date === 'string' ? data.release_date.trim() : '';

  // Look for India release date first, then global
  const releaseGroups: any[] = Array.isArray(data?.release_dates?.results)
    ? data.release_dates.results
    : [];
  const inGroup = releaseGroups.find((r) => r.iso_3166_1 === 'IN');
  const inRelease = Array.isArray(inGroup?.release_dates)
    ? inGroup.release_dates.find((d: any) => INDIA_RELEASE_TYPES.has(d.type) && d.release_date)
    : null;
  const effectiveDate = (inRelease?.release_date ? String(inRelease.release_date).slice(0, 10) : rawDate) || '';

  const parsed = effectiveDate ? new Date(`${effectiveDate}T00:00:00Z`) : null;
  const validDate = Boolean(parsed && !Number.isNaN(parsed.getTime()));
  const today = new Date();
  const isPastOrToday = Boolean(validDate && parsed && parsed.getTime() <= today.getTime());

  const isReleased =
    status === 'Released' || (isPastOrToday && status !== 'Rumored' && status !== 'Planned' && status !== 'In Production');

  if (isReleased && validDate && parsed) {
    return {
      status: 'Released',
      isReleased: true,
      displayDate: parsed.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }),
      dateConfirmed: true,
    };
  }

  if (validDate && parsed && !isPastOrToday) {
    return {
      status,
      isReleased: false,
      displayDate: `Releases ${parsed.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}`,
      dateConfirmed: true,
    };
  }

  if (effectiveDate && /^\d{4}/.test(effectiveDate)) {
    return {
      status,
      isReleased: false,
      displayDate: `Expected ${effectiveDate.slice(0, 4)}`,
      dateConfirmed: false,
    };
  }

  return {
    status,
    isReleased: false,
    displayDate: 'Release date TBA',
    dateConfirmed: false,
  };
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const numId = parseInt(id, 10);

  if (!id || Number.isNaN(numId)) {
    return NextResponse.json({ error: 'Valid movie ID required' }, { status: 400 });
  }

  const userKey =
    request.cookies.get('cultpop_anon_id')?.value ||
    request.nextUrl.searchParams.get('uid') ||
    'guest';

  const result = await tmdbFetch<any>(
    `/movie/${numId}?append_to_response=credits,videos,images,release_dates`,
    { timeoutMs: 4000, retries: 2, ttlMs: 60 * 60 * 1000 }
  );

  // Never return a raw 500 to the UI — return graceful retryable response
  if (!result.data) {
    return NextResponse.json(
      {
        error: result.status === 404 ? 'Movie not found on TMDB' : 'TMDB temporarily unreachable',
        retryable: result.status !== 404,
      },
      { status: result.status === 404 ? 404 : 503 }
    );
  }

  const data = result.data;
  const origLang = data.original_language ? String(data.original_language) : 'en';
  const defaultPoster = data.poster_path || null;
  const { posterPath: selectedPoster, variantId } = selectUserPoster(
    data.images?.posters,
    defaultPoster,
    `${userKey}:${numId}`,
    ['en', 'hi', origLang]
  );

  const toPosterUrl = (p?: string | null) =>
    p
      ? p.startsWith('http')
        ? p
        : `https://image.tmdb.org/t/p/w500${p.startsWith('/') ? '' : '/'}${p}`
      : null;

  const backdropUrl = data.backdrop_path
    ? data.backdrop_path.startsWith('http')
      ? data.backdrop_path
      : `https://image.tmdb.org/t/p/w1280${data.backdrop_path.startsWith('/') ? '' : '/'}${data.backdrop_path}`
    : null;

  // Pick best title logo image (English preferred, then original language, then neutral)
  const logos: any[] = Array.isArray(data.images?.logos) ? data.images.logos : [];
  const bestLogo =
    logos.find((l) => l.iso_639_1 === 'en' && l.file_path) ||
    logos.find((l) => l.iso_639_1 === origLang && l.file_path) ||
    logos.find((l) => l.iso_639_1 === null && l.file_path) ||
    logos.find((l) => Boolean(l.file_path)) ||
    null;
  const logoUrl = bestLogo?.file_path ? `https://image.tmdb.org/t/p/w500${bestLogo.file_path}` : null;

  // Pick official YouTube trailer key if available
  const videos: any[] = Array.isArray(data.videos?.results) ? data.videos.results : [];
  const trailer =
    videos.find((v) => v.site === 'YouTube' && v.type === 'Trailer' && v.official) ||
    videos.find((v) => v.site === 'YouTube' && v.type === 'Trailer') ||
    videos.find((v) => v.site === 'YouTube' && v.type === 'Teaser') ||
    null;

  const releaseInfo = computeReleaseInfo(data);

  return NextResponse.json(
    {
      id: data.id,
      title: data.title || data.original_title,
      poster_path: selectedPoster,
      default_poster_path: defaultPoster,
      posterVariantId: variantId,
      posterUrl: toPosterUrl(selectedPoster),
      ogPosterUrl: toPosterUrl(defaultPoster), // OG/share links always use default poster
      backdrop_path: data.backdrop_path,
      backdropUrl,
      logoUrl,
      trailerKey: trailer?.key || null,
      overview: data.overview || '',
      release_date: data.release_date || '',
      releaseYear: data.release_date ? new Date(data.release_date).getFullYear() : null,
      releaseStatus: releaseInfo.status,
      isReleased: releaseInfo.isReleased,
      releaseDisplay: releaseInfo.displayDate,
      releaseDateConfirmed: releaseInfo.dateConfirmed,
      vote_average: data.vote_average || null,
      runtime: data.runtime || null,
      genres: data.genres || [],
      tagline: data.tagline || '',
      stale: result.stale,
    },
    {
      headers: {
        'Cache-Control': result.stale
          ? 'public, s-maxage=60, stale-while-revalidate=300'
          : 'public, s-maxage=3600, stale-while-revalidate=86400',
      },
    }
  );
}
