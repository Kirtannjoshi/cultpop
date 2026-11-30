import { API_URL } from '@/lib/config';

export interface FollowedArtist {
  id: string;
  name: string;
  role?: string;
  profile_path?: string | null;
  avatar?: string;
  type?: string;
}

const STORAGE_IDS_KEY = 'followed_creators';
const STORAGE_DATA_KEY = 'followed_creators_data';
export const FOLLOWED_ARTISTS_EVENT = 'cultpop:followed-artists-updated';

function normalizeArtist(artist: Partial<FollowedArtist> & { id: string | number; name: string }): FollowedArtist {
  const id = String(artist.id);
  let profilePath = artist.profile_path || null;
  if (!profilePath && artist.avatar && artist.avatar.includes('image.tmdb.org/t/p/')) {
    const match = artist.avatar.match(/image\.tmdb\.org\/t\/p\/[^/]+(\/.+)$/);
    if (match) profilePath = match[1];
  }
  const avatar =
    artist.avatar ||
    (profilePath ? `https://image.tmdb.org/t/p/w500${profilePath}` : undefined);

  return {
    id,
    name: artist.name.trim(),
    role: artist.role || 'Artist',
    profile_path: profilePath,
    avatar,
    type: artist.type || 'person',
  };
}

export function deduplicateArtists(list: FollowedArtist[]): FollowedArtist[] {
  const map = new Map<string, FollowedArtist>();
  for (const item of list) {
    if (!item || !item.id || !item.name) continue;
    const normalized = normalizeArtist(item);
    map.set(normalized.id, normalized);
  }
  return Array.from(map.values());
}

export function getLocalFollowedArtists(): FollowedArtist[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_DATA_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? deduplicateArtists(parsed) : [];
  } catch {
    return [];
  }
}

export function saveLocalFollowedArtists(list: FollowedArtist[]): FollowedArtist[] {
  const deduped = deduplicateArtists(list);
  if (typeof window === 'undefined') return deduped;
  try {
    localStorage.setItem(STORAGE_DATA_KEY, JSON.stringify(deduped));
    localStorage.setItem(STORAGE_IDS_KEY, JSON.stringify(deduped.map((a) => a.id)));
    window.dispatchEvent(new Event('storage'));
    window.dispatchEvent(new CustomEvent(FOLLOWED_ARTISTS_EVENT, { detail: deduped }));
  } catch {
    // Ignore storage quota errors
  }
  return deduped;
}

export async function syncFollowedArtistsFromBackend(): Promise<FollowedArtist[]> {
  const local = getLocalFollowedArtists();
  if (typeof window === 'undefined') return local;

  // 1. Primary: NextAuth cookie-backed MongoDB sync (works across all devices)
  try {
    const syncRes = await fetch('/api/user/sync-data');
    if (syncRes.ok) {
      const syncData = await syncRes.json();
      const remote: FollowedArtist[] = Array.isArray(syncData?.followedArtists)
        ? deduplicateArtists(syncData.followedArtists)
        : [];
      const mergedMap = new Map<string, FollowedArtist>();
      for (const item of local) mergedMap.set(item.id, item);
      for (const item of remote) mergedMap.set(item.id, item);
      return saveLocalFollowedArtists(Array.from(mergedMap.values()));
    }
  } catch {}

  const token = localStorage.getItem('cultpop_token') || localStorage.getItem('token');
  if (!token || token === 'nextauth_session') return local;

  try {
    const res = await fetch(`${API_URL}/api/user/followed-artists`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return local;
    const data = await res.json();
    const remote: FollowedArtist[] = Array.isArray(data?.followedArtists)
      ? deduplicateArtists(data.followedArtists)
      : [];

    // Merge remote and local without duplicates; remote wins on conflict
    const mergedMap = new Map<string, FollowedArtist>();
    for (const item of local) mergedMap.set(item.id, item);
    for (const item of remote) mergedMap.set(item.id, item);
    const merged = Array.from(mergedMap.values());

    // Push any local-only follows up to backend silently
    const remoteIds = new Set(remote.map((r) => r.id));
    const localOnly = local.filter((l) => !remoteIds.has(l.id));
    if (localOnly.length > 0) {
      await Promise.all(
        localOnly.map((artist) =>
          fetch(`${API_URL}/api/user/follow-artist`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
              id: artist.id,
              name: artist.name,
              role: artist.role || 'Artist',
              profile_path: artist.profile_path || '',
            }),
          }).catch(() => null)
        )
      );
    }

    return saveLocalFollowedArtists(merged);
  } catch {
    return local;
  }
}

