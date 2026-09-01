/**
 * CultPop Music & Soundtrack Release Provider Service
 * Combines iTunes API + iTunes RSS Feeds + Spotify API (US/IN) + IGDB Game API
 * into a unified, high-quality, date-filtered & popularity-ranked multi-pipeline provider.
 */

import {
  classifyReleaseType,
  extractParentMedia,
  getIndianReleases,
  getLatestReleases,
  getNotableReleases,
  isIndianEntity,
  isSoundtrackEntity,
  parseNormalizedDate,
  ParentMediaInfo,
} from './releaseFilter';

export interface CultPopMusicItem {
  id: string;
  source: 'itunes' | 'spotify' | 'igdb' | 'youtube';
  type: 'track' | 'single' | 'album' | 'ep' | 'soundtrack';
  title: string;
  artist: string;
  artistId?: string;
  artwork: string;
  releaseDate: string; // ISO date format YYYY-MM-DD
  releaseDatePrecision: 'year' | 'month' | 'day';
  genre: string;
  externalUrl?: string;
  previewUrl?: string;
  isSoundtrack: boolean;
  isIndian?: boolean;
  popularity?: number; // 0 - 100 score
  country?: string;
  parentMedia?: ParentMediaInfo | null;
  sourceIds: {
    itunes?: string;
    spotify?: string;
    igdb?: string;
    youtube?: string;
  };
}

export interface CultPopArtistItem {
  id: string;
  name: string;
  avatar: string;
}

export interface PipelineDiagnostics {
  rawPoolCount: number;
  validDatesCount: number;
  classifiedTracksCount: number;
  classifiedAlbumsCount: number;
  classifiedSoundtracksCount: number;
  classifiedIndianCount: number;
  finalNotableCount: number;
  finalNewSongsCount: number;
  finalNewAlbumsCount: number;
  finalNewSoundtracksCount: number;
  finalIndianReleasesCount: number;
  spotifyFetchedCount: number;
  itunesFetchedCount: number;
  igdbFetchedCount: number;
}

export interface NewReleasesPayload {
  notableReleases: CultPopMusicItem[];
  newSongs: CultPopMusicItem[];
  newAlbums: CultPopMusicItem[];
  newSoundtracks: CultPopMusicItem[];
  indianReleases: CultPopMusicItem[];
  trending: CultPopMusicItem[];
  featuredArtists: CultPopArtistItem[];
  diagnostics: PipelineDiagnostics;
  cachedAt: string;
}

// Server Cache with 20 minutes TTL
let cachePayload: NewReleasesPayload | null = null;
let cacheExpiry: number = 0;
const CACHE_TTL_MS = 20 * 60 * 1000;

function toHighResArtwork(url?: string | null): string {
  if (!url) {
    return 'data:image/svg+xml;utf8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600"><rect width="600" height="600" fill="#18181b"/><circle cx="300" cy="260" r="120" fill="#3f3f46"/><rect x="140" y="420" width="320" height="180" rx="90" fill="#3f3f46"/></svg>`);
  }
  return url
    .replace('100x100bb.jpg', '600x600bb.jpg')
    .replace('200x200bb.jpg', '600x600bb.jpg')
    .replace('400x400bb.jpg', '600x600bb.jpg')
    .replace('1000x1000bb.jpg', '1000x1000bb.jpg');
}

/**
 * Obtain Spotify Client Credentials Token
 */
async function getSpotifyServerToken(): Promise<string | null> {
  const clientId = process.env.NEXT_PUBLIC_SPOTIFY_CLIENT_ID;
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
    if (res.ok) {
      const data = await res.json();
      return data.access_token;
    }
  } catch (err) {
    console.error('Spotify token fetch error:', err);
  }
  return null;
}

/**
 * Obtain Twitch OAuth Token for IGDB API
 */
async function getTwitchToken(): Promise<string | null> {
  const clientId = 'd6cmcjsnz4f6n7witd2xj6pt7mmq4q';
  const clientSecret = 'oyxnw9qzqf45icidrl6o3cueniqfzo';

  try {
    const res = await fetch(`https://id.twitch.tv/oauth2/token?client_id=${clientId}&client_secret=${clientSecret}&grant_type=client_credentials`, {
      method: 'POST',
      cache: 'no-store',
    });
    if (res.ok) {
      const data = await res.json();
      return data.access_token;
    }
  } catch (err) {
    console.error('Twitch token fetch error:', err);
  }
  return null;
}

