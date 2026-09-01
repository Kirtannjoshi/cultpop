/**
 * CultPop IGDB Video Games Engine
 * Manages Twitch OAuth Token caching and fetches live video game metadata from IGDB API v4.
 */

let cachedToken: { token: string; expiresAt: number } | null = null;

export async function getIGDBToken(): Promise<string> {
  const clientId = process.env.TWITCH_CLIENT_ID || 'd6cmcjsnz4f6n7witd2xj6pt7mmq4q';
  const clientSecret = process.env.TWITCH_CLIENT_SECRET || 'oyxnw9qzqf45icidrl6o3cueniqfzo';

  if (!clientId || !clientSecret) {
    throw new Error('Twitch credentials missing in environment variables.');
  }

  if (cachedToken && Date.now() < cachedToken.expiresAt) {
    return cachedToken.token;
  }

  const res = await fetch(
    `https://id.twitch.tv/oauth2/token?client_id=${clientId}&client_secret=${clientSecret}&grant_type=client_credentials`,
    { method: 'POST', cache: 'no-store' }
  );

  if (!res.ok) {
    throw new Error(`Twitch Auth Failed with status ${res.status}`);
  }

  const data = await res.json();
  cachedToken = {
    token: data.access_token,
    expiresAt: Date.now() + (data.expires_in - 300) * 1000,
  };

  return cachedToken.token;
}

export function getIGDBImageUrl(url?: string | null, size: 'cover_big' | '1080p' | 'screenshot_big' = '1080p'): string {
  if (!url) return '';
  const fullUrl = url.startsWith('//') ? `https:${url}` : url;
  return fullUrl.replace(/t_[a-zA-Z0-9_]+/, `t_${size}`);
}

export interface IGDBStorefronts {
  steam?: string;
  epic?: string;
  playstation?: string;
  xbox?: string;
  gog?: string;
  nintendo?: string;
  official?: string;
}

export interface IGDBGameItem {
  id: number;
  name: string;
  summary?: string;
  storyline?: string;
  coverUrl?: string;
  artworkUrl?: string;
  screenshots: string[];
  rating?: number;
  ratingCount?: number;
  aggregatedRating?: number;
  totalRating?: number;
  releaseDate?: string;
  genres: string[];
  platforms: string[];
  developers: string[];
  publishers: string[];
  videos: { videoId: string; name?: string }[];
  trailerVideoId?: string;
  stores: IGDBStorefronts;
  similarGames: { id: number; name: string; coverUrl?: string }[];
}

export function extractStorefronts(websites?: any[], externalGames?: any[]): IGDBStorefronts {
  const stores: IGDBStorefronts = {};

  if (websites && Array.isArray(websites)) {
    for (const w of websites) {
      if (!w.url) continue;
      const url = w.url.trim();
      const cat = w.category;

      if (cat === 1 || url.includes('official') || url.includes('website')) {
        if (!stores.official) stores.official = url;
      } else if (cat === 13 || url.includes('steampowered.com')) {
        if (!stores.steam) stores.steam = url;
      } else if (cat === 16 || url.includes('epicgames.com')) {
        if (!stores.epic) stores.epic = url;
      } else if (cat === 17 || url.includes('gog.com')) {
        if (!stores.gog) stores.gog = url;
      } else if (url.includes('playstation.com')) {
        if (!stores.playstation) stores.playstation = url;
      } else if (url.includes('xbox.com') || url.includes('microsoft.com/p/')) {
        if (!stores.xbox) stores.xbox = url;
      } else if (url.includes('nintendo.com')) {
        if (!stores.nintendo) stores.nintendo = url;
      }
    }
  }

  if (externalGames && Array.isArray(externalGames)) {
    for (const eg of externalGames) {
      if (!eg.url) continue;
      const url = eg.url.trim();
      const cat = eg.category;

      if (cat === 1 || url.includes('steampowered.com')) {
        if (!stores.steam) stores.steam = url;
      } else if (cat === 11 || url.includes('epicgames.com')) {
        if (!stores.epic) stores.epic = url;
      } else if (cat === 36 || url.includes('playstation.com')) {
        if (!stores.playstation) stores.playstation = url;
      } else if (cat === 26 || url.includes('xbox.com')) {
        if (!stores.xbox) stores.xbox = url;
      } else if (cat === 5 || url.includes('gog.com')) {
        if (!stores.gog) stores.gog = url;
      } else if (cat === 28 || url.includes('nintendo.com')) {
        if (!stores.nintendo) stores.nintendo = url;
      }
    }
  }

  return stores;
}

