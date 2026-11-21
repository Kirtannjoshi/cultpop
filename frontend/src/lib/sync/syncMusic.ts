import { z } from 'zod';
import { fetchWithRetry } from '../apiClient';
import { NormalizedMediaItem } from '../types/mediaSchema';
import { upsertNormalizedMedia } from '../db';

// ─── Apple RSS Schemas ────────────────────────────────────────────────────────
const AppleRssItemSchema = z.object({
  id: z.string(),
  name: z.string(),
  artistName: z.string(),
  artworkUrl100: z.string().optional(),
  releaseDate: z.string().optional(),
  url: z.string().optional(),
  genres: z.array(z.object({ name: z.string() })).optional(),
});

const AppleRssFeedSchema = z.object({
  feed: z.object({
    results: z.array(AppleRssItemSchema),
  }),
});

// ─── Deezer Schemas ──────────────────────────────────────────────────────────
const DeezerTrackSchema = z.object({
  id: z.union([z.number(), z.string()]),
  title: z.string(),
  position: z.number().optional(),
  preview: z.string().optional(),
  link: z.string().optional(),
  artist: z.object({
    name: z.string(),
    picture_medium: z.string().optional(),
  }),
  album: z
    .object({
      title: z.string().optional(),
      cover_medium: z.string().optional(),
      cover_big: z.string().optional(),
    })
    .optional(),
});

const DeezerAlbumSchema = z.object({
  id: z.union([z.number(), z.string()]),
  title: z.string(),
  position: z.number().optional(),
  link: z.string().optional(),
  cover_medium: z.string().optional(),
  cover_big: z.string().optional(),
  artist: z.object({
    name: z.string(),
  }),
});

const DeezerChartSchema = z.object({
  tracks: z.object({
    data: z.array(DeezerTrackSchema),
  }),
  albums: z
    .object({
      data: z.array(DeezerAlbumSchema),
    })
    .optional(),
});

// ─── Last.fm Schemas ─────────────────────────────────────────────────────────
const LastFmTrackSchema = z.object({
  name: z.string(),
  artist: z.object({
    name: z.string(),
  }),
  url: z.string().optional(),
  image: z
    .array(
      z.object({
        '#text': z.string(),
        size: z.string(),
      })
    )
    .optional(),
});

const LastFmChartSchema = z.object({
  tracks: z.object({
    track: z.array(LastFmTrackSchema),
  }),
});

/**
 * Fetch and normalize Apple Music RSS charts (songs and albums)
 */
export async function syncAppleMusic(region: string = 'us'): Promise<NormalizedMediaItem[]> {
  const items: NormalizedMediaItem[] = [];

  // 1. Top Songs
  try {
    const songsUrl = `https://rss.applemarketingtools.com/api/v2/${region}/music/most-played/50/songs.json`;
    const data = await fetchWithRetry(
      songsUrl,
      { timeoutMs: 7000, source: `apple-music-songs-${region}` },
      AppleRssFeedSchema
    );

    const seenSongIds = new Set<string>();
    data.feed.results.forEach((entry, idx) => {
      if (seenSongIds.has(entry.id)) return;
      seenSongIds.add(entry.id);

      // Upscale artwork from 100x100 to 600x600
      const artwork = (entry.artworkUrl100 || '').replace(/100x100bb\.jpg/g, '600x600bb.jpg');
      items.push({
        id: `apple-song-${entry.id}`,
        source: 'apple',
        title: entry.name,
        creators: [entry.artistName],
        cover: artwork,
        releaseDate: entry.releaseDate || '',
        rank: idx + 1,
        chart: 'top-songs',
        region,
        fetchedAt: new Date(),
        extra: {
          appleId: entry.id,
          appleUrl: entry.url,
          genres: (entry.genres || []).map((g) => g.name),
          type: 'track',
        },
      });
    });
  } catch (err) {
    console.warn(`Apple Music top-songs sync warning (${region}):`, err);
  }

  // 2. Top Albums
  try {
    const albumsUrl = `https://rss.applemarketingtools.com/api/v2/${region}/music/most-played/50/albums.json`;
    const data = await fetchWithRetry(
      albumsUrl,
      { timeoutMs: 7000, source: `apple-music-albums-${region}` },
      AppleRssFeedSchema
    );

    const seenAlbumIds = new Set<string>();
    data.feed.results.forEach((entry, idx) => {
      if (seenAlbumIds.has(entry.id)) return;
      seenAlbumIds.add(entry.id);

      const artwork = (entry.artworkUrl100 || '').replace(/100x100bb\.jpg/g, '600x600bb.jpg');
      items.push({
        id: `apple-album-${entry.id}`,
        source: 'apple',
        title: entry.name,
        creators: [entry.artistName],
        cover: artwork,
        releaseDate: entry.releaseDate || '',
        rank: idx + 1,
        chart: 'top-albums',
        region,
        fetchedAt: new Date(),
        extra: {
          appleId: entry.id,
          appleUrl: entry.url,
          genres: (entry.genres || []).map((g) => g.name),
          type: 'album',
        },
      });
    });
  } catch (err) {
    console.warn(`Apple Music top-albums sync warning (${region}):`, err);
  }

  return items;
}