/**
 * Fetch New Releases from Spotify API (/v1/browse/new-releases) for specific country
 */
async function fetchSpotifyBrowseReleases(token: string, country: 'US' | 'IN' = 'US'): Promise<CultPopMusicItem[]> {
  try {
    const res = await fetch(`https://api.spotify.com/v1/browse/new-releases?limit=50&country=${country}`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });

    if (res.ok) {
      const data = await res.json();
      const items = data.albums?.items || [];
      return items.map((album: any): CultPopMusicItem => {
        const title = album.name || '';
        const artist = album.artists ? album.artists.map((a: any) => a.name).join(', ') : 'Unknown Artist';
        const genre = country === 'IN' ? 'Bollywood / Indian Pop' : 'Pop / Modern';
        const soundtrack = isSoundtrackEntity(title, genre, artist);
        const parsedDate = parseNormalizedDate(album.release_date);
        const parentMedia = extractParentMedia(title, genre, artist);
        const classifiedType = classifyReleaseType({
          title,
          type: album.album_type,
          isSoundtrack: soundtrack,
          trackCount: album.total_tracks,
        });

        return {
          id: `spotify-${album.id}`,
          source: 'spotify',
          type: classifiedType,
          title,
          artist,
          artistId: album.artists?.[0]?.id,
          artwork: album.images?.[0]?.url || toHighResArtwork(null),
          releaseDate: album.release_date || new Date().toISOString().split('T')[0],
          releaseDatePrecision: parsedDate?.precision || 'day',
          genre,
          externalUrl: album.external_urls?.spotify || `https://open.spotify.com/album/${album.id}`,
          isSoundtrack: soundtrack,
          isIndian: isIndianEntity(title, genre, artist, country),
          popularity: 75,
          country,
          parentMedia,
          sourceIds: {
            spotify: album.id,
          },
        };
      });
    }
  } catch (err) {
    console.error(`Spotify browse releases fetch error for ${country}:`, err);
  }
  return [];
}

/**
 * Search Spotify API for recent queries
 */
async function fetchSpotifySearchReleases(token: string, q: string, defaultGenre = 'Modern'): Promise<CultPopMusicItem[]> {
  try {
    const res = await fetch(`https://api.spotify.com/v1/search?q=${encodeURIComponent(q)}&type=album&limit=50`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });

    if (res.ok) {
      const data = await res.json();
      const items = data.albums?.items || [];
      return items.map((album: any): CultPopMusicItem => {
        const title = album.name || '';
        const artist = album.artists ? album.artists.map((a: any) => a.name).join(', ') : 'Unknown Artist';
        const genre = defaultGenre;
        const soundtrack = isSoundtrackEntity(title, genre, artist);
        const parsedDate = parseNormalizedDate(album.release_date);
        const parentMedia = extractParentMedia(title, genre, artist);
        const classifiedType = classifyReleaseType({
          title,
          type: album.album_type,
          isSoundtrack: soundtrack,
          trackCount: album.total_tracks,
        });

        return {
          id: `spotify-${album.id}`,
          source: 'spotify',
          type: classifiedType,
          title,
          artist,
          artistId: album.artists?.[0]?.id,
          artwork: album.images?.[0]?.url || toHighResArtwork(null),
          releaseDate: album.release_date || new Date().toISOString().split('T')[0],
          releaseDatePrecision: parsedDate?.precision || 'day',
          genre,
          externalUrl: album.external_urls?.spotify || `https://open.spotify.com/album/${album.id}`,
          isSoundtrack: soundtrack,
          isIndian: isIndianEntity(title, genre, artist),
          popularity: 70,
          parentMedia,
          sourceIds: {
            spotify: album.id,
          },
        };
      });
    }
  } catch (err) {
    console.error(`Spotify search error for ${q}:`, err);
  }
  return [];
}

/**
 * Ingest iTunes Official RSS Feeds (US & IN, Albums & Songs)
 */