export async function queryIGDB(endpoint: string, queryBody: string): Promise<any[]> {
  try {
    const token = await getIGDBToken();
    const clientId = process.env.TWITCH_CLIENT_ID || 'd6cmcjsnz4f6n7witd2xj6pt7mmq4q';

    const res = await fetch(`https://api.igdb.com/v4/${endpoint}`, {
      method: 'POST',
      headers: {
        'Client-ID': clientId,
        Authorization: `Bearer ${token}`,
        'Content-Type': 'text/plain',
      },
      body: queryBody,
      cache: 'no-store',
    });

    if (res.ok) {
      return await res.json();
    } else {
      console.error(`IGDB API error for /${endpoint}: ${res.status} ${res.statusText}`);
      return [];
    }
  } catch (err) {
    console.error(`IGDB fetch exception for /${endpoint}:`, err);
    return [];
  }
}

function normalizeIGDBGame(game: any): IGDBGameItem {
  const screenshots = (game.screenshots || []).map((s: any) => getIGDBImageUrl(s.url, '1080p')).filter(Boolean);
  const coverUrl = game.cover?.url ? getIGDBImageUrl(game.cover.url, '1080p') : screenshots[0] || '';
  const artworkUrl = game.artworks?.[0]?.url ? getIGDBImageUrl(game.artworks[0].url, '1080p') : screenshots[0] || coverUrl;

  const genres = (game.genres || []).map((g: any) => g.name);
  const platforms = (game.platforms || []).map((p: any) => p.name);

  const developers: string[] = [];
  const publishers: string[] = [];
  if (game.involved_companies) {
    for (const comp of game.involved_companies) {
      if (comp.company?.name) {
        if (comp.developer) developers.push(comp.company.name);
        if (comp.publisher) publishers.push(comp.company.name);
      }
    }
  }

  const videos = (game.videos || [])
    .filter((v: any) => v.video_id)
    .map((v: any) => ({ videoId: v.video_id, name: v.name || 'Gameplay Trailer' }));

  const trailerVideoId = videos[0]?.videoId || undefined;
  const stores = extractStorefronts(game.websites, game.external_games);

  const releaseDate = game.first_release_date
    ? new Date(game.first_release_date * 1000).toISOString().split('T')[0]
    : undefined;

  const similarGames = (game.similar_games || []).map((sg: any) => ({
    id: sg.id,
    name: sg.name,
    coverUrl: sg.cover?.url ? getIGDBImageUrl(sg.cover.url, 'cover_big') : undefined,
  }));

  return {
    id: game.id,
    name: game.name || 'Untitled Game',
    summary: game.summary || game.storyline || '',
    storyline: game.storyline || '',
    coverUrl,
    artworkUrl,
    screenshots,
    rating: game.rating ? Math.round(game.rating) : undefined,
    ratingCount: game.rating_count || 0,
    aggregatedRating: game.aggregated_rating ? Math.round(game.aggregated_rating) : undefined,
    totalRating: game.total_rating ? Math.round(game.total_rating) : undefined,
    releaseDate,
    genres,
    platforms,
    developers,
    publishers,
    videos,
    trailerVideoId,
    stores,
    similarGames,
  };
}

const GAME_FIELDS = `
  fields name, summary, storyline, rating, rating_count, aggregated_rating, total_rating, first_release_date,
  cover.url, artworks.url, screenshots.url, genres.name, platforms.name,
  involved_companies.company.name, involved_companies.developer, involved_companies.publisher,
  videos.video_id, videos.name, websites.url, websites.category, external_games.url, external_games.category,
  similar_games.id, similar_games.name, similar_games.cover.url;
`;

/**
 * Fetch Live Discover Games Overview
 */
export async function fetchDiscoverGames() {
  const [trendingData, newReleasesData, masterpiecesData] = await Promise.all([
    queryIGDB(
      'games',
      `${GAME_FIELDS} where cover != null & rating != null & rating_count > 10; sort rating_count desc; limit 18;`
    ),
    queryIGDB(
      'games',
      `${GAME_FIELDS} where cover != null & first_release_date != null & first_release_date <= ${Math.floor(Date.now() / 1000)}; sort first_release_date desc; limit 18;`
    ),
    queryIGDB(
      'games',
      `${GAME_FIELDS} where cover != null & rating >= 85 & rating_count >= 15; sort rating desc; limit 18;`
    ),
  ]);

  return {
    trending: trendingData.map(normalizeIGDBGame),
    newReleases: newReleasesData.map(normalizeIGDBGame),
    masterpieces: masterpiecesData.map(normalizeIGDBGame),
  };
}

/**
 * Fetch Single Game Details by ID
 */
export async function fetchGameDetails(gameId: string | number): Promise<IGDBGameItem | null> {
  const data = await queryIGDB('games', `${GAME_FIELDS} where id = ${gameId};`);
  if (data && data.length > 0) {
    return normalizeIGDBGame(data[0]);
  }
  return null;
}

/**
 * Search IGDB Games by Query String
 */
export async function searchGames(query: string): Promise<IGDBGameItem[]> {
  const data = await queryIGDB(
    'games',
    `${GAME_FIELDS} search "${query.replace(/"/g, '')}"; limit 18;`
  );
  return data.map(normalizeIGDBGame);
}

