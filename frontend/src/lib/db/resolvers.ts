import { dbCollections } from './collections';
import type { MediaCacheDoc, MediaKind, MediaSource, PersonDoc } from './types';

const MEDIA_CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7-day refresh policy
const PERSON_CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24-hour refresh policy

const TMDB_API_KEY =
  process.env.TMDB_API_KEY ||
  process.env.NEXT_PUBLIC_TMDB_API_KEY ||
  '13bcc74d628998142ed24057c461d6a8';
const TMDB_TOKEN = process.env.TMDB_TOKEN;

export function makeMediaKey(source: MediaSource, externalId: string | number): string {
  return `${source}:${String(externalId).trim()}`;
}

export async function resolveMedia(
  source: MediaSource,
  externalId: string | number,
  hint?: { mediaType?: MediaKind }
): Promise<MediaCacheDoc | null> {
  const extId = String(externalId).trim();
  if (!extId) return null;

  const canonicalKey = makeMediaKey(source, extId);
  const col = await dbCollections.mediaCache().catch(() => null);

  if (col) {
    const cached = await col.findOne({ canonicalKey }).catch(() => null);
    if (cached && cached.updatedAt && Date.now() - new Date(cached.updatedAt).getTime() < MEDIA_CACHE_TTL_MS) {
      return cached;
    }
  }

  let doc: MediaCacheDoc | null = null;
  const now = new Date();
  const expiresAt = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

  if (source === 'tmdb') {
    const mediaType: MediaKind = hint?.mediaType === 'tv' ? 'tv' : 'movie';
    const headers: Record<string, string> = { accept: 'application/json' };
    if (TMDB_TOKEN) headers['Authorization'] = `Bearer ${TMDB_TOKEN}`;
    const url = TMDB_TOKEN
      ? `https://api.themoviedb.org/3/${mediaType}/${encodeURIComponent(extId)}`
      : `https://api.themoviedb.org/3/${mediaType}/${encodeURIComponent(extId)}?api_key=${TMDB_API_KEY}`;

    const res = await fetch(url, { headers }).catch(() => null);
    if (res?.ok) {
      const data = await res.json();
      doc = {
        canonicalKey,
        source,
        externalId: extId,
        mediaType,
        title: data.title || data.name || 'Untitled',
        subtitle: '',
        posterUrl: data.poster_path ? `https://image.tmdb.org/t/p/w500${data.poster_path}` : '',
        releaseYear: String(data.release_date || data.first_air_date || '').slice(0, 4),
        genres: Array.isArray(data.genres) ? data.genres.map((g: any) => String(g?.name || '')).filter(Boolean) : [],
        updatedAt: now,
        expiresAt,
      };
    }
  } else if (source === 'itunes') {
    const res = await fetch(`https://itunes.apple.com/lookup?id=${encodeURIComponent(extId)}`).catch(() => null);
    if (res?.ok) {
      const data = await res.json();
      const item = data?.results?.[0];
      if (item) {
        doc = {
          canonicalKey,
          source,
          externalId: extId,
          mediaType: 'music',
          title: item.collectionName || item.trackName || 'Untitled',
          subtitle: item.artistName || '',
          posterUrl: item.artworkUrl100 ? String(item.artworkUrl100).replace('100x100bb', '600x600bb') : '',
          releaseYear: item.releaseDate ? String(item.releaseDate).slice(0, 4) : '',
          genres: item.primaryGenreName ? [String(item.primaryGenreName)] : [],
          updatedAt: now,
          expiresAt,
        };
      }
    }
  } else if (source === 'google_books') {
    const res = await fetch(`https://www.googleapis.com/books/v1/volumes/${encodeURIComponent(extId)}`).catch(() => null);
    if (res?.ok) {
      const data = await res.json();
      const info = data?.volumeInfo || {};
      doc = {
        canonicalKey,
        source,
        externalId: extId,
        mediaType: 'book',
        title: info.title || 'Untitled Book',
        subtitle: Array.isArray(info.authors) ? info.authors.join(', ') : '',
        posterUrl: info.imageLinks?.thumbnail || info.imageLinks?.smallThumbnail || '',
        releaseYear: info.publishedDate ? String(info.publishedDate).slice(0, 4) : '',
        genres: Array.isArray(info.categories) ? info.categories.slice(0, 3) : [],
        updatedAt: now,
        expiresAt,
      };
    }
  }

  if (doc && col) {
    await col.updateOne({ canonicalKey }, { $set: doc }, { upsert: true }).catch(() => {});
  }

  return doc;
}