async function fetchITunesRSSReleases(country: 'us' | 'in', category: 'albums' | 'songs'): Promise<CultPopMusicItem[]> {
  try {
    const url = `https://rss.applemarketingtools.com/api/v2/${country}/music/most-recent/${category}/50/${category}.json`;
    const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' }, cache: 'no-store' });

    if (res.ok) {
      const data = await res.json();
      const results = data.feed?.results || [];

      return results.map((item: any, index: number): CultPopMusicItem => {
        const title = item.name || '';
        const artist = item.artistName || 'Unknown Artist';
        const genre = item.genres?.[0]?.name || (country === 'in' ? 'Indian Pop' : 'Pop');
        const soundtrack = isSoundtrackEntity(title, genre, artist);
        const rawDate = item.releaseDate || '';
        const parsedDate = parseNormalizedDate(rawDate);
        const parentMedia = extractParentMedia(title, genre, artist);
        const classifiedType = classifyReleaseType({
          title,
          type: category === 'songs' ? 'single' : 'album',
          isSoundtrack: soundtrack,
        });

        // Popularity score derived from RSS chart index (1 to 50)
        const popularityScore = Math.max(20, 100 - index * 1.5);

        return {
          id: `itunes-rss-${item.id}`,
          source: 'itunes',
          type: classifiedType,
          title,
          artist,
          artwork: toHighResArtwork(item.artworkUrl100),
          releaseDate: rawDate,
          releaseDatePrecision: parsedDate?.precision || 'day',
          genre,
          externalUrl: item.url,
          isSoundtrack: soundtrack,
          isIndian: isIndianEntity(title, genre, artist, country),
          popularity: popularityScore,
          country: country.toUpperCase(),
          parentMedia,
          sourceIds: {
            itunes: String(item.id),
          },
        };
      });
    }
  } catch (err) {
    console.error(`iTunes RSS error for ${country}/${category}:`, err);
  }
  return [];
}

/**
 * Fetch iTunes Search items
 */
async function fetchITunesItems(term: string, entity: 'album' | 'song', limit = 50, defaultCountry = 'US'): Promise<CultPopMusicItem[]> {
  try {
    const countryParam = defaultCountry ? `&country=${defaultCountry}` : '';
    const url = `https://itunes.apple.com/search?term=${encodeURIComponent(term)}&entity=${entity}&limit=${limit}${countryParam}`;
    const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' }, cache: 'no-store' });

    if (res.ok) {
      const data = await res.json();
      const results = data.results || [];

      return results
        .filter((item: any) => (item.collectionId || item.trackId) && item.releaseDate)
        .map((item: any): CultPopMusicItem => {
          const title = item.collectionName || item.trackName || '';
          const artist = item.artistName || 'Unknown Artist';
          const genre = item.primaryGenreName || '';
          const soundtrack = isSoundtrackEntity(title, genre, artist);
          const rawDate = item.releaseDate;
          const parsedDate = parseNormalizedDate(rawDate);
          const parentMedia = extractParentMedia(title, genre, artist);
          const classifiedType = classifyReleaseType({
            title,
            type: entity === 'song' ? 'single' : item.collectionType === 'Single' ? 'single' : 'album',
            isSoundtrack: soundtrack,
            trackCount: item.trackCount,
            collectionType: item.collectionType,
          });

          return {
            id: `itunes-${item.trackId || item.collectionId}`,
            source: 'itunes',
            type: classifiedType,
            title,
            artist,
            artistId: String(item.artistId || ''),
            artwork: toHighResArtwork(item.artworkUrl100),
            releaseDate: rawDate,
            releaseDatePrecision: parsedDate?.precision || 'day',
            genre,
            externalUrl: item.collectionViewUrl || item.trackViewUrl,
            previewUrl: item.previewUrl || undefined,
            isSoundtrack: soundtrack,
            isIndian: isIndianEntity(title, genre, artist, defaultCountry),
            popularity: 65,
            country: defaultCountry,
            parentMedia,
            sourceIds: {
              itunes: String(item.trackId || item.collectionId),
            },
          };
        });
    }
  } catch (err) {
    console.error(`iTunes search error for ${term}:`, err);
  }
  return [];
}

/**
 * Fetch IGDB Game Soundtracks via Twitch Credentials
 */
async function fetchIGDBGameSoundtracks(): Promise<CultPopMusicItem[]> {
  const twitchToken = await getTwitchToken();
  if (!twitchToken) return [];

  try {
    // Query recently released popular games on IGDB
    const res = await fetch('https://api.igdb.com/v4/games', {
      method: 'POST',
      headers: {
        'Client-ID': 'd6cmcjsnz4f6n7witd2xj6pt7mmq4q',
        Authorization: `Bearer ${twitchToken}`,
        'Content-Type': 'text/plain',
      },
      body: 'fields name,first_release_date,cover.url; where first_release_date != null & rating != null; sort first_release_date desc; limit 15;',
      cache: 'no-store',
    });

    if (res.ok) {
      const games = await res.json();
      const soundtrackPromises = games.map(async (game: any) => {
        if (!game.name) return null;
        // Search iTunes for official game soundtrack
        const stItems = await fetchITunesItems(`${game.name} Original Game Soundtrack`, 'album', 2);
        if (stItems.length > 0) {
          const st = stItems[0];
          st.isSoundtrack = true;
          st.type = 'soundtrack';
          st.parentMedia = { type: 'game', title: game.name };
          st.sourceIds.igdb = String(game.id);
          return st;
        }
        return null;
      });

      const resolved = await Promise.all(soundtrackPromises);
      return resolved.filter((item): item is CultPopMusicItem => item !== null);
    }
  } catch (err) {
    console.error('IGDB game soundtracks fetch error:', err);
  }
  return [];
}

