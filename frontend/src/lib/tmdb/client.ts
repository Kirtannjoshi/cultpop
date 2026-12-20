/**
 * Central Resilient TMDB Client
 * - Short timeout (4s default) via AbortController so slow/blocked networks never hang 10s+
 * - Up to 2 retries with exponential backoff ONLY for timeouts, 5xx, and 429
 * - In-flight request deduplication (coalesces identical concurrent requests)
 * - In-memory stale-while-error cache so repeat visits or temporary TMDB outages serve data instead of 500s
 * - Bearer token preferred; NEVER logs API keys or tokens
 */

interface CacheEntry<T> {
  data: T;
  expiresAt: number;
  storedAt: number;
}

const memoryCache = new Map<string, CacheEntry<unknown>>();
const inFlight = new Map<string, Promise<unknown>>();

const DEFAULT_TIMEOUT_MS = 4000;
const DEFAULT_TTL_MS = 60 * 60 * 1000; // 1 hour fresh
const MAX_STALE_MS = 24 * 60 * 60 * 1000; // 24 hours stale fallback

function getCredentials(): { token?: string; apiKey?: string } {
  const token = process.env.TMDB_TOKEN?.trim() || undefined;
  const apiKey =
    process.env.TMDB_API_KEY?.trim() ||
    process.env.NEXT_PUBLIC_TMDB_API_KEY?.trim() ||
    undefined;
  return { token, apiKey };
}

export interface TmdbFetchOptions {
  timeoutMs?: number;
  retries?: number;
  ttlMs?: number;
  revalidate?: number;
}

export interface TmdbFetchResult<T> {
  data: T | null;
  status: number;
  stale: boolean;
  error?: string;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function shouldRetry(status: number | null, err: unknown): boolean {
  if (status === 429 || (status !== null && status >= 500)) return true;
  if (err && typeof err === 'object' && 'name' in err) {
    const name = String((err as { name: string }).name);
    if (name === 'AbortError' || name === 'TypeError') return true;
  }
  return false;
}

export async function tmdbFetch<T = any>(
  path: string,
  options: TmdbFetchOptions = {}
): Promise<TmdbFetchResult<T>> {
  const {
    timeoutMs = DEFAULT_TIMEOUT_MS,
    retries = 2,
    ttlMs = DEFAULT_TTL_MS,
    revalidate = Math.floor(ttlMs / 1000),
  } = options;

  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  const cacheKey = cleanPath;

  // 1. Fresh cache hit
  const cached = memoryCache.get(cacheKey) as CacheEntry<T> | undefined;
  if (cached && cached.expiresAt > Date.now()) {
    return { data: cached.data, status: 200, stale: false };
  }

  // 2. Deduplicate identical concurrent requests
  const existingFlight = inFlight.get(cacheKey) as Promise<TmdbFetchResult<T>> | undefined;
  if (existingFlight) {
    return existingFlight;
  }

  const exec = (async (): Promise<TmdbFetchResult<T>> => {
    const { token, apiKey } = getCredentials();
    const sep = cleanPath.includes('?') ? '&' : '?';
    const headers: Record<string, string> = { Accept: 'application/json' };

    let url = `https://api.themoviedb.org/3${cleanPath}`;
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    } else if (apiKey) {
      url = `${url}${sep}api_key=${encodeURIComponent(apiKey)}`;
    } else {
      return {
        data: cached && Date.now() - cached.storedAt < MAX_STALE_MS ? cached.data : null,
        status: 503,
        stale: Boolean(cached),
        error: 'TMDB credentials not configured',
      };
    }

    let lastStatus: number | null = null;
    let lastError = 'TMDB request failed';

    for (let attempt = 0; attempt <= retries; attempt++) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);

      try {
        const res = await fetch(url, {
          headers,
          signal: controller.signal,
          next: { revalidate },
        });
        clearTimeout(timer);
        lastStatus = res.status;

        if (res.ok) {
          const data = (await res.json()) as T;
          memoryCache.set(cacheKey, {
            data,
            storedAt: Date.now(),
            expiresAt: Date.now() + ttlMs,
          });
          return { data, status: res.status, stale: false };
        }

        // Do not retry 404 or client errors (except 429)
        if (!shouldRetry(res.status, null) || attempt === retries) {
          lastError = `TMDB responded with HTTP ${res.status}`;
          break;
        }
      } catch (err: unknown) {
        clearTimeout(timer);
        lastError =
          err instanceof Error && err.name === 'AbortError'
            ? `TMDB timed out after ${timeoutMs}ms`
            : 'TMDB network error';

        if (!shouldRetry(null, err) || attempt === retries) {
          break;
        }
      }

      // Exponential backoff (250ms, 500ms)
      await sleep(250 * Math.pow(2, attempt));
    }

    // Serve stale cached data rather than surfacing a raw 500
    if (cached && Date.now() - cached.storedAt < MAX_STALE_MS) {
      return { data: cached.data, status: 200, stale: true, error: lastError };
    }

    return {
      data: null,
      status: lastStatus === 404 ? 404 : 503,
      stale: false,
      error: lastError,
    };
  })();

  inFlight.set(cacheKey, exec);
  try {
    return await exec;
  } finally {
    inFlight.delete(cacheKey);
  }
}

/**
 * Deterministic poster picker for per-user poster variants (Phase 5).
 * Hashes userId + movieId over vetted candidate posters so the same user
 * always sees the same poster with zero flicker.
 */
export function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h >>> 0);
}

export interface TmdbImageCandidate {
  file_path: string;
  iso_639_1: string | null;
  vote_average?: number;
  width?: number;
  height?: number;
}

export function selectUserPoster(
  posters: TmdbImageCandidate[] | undefined,
  defaultPosterPath: string | null,
  userKey: string,
  preferredLangs: string[] = ['en', 'hi']
): { posterPath: string | null; variantId: string } {
  if (!Array.isArray(posters) || posters.length === 0) {
    return { posterPath: defaultPosterPath, variantId: defaultPosterPath || 'default' };
  }

  // Quality gate: min width 342px and non-zero path
  const vetted = posters.filter(
    (p) => Boolean(p?.file_path) && (p.width === undefined || p.width >= 342)
  );
  if (vetted.length === 0) {
    return { posterPath: defaultPosterPath, variantId: defaultPosterPath || 'default' };
  }

  const langSet = new Set(preferredLangs.map((l) => l.toLowerCase()));
  const preferred = vetted.filter(
    (p) => p.iso_639_1 === null || langSet.has(String(p.iso_639_1).toLowerCase())
  );
  const pool = (preferred.length > 0 ? preferred : vetted)
    .sort((a, b) => (b.vote_average || 0) - (a.vote_average || 0))
    .slice(0, 6);

  const idx = hashString(userKey) % pool.length;
  const chosen = pool[idx]?.file_path || defaultPosterPath;
  return { posterPath: chosen, variantId: chosen || 'default' };
}

