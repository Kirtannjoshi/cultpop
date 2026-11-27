'use client';

export interface GuestMediaRecord {
  movieId: number;
  title: string;
  poster_path: string | null;
  vote_average?: number;
  release_date?: string;
  genres?: { id: number; name: string }[];
  userRating?: number;
  reviewContent?: string;
  watchedAt?: string;
  addedAt?: string;
  isTv?: boolean;
}

export interface GuestCollection {
  _id: string;
  name: string;
  description?: string;
  movies: Array<{
    movieId: number;
    title: string;
    poster_path: string | null;
  }>;
  createdAt: string;
}

const KEYS = {
  watchlist: 'cultpop_guest_watchlist',
  likes: 'cultpop_guest_likes',
  diary: 'cultpop_guest_diary',
  collections: 'cultpop_guest_collections',
};

function readList<T>(key: string): T[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeList<T>(key: string, items: T[]) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(key, JSON.stringify(items));
    window.dispatchEvent(new Event('storage'));
  } catch {}
}

export function isBackendToken(token: string | null): boolean {
  return Boolean(token && token !== 'nextauth_session' && token !== 'undefined' && token !== 'null');
}

export function getGuestWatchlist(): GuestMediaRecord[] {
  return readList<GuestMediaRecord>(KEYS.watchlist);
}

export function isInGuestWatchlist(movieId: number): boolean {
  return getGuestWatchlist().some((m) => Number(m.movieId) === Number(movieId));
}

export function toggleGuestWatchlist(item: GuestMediaRecord): boolean {
  const list = getGuestWatchlist();
  const exists = list.some((m) => Number(m.movieId) === Number(item.movieId));
  if (exists) {
    writeList(
      KEYS.watchlist,
      list.filter((m) => Number(m.movieId) !== Number(item.movieId))
    );
    return false;
  }
  writeList(KEYS.watchlist, [
    { ...item, addedAt: new Date().toISOString() },
    ...list,
  ]);
  return true;
}

export function getGuestLikes(): GuestMediaRecord[] {
  return readList<GuestMediaRecord>(KEYS.likes);
}

export function isInGuestLikes(movieId: number): boolean {
  return getGuestLikes().some((m) => Number(m.movieId) === Number(movieId));
}

export function toggleGuestLike(item: GuestMediaRecord): boolean {
  const list = getGuestLikes();
  const exists = list.some((m) => Number(m.movieId) === Number(item.movieId));
  if (exists) {
    writeList(
      KEYS.likes,
      list.filter((m) => Number(m.movieId) !== Number(item.movieId))
    );
    return false;
  }
  writeList(KEYS.likes, [
    { ...item, addedAt: new Date().toISOString() },
    ...list,
  ]);
  return true;
}

export function getGuestDiary(): GuestMediaRecord[] {
  return readList<GuestMediaRecord>(KEYS.diary);
}

export function getGuestDiaryEntry(movieId: number): GuestMediaRecord | null {
  return getGuestDiary().find((m) => Number(m.movieId) === Number(movieId)) || null;
}

export function saveGuestDiaryEntry(item: GuestMediaRecord): GuestMediaRecord {
  const list = getGuestDiary();
  const entry: GuestMediaRecord = {
    ...item,
    watchedAt: item.watchedAt || new Date().toISOString(),
  };
  const idx = list.findIndex((m) => Number(m.movieId) === Number(item.movieId));
  if (idx >= 0) {
    const updated = [...list];
    updated[idx] = { ...updated[idx], ...entry };
    writeList(KEYS.diary, updated);
    return updated[idx];
  }
  writeList(KEYS.diary, [entry, ...list]);
  return entry;
}

export function removeGuestDiaryEntry(movieId: number): void {
  const list = getGuestDiary();
  writeList(
    KEYS.diary,
    list.filter((m) => Number(m.movieId) !== Number(movieId))
  );
}

export function getGuestCollections(): GuestCollection[] {
  return readList<GuestCollection>(KEYS.collections);
}

export function createGuestCollection(name: string, description = ''): GuestCollection {
  const cols = getGuestCollections();
  const created: GuestCollection = {
    _id: `local-${Date.now()}`,
    name: name.trim(),
    description: description.trim(),
    movies: [],
    createdAt: new Date().toISOString(),
  };
  writeList(KEYS.collections, [created, ...cols]);
  return created;
}

export function addMovieToGuestCollection(
  colId: string,
  movie: { movieId: number; title: string; poster_path: string | null }
): GuestCollection[] {
  const cols = getGuestCollections().map((c) => {
    if (c._id !== colId) return c;
    const exists = c.movies.some((m) => Number(m.movieId) === Number(movie.movieId));
    if (exists) return c;
    return { ...c, movies: [...c.movies, movie] };
  });
  writeList(KEYS.collections, cols);
  return cols;
}

export function deleteGuestCollection(colId: string): GuestCollection[] {
  const cols = getGuestCollections().filter((c) => c._id !== colId);
  writeList(KEYS.collections, cols);
  return cols;
}

