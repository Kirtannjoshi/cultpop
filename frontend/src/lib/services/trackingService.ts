'use client';

import { MediaType } from '@/types/media';
import { API_URL } from '@/lib/config';

export interface TrackedItem {
  id: string | number;
  type: MediaType;
  title: string;
  posterUrl?: string | null;
  releaseYear?: string | number | null;
  subtitle?: string | null;
  isLogged?: boolean;
  inBacklog?: boolean;
  isLiked?: boolean;
  userRating?: number | null;
  reviewContent?: string | null;
  loggedAt?: string;
  genres?: any[];
}

export interface UnifiedCollection {
  _id: string;
  name: string;
  description?: string;
  createdAt?: string;
  items: {
    id: string | number;
    title: string;
    type: MediaType;
    posterUrl?: string | null;
    addedAt?: string;
  }[];
}

class TrackingService {
  private getAuthToken(): string | null {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem('cultpop_token');
  }

  private notifyChange(detail?: any) {
    if (typeof window === 'undefined') return;
    window.dispatchEvent(new Event('storage'));
    window.dispatchEvent(new CustomEvent('cultpop_tracking_update', { detail }));
  }

  // Save metadata to global local metadata store for fast preview resolution
  public saveMetadata(item: {
    id: string | number;
    title: string;
    type: MediaType;
    posterUrl?: string | null;
    releaseYear?: string | number | null;
    subtitle?: string | null;
  }) {
    if (typeof window === 'undefined') return;
    try {
      const meta = JSON.parse(localStorage.getItem('cultpop_media_metadata') || '{}');
      meta[String(item.id)] = {
        id: item.id,
        title: item.title,
        type: item.type,
        posterUrl: item.posterUrl,
        releaseYear: item.releaseYear,
        subtitle: item.subtitle,
      };
      localStorage.setItem('cultpop_media_metadata', JSON.stringify(meta));
    } catch (e) {
      console.warn('Metadata save failed', e);
    }
  }

  // Get status of a single item
  public getItemStatus(id: string | number, type: MediaType): {
    isLogged: boolean;
    inBacklog: boolean;
    isLiked: boolean;
    userRating: number | null;
  } {
    if (typeof window === 'undefined') {
      return { isLogged: false, inBacklog: false, isLiked: false, userRating: null };
    }

    const strId = String(id);
    const numId = Number(id);

    let isLogged = false;
    let inBacklog = false;
    let isLiked = false;
    let userRating: number | null = null;

    if (type === 'game') {
      const watched = JSON.parse(localStorage.getItem('watched_games') || '[]');
      isLogged = watched.includes(numId) || watched.includes(strId);

      const wl = JSON.parse(localStorage.getItem('watchlist_games') || '[]');
      inBacklog = wl.includes(numId) || wl.includes(strId);

      const liked = JSON.parse(localStorage.getItem('liked_games') || '[]');
      isLiked = liked.includes(numId) || liked.includes(strId);

      const ratings = JSON.parse(localStorage.getItem('rated_games') || '{}');
      userRating = ratings[strId] || ratings[numId] || null;
    } else if (type === 'book') {
      const watched = JSON.parse(localStorage.getItem('watched_books') || '[]');
      isLogged = watched.includes(strId);

      const wl = JSON.parse(localStorage.getItem('watchlist_books') || '[]');
      inBacklog = wl.includes(strId);

      const liked = JSON.parse(localStorage.getItem('liked_books') || '[]');
      isLiked = liked.includes(strId);

      const ratings = JSON.parse(localStorage.getItem('rated_books') || '{}');
      userRating = ratings[strId] || null;
    } else if (type === 'music') {
      const watched = JSON.parse(localStorage.getItem('watched_albums') || '[]');
      isLogged = watched.includes(strId);

      const wl = JSON.parse(localStorage.getItem('watchlist_albums') || '[]');
      inBacklog = wl.includes(strId);

      const liked = JSON.parse(localStorage.getItem('liked_albums') || '[]');
      isLiked = liked.includes(strId);

      const ratings = JSON.parse(localStorage.getItem('rated_music') || '{}');
      userRating = ratings[strId] || null;
    } else {
      // movie or tv
      const watched = JSON.parse(localStorage.getItem('watched_movies') || '[]');
      isLogged = watched.includes(numId) || watched.includes(strId);

      const wl = JSON.parse(localStorage.getItem('watchlist_movies') || '[]');
      inBacklog = wl.includes(numId) || wl.includes(strId);

      const liked = JSON.parse(localStorage.getItem('liked_movies') || '[]');
      isLiked = liked.includes(numId) || liked.includes(strId);

      const ratings = JSON.parse(localStorage.getItem('rated_movies') || '{}');
      userRating = ratings[strId] || ratings[numId] || null;
    }

    return { isLogged, inBacklog, isLiked, userRating };
  }

