export interface CuratedMovie {
  id: number;
  title: string;
  poster_path: string;
  backdrop_path: string | null;
  vote_average: number;
  release_date: string;
  overview: string;
  original_language?: string;
  genres: { id: number; name: string }[];
  category?: 'trending' | 'now_playing' | 'recommended' | 'cult';
}

// No hardcoded/dummy movies — every item must come from a live TMDB call or DB.
export const CURATED_MOVIES: CuratedMovie[] = [];

const TMDB_GENRE_MAP: Record<number, string> = {
  28: 'Action',
  12: 'Adventure',
  16: 'Animation',
  35: 'Comedy',
  80: 'Crime',
  99: 'Documentary',
  18: 'Drama',
  10751: 'Family',
  14: 'Fantasy',
  36: 'History',
  27: 'Horror',
  10402: 'Music',
  9648: 'Mystery',
  10749: 'Romance',
  878: 'Sci-Fi',
  53: 'Thriller',
  10752: 'War',
  37: 'Western',
};

const TMDB_DEFAULT_KEY = '13bcc74d628998142ed24057c461d6a8';

function getTmdbRequest(path: string): { url: string; headers: Record<string, string> } {
  const apiKey = process.env.TMDB_API_KEY || process.env.NEXT_PUBLIC_TMDB_API_KEY || TMDB_DEFAULT_KEY;
  const token = process.env.TMDB_TOKEN;
  const headers: Record<string, string> = { accept: 'application/json' };
  const sep = path.includes('?') ? '&' : '?';

  if (token) {
    headers.Authorization = `Bearer ${token}`;
    return { url: `https://api.themoviedb.org/3${path}`, headers };
  }
  return { url: `https://api.themoviedb.org/3${path}${sep}api_key=${apiKey}`, headers };
}

function mapTmdbMovie(m: any, category: CuratedMovie['category']): CuratedMovie | null {
  if (!m?.id || !m?.poster_path || typeof m.poster_path !== 'string') return null;
  const genreIds: number[] = Array.isArray(m.genre_ids) ? m.genre_ids : [];
  const genres = genreIds
    .slice(0, 3)
    .map((id) => ({ id, name: TMDB_GENRE_MAP[id] || '' }))
    .filter((g) => Boolean(g.name));

  return {
    id: Number(m.id),
    title: String(m.title || m.original_title || 'Untitled'),
    poster_path: m.poster_path,
    backdrop_path: typeof m.backdrop_path === 'string' && m.backdrop_path.trim() ? m.backdrop_path : null,
    vote_average: typeof m.vote_average === 'number' ? m.vote_average : 0,
    release_date: String(m.release_date || ''),
    overview: String(m.overview || ''),
    original_language: m.original_language ? String(m.original_language) : undefined,
    genres,
    category,
  };
}

async function fetchTmdbList(
  path: string,
  category: CuratedMovie['category'],
  revalidateSeconds = 1800
): Promise<CuratedMovie[]> {
  try {
    const { url, headers } = getTmdbRequest(path);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);

    const res = await fetch(url, {
      headers,
      signal: controller.signal,
      next: { revalidate: revalidateSeconds },
    }).catch(() => null);

    clearTimeout(timeout);
    if (!res || !res.ok) return [];

    const data = await res.json().catch(() => null);
    if (!data || !Array.isArray(data.results)) return [];

    return data.results
      .map((m: any) => mapTmdbMovie(m, category))
      .filter((m: CuratedMovie | null): m is CuratedMovie => m !== null);
  } catch {
    return [];
  }
}

export async function getTrendingMoviesLive(region = 'IN'): Promise<CuratedMovie[]> {
  const [indianTrending, globalTrending] = await Promise.all([
    fetchTmdbList(
      `/discover/movie?sort_by=popularity.desc&region=${encodeURIComponent(region)}&with_original_language=hi|gu|ta|te|ml|kn|mr|bn|pa`,
      'trending',
      1800
    ),
    fetchTmdbList('/trending/movie/week', 'trending', 1800),
  ]);

  const seen = new Set<number>();
  const combined: CuratedMovie[] = [];
  for (const m of [...indianTrending.slice(0, 10), ...globalTrending]) {
    if (seen.has(m.id)) continue;
    seen.add(m.id);
    combined.push(m);
  }
  return combined;
}

export async function getNowPlayingMoviesLive(region = 'IN'): Promise<CuratedMovie[]> {
  return fetchTmdbList(`/movie/now_playing?region=${encodeURIComponent(region)}`, 'now_playing', 1800);
}

export async function getRecommendedMoviesLive(): Promise<CuratedMovie[]> {
  return fetchTmdbList('/movie/top_rated', 'cult', 3600);
}
