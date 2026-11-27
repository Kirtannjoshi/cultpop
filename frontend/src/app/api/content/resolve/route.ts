import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import type { ResolvedEntertainmentItem, EntertainmentContentType } from '@/lib/services/contentResolver';

export const dynamic = 'force-dynamic';

const TMDB_API_KEY =
  process.env.TMDB_API_KEY || process.env.NEXT_PUBLIC_TMDB_API_KEY || '13bcc74d628998142ed24057c461d6a8';
const TMDB_TOKEN = process.env.TMDB_TOKEN;

async function resolveMusicById(id: string, db: any): Promise<ResolvedEntertainmentItem | null> {
  // 1. Check MongoDB media_music cache first
  try {
    const cached = await db
      .collection('media_music')
      .findOne({ $or: [{ id: String(id) }, { id: Number(id) }, { collectionId: Number(id) }] });
    if (cached && (cached.title || cached.collectionName)) {
      return {
        internalId: String(cached._id || id),
        contentType: 'music',
        externalProviderId: String(id),
        providerName: 'itunes',
        title: cached.title || cached.collectionName,
        creator: cached.artistName || cached.subtitle || null,
        artworkUrl: cached.artworkUrl || cached.coverUrl || null,
        releaseYear: cached.releaseDate ? String(cached.releaseDate).slice(0, 4) : null,
      };
    }
  } catch {}

  // 2. Live iTunes Lookup fallback
  try {
    const res = await fetch(`https://itunes.apple.com/lookup?id=${encodeURIComponent(id)}`, {
      next: { revalidate: 86400 },
    });
    if (res.ok) {
      const data = await res.json();
      const hit = data.results?.[0];
      if (hit && (hit.collectionName || hit.trackName)) {
        const artworkUrl = hit.artworkUrl100
          ? hit.artworkUrl100.replace('100x100bb', '600x600bb')
          : null;
        return {
          internalId: `itunes:${id}`,
          contentType: 'music',
          externalProviderId: String(id),
          providerName: 'itunes',
          title: hit.collectionName || hit.trackName,
          creator: hit.artistName || null,
          artworkUrl,
          releaseYear: hit.releaseDate ? String(hit.releaseDate).slice(0, 4) : null,
        };
      }
    }
  } catch {}

  return null;
}

async function resolveBookById(id: string, db: any): Promise<ResolvedEntertainmentItem | null> {
  try {
    const cached = await db.collection('media_books').findOne({ id: String(id) });
    if (cached && cached.title) {
      return {
        internalId: String(cached._id || id),
        contentType: 'book',
        externalProviderId: String(id),
        providerName: 'google_books',
        title: cached.title,
        creator: cached.author || cached.subtitle || null,
        artworkUrl: cached.coverUrl || null,
        releaseYear: cached.firstPublishYear ? String(cached.firstPublishYear).slice(0, 4) : null,
      };
    }
  } catch {}

  try {
    const res = await fetch(`https://www.googleapis.com/books/v1/volumes/${encodeURIComponent(id)}`, {
      next: { revalidate: 86400 },
    });
    if (res.ok) {
      const data = await res.json();
      const info = data.volumeInfo;
      if (info?.title) {
        const rawCover = info.imageLinks?.thumbnail || info.imageLinks?.smallThumbnail || null;
        return {
          internalId: `gbooks:${id}`,
          contentType: 'book',
          externalProviderId: String(id),
          providerName: 'google_books',
          title: info.title,
          creator: Array.isArray(info.authors) ? info.authors[0] : null,
          artworkUrl: rawCover ? rawCover.replace('http:', 'https:') : null,
          releaseYear: info.publishedDate ? String(info.publishedDate).slice(0, 4) : null,
        };
      }
    }
  } catch {}

  return null;
}

async function resolveGameById(id: string, db: any): Promise<ResolvedEntertainmentItem | null> {
  try {
    const cached = await db
      .collection('media_games')
      .findOne({ $or: [{ id: String(id) }, { id: Number(id) }] });
    if (cached && (cached.title || cached.name)) {
      return {
        internalId: String(cached._id || id),
        contentType: 'game',
        externalProviderId: String(id),
        providerName: 'igdb',
        title: cached.title || cached.name,
        creator: cached.developer || cached.subtitle || null,
        artworkUrl: cached.coverUrl || cached.posterUrl || null,
        releaseYear: cached.releaseDate ? String(cached.releaseDate).slice(0, 4) : null,
      };
    }
  } catch {}
  return null;
}

async function resolveTmdbById(id: string, type: 'movie' | 'tv'): Promise<ResolvedEntertainmentItem | null> {
  try {
    const headers: Record<string, string> = { accept: 'application/json' };
    if (TMDB_TOKEN) headers['Authorization'] = `Bearer ${TMDB_TOKEN}`;
    const url = TMDB_TOKEN
      ? `https://api.themoviedb.org/3/${type}/${id}`
      : `https://api.themoviedb.org/3/${type}/${id}?api_key=${TMDB_API_KEY}`;
    const res = await fetch(url, { headers, next: { revalidate: 86400 } });
    if (res.ok) {
      const data = await res.json();
      const title = data.title || data.name;
      if (title) {
        return {
          internalId: `tmdb:${type}:${id}`,
          contentType: type,
          externalProviderId: String(id),
          providerName: 'tmdb',
          title,
          creator: null,
          artworkUrl: data.poster_path ? `https://image.tmdb.org/t/p/w500${data.poster_path}` : null,
          releaseYear: (data.release_date || data.first_air_date || '').slice(0, 4) || null,
        };
      }
    }
  } catch {}
  return null;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const rawItems: Array<{ id: string | number; type: EntertainmentContentType }> = Array.isArray(body?.items)
      ? body.items.slice(0, 30)
      : [];

    if (rawItems.length === 0) {
      return NextResponse.json({ items: [] });
    }

    const db = await getDb().catch(() => null);
    const resolved = await Promise.all(
      rawItems.map(async (entry) => {
        const idStr = String(entry.id);
        if (entry.type === 'music' || entry.type === 'album') {
          return resolveMusicById(idStr, db);
        }
        if (entry.type === 'book') {
          return resolveBookById(idStr, db);
        }
        if (entry.type === 'game') {
          return resolveGameById(idStr, db);
        }
        if (entry.type === 'tv') {
          return resolveTmdbById(idStr, 'tv');
        }
        return resolveTmdbById(idStr, 'movie');
      })
    );

    return NextResponse.json({
      items: resolved.filter((x): x is ResolvedEntertainmentItem => Boolean(x)),
    });
  } catch (err: any) {
    return NextResponse.json({ items: [], error: err?.message || 'Resolve failed' }, { status: 500 });
  }
}