/**
 * Fetch Top Artists metadata
 */
async function fetchFeaturedArtists(): Promise<CultPopArtistItem[]> {
  try {
    const terms = [
      { name: 'Olivia Rodrigo', defaultId: '1369384752' },
      { name: 'JENNIE', defaultId: '1437633211' },
      { name: 'Arijit Singh', defaultId: '463870691' },
      { name: 'Pritam', defaultId: '138804561' },
      { name: 'Dua Lipa', defaultId: '1031354875' },
      { name: 'The Weeknd', defaultId: '479756766' },
      { name: 'Taylor Swift', defaultId: '159260351' },
      { name: 'Hans Zimmer', defaultId: '302324' },
      { name: 'Anirudh Ravichander', defaultId: '556114170' },
      { name: 'Badshah', defaultId: '900454329' },
    ];

    const artists = await Promise.all(
      terms.map(async (item) => {
        let avatar = toHighResArtwork(null);
        let artistId = item.defaultId;

        try {
          const wikiUrl = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(item.name.replace(/\s+/g, '_'))}`;
          const res = await fetch(wikiUrl, { headers: { 'User-Agent': 'Mozilla/5.0' }, cache: 'force-cache' });
          if (res.ok) {
            const data = await res.json();
            if (data.thumbnail?.source) {
              avatar = data.thumbnail.source;
            }
          }
        } catch {
          // fallback
        }

        return {
          id: artistId,
          name: item.name,
          avatar,
        };
      })
    );
    return artists;
  } catch {
    return [];
  }
}

/**
 * Primary Server Service function to retrieve normalized, multi-pipeline, date-filtered & ranked New Releases.
 */
export async function getNormalizedNewReleases(forceRefresh = false): Promise<NewReleasesPayload> {
  const nowTime = Date.now();

  if (!forceRefresh && cachePayload && nowTime < cacheExpiry) {
    return cachePayload;
  }

  const spotifyToken = await getSpotifyServerToken();

  // Multi-pipeline concurrent ingestion
  const spotifyBrowseUS = spotifyToken ? fetchSpotifyBrowseReleases(spotifyToken, 'US') : Promise.resolve([]);
  const spotifyBrowseIN = spotifyToken ? fetchSpotifyBrowseReleases(spotifyToken, 'IN') : Promise.resolve([]);
  const spotifyBollywoodSearch = spotifyToken ? fetchSpotifySearchReleases(spotifyToken, 'Bollywood 2026', 'Bollywood') : Promise.resolve([]);
  const spotifyHindiSearch = spotifyToken ? fetchSpotifySearchReleases(spotifyToken, 'Hindi new releases', 'Hindi') : Promise.resolve([]);
  const spotifyPunjabiSearch = spotifyToken ? fetchSpotifySearchReleases(spotifyToken, 'Punjabi latest', 'Punjabi') : Promise.resolve([]);

  const itunesRssUSAlbums = fetchITunesRSSReleases('us', 'albums');
  const itunesRssINAlbums = fetchITunesRSSReleases('in', 'albums');
  const itunesRssUSSongs = fetchITunesRSSReleases('us', 'songs');
  const itunesRssINSongs = fetchITunesRSSReleases('in', 'songs');

  const igdbSoundtracks = fetchIGDBGameSoundtracks();

  const itunesPromises = [
    fetchITunesItems('Original Motion Picture Soundtrack', 'album', 50),
    fetchITunesItems('Movie Soundtrack 2026', 'album', 50),
    fetchITunesItems('TV Series Soundtrack', 'album', 50),
    fetchITunesItems('Original Game Soundtrack', 'album', 40),
    fetchITunesItems('Pritam', 'album', 30, 'IN'),
    fetchITunesItems('Arijit Singh', 'song', 30, 'IN'),
    fetchITunesItems('Anirudh Ravichander', 'album', 30, 'IN'),
    fetchITunesItems('Sachin-Jigar', 'album', 30, 'IN'),
    fetchITunesItems('Badshah', 'song', 30, 'IN'),
    fetchITunesItems('Diljit Dosanjh', 'album', 30, 'IN'),
    fetchITunesItems('Gujarati hits 2026', 'song', 30, 'IN'),
  ];

  const results = await Promise.allSettled([
    spotifyBrowseUS,
    spotifyBrowseIN,
    spotifyBollywoodSearch,
    spotifyHindiSearch,
    spotifyPunjabiSearch,
    itunesRssUSAlbums,
    itunesRssINAlbums,
    itunesRssUSSongs,
    itunesRssINSongs,
    igdbSoundtracks,
    ...itunesPromises,
  ]);

  const rawArrays = results.map((res) => (res.status === 'fulfilled' ? res.value : []));
  const pool = rawArrays.flat();

  let spotifyCount = 0;
  let itunesCount = 0;
  let igdbCount = 0;
  let validDatesCount = 0;

  for (const item of pool) {
    if (item.source === 'spotify') spotifyCount++;
    if (item.source === 'itunes') itunesCount++;
    if (item.source === 'igdb') igdbCount++;
    if (item.releaseDate && parseNormalizedDate(item.releaseDate)) validDatesCount++;
  }

  // Separate pools by type & category
  const songPool = pool.filter((item) => item.type === 'single' || item.type === 'track');
  const albumPool = pool.filter((item) => item.type === 'album' || item.type === 'ep');
  const soundtrackPool = pool.filter((item) => item.isSoundtrack || item.type === 'soundtrack');
  const indianPool = pool.filter((item) => item.isIndian || isIndianEntity(item.title, item.genre, item.artist, item.country));

  // Build final multi-tier lists
  const notableReleases = getNotableReleases(pool, { days: 60, limit: 12 });
  const newSongs = getLatestReleases(songPool, { days: 45, limit: 18 });
  const newAlbums = getLatestReleases(albumPool, { days: 60, limit: 18 });
  const newSoundtracks = getLatestReleases(soundtrackPool, { days: 90, limit: 18 });
  const indianReleases = getIndianReleases(indianPool, { days: 90, limit: 18 });

  // Trending list sorted by popularity score
  const trending = [...pool]
    .sort((a, b) => Number(b.popularity || 0) - Number(a.popularity || 0))
    .slice(0, 18);

  const featuredArtists = await fetchFeaturedArtists();

  const diagnostics: PipelineDiagnostics = {
    rawPoolCount: pool.length,
    validDatesCount,
    classifiedTracksCount: songPool.length,
    classifiedAlbumsCount: albumPool.length,
    classifiedSoundtracksCount: soundtrackPool.length,
    classifiedIndianCount: indianPool.length,
    finalNotableCount: notableReleases.length,
    finalNewSongsCount: newSongs.length,
    finalNewAlbumsCount: newAlbums.length,
    finalNewSoundtracksCount: newSoundtracks.length,
    finalIndianReleasesCount: indianReleases.length,
    spotifyFetchedCount: spotifyCount,
    itunesFetchedCount: itunesCount,
    igdbFetchedCount: igdbCount,
  };

  console.log('=== CULTPOP MUSIC INGESTION PIPELINE DIAGNOSTICS ===');
  console.log(`[Raw Ingested Pool]: ${pool.length} items (Spotify: ${spotifyCount}, iTunes: ${itunesCount}, IGDB: ${igdbCount})`);
  console.log(`[Valid Dates Parsed]: ${validDatesCount}`);
  console.log(`[Classified]: Songs=${songPool.length}, Albums=${albumPool.length}, Soundtracks=${soundtrackPool.length}, Indian=${indianPool.length}`);
  console.log(`[Final Multi-Tier]: Notable=${notableReleases.length}, Songs=${newSongs.length}, Albums=${newAlbums.length}, Soundtracks=${newSoundtracks.length}, Indian=${indianReleases.length}`);
  console.log('====================================================');

  cachePayload = {
    notableReleases,
    newSongs,
    newAlbums,
    newSoundtracks,
    indianReleases,
    trending,
    featuredArtists,
    diagnostics,
    cachedAt: new Date().toISOString(),
  };
  cacheExpiry = nowTime + CACHE_TTL_MS;

  return cachePayload;
}
