import { NextRequest, NextResponse } from 'next/server';
import { ObjectId } from 'mongodb';
import { resolveSessionUser } from '@/lib/auth/resolveSessionUser';
import {
  RECOMMENDATION_WEIGHTS,
  rankRecommendations,
  type RecommendationCandidate,
  type UserTasteProfile,
} from '@/lib/recommendationEngine';
import { getSafePosterUrl } from '@/lib/utils/movieImage';

export const dynamic = 'force-dynamic';

const TMDB_API_KEY =
  process.env.TMDB_API_KEY || process.env.NEXT_PUBLIC_TMDB_API_KEY || '13bcc74d628998142ed24057c461d6a8';
const TMDB_TOKEN = process.env.TMDB_TOKEN;

const TMDB_GENRE_NAMES: Record<number, string> = {
  28: 'action',
  12: 'adventure',
  16: 'animation',
  35: 'comedy',
  80: 'crime',
  99: 'documentary',
  18: 'drama',
  10751: 'family',
  14: 'fantasy',
  36: 'history',
  27: 'horror',
  10402: 'music',
  9648: 'mystery',
  10749: 'romance',
  878: 'sci-fi',
  53: 'thriller',
  10752: 'war',
  37: 'western',
};

async function fetchTmdb(path: string) {
  const headers: Record<string, string> = { Accept: 'application/json' };
  let url = `https://api.themoviedb.org/3${path}`;
  if (TMDB_TOKEN) {
    headers.Authorization = `Bearer ${TMDB_TOKEN}`;
  } else {
    url += `${path.includes('?') ? '&' : '?'}api_key=${TMDB_API_KEY}`;
  }
  const res = await fetch(url, { headers, next: { revalidate: 1800 } }).catch(() => null);
  if (!res?.ok) return [];
  const data = await res.json().catch(() => ({}));
  return Array.isArray(data.results) ? data.results : [];
}

export async function GET(request: NextRequest) {
  try {
    const requestedCountry = request.nextUrl.searchParams.get('country')?.trim().toUpperCase();
    const limit = Math.min(30, Math.max(4, Number(request.nextUrl.searchParams.get('limit') || '16')));
    const variant =
      request.nextUrl.searchParams.get('variant') === 'genre_heavy' ? 'genre_heavy' : 'india_first';

    const profile: UserTasteProfile = {
      country: requestedCountry && /^[A-Z]{2}$/.test(requestedCountry) ? requestedCountry : 'IN',
      preferredGenres: [],
      followedCreators: [],
      loggedIds: new Set<string>(),
    };

    const auth = await resolveSessionUser(request).catch(() => null);
    if (auth) {
      const { db, user, userIdStr } = auth;
      if (!requestedCountry && typeof user.country === 'string' && /^[A-Za-z]{2}$/.test(user.country)) {
        profile.country = user.country.toUpperCase();
      }
      if (Array.isArray(user.followedArtists)) {
        profile.followedCreators = user.followedArtists
          .map((a: any) => String(a?.name || '').trim())
          .filter(Boolean);
      }

      const userIdMatch = ObjectId.isValid(userIdStr)
        ? { $in: [userIdStr, new ObjectId(userIdStr)] }
        : userIdStr;

      const [logs, diaries] = await Promise.all([
        db.collection('entertainmentlogs').find({ userId: userIdMatch }).sort({ loggedAt: -1 }).limit(30).toArray().catch(() => []),
        db.collection('diaries').find({ userId: userIdMatch }).sort({ watchedAt: -1 }).limit(30).toArray().catch(() => []),
      ]);

      const genreCounts = new Map<string, number>();
      const bumpGenre = (g: unknown) => {
        const name = typeof g === 'string' ? g.toLowerCase() : typeof g === 'object' && g && 'name' in g ? String((g as any).name).toLowerCase() : '';
        if (name) genreCounts.set(name, (genreCounts.get(name) || 0) + 1);
      };

      logs.forEach((l: any) => {
        profile.loggedIds.add(`${l.mediaType || 'movie'}:${String(l.mediaId)}`);
        if (Array.isArray(l.genres)) l.genres.forEach(bumpGenre);
      });
      diaries.forEach((d: any) => {
        profile.loggedIds.add(`movie:${String(d.movieId)}`);
        if (Array.isArray(d.genres)) d.genres.forEach(bumpGenre);
      });

      profile.preferredGenres = Array.from(genreCounts.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 6)
        .map(([g]) => g);
    }

    // Fetch regional (India-first or user country) + global trending in parallel
    const [regionalMovies, globalMovies] = await Promise.all([
      fetchTmdb(`/discover/movie?sort_by=popularity.desc&region=${profile.country}&with_original_language=${profile.country === 'IN' ? 'hi|ta|te|ml' : 'en'}`),
      fetchTmdb('/trending/movie/week'),
    ]);

    const toCandidate = (m: any): RecommendationCandidate => ({
      id: String(m.id),
      mediaType: 'movie',
      title: m.title || m.original_title || 'Untitled',
      subtitle: m.original_language ? String(m.original_language).toUpperCase() : '',
      imageUrl: getSafePosterUrl(m.poster_path, 'md'),
      year: m.release_date ? Number(String(m.release_date).slice(0, 4)) : null,
      rating: typeof m.vote_average === 'number' ? m.vote_average : null,
      popularity: typeof m.popularity === 'number' ? m.popularity : null,
      genres: Array.isArray(m.genre_ids)
        ? m.genre_ids.map((id: number) => TMDB_GENRE_NAMES[id]).filter(Boolean)
        : [],
      creators: [],
      region: m.original_language || null,
    });

    const candidates = [...regionalMovies, ...globalMovies].map(toCandidate);
    const items = rankRecommendations(candidates, profile, limit);

    return NextResponse.json(
      {
        country: profile.country,
        variant,
        coldStart: profile.preferredGenres.length === 0 && profile.followedCreators.length === 0,
        weights: RECOMMENDATION_WEIGHTS,
        items,
      },
      {
        headers: {
          'Cache-Control': auth
            ? 'private, max-age=120'
            : 'public, s-maxage=1800, stale-while-revalidate=3600',
        },
      }
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to compute recommendations';
    console.error('[GET /api/recommendations]', message);
    return NextResponse.json({ error: 'Failed to compute recommendations', items: [] }, { status: 500 });
  }
}