  // Toggle Logged / Completed (Watched, Read, Played, Listened)
  public async logMedia(item: TrackedItem, rating?: number, review?: string): Promise<boolean> {
    this.saveMetadata(item);
    const strId = String(item.id);
    const numId = Number(item.id);
    const token = this.getAuthToken();

    // 1. If film or TV, sync with backend /api/diary
    if ((item.type === 'movie' || item.type === 'tv') && token && !isNaN(numId)) {
      try {
        await fetch(`${API_URL}/api/diary`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            movieId: numId,
            title: item.title,
            poster_path: item.posterUrl,
            release_date: String(item.releaseYear || ''),
            userRating: rating,
            reviewContent: review,
            genres: item.genres || [],
          }),
        });
      } catch (e) {
        console.warn('Backend diary sync failed, saving locally', e);
      }
    }

    // Unified cross-media MongoDB sync (works via NextAuth session cookie for all media types)
    fetch('/api/entertainment-logs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mediaId: strId,
        mediaType: item.type,
        title: item.title,
        subtitle: item.subtitle || '',
        posterUrl: item.posterUrl || '',
        releaseYear: item.releaseYear ? String(item.releaseYear) : '',
        status: 'completed',
        rating: rating && rating > 0 ? rating : undefined,
        review: review || undefined,
        genres: item.genres || [],
      }),
    }).catch(() => {});

    // 2. Local storage sync
    const key =
      item.type === 'game'
        ? 'watched_games'
        : item.type === 'book'
        ? 'watched_books'
        : item.type === 'music'
        ? 'watched_albums'
        : 'watched_movies';

    const list = JSON.parse(localStorage.getItem(key) || '[]');
    const idToStore = item.type === 'game' || item.type === 'movie' || item.type === 'tv' ? (isNaN(numId) ? strId : numId) : strId;

    if (!list.includes(idToStore)) {
      list.push(idToStore);
      localStorage.setItem(key, JSON.stringify(list));
    }

    // Rating storage
    if (rating !== undefined && rating > 0) {
      const ratingKey =
        item.type === 'game'
          ? 'rated_games'
          : item.type === 'book'
          ? 'rated_books'
          : item.type === 'music'
          ? 'rated_music'
          : 'rated_movies';
      const ratings = JSON.parse(localStorage.getItem(ratingKey) || '{}');
      ratings[strId] = rating;
      localStorage.setItem(ratingKey, JSON.stringify(ratings));
    }

    // Review storage
    if (review) {
      const reviewKey = 'cultpop_reviews';
      const reviews = JSON.parse(localStorage.getItem(reviewKey) || '{}');
      reviews[`${item.type}_${strId}`] = {
        review,
        date: new Date().toISOString(),
        rating,
        title: item.title,
      };
      localStorage.setItem(reviewKey, JSON.stringify(reviews));
    }

    this.notifyChange({ action: 'log', item });
    return true;
  }

  // Unlog / remove from watched/read/played
  public async unlogMedia(id: string | number, type: MediaType): Promise<boolean> {
    const strId = String(id);
    const numId = Number(id);
    const token = this.getAuthToken();

    if ((type === 'movie' || type === 'tv') && token && !isNaN(numId)) {
      try {
        await fetch(`${API_URL}/api/diary/${numId}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` },
        });
      } catch (e) {
        console.warn('Backend diary delete failed', e);
      }
    }

    fetch(`/api/entertainment-logs/${encodeURIComponent(type)}/${encodeURIComponent(strId)}`, {
      method: 'DELETE',
    }).catch(() => {});

    const key =
      type === 'game'
        ? 'watched_games'
        : type === 'book'
        ? 'watched_books'
        : type === 'music'
        ? 'watched_albums'
        : 'watched_movies';

    const list = JSON.parse(localStorage.getItem(key) || '[]');
    const updated = list.filter((i: any) => String(i) !== strId && i !== numId);
    localStorage.setItem(key, JSON.stringify(updated));

    this.notifyChange({ action: 'unlog', id, type });
    return true;
  }

  // Toggle Backlog / Watchlist / TBR
  public async toggleBacklog(item: TrackedItem): Promise<boolean> {
    this.saveMetadata(item);
    const strId = String(item.id);
    const numId = Number(item.id);
    const token = this.getAuthToken();
    const status = this.getItemStatus(item.id, item.type);
    const key =
      item.type === 'game'
        ? 'watchlist_games'
        : item.type === 'book'
        ? 'watchlist_books'
        : item.type === 'music'
        ? 'watchlist_albums'
        : 'watchlist_movies';

    const list = JSON.parse(localStorage.getItem(key) || '[]');
    const idToStore = item.type === 'game' || item.type === 'movie' || item.type === 'tv' ? (isNaN(numId) ? strId : numId) : strId;

    if (status.inBacklog) {
      // Remove
      if ((item.type === 'movie' || item.type === 'tv') && token && !isNaN(numId)) {
        try {
          await fetch(`${API_URL}/api/watchlist/${numId}?listType=watchlist`, {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${token}` },
          });
        } catch (e) {}
      }
      const updated = list.filter((i: any) => String(i) !== strId && i !== numId);
      localStorage.setItem(key, JSON.stringify(updated));
      this.notifyChange({ action: 'backlog_remove', item });
      return false;
    } else {
      // Add
      if ((item.type === 'movie' || item.type === 'tv') && token && !isNaN(numId)) {
        try {
          await fetch(`${API_URL}/api/watchlist`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
              movieId: numId,
              title: item.title,
              poster_path: item.posterUrl,
              release_date: String(item.releaseYear || ''),
              listType: 'watchlist',
            }),
          });
        } catch (e) {}
      }
      if (!list.includes(idToStore)) {
        list.push(idToStore);
        localStorage.setItem(key, JSON.stringify(list));
      }
      this.notifyChange({ action: 'backlog_add', item });
      return true;
    }
  }

  // Toggle Favorite / Like
  public async toggleLike(item: TrackedItem): Promise<boolean> {
    this.saveMetadata(item);
    const strId = String(item.id);
    const numId = Number(item.id);
    const status = this.getItemStatus(item.id, item.type);
    const key =
      item.type === 'game'
        ? 'liked_games'
        : item.type === 'book'
        ? 'liked_books'
        : item.type === 'music'
        ? 'liked_albums'
        : 'liked_movies';

    const list = JSON.parse(localStorage.getItem(key) || '[]');
    const idToStore = item.type === 'game' || item.type === 'movie' || item.type === 'tv' ? (isNaN(numId) ? strId : numId) : strId;

    if (status.isLiked) {
      const updated = list.filter((i: any) => String(i) !== strId && i !== numId);
      localStorage.setItem(key, JSON.stringify(updated));
      this.notifyChange({ action: 'like_remove', item });
      return false;
    } else {
      if (!list.includes(idToStore)) {
        list.push(idToStore);
        localStorage.setItem(key, JSON.stringify(list));
      }
      this.notifyChange({ action: 'like_add', item });
      return true;
    }
  }

  // Set Rating
  public setRating(id: string | number, type: MediaType, stars: number) {
    const strId = String(id);
    const ratingKey =
      type === 'game'
        ? 'rated_games'
        : type === 'book'
        ? 'rated_books'
        : type === 'music'
        ? 'rated_music'
        : 'rated_movies';
    const ratings = JSON.parse(localStorage.getItem(ratingKey) || '{}');
    ratings[strId] = stars;
    localStorage.setItem(ratingKey, JSON.stringify(ratings));
    this.notifyChange({ action: 'rate', id, type, stars });
  }

  // Shelves / Collections Management (Cross-Media)
  public getCollections(): UnifiedCollection[] {
    if (typeof window === 'undefined') return [];
    try {
      return JSON.parse(localStorage.getItem('collections') || '[]');
    } catch {
      return [];
    }
  }

  public createCollection(name: string, description?: string): UnifiedCollection {
    const cols = this.getCollections();
    const newCol: UnifiedCollection = {
      _id: `col_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      name: name.trim(),
      description: description ? description.trim() : '',
      createdAt: new Date().toISOString(),
      items: [],
    };
    cols.unshift(newCol);
    localStorage.setItem('collections', JSON.stringify(cols));
    this.notifyChange({ action: 'create_collection', col: newCol });
    return newCol;
  }

  public deleteCollection(colId: string): boolean {
    const cols = this.getCollections().filter((c) => c._id !== colId);
    localStorage.setItem('collections', JSON.stringify(cols));
    this.notifyChange({ action: 'delete_collection', colId });
    return true;
  }

  public addItemToCollection(colId: string, item: TrackedItem): boolean {
    this.saveMetadata(item);
    const cols = this.getCollections();
    const colIndex = cols.findIndex((c) => c._id === colId);
    if (colIndex === -1) return false;

    const col = cols[colIndex];
    if (col.items.some((i) => String(i.id) === String(item.id) && i.type === item.type)) {
      return false; // Already present
    }

    col.items.push({
      id: item.id,
      title: item.title,
      type: item.type,
      posterUrl: item.posterUrl,
      addedAt: new Date().toISOString(),
    });

    cols[colIndex] = col;
    localStorage.setItem('collections', JSON.stringify(cols));
    this.notifyChange({ action: 'add_to_collection', colId, item });
    return true;
  }

  public removeItemFromCollection(colId: string, itemId: string | number): boolean {
    const cols = this.getCollections();
    const colIndex = cols.findIndex((c) => c._id === colId);
    if (colIndex === -1) return false;

    cols[colIndex].items = cols[colIndex].items.filter((i) => String(i.id) !== String(itemId));
    localStorage.setItem('collections', JSON.stringify(cols));
    this.notifyChange({ action: 'remove_from_collection', colId, itemId });
    return true;
  }

  // Hydrate local tracking stores from MongoDB unified EntertainmentLog records
  public async syncUnifiedLogsFromServer(): Promise<TrackedItem[]> {
    if (typeof window === 'undefined') return [];
    try {
      const res = await fetch('/api/entertainment-logs');
      if (!res.ok) return [];
      const data = await res.json();
      const serverLogs: any[] = Array.isArray(data?.logs) ? data.logs : [];

      const items: TrackedItem[] = serverLogs.map((l: any) => ({
        id: l.mediaId,
        type: l.mediaType,
        title: l.title,
        subtitle: l.subtitle || '',
        posterUrl: l.posterUrl || null,
        releaseYear: l.releaseYear || null,
        isLogged: true,
        isLiked: Boolean(l.isLiked),
        userRating: typeof l.rating === 'number' ? l.rating : null,
        reviewContent: l.review || null,
        loggedAt: l.loggedAt ? String(l.loggedAt) : undefined,
        genres: Array.isArray(l.genres) ? l.genres : [],
      }));

      items.forEach((item) => {
        this.saveMetadata(item);
        const key =
          item.type === 'game'
            ? 'watched_games'
            : item.type === 'book'
            ? 'watched_books'
            : item.type === 'music'
            ? 'watched_albums'
            : 'watched_movies';
        const list = JSON.parse(localStorage.getItem(key) || '[]');
        const strId = String(item.id);
        if (!list.map(String).includes(strId)) {
          list.push(item.type === 'movie' || item.type === 'tv' || item.type === 'game' ? (isNaN(Number(strId)) ? strId : Number(strId)) : strId);
          localStorage.setItem(key, JSON.stringify(list));
        }
      });

      if (items.length > 0) {
        this.notifyChange({ action: 'sync_unified_logs', count: items.length });
      }
      return items;
    } catch {
      return [];
    }
  }
}

export const trackingService = new TrackingService();