export async function toggleFollowArtist(
  artist: Partial<FollowedArtist> & { id: string | number; name: string }
): Promise<{ followed: boolean; list: FollowedArtist[] }> {
  const normalized = normalizeArtist(artist);
  const current = getLocalFollowedArtists();
  const exists = current.some((a) => a.id === normalized.id);

  const nextList = exists
    ? current.filter((a) => a.id !== normalized.id)
    : deduplicateArtists([...current, normalized]);

  const saved = saveLocalFollowedArtists(nextList);

  if (typeof window !== 'undefined') {
    const inferredSource =
      String(normalized.profile_path || '').includes('mzstatic.com') ||
      /music|pop|singer|musician/i.test(String(normalized.role || ''))
        ? 'itunes'
        : 'tmdb';

    // 1. Primary: Unified /api/follows + NextAuth cookie-backed MongoDB sync
    try {
      await Promise.all([
        fetch('/api/follows', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            targetType: 'person',
            targetId: normalized.id,
            source: inferredSource,
            name: normalized.name,
          }),
        }),
        fetch('/api/user/sync-data', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'toggleFollowArtist',
            artist: {
              id: normalized.id,
              name: normalized.name,
              role: normalized.role || 'Artist',
              profile_path: normalized.profile_path || '',
            },
          }),
        }),
      ]);
    } catch {}

    const token = localStorage.getItem('cultpop_token') || localStorage.getItem('token');
    if (token && token !== 'nextauth_session') {
      try {
        if (exists) {
          await fetch(`${API_URL}/api/user/follow-artist/${encodeURIComponent(normalized.id)}`, {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${token}` },
          });
        } else {
          await fetch(`${API_URL}/api/user/follow-artist`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
              id: normalized.id,
              name: normalized.name,
              role: normalized.role || 'Artist',
              profile_path: normalized.profile_path || '',
            }),
          });
        }
      } catch {
        // Local state already updated
      }
    }
  }

  return { followed: !exists, list: saved };
}

export async function unfollowArtistById(artistId: string | number): Promise<FollowedArtist[]> {
  const idStr = String(artistId);
  const current = getLocalFollowedArtists();
  const saved = saveLocalFollowedArtists(current.filter((a) => a.id !== idStr));

  if (typeof window !== 'undefined') {
    const removed = current.find((a) => a.id === idStr);
    const inferredSource =
      String(removed?.profile_path || '').includes('mzstatic.com') ||
      /music|pop|singer|musician/i.test(String(removed?.role || ''))
        ? 'itunes'
        : 'tmdb';

    // 1. Primary: Unified /api/follows + NextAuth cookie-backed MongoDB sync
    try {
      await Promise.all([
        fetch('/api/follows', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            targetType: 'person',
            targetId: idStr,
            source: inferredSource,
          }),
        }),
        fetch('/api/user/sync-data', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'toggleFollowArtist',
            artist: {
              id: idStr,
              name: 'Artist',
              role: 'Artist',
              profile_path: '',
            },
          }),
        }),
      ]);
    } catch {}

    const token = localStorage.getItem('cultpop_token') || localStorage.getItem('token');
    if (token && token !== 'nextauth_session') {
      try {
        await fetch(`${API_URL}/api/user/follow-artist/${encodeURIComponent(idStr)}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` },
        });
      } catch {
        // Local state already updated
      }
    }
  }
  return saved;
}