export async function resolvePerson(
  anyExternalId: string,
  options?: { source?: 'tmdb' | 'itunes' | 'openlibrary' | 'imdb'; nameHint?: string }
): Promise<PersonDoc | null> {
  const idClean = String(anyExternalId || '').trim();
  const source = options?.source;
  const nameHint = options?.nameHint?.trim();
  if (!idClean && !nameHint) return null;

  const col = await dbCollections.people().catch(() => null);

  // 1. Lookup by canonicalId or any externalIds field
  if (col && idClean) {
    const existing = await col
      .findOne({
        $or: [
          { canonicalId: idClean },
          ...(source ? [{ canonicalId: `${source}:${idClean}` }, { [`externalIds.${source}`]: idClean }] : []),
          { 'externalIds.tmdb': idClean },
          { 'externalIds.itunes': idClean },
          { 'externalIds.imdb': idClean },
          { 'externalIds.spotify': idClean },
        ],
      })
      .catch(() => null);

    if (
      existing &&
      existing.updatedAt &&
      Date.now() - new Date(existing.updatedAt).getTime() < PERSON_CACHE_TTL_MS
    ) {
      return existing;
    }
  }

  const effectiveSource = source || (idClean.startsWith('nm') ? 'imdb' : 'tmdb');
  const canonicalId = idClean.includes(':') ? idClean : `${effectiveSource}:${idClean || nameHint?.toLowerCase().replace(/\s+/g, '-')}`;
  let resolved: PersonDoc | null = null;
  const now = new Date();

  if (effectiveSource === 'tmdb' && idClean) {
    const headers: Record<string, string> = { accept: 'application/json' };
    if (TMDB_TOKEN) headers['Authorization'] = `Bearer ${TMDB_TOKEN}`;
    const url = TMDB_TOKEN
      ? `https://api.themoviedb.org/3/person/${encodeURIComponent(idClean)}?append_to_response=combined_credits,external_ids`
      : `https://api.themoviedb.org/3/person/${encodeURIComponent(idClean)}?api_key=${TMDB_API_KEY}&append_to_response=combined_credits,external_ids`;

    const res = await fetch(url, { headers }).catch(() => null);
    if (res?.ok) {
      const data = await res.json();
      const dept = String(data.known_for_department || '').toLowerCase();
      const primaryRole: PersonDoc['primaryRole'] =
        dept === 'directing' ? 'director' : dept === 'acting' ? 'actor' : 'creator';

      const castCredits = (data.combined_credits?.cast || []).slice(0, 12).map((c: any) => ({
        mediaId: String(c.id),
        mediaType: (c.media_type === 'tv' ? 'tv' : 'movie') as MediaKind,
        title: c.title || c.name || 'Untitled',
        role: c.character || 'Actor',
        year: String(c.release_date || c.first_air_date || '').slice(0, 4),
        posterUrl: c.poster_path ? `https://image.tmdb.org/t/p/w342${c.poster_path}` : '',
      }));

      const crewCredits = (data.combined_credits?.crew || []).slice(0, 8).map((c: any) => ({
        mediaId: String(c.id),
        mediaType: (c.media_type === 'tv' ? 'tv' : 'movie') as MediaKind,
        title: c.title || c.name || 'Untitled',
        role: c.job || 'Crew',
        year: String(c.release_date || c.first_air_date || '').slice(0, 4),
        posterUrl: c.poster_path ? `https://image.tmdb.org/t/p/w342${c.poster_path}` : '',
      }));

      resolved = {
        canonicalId,
        name: data.name || nameHint || 'Unknown',
        primaryRole,
        roles: [data.known_for_department || 'Creator'],
        biography: data.biography || '',
        avatarUrl: data.profile_path ? `https://image.tmdb.org/t/p/w500${data.profile_path}` : '',
        birthDate: data.birthday || '',
        placeOfBirth: data.place_of_birth || '',
        externalIds: {
          tmdb: String(data.id),
          ...(data.external_ids?.imdb_id ? { imdb: String(data.external_ids.imdb_id) } : {}),
          ...(data.external_ids?.instagram_id ? { instagram: String(data.external_ids.instagram_id) } : {}),
          ...(data.external_ids?.twitter_id ? { twitter: String(data.external_ids.twitter_id) } : {}),
        },
        knownFor: [...castCredits, ...crewCredits].slice(0, 16),
        updatedAt: now,
      };
    }
  } else if (effectiveSource === 'itunes' && idClean) {
    const res = await fetch(
      `https://itunes.apple.com/lookup?id=${encodeURIComponent(idClean)}&entity=album&limit=12`
    ).catch(() => null);
    if (res?.ok) {
      const data = await res.json();
      const artist = data.results?.find((r: any) => r.wrapperType === 'artist') || data.results?.[0];
      const albums = (data.results || []).filter((r: any) => r.wrapperType === 'collection');
      if (artist) {
        resolved = {
          canonicalId,
          name: artist.artistName || nameHint || 'Unknown Artist',
          primaryRole: 'musician',
          roles: [artist.primaryGenreName || 'Musician'],
          biography: '',
          avatarUrl: albums[0]?.artworkUrl100
            ? String(albums[0].artworkUrl100).replace('100x100bb', '600x600bb')
            : '',
          birthDate: '',
          placeOfBirth: '',
          externalIds: { itunes: String(artist.artistId || idClean) },
          knownFor: albums.slice(0, 12).map((a: any) => ({
            mediaId: String(a.collectionId),
            mediaType: 'music' as MediaKind,
            title: a.collectionName || 'Untitled Album',
            role: 'Artist',
            year: a.releaseDate ? String(a.releaseDate).slice(0, 4) : '',
            posterUrl: a.artworkUrl100 ? String(a.artworkUrl100).replace('100x100bb', '400x400bb') : '',
          })),
          updatedAt: now,
        };
      }
    }
  } else if (effectiveSource === 'openlibrary' && (nameHint || idClean)) {
    const q = encodeURIComponent(nameHint || idClean);
    const res = await fetch(`https://openlibrary.org/search/authors.json?q=${q}&limit=1`).catch(() => null);
    if (res?.ok) {
      const data = await res.json();
      const doc = data.docs?.[0];
      if (doc) {
        resolved = {
          canonicalId,
          name: doc.name || nameHint || 'Unknown Author',
          primaryRole: 'author',
          roles: ['Author', ...(Array.isArray(doc.top_subjects) ? doc.top_subjects.slice(0, 3) : [])],
          biography: doc.top_work ? `Known for ${doc.top_work}.` : '',
          avatarUrl: doc.key ? `https://covers.openlibrary.org/a/olid/${doc.key}-L.jpg` : '',
          birthDate: doc.birth_date || '',
          placeOfBirth: '',
          externalIds: { openlibrary: String(doc.key || '') },
          knownFor: [],
          updatedAt: now,
        };
      }
    }
  }

  if (!resolved) return null;

  // Merge with an existing Person record by exact name if one already exists from another source (e.g. TMDB + iTunes)
  if (col) {
    const escapedName = resolved.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const byName = await col
      .findOne({ name: { $regex: `^${escapedName}$`, $options: 'i' } })
      .catch(() => null);

    if (byName) {
      const mergedExternalIds = { ...(byName.externalIds || {}), ...(resolved.externalIds || {}) };
      const mergedRoles = Array.from(new Set([...(byName.roles || []), ...(resolved.roles || [])]));
      const mergedKnownFor = [
        ...(byName.knownFor || []),
        ...resolved.knownFor.filter(
          (k) => !(byName.knownFor || []).some((ek) => ek.mediaType === k.mediaType && ek.mediaId === k.mediaId)
        ),
      ].slice(0, 24);

      await col
        .updateOne(
          { _id: byName._id },
          {
            $set: {
              externalIds: mergedExternalIds,
              roles: mergedRoles,
              knownFor: mergedKnownFor,
              biography: byName.biography || resolved.biography || '',
              avatarUrl: byName.avatarUrl || resolved.avatarUrl || '',
              updatedAt: now,
            },
          }
        )
        .catch(() => {});

      return {
        ...byName,
        externalIds: mergedExternalIds,
        roles: mergedRoles,
        knownFor: mergedKnownFor,
      };
    }

    await col
      .updateOne(
        { canonicalId: resolved.canonicalId },
        { $set: resolved, $setOnInsert: { createdAt: now } },
        { upsert: true }
      )
      .catch(() => {});
  }

  return resolved;
}
