import { NextRequest, NextResponse } from 'next/server';
import { getDb, getMediaCollection } from '@/lib/db';

export const dynamic = 'force-dynamic';

interface ApiHealthResult {
  name: string;
  category: 'music' | 'games' | 'books' | 'movies';
  status: 'operational' | 'degraded' | 'offline';
  latencyMs: number;
  lastChecked: string;
  endpoint: string;
}

async function checkApiLatency(
  name: string,
  category: 'music' | 'games' | 'books' | 'movies',
  url: string,
  headers: Record<string, string> = {}
): Promise<ApiHealthResult> {
  const start = Date.now();
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4000);

    const res = await fetch(url, {
      method: 'GET',
      headers,
      signal: controller.signal,
      cache: 'no-store',
    });
    clearTimeout(timeout);

    const latencyMs = Date.now() - start;
    const isOk = res.ok || res.status === 401 || res.status === 403; // Responded from origin
    return {
      name,
      category,
      status: isOk ? (latencyMs > 1800 ? 'degraded' : 'operational') : 'degraded',
      latencyMs,
      lastChecked: new Date().toISOString(),
      endpoint: url.split('?')[0],
    };
  } catch (err: any) {
    return {
      name,
      category,
      status: 'offline',
      latencyMs: Date.now() - start,
      lastChecked: new Date().toISOString(),
      endpoint: url.split('?')[0],
    };
  }
}

export async function GET(request: NextRequest) {
  try {
    const db = await getDb();
    const now = Date.now();
    const STALE_THRESHOLD_MS = 24 * 60 * 60 * 1000; // 24 hours

    // 1. Database Row Counts & Latency
    const dbPingStart = Date.now();
    const [
      musicCount,
      gamesCount,
      booksCount,
      usersCount,
      reviewsCount,
      watchlistCount,
      diaryCount,
    ] = await Promise.all([
      db.collection('media_music').countDocuments(),
      db.collection('media_games').countDocuments(),
      db.collection('media_books').countDocuments(),
      db.collection('users').countDocuments().catch(() => 0),
      db.collection('reviews').countDocuments().catch(() => 0),
      db.collection('watchlists').countDocuments().catch(() => 0),
      db.collection('diaries').countDocuments().catch(() => 0),
    ]);
    const dbPingMs = Date.now() - dbPingStart;

    // 2. Latest Fetch Timestamps & Stale Detection
    const [latestMusic, latestGames, latestBooks] = await Promise.all([
      db.collection('media_music').find({}).sort({ fetchedAt: -1 }).limit(1).toArray(),
      db.collection('media_games').find({}).sort({ fetchedAt: -1 }).limit(1).toArray(),
      db.collection('media_books').find({}).sort({ fetchedAt: -1 }).limit(1).toArray(),
    ]);

    const musicFetchedAt = latestMusic[0]?.fetchedAt ? new Date(latestMusic[0].fetchedAt) : null;
    const gamesFetchedAt = latestGames[0]?.fetchedAt ? new Date(latestGames[0].fetchedAt) : null;
    const booksFetchedAt = latestBooks[0]?.fetchedAt ? new Date(latestBooks[0].fetchedAt) : null;

    const staleAlerts = {
      music: musicFetchedAt ? now - musicFetchedAt.getTime() > STALE_THRESHOLD_MS : true,
      games: gamesFetchedAt ? now - gamesFetchedAt.getTime() > STALE_THRESHOLD_MS : true,
      books: booksFetchedAt ? now - booksFetchedAt.getTime() > STALE_THRESHOLD_MS : true,
    };

    // 3. Parallel Health Checks for External APIs
    const apiHealthChecks = await Promise.all([
      checkApiLatency(
        'Apple Music RSS',
        'music',
        'https://rss.applemarketingtools.com/api/v2/us/music/most-played/10/songs.json'
      ),
      checkApiLatency('Deezer Chart API', 'music', 'https://api.deezer.com/chart/0'),
      checkApiLatency(
        'Steam Store Featured',
        'games',
        'https://store.steampowered.com/api/featuredcategories/?l=english'
      ),
      checkApiLatency(
        'Epic Games Store',
        'games',
        'https://store-site-backend-static.ak.epicgames.com/freeGamesPromotions?locale=en-US&country=US&allowCountries=US'
      ),
      checkApiLatency(
        'Google Books API',
        'books',
        `https://www.googleapis.com/books/v1/volumes?q=test&maxResults=1&key=${process.env.GOOGLE_BOOKS_API_KEY || ''}`
      ),
      checkApiLatency(
        'Open Library API',
        'books',
        'https://openlibrary.org/trending/daily.json'
      ),
      checkApiLatency(
        'TMDB Movies API',
        'movies',
        `https://api.themoviedb.org/3/configuration?api_key=${process.env.TMDB_API_KEY || ''}`
      ),
    ]);

    // 4. Sync History Logs
    const syncLogs = await db
      .collection('sync_logs')
      .find({})
      .sort({ timestamp: -1 })
      .limit(10)
      .toArray()
      .catch(() => []);

    return NextResponse.json({
      database: {
        status: 'connected',
        latencyMs: dbPingMs,
        counts: {
          media_music: musicCount,
          media_games: gamesCount,
          media_books: booksCount,
          total_media: musicCount + gamesCount + booksCount,
          users: usersCount,
          reviews: reviewsCount,
          watchlist: watchlistCount,
          diary: diaryCount,
        },
      },
      syncTimestamps: {
        music: musicFetchedAt?.toISOString() || null,
        games: gamesFetchedAt?.toISOString() || null,
        books: booksFetchedAt?.toISOString() || null,
      },
      staleAlerts,
      apiHealth: apiHealthChecks,
      syncLogs: syncLogs.map((log) => ({
        id: log._id.toString(),
        mediaType: log.mediaType,
        status: log.status,
        durationMs: log.durationMs,
        itemCount: log.itemCount,
        timestamp: log.timestamp,
        error: log.error,
      })),
      serverTime: new Date().toISOString(),
    });
  } catch (error: any) {
    console.error('Admin status API error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to retrieve admin system status' },
      { status: 500 }
    );
  }
}

