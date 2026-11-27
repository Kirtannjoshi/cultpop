export type EntertainmentContentType =
  | 'movie'
  | 'tv'
  | 'music'
  | 'album'
  | 'artist'
  | 'book'
  | 'comic'
  | 'game';

export interface ResolvedEntertainmentItem {
  internalId: string;
  contentType: EntertainmentContentType;
  externalProviderId: string;
  providerName: 'tmdb' | 'itunes' | 'spotify' | 'google_books' | 'igdb' | 'comicvine' | 'cultpop';
  title: string;
  creator: string | null;
  artworkUrl: string | null;
  releaseYear: string | null;
  metadata?: Record<string, any>;
}

const META_STORAGE_KEY = 'cultpop_media_metadata';

export function getCachedContentMeta(id: string | number): Partial<ResolvedEntertainmentItem> | null {
  if (typeof window === 'undefined') return null;
  try {
    const store = JSON.parse(localStorage.getItem(META_STORAGE_KEY) || '{}');
    const raw = store[String(id)];
    if (!raw) return null;
    return {
      internalId: String(id),
      externalProviderId: String(id),
      title: raw.title || raw.albumName || raw.name || undefined,
      creator: raw.creator || raw.artistName || raw.author || raw.director || null,
      artworkUrl: raw.artworkUrl || raw.posterUrl || raw.coverUrl || null,
      releaseYear: raw.releaseYear || (raw.releaseDate ? String(raw.releaseDate).slice(0, 4) : null),
      contentType: raw.type || raw.contentType,
      providerName: raw.providerName,
    };
  } catch {
    return null;
  }
}

export function cacheResolvedContent(items: ResolvedEntertainmentItem[]) {
  if (typeof window === 'undefined' || items.length === 0) return;
  try {
    const store = JSON.parse(localStorage.getItem(META_STORAGE_KEY) || '{}');
    for (const item of items) {
      if (!item.externalProviderId || !item.title) continue;
      store[String(item.externalProviderId)] = {
        ...(store[String(item.externalProviderId)] || {}),
        title: item.title,
        creator: item.creator,
        artistName: item.creator,
        posterUrl: item.artworkUrl,
        artworkUrl: item.artworkUrl,
        releaseYear: item.releaseYear,
        contentType: item.contentType,
        providerName: item.providerName,
      };
    }
    localStorage.setItem(META_STORAGE_KEY, JSON.stringify(store));
  } catch {}
}

export async function resolveContentBatch(
  requests: Array<{ id: string | number; type: EntertainmentContentType }>
): Promise<Record<string, ResolvedEntertainmentItem>> {
  const result: Record<string, ResolvedEntertainmentItem> = {};
  if (requests.length === 0) return result;

  try {
    const res = await fetch('/api/content/resolve', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items: requests }),
    });
    if (res.ok) {
      const data = await res.json();
      const resolvedList: ResolvedEntertainmentItem[] = data.items || [];
      cacheResolvedContent(resolvedList);
      for (const item of resolvedList) {
        result[`${item.contentType}:${item.externalProviderId}`] = item;
        result[String(item.externalProviderId)] = item;
      }
    }
  } catch {}

  return result;
}

export function formatActivityDescription(opts: {
  actor?: string;
  action: 'added_library' | 'watched' | 'rated' | 'reviewed' | 'created_collection' | 'followed_artist';
  title?: string | null;
  creator?: string | null;
  rating?: number | null;
}): string {
  const actorPrefix = opts.actor ? `${opts.actor} ` : '';
  const quotedTitle = opts.title ? `"${opts.title}"` : 'this title';
  const byCreator = opts.creator ? ` by ${opts.creator}` : '';

  switch (opts.action) {
    case 'added_library':
      return `${actorPrefix}added ${quotedTitle}${byCreator} to their library.`;
    case 'rated':
      return `${actorPrefix}rated ${quotedTitle}${byCreator}${opts.rating ? ` ${opts.rating}/5` : ''}.`;
    case 'reviewed':
      return `${actorPrefix}reviewed ${quotedTitle}${byCreator}.`;
    case 'created_collection':
      return `${actorPrefix}created collection ${quotedTitle}.`;
    case 'followed_artist':
      return `${actorPrefix}followed ${opts.title || 'an artist'}.`;
    case 'watched':
    default:
      return `${actorPrefix}logged ${quotedTitle}${byCreator}.`;
  }
}

