export type MediaType = 'movie' | 'tv' | 'music' | 'book' | 'game';

export interface ExternalRating {
  source: string;
  value: number | string;
}

export interface ExternalIds {
  tmdb?: string | number;
  imdb?: string;
  igdb?: string | number;
  spotify?: string;
  googleBooks?: string;
  [key: string]: string | number | undefined;
}

export interface MediaItem {
  id: string;
  type: MediaType;
  title: string;
  year?: number | string;
  coverUrl?: string;
  creators: string[];
  externalIds?: ExternalIds;
  externalRating?: ExternalRating;
  // Optional extra metadata for detail views
  overview?: string;
  genres?: string[];
  backdropUrl?: string;
}

export type LogStatus = 'completed' | 'in_progress' | 'planned' | 'dropped' | 'watched' | 'listened' | 'read' | 'played';

export interface LogEntry {
  id?: string;
  userId: string;
  mediaId: string;
  mediaItem?: MediaItem;
  type: MediaType;
  status: LogStatus;
  rating: number; // 0.5 to 5
  review?: string;
  date: string;
}

/**
 * Normalizes title for deduplication:
 * Strips bracketed text like (From ...), (Remastered), - Single, etc.
 */
export function normalizeMediaTitle(title: string): string {
  if (!title) return '';
  return title
    .toLowerCase()
    .replace(/\(from[^)]*\)/gi, '')
    .replace(/\(remastered[^)]*\)/gi, '')
    .replace(/\(deluxe[^)]*\)/gi, '')
    .replace(/\(expanded[^)]*\)/gi, '')
    .replace(/\(edition[^)]*\)/gi, '')
    .replace(/\(bonus[^)]*\)/gi, '')
    .replace(/\(ost[^)]*\)/gi, '')
    .replace(/- single/gi, '')
    .replace(/- EP/gi, '')
    .replace(/remastered/gi, '')
    .replace(/[^a-z0-9\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Deduplicates music/game/media items based on normalized title + primary creator/artist.
 * Keeps the entry with cover art if available.
 */
export function dedupeMediaItems(items: MediaItem[]): MediaItem[] {
  const map = new Map<string, MediaItem>();

  for (const item of items) {
    if (!item) continue;
    const normTitle = normalizeMediaTitle(item.title);
    const primaryCreator = item.creators?.[0]
      ? item.creators[0].toLowerCase().trim()
      : '';
    const key = `${item.type}:${normTitle}:${primaryCreator}`;

    const existing = map.get(key);
    if (!existing) {
      map.set(key, item);
    } else {
      // Keep entry that has coverUrl over one that doesn't
      if (!existing.coverUrl && item.coverUrl) {
        map.set(key, item);
      }
    }
  }

  return Array.from(map.values());
}

/**
 * Map raw movie/TV TMDB upstream objects to MediaItem
 */
export function mapTmdbToMediaItem(item: any): MediaItem {
  const isTv = item.media_type === 'tv' || item.isTv || !!item.first_air_date;
  const releaseDate = item.release_date || item.first_air_date || item.year || '';
  const yearStr = typeof releaseDate === 'string' && releaseDate.includes('-')
    ? releaseDate.split('-')[0]
    : String(releaseDate || '');

  let coverUrl = item.coverUrl;
  if (item.poster_path) {
    const trimmed = String(item.poster_path).trim();
    if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
      coverUrl = trimmed;
    } else {
      const clean = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
      coverUrl = `https://image.tmdb.org/t/p/w500${clean}`;
    }
  }

  let backdropUrl = item.backdropUrl;
  if (item.backdrop_path) {
    const trimmed = String(item.backdrop_path).trim();
    if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
      backdropUrl = trimmed;
    } else {
      const clean = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
      backdropUrl = `https://image.tmdb.org/t/p/w1280${clean}`;
    }
  }

  return {
    id: String(item.id),
    type: isTv ? 'tv' : 'movie',
    title: item.title || item.name || 'Untitled',
    year: yearStr || undefined,
    coverUrl: coverUrl || undefined,
    creators: Array.isArray(item.creators) ? item.creators : (item.director ? [item.director] : []),
    externalIds: { tmdb: item.id },
    externalRating: item.vote_average ? { source: 'TMDB', value: Math.round(item.vote_average * 10) / 10 } : undefined,
    overview: item.overview,
    genres: item.genres,
    backdropUrl: backdropUrl || undefined,
  };
}

