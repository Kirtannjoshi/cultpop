/**
 * Safe Image URL Resolution & Size Optimization Utility
 * - Prevents double-URL bugs and 404s from relative/malformed TMDB paths.
 * - Requests appropriately sized artwork from TMDB, iTunes, and IGDB instead of "original".
 */

export type ImageSize = 'sm' | 'md' | 'lg' | 'hero';

export const DARK_BLUR_DATA_URL =
  'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxNiIgaGVpZ2h0PSIyNCI+PHJlY3Qgd2lkdGg9IjE2IiBoZWlnaHQ9IjI0IiBmaWxsPSIjMTYxODFkIi8+PC9zdmc+';

// Session-scoped registry so broken image URLs (e.g. 404s) are never retried.
const failedImageUrls = new Set<string>();

export function markImageUrlFailed(url?: string | null): void {
  if (!url) return;
  failedImageUrls.add(url.trim());
}

export function hasImageUrlFailed(url?: string | null): boolean {
  if (!url) return true;
  return failedImageUrls.has(url.trim());
}

const TMDB_POSTER_SIZES: Record<ImageSize, string> = {
  sm: 'w185',
  md: 'w342',
  lg: 'w500',
  hero: 'w780',
};

const TMDB_BACKDROP_SIZES: Record<ImageSize, string> = {
  sm: 'w300',
  md: 'w780',
  lg: 'w1280',
  hero: 'w1280',
};

const ITUNES_SIZES: Record<ImageSize, string> = {
  sm: '200x200bb',
  md: '400x400bb',
  lg: '600x600bb',
  hero: '1000x1000bb',
};

const IGDB_SIZES: Record<ImageSize, string> = {
  sm: 't_cover_small',
  md: 't_cover_big',
  lg: 't_cover_big',
  hero: 't_720p',
};

export function optimizeExternalImageUrl(url: string, size: ImageSize = 'md', kind: 'poster' | 'backdrop' = 'poster'): string {
  // Rewrite TMDB image sizes (including "original")
  if (url.includes('image.tmdb.org/t/p/')) {
    const target = kind === 'backdrop' ? TMDB_BACKDROP_SIZES[size] : TMDB_POSTER_SIZES[size];
    return url.replace(/\/t\/p\/(original|w\d+)\//, `/t/p/${target}/`);
  }

  // Rewrite iTunes / Apple Music artwork sizes
  if (url.includes('mzstatic.com/image/thumb/')) {
    return url.replace(/\/\d+x\d+(bb|sr|cc)?\./, `/${ITUNES_SIZES[size]}.`);
  }

  // Rewrite IGDB artwork sizes
  if (url.includes('images.igdb.com/igdb/image/upload/')) {
    return url.replace(/\/upload\/t_[a-z0-9_]+\//i, `/upload/${IGDB_SIZES[size]}/`);
  }

  return url;
}

export function getSafePosterUrl(path?: string | null, size: ImageSize = 'md'): string | null {
  if (!path) return null;
  const trimmed = path.trim();
  if (trimmed.length === 0) return null;

  const resolved =
    trimmed.startsWith('http://') || trimmed.startsWith('https://')
      ? optimizeExternalImageUrl(trimmed, size, 'poster')
      : `https://image.tmdb.org/t/p/${TMDB_POSTER_SIZES[size]}${trimmed.startsWith('/') ? trimmed : `/${trimmed}`}`;

  return failedImageUrls.has(resolved) ? null : resolved;
}

export function getSafeBackdropUrl(path?: string | null, size: ImageSize = 'lg'): string | null {
  if (!path) return null;
  const trimmed = path.trim();
  if (trimmed.length === 0) return null;

  const resolved =
    trimmed.startsWith('http://') || trimmed.startsWith('https://')
      ? optimizeExternalImageUrl(trimmed, size, 'backdrop')
      : `https://image.tmdb.org/t/p/${TMDB_BACKDROP_SIZES[size]}${trimmed.startsWith('/') ? trimmed : `/${trimmed}`}`;

  return failedImageUrls.has(resolved) ? null : resolved;
}

