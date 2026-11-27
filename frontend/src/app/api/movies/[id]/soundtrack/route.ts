import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

// ── In-Memory Fallback Cache (Ensures TTL caching even if DB is offline) ─────
interface CacheEntry {
  found: boolean;
  soundtrack: SoundtrackResult | null;
  expiresAt: number;
}
const memoryCache = new Map<string, CacheEntry>();

export interface SoundtrackTrack {
  trackNumber: number;
  name: string;
  durationMs: number;
  previewUrl?: string | null;
  externalUrl?: string | null;
}

export interface SoundtrackResult {
  albumName: string;
  artistName: string;
  coverUrl: string | null;
  source: 'spotify' | 'itunes';
  spotifyUrl?: string | null;
  spotifyArtistUrl?: string | null;
  itunesUrl?: string | null;
  embedUrl?: string | null;
  releaseDate?: string | null;
  tracks?: SoundtrackTrack[];
}

// ── Strict Title Normalization & Similarity Checks ───────────────────────────
function normalizeTitle(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/\s*\([^)]*\)/g, ' ') // remove (2024), (deluxe), etc.
    .replace(/\s*\[[^\]]*\]/g, ' ') // remove [deluxe], etc.
    .replace(/original\s+(motion\s+picture|film|series|television|soundtrack|score)?/gi, ' ')
    .replace(/soundtrack|ost|score|music\s+from|the\s+album/gi, ' ')
    .replace(/[^a-z0-9\s]/g, ' ') // strip punctuation
    .replace(/\s+/g, ' ')
    .trim();
}

function isTitleMatch(movieTitle: string, albumTitle: string): boolean {
  const normMovie = normalizeTitle(movieTitle);
  const normAlbum = normalizeTitle(albumTitle);

  if (!normMovie || !normAlbum) return false;

  // Exact or direct containment
  if (normAlbum === normMovie || normAlbum.includes(normMovie)) {
    return true;
  }

  // Token overlap check (ensure significant words match)
  const movieWords = normMovie.split(' ').filter((w) => w.length > 2);
  const albumWords = new Set(normAlbum.split(' '));

  if (movieWords.length === 0) return false;

  const matched = movieWords.filter((w) => albumWords.has(w));
  const ratio = matched.length / movieWords.length;

  return ratio >= 0.75;
}

function isYearMatch(
  movieYear?: number | string | null,
  albumDate?: string | null
): boolean {
  if (!movieYear || !albumDate) return true;

  const mYear = parseInt(String(movieYear).slice(0, 4), 10);
  const aYear = parseInt(String(albumDate).slice(0, 4), 10);

  if (isNaN(mYear) || isNaN(aYear)) return true;

  return Math.abs(mYear - aYear) <= 1;
}

// ── Spotify Client Credentials Lookup (Server-Only) ──────────────────────────
async function getSpotifyAccessToken(): Promise<string | null> {
  const clientId = process.env.SPOTIFY_CLIENT_ID || process.env.NEXT_PUBLIC_SPOTIFY_CLIENT_ID;
  const clientSecret = process.env.SPOTIFY_CLIENT_SECRET;

  if (!clientId || !clientSecret) return null;

  try {
    const res = await fetch('https://accounts.spotify.com/api/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Authorization: 'Basic ' + Buffer.from(`${clientId}:${clientSecret}`).toString('base64'),
      },
      body: 'grant_type=client_credentials',
      cache: 'no-store',
    });

    // Silent fallback on 401, 403, 429 or error
    if (!res.ok) {
      return null;
    }

    const data = await res.json();
    return data.access_token || null;
  } catch {
    return null;
  }
}

async function searchSpotifySoundtrack(
  cleanTitle: string,
  releaseYear?: string | number | null
): Promise<SoundtrackResult | null> {
  const token = await getSpotifyAccessToken();
  if (!token) return null;

  try {
    const query = `${cleanTitle} soundtrack`;
    const res = await fetch(
      `https://api.spotify.com/v1/search?q=${encodeURIComponent(query)}&type=album&limit=5`,
      {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
      }
    );

    // Silent fallback on rate limits or forbidden responses
    if (!res.ok) return null;

    const data = await res.json();
    const albums = data.albums?.items || [];

    for (const album of albums) {
      const albumTitle = album.name || '';
      const albumYear = album.release_date || null;

      if (isTitleMatch(cleanTitle, albumTitle) && isYearMatch(releaseYear, albumYear)) {
        let tracks: SoundtrackTrack[] = [];
        try {
          const tracksRes = await fetch(
            `https://api.spotify.com/v1/albums/${album.id}/tracks?limit=25`,
            { headers: { Authorization: `Bearer ${token}` }, cache: 'no-store' }
          );
          if (tracksRes.ok) {
            const tracksData = await tracksRes.json();
            tracks = (tracksData.items || []).map((t: any, idx: number) => ({
              trackNumber: t.track_number || idx + 1,
              name: t.name,
              durationMs: t.duration_ms || 0,
              previewUrl: t.preview_url || null,
              externalUrl: t.external_urls?.spotify || null,
            }));
          }
        } catch {}

        return {
          albumName: album.name,
          artistName: album.artists?.map((a: any) => a.name).join(', ') || 'Various Artists',
          coverUrl: album.images?.[0]?.url || null,
          source: 'spotify',
          spotifyUrl: album.external_urls?.spotify || null,
          spotifyArtistUrl: album.artists?.[0]?.external_urls?.spotify || null,
          embedUrl: `https://open.spotify.com/embed/album/${album.id}?utm_source=generator&theme=0`,
          releaseDate: album.release_date || null,
          tracks,
        };
      }
    }
  } catch {
    // Silent fallback to iTunes
  }

  return null;
}