/**
 * Map iTunes / Music upstream objects to MediaItem
 */
export function mapMusicToMediaItem(item: any): MediaItem {
  const rawId = item.id || item.collectionId || item.trackId;
  const releaseDate = item.releaseDate || item.year || '';
  const yearStr = typeof releaseDate === 'string' && releaseDate.includes('-')
    ? releaseDate.split('-')[0]
    : String(releaseDate || '');

  let coverUrl = item.artworkUrl || item.artwork || item.coverUrl;
  if (coverUrl) {
    coverUrl = coverUrl
      .replace('100x100bb.jpg', '600x600bb.jpg')
      .replace('200x200bb.jpg', '600x600bb.jpg')
      .replace('400x400bb.jpg', '600x600bb.jpg');
  }

  const artist = item.artistName || item.artist;

  return {
    id: String(rawId),
    type: 'music',
    title: item.title || item.collectionName || item.trackName || 'Untitled Track',
    year: yearStr || undefined,
    coverUrl: coverUrl || undefined,
    creators: artist ? [artist] : [],
    externalIds: { spotify: item.spotifyId, itunes: rawId },
    externalRating: item.rating ? { source: 'User', value: item.rating } : undefined,
    genres: item.primaryGenreName ? [item.primaryGenreName] : item.genres,
  };
}

/**
 * Map Google Books / OpenLibrary upstream objects to MediaItem
 */
export function mapBookToMediaItem(item: any): MediaItem {
  const rawId = item.id;
  const pubDate = item.publishedDate || item.firstPublishYear || item.year || '';
  const yearStr = typeof pubDate === 'string' && pubDate.includes('-')
    ? pubDate.split('-')[0]
    : String(pubDate || '');

  const authors = Array.isArray(item.authors)
    ? item.authors
    : (item.author ? [item.author] : []);

  return {
    id: String(rawId),
    type: 'book',
    title: item.title || 'Untitled Book',
    year: yearStr || undefined,
    coverUrl: item.coverUrl || undefined,
    creators: authors,
    externalIds: { googleBooks: rawId },
    externalRating: item.averageRating ? { source: 'Google Books', value: item.averageRating } : undefined,
    overview: item.description,
    genres: item.categories || item.subjects,
  };
}

/**
 * Map IGDB upstream game objects to MediaItem
 */
export function mapGameToMediaItem(game: any): MediaItem {
  const rawId = game.id;
  const relDate = game.releaseDate || game.first_release_date || '';
  const yearStr = typeof relDate === 'string' && relDate.includes('-')
    ? relDate.split('-')[0]
    : (typeof relDate === 'number' ? String(new Date(relDate * 1000).getFullYear()) : String(relDate || ''));

  const developers = Array.isArray(game.developers) ? game.developers : [];
  const publishers = Array.isArray(game.publishers) ? game.publishers : [];
  const creators = developers.length > 0 ? developers : publishers;

  return {
    id: String(rawId),
    type: 'game',
    title: game.name || game.title || 'Untitled Game',
    year: yearStr || undefined,
    coverUrl: game.coverUrl || undefined,
    creators: creators,
    externalIds: { igdb: rawId },
    externalRating: game.rating ? { source: 'IGDB', value: Math.round(game.rating / 20 * 10) / 10 } : undefined,
    overview: game.summary || game.storyline,
    genres: game.genres,
  };
}