/**
 * Fetch and normalize Deezer Global Charts
 */
export async function syncDeezerChart(): Promise<NormalizedMediaItem[]> {
  const items: NormalizedMediaItem[] = [];

  try {
    const url = 'https://api.deezer.com/chart/0';
    const data = await fetchWithRetry(
      url,
      { timeoutMs: 7000, source: 'deezer-chart' },
      DeezerChartSchema
    );

    // Tracks
    (data.tracks.data || []).forEach((t, idx) => {
      items.push({
        id: `deezer-track-${t.id}`,
        source: 'deezer',
        title: t.title,
        creators: [t.artist.name],
        cover: t.album?.cover_big || t.album?.cover_medium || t.artist.picture_medium || '',
        releaseDate: '',
        rank: t.position || idx + 1,
        chart: 'top-tracks',
        region: 'global',
        fetchedAt: new Date(),
        extra: {
          deezerId: t.id,
          previewUrl: t.preview,
          link: t.link,
          albumTitle: t.album?.title,
          type: 'track',
        },
      });
    });

    // Albums
    (data.albums?.data || []).forEach((a, idx) => {
      items.push({
        id: `deezer-album-${a.id}`,
        source: 'deezer',
        title: a.title,
        creators: [a.artist.name],
        cover: a.cover_big || a.cover_medium || '',
        releaseDate: '',
        rank: a.position || idx + 1,
        chart: 'top-albums',
        region: 'global',
        fetchedAt: new Date(),
        extra: {
          deezerId: a.id,
          link: a.link,
          type: 'album',
        },
      });
    });
  } catch (err) {
    console.warn('Deezer chart sync warning:', err);
  }

  return items;
}

/**
 * Fetch and normalize Last.fm Global Top Tracks
 */
export async function syncLastFmChart(): Promise<NormalizedMediaItem[]> {
  const apiKey = process.env.LASTFM_API_KEY;
  if (!apiKey) {
    return [];
  }

  const items: NormalizedMediaItem[] = [];
  try {
    const url = `https://ws.audioscrobbler.com/2.0/?method=chart.gettoptracks&api_key=${apiKey}&format=json&limit=50`;
    const data = await fetchWithRetry(
      url,
      { timeoutMs: 7000, source: 'lastfm-chart' },
      LastFmChartSchema
    );

    (data.tracks.track || []).forEach((track, idx) => {
      const coverObj = track.image?.find((img) => img.size === 'extralarge' || img.size === 'large');
      items.push({
        id: `lastfm-track-${encodeURIComponent(track.name)}-${encodeURIComponent(track.artist.name)}`.toLowerCase(),
        source: 'lastfm',
        title: track.name,
        creators: [track.artist.name],
        cover: coverObj?.['#text'] || '',
        releaseDate: '',
        rank: idx + 1,
        chart: 'top-tracks',
        region: 'global',
        fetchedAt: new Date(),
        extra: {
          lastfmUrl: track.url,
          type: 'track',
        },
      });
    });
  } catch (err) {
    console.warn('Last.fm chart sync warning:', err);
  }

  return items;
}

/**
 * Main Music Sync Entry Point: Orchestrates Apple RSS (US, IN, GB), Deezer, and Last.fm
 * and persists normalized records into DB.
 */
export async function syncAllMusic(): Promise<{
  totalSynced: number;
  appleCount: number;
  deezerCount: number;
  lastFmCount: number;
}> {
  const [appleUS, appleIN, appleGB, deezerItems, lastFmItems] = await Promise.all([
    syncAppleMusic('us'),
    syncAppleMusic('in'),
    syncAppleMusic('gb'),
    syncDeezerChart(),
    syncLastFmChart(),
  ]);

  const allItems: NormalizedMediaItem[] = [
    ...appleUS,
    ...appleIN,
    ...appleGB,
    ...deezerItems,
    ...lastFmItems,
  ];

  // Deduplicate items by composite unique key (id + chart + region)
  const dedupedMap = new Map<string, NormalizedMediaItem>();
  for (const item of allItems) {
    const key = `${item.id}:${item.chart || ''}:${item.region || ''}`;
    if (!dedupedMap.has(key)) {
      dedupedMap.set(key, item);
    }
  }
  const dedupedItems = Array.from(dedupedMap.values());

  if (dedupedItems.length > 0) {
    await upsertNormalizedMedia('music', dedupedItems);
  }

  return {
    totalSynced: dedupedItems.length,
    appleCount: appleUS.length + appleIN.length + appleGB.length,
    deezerCount: deezerItems.length,
    lastFmCount: lastFmItems.length,
  };
}