// ── iTunes Search Fallback ───────────────────────────────────────────────────
async function searchItunesSoundtrack(
  cleanTitle: string,
  releaseYear?: string | number | null
): Promise<SoundtrackResult | null> {
  try {
    const query = `${cleanTitle} soundtrack`;
    const url = `https://itunes.apple.com/search?term=${encodeURIComponent(query)}&entity=album&limit=5`;
    const res = await fetch(url, { cache: 'no-store' });

    if (!res.ok) return null;

    const data = await res.json();
    const results = data.results || [];

    for (const album of results) {
      const albumTitle = album.collectionName || '';
      const albumDate = album.releaseDate || null;

      if (isTitleMatch(cleanTitle, albumTitle) && isYearMatch(releaseYear, albumDate)) {
        const cover600 = album.artworkUrl100
          ? album.artworkUrl100.replace('100x100bb', '600x600bb')
          : null;

        let tracks: SoundtrackTrack[] = [];
        if (album.collectionId) {
          try {
            const lookupRes = await fetch(
              `https://itunes.apple.com/lookup?id=${album.collectionId}&entity=song&limit=25`,
              { cache: 'no-store' }
            );
            if (lookupRes.ok) {
              const lookupData = await lookupRes.json();
              tracks = (lookupData.results || [])
                .filter((r: any) => r.wrapperType === 'track')
                .map((t: any, idx: number) => ({
                  trackNumber: t.trackNumber || idx + 1,
                  name: t.trackName,
                  durationMs: t.trackTimeMillis || 0,
                  previewUrl: t.previewUrl || null,
                  externalUrl: t.trackViewUrl || null,
                }));
            }
          } catch {}
        }

        return {
          albumName: album.collectionName,
          artistName: album.artistName || 'Various Artists',
          coverUrl: cover600,
          source: 'itunes',
          itunesUrl: album.collectionViewUrl || null,
          spotifyArtistUrl: null,
          embedUrl: null,
          releaseDate: album.releaseDate || null,
          tracks,
        };
      }
    }
  } catch {}

  return null;
}

// ── Database Cache Helpers ───────────────────────────────────────────────────
const POSITIVE_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const NEGATIVE_TTL_MS = 6 * 60 * 60 * 1000;      // 6 hours (shorter TTL)

async function getCachedSoundtrack(movieId: string): Promise<CacheEntry | null> {
  // 1. Check in-memory cache
  const inMem = memoryCache.get(movieId);
  if (inMem && inMem.expiresAt > Date.now()) {
    return inMem;
  }

  // 2. Check MongoDB collection
  try {
    const db = await getDb();
    const collection = db.collection('movie_soundtracks');
    const doc = await collection.findOne({ movieId });

    if (doc) {
      const expiresAtDate = doc.expiresAt ? new Date(doc.expiresAt).getTime() : 0;
      if (expiresAtDate > Date.now()) {
        const entry: CacheEntry = {
          found: !!doc.found,
          soundtrack: doc.soundtrack || null,
          expiresAt: expiresAtDate,
        };
        memoryCache.set(movieId, entry);
        return entry;
      }
    }
  } catch {}

  return null;
}

async function setCachedSoundtrack(
  movieId: string,
  movieTitle: string,
  soundtrack: SoundtrackResult | null
) {
  const found = !!soundtrack;
  const ttlMs = found ? POSITIVE_TTL_MS : NEGATIVE_TTL_MS;
  const expiresAt = new Date(Date.now() + ttlMs);

  // Store in memory
  memoryCache.set(movieId, {
    found,
    soundtrack,
    expiresAt: expiresAt.getTime(),
  });

  // Store in MongoDB
  try {
    const db = await getDb();
    const collection = db.collection('movie_soundtracks');

    // Ensure TTL index exists
    try {
      await collection.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0, background: true });
    } catch {}

    await collection.updateOne(
      { movieId },
      {
        $set: {
          movieId,
          movieTitle,
          found,
          soundtrack,
          cachedAt: new Date(),
          expiresAt,
        },
      },
      { upsert: true }
    );
  } catch {}
}

// ── GET /api/movies/[id]/soundtrack ──────────────────────────────────────────
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    if (!id) {
      return NextResponse.json({ error: 'Movie ID is required' }, { status: 400 });
    }

    const { searchParams } = new URL(request.url);
    const requestedTitle = searchParams.get('title') || '';
    const releaseYear = searchParams.get('year') || null;

    // Check DB cache first
    const cached = await getCachedSoundtrack(id);
    if (cached) {
      return NextResponse.json({
        found: cached.found,
        soundtrack: cached.soundtrack,
        cached: true,
      });
    }

    // Resolve clean title from query or fallback
    let cleanTitle = requestedTitle || decodeURIComponent(id);
    cleanTitle = cleanTitle.replace(/\s*\([^)]*\)/g, '').trim();

    // 1. Try Spotify search first
    let result: SoundtrackResult | null = await searchSpotifySoundtrack(cleanTitle, releaseYear);

    // 2. Silent fallback to iTunes if Spotify returned no verified match or failed
    if (!result) {
      result = await searchItunesSoundtrack(cleanTitle, releaseYear);
    }

    // Cache the result in DB (positive or negative with shorter TTL)
    await setCachedSoundtrack(id, cleanTitle, result);

    if (!result) {
      return NextResponse.json({
        found: false,
        soundtrack: null,
      });
    }

    return NextResponse.json({
      found: true,
      soundtrack: result,
    });
  } catch (error: any) {
    return NextResponse.json(
      { found: false, soundtrack: null, error: error.message || 'Server error' },
      { status: 500 }
    );
  }
}
