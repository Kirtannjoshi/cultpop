import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export const dynamic = 'force-dynamic';

const TMDB_API_KEY =
  process.env.TMDB_API_KEY ||
  process.env.NEXT_PUBLIC_TMDB_API_KEY ||
  '13bcc74d628998142ed24057c461d6a8';
const TMDB_TOKEN = process.env.TMDB_TOKEN;

export interface UnifiedPersonCredit {
  mediaId: string;
  mediaType: 'movie' | 'tv' | 'music' | 'book' | 'game';
  title: string;
  role: string;
  year: string;
  posterUrl: string;
}

export interface UnifiedPerson {
  canonicalId: string;
  name: string;
  primaryRole: 'actor' | 'director' | 'musician' | 'author' | 'creator';
  roles: string[];
  biography: string;
  avatarUrl: string;
  birthDate: string;
  placeOfBirth: string;
  externalIds: Record<string, string>;
  knownFor: UnifiedPersonCredit[];
}

export async function GET(request: NextRequest) {
  try {
    const id = request.nextUrl.searchParams.get('id')?.trim();
    const type = (request.nextUrl.searchParams.get('type') || 'tmdb').trim().toLowerCase();
    const name = request.nextUrl.searchParams.get('name')?.trim();

    if (!id && !name) {
      return NextResponse.json({ error: 'id or name query param is required' }, { status: 400 });
    }

    const canonicalId = `${type}:${id || name?.toLowerCase().replace(/\s+/g, '-')}`;
    const db = await getDb().catch(() => null);

    // Return cached UnifiedPerson if updated within the last 24 hours
    if (db) {
      const cached = await db.collection('people').findOne({ canonicalId }).catch(() => null);
      if (cached && cached.updatedAt && Date.now() - new Date(cached.updatedAt).getTime() < 86400_000) {
        return NextResponse.json({ person: cached, cached: true });
      }
    }

    let person: UnifiedPerson | null = null;

    if (type === 'tmdb' && id) {
      const headers: Record<string, string> = { accept: 'application/json' };
      if (TMDB_TOKEN) headers['Authorization'] = `Bearer ${TMDB_TOKEN}`;
      const tmdbUrl = TMDB_TOKEN
        ? `https://api.themoviedb.org/3/person/${encodeURIComponent(id)}?append_to_response=combined_credits,external_ids`
        : `https://api.themoviedb.org/3/person/${encodeURIComponent(id)}?api_key=${TMDB_API_KEY}&append_to_response=combined_credits,external_ids`;

      const res = await fetch(tmdbUrl, { headers }).catch(() => null);
      if (res?.ok) {
        const data = await res.json();
        const dept = String(data.known_for_department || '').toLowerCase();
        const primaryRole: UnifiedPerson['primaryRole'] =
          dept === 'directing' ? 'director' : dept === 'acting' ? 'actor' : 'creator';

        const castCredits: UnifiedPersonCredit[] = (data.combined_credits?.cast || [])
          .slice(0, 12)
          .map((c: any) => ({
            mediaId: String(c.id),
            mediaType: c.media_type === 'tv' ? 'tv' : 'movie',
            title: c.title || c.name || 'Untitled',
            role: c.character || 'Actor',
            year: (c.release_date || c.first_air_date || '').slice(0, 4),
            posterUrl: c.poster_path ? `https://image.tmdb.org/t/p/w342${c.poster_path}` : '',
          }));

        const crewCredits: UnifiedPersonCredit[] = (data.combined_credits?.crew || [])
          .slice(0, 8)
          .map((c: any) => ({
            mediaId: String(c.id),
            mediaType: c.media_type === 'tv' ? 'tv' : 'movie',
            title: c.title || c.name || 'Untitled',
            role: c.job || 'Crew',
            year: (c.release_date || c.first_air_date || '').slice(0, 4),
            posterUrl: c.poster_path ? `https://image.tmdb.org/t/p/w342${c.poster_path}` : '',
          }));

        person = {
          canonicalId,
          name: data.name || name || 'Unknown',
          primaryRole,
          roles: Array.from(new Set([data.known_for_department || 'Creator'])),
          biography: data.biography || '',
          avatarUrl: data.profile_path ? `https://image.tmdb.org/t/p/w500${data.profile_path}` : '',
          birthDate: data.birthday || '',
          placeOfBirth: data.place_of_birth || '',
          externalIds: {
            tmdb: String(data.id),
            ...(data.external_ids?.imdb_id ? { imdb: data.external_ids.imdb_id } : {}),
            ...(data.external_ids?.instagram_id ? { instagram: data.external_ids.instagram_id } : {}),
            ...(data.external_ids?.twitter_id ? { twitter: data.external_ids.twitter_id } : {}),
          },
          knownFor: [...castCredits, ...crewCredits].slice(0, 16),
        };
      }
    } else if (type === 'music' && id) {
      const res = await fetch(
        `https://itunes.apple.com/lookup?id=${encodeURIComponent(id)}&entity=album&limit=12`
      ).catch(() => null);
      if (res?.ok) {
        const data = await res.json();
        const artist = data.results?.find((r: any) => r.wrapperType === 'artist') || data.results?.[0];
        const albums = (data.results || []).filter((r: any) => r.wrapperType === 'collection');
        if (artist) {
          person = {
            canonicalId,
            name: artist.artistName || name || 'Unknown Artist',
            primaryRole: 'musician',
            roles: [artist.primaryGenreName || 'Musician'],
            biography: '',
            avatarUrl: albums[0]?.artworkUrl100
              ? String(albums[0].artworkUrl100).replace('100x100bb', '600x600bb')
              : '',
            birthDate: '',
            placeOfBirth: '',
            externalIds: {
              itunes: String(artist.artistId || id),
            },
            knownFor: albums.slice(0, 12).map((a: any) => ({
              mediaId: String(a.collectionId),
              mediaType: 'music',
              title: a.collectionName || 'Untitled Album',
              role: 'Artist',
              year: a.releaseDate ? String(a.releaseDate).slice(0, 4) : '',
              posterUrl: a.artworkUrl100 ? String(a.artworkUrl100).replace('100x100bb', '400x400bb') : '',
            })),
          };
        }
      }
    } else if (type === 'author' && (name || id)) {
      const q = encodeURIComponent(name || id || '');
      const res = await fetch(`https://openlibrary.org/search/authors.json?q=${q}&limit=1`).catch(() => null);
      if (res?.ok) {
        const data = await res.json();
        const doc = data.docs?.[0];
        if (doc) {
          person = {
            canonicalId,
            name: doc.name || name || 'Unknown Author',
            primaryRole: 'author',
            roles: ['Author', ...(Array.isArray(doc.top_subjects) ? doc.top_subjects.slice(0, 3) : [])],
            biography: doc.top_work ? `Known for ${doc.top_work}.` : '',
            avatarUrl: doc.key ? `https://covers.openlibrary.org/a/olid/${doc.key}-L.jpg` : '',
            birthDate: doc.birth_date || '',
            placeOfBirth: '',
            externalIds: {
              openlibrary: String(doc.key || ''),
            },
            knownFor: [],
          };
        }
      }
    }

    if (!person) {
      return NextResponse.json({ error: 'Person not found' }, { status: 404 });
    }

    if (db) {
      await db.collection('people').updateOne(
        { canonicalId },
        { $set: { ...person, updatedAt: new Date() }, $setOnInsert: { createdAt: new Date() } },
        { upsert: true }
      ).catch(() => {});
    }

    return NextResponse.json({ person, cached: false });
  } catch (error: any) {
    console.error('[GET /api/person/unified]', error?.message);
    return NextResponse.json({ error: 'Failed to resolve unified person' }, { status: 500 });
  }
}
