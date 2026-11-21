import { z } from 'zod';
import { fetchWithRetry } from '../apiClient';
import { NormalizedMediaItem } from '../types/mediaSchema';
import { upsertNormalizedMedia, getNormalizedMedia } from '../db';

// ─── Rate-limited Queue for IGDB (Max 4 requests per second) ──────────────────
class RateLimiter {
  private queue: Array<() => void> = [];
  private lastCallTime = 0;
  private minIntervalMs: number;

  constructor(maxRequestsPerSecond: number = 4) {
    this.minIntervalMs = Math.ceil(1000 / maxRequestsPerSecond) + 20; // 270ms interval
  }

  async acquire(): Promise<void> {
    return new Promise((resolve) => {
      this.queue.push(resolve);
      this.processQueue();
    });
  }

  private processQueue() {
    if (this.queue.length === 0) return;

    const now = Date.now();
    const timeSinceLast = now - this.lastCallTime;
    const waitTime = Math.max(0, this.minIntervalMs - timeSinceLast);

    setTimeout(() => {
      this.lastCallTime = Date.now();
      const next = this.queue.shift();
      if (next) next();
      if (this.queue.length > 0) {
        this.processQueue();
      }
    }, waitTime);
  }
}

const igdbLimiter = new RateLimiter(4);

// ─── Twitch Token Cache ───────────────────────────────────────────────────────
let cachedTwitchToken: { token: string; expiresAt: number } | null = null;

async function getTwitchToken(): Promise<string> {
  const clientId = process.env.TWITCH_CLIENT_ID;
  const clientSecret = process.env.TWITCH_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    throw new Error('Twitch credentials (TWITCH_CLIENT_ID / TWITCH_CLIENT_SECRET) missing');
  }

  if (cachedTwitchToken && Date.now() < cachedTwitchToken.expiresAt) {
    return cachedTwitchToken.token;
  }

  const tokenUrl = `https://id.twitch.tv/oauth2/token?client_id=${clientId}&client_secret=${clientSecret}&grant_type=client_credentials`;
  const tokenData = await fetchWithRetry<{ access_token: string; expires_in: number }>(
    tokenUrl,
    {
      method: 'POST',
      timeoutMs: 6000,
      source: 'twitch-oauth',
    },
    z.object({
      access_token: z.string(),
      expires_in: z.number(),
    })
  );

  cachedTwitchToken = {
    token: tokenData.access_token,
    expiresAt: Date.now() + (tokenData.expires_in - 300) * 1000,
  };

  return cachedTwitchToken.token;
}

// ─── IGDB Zod Schemas ────────────────────────────────────────────────────────
const IGDBGameResponseSchema = z.array(
  z.object({
    id: z.number(),
    name: z.string(),
    summary: z.string().optional(),
    first_release_date: z.number().optional(),
    rating: z.number().optional(),
    total_rating: z.number().optional(),
    total_rating_count: z.number().optional(),
    cover: z
      .object({
        image_id: z.string(),
      })
      .optional(),
    involved_companies: z
      .array(
        z.object({
          company: z.object({
            name: z.string(),
          }),
          developer: z.boolean().optional(),
          publisher: z.boolean().optional(),
        })
      )
      .optional(),
    genres: z.array(z.object({ name: z.string() })).optional(),
    platforms: z.array(z.object({ name: z.string() })).optional(),
  })
);

export async function fetchFromIGDB(endpoint: string, query: string): Promise<any> {
  await igdbLimiter.acquire();
  const token = await getTwitchToken();
  const clientId = process.env.TWITCH_CLIENT_ID!;

  const res = await fetch(`https://api.igdb.com/v4/${endpoint}`, {
    method: 'POST',
    headers: {
      'Client-ID': clientId,
      Authorization: `Bearer ${token}`,
      'Content-Type': 'text/plain',
    },
    body: query,
  });

  if (!res.ok) {
    throw new Error(`IGDB error ${res.status}: ${await res.text()}`);
  }

  return await res.json();
}

/**
 * Fetch and normalize trending and top rated games from IGDB
 */
export async function syncIGDBGames(): Promise<NormalizedMediaItem[]> {
  const items: NormalizedMediaItem[] = [];

  try {
    const oneYearAgo = Math.floor(Date.now() / 1000) - 365 * 24 * 60 * 60;
    const trendingQuery = `
      fields name, summary, cover.image_id, first_release_date, total_rating, total_rating_count,
             involved_companies.company.name, involved_companies.developer, involved_companies.publisher,
             genres.name, platforms.name;
      where category = 0 & total_rating_count > 15 & first_release_date > ${oneYearAgo};
      sort total_rating_count desc;
      limit 40;
    `;

    const rawTrending = await fetchFromIGDB('games', trendingQuery);
    const parsedTrending = IGDBGameResponseSchema.parse(rawTrending);

    parsedTrending.forEach((g, idx) => {
      const coverUrl = g.cover?.image_id
        ? `https://images.igdb.com/igdb/image/upload/t_1080p/${g.cover.image_id}.jpg`
        : '';
      const releaseDate = g.first_release_date
        ? new Date(g.first_release_date * 1000).toISOString().split('T')[0]
        : '';
      const creators = (g.involved_companies || [])
        .filter((c) => c.developer || c.publisher)
        .map((c) => c.company.name);

      items.push({
        id: `igdb-${g.id}`,
        source: 'igdb',
        title: g.name,
        creators: creators.length > 0 ? creators : ['Unknown Developer'],
        cover: coverUrl,
        releaseDate,
        rank: idx + 1,
        chart: 'trending',
        region: 'global',
        fetchedAt: new Date(),
        extra: {
          igdbId: g.id,
          rating: g.total_rating || g.rating,
          ratingCount: g.total_rating_count,
          summary: g.summary,
          genres: (g.genres || []).map((gen) => gen.name),
          platforms: (g.platforms || []).map((p) => p.name),
        },
      });
    });
  } catch (err) {
    console.warn('IGDB sync warning:', err);
  }

  return items;
}

// ─── Steam Trending (Unofficial Source) ───────────────────────────────────────
const SteamFeaturedCategoriesSchema = z.object({
  top_sellers: z.object({
    items: z.array(
      z.object({
        id: z.number(),
        name: z.string(),
        header_image: z.string().optional(),
        large_capsule_image: z.string().optional(),
        original_price: z.number().optional(),
        final_price: z.number().optional(),
        discount_percent: z.number().optional(),
      })
    ),
  }),
});

export async function syncSteamTrending(): Promise<NormalizedMediaItem[]> {
  const items: NormalizedMediaItem[] = [];

  try {
    const url = 'https://store.steampowered.com/api/featuredcategories/?l=english';
    const data = await fetchWithRetry(
      url,
      { timeoutMs: 6000, source: 'steam-store-top-sellers' },
      SteamFeaturedCategoriesSchema
    );

    data.top_sellers.items.forEach((g, idx) => {
      items.push({
        id: `steam-${g.id}`,
        source: 'steam',
        title: g.name,
        creators: ['Valve / Steam Store'],
        cover: g.large_capsule_image || g.header_image || '',
        releaseDate: '',
        rank: idx + 1,
        chart: 'steam-top-sellers',
        region: 'global',
        fetchedAt: new Date(),
        extra: {
          steamAppId: g.id,
          storeUrl: `https://store.steampowered.com/app/${g.id}`,
          originalPrice: g.original_price ? g.original_price / 100 : 0,
          finalPrice: g.final_price ? g.final_price / 100 : 0,
          discountPercent: g.discount_percent,
        },
      });
    });
  } catch (err) {
    console.warn('Steam trending sync warning (falling back to cached data):', err);
    // Graceful fallback: return existing cached Steam items from DB
    const cached = await getNormalizedMedia('games', { chart: 'steam-top-sellers', limit: 30 });
    return cached;
  }

  return items;
}

// ─── Epic Games Free Games (Unofficial Source) ────────────────────────────────
const EpicFreeGamesSchema = z.object({
  data: z.object({
    Catalog: z.object({
      searchStore: z.object({
        elements: z.array(
          z.object({
            id: z.string(),
            title: z.string(),
            description: z.string().optional(),
            keyImages: z.array(
              z.object({
                type: z.string(),
                url: z.string(),
              })
            ),
            promotions: z
              .object({
                promotionalOffers: z
                  .array(
                    z.object({
                      promotionalOffers: z.array(
                        z.object({
                          startDate: z.string(),
                          endDate: z.string(),
                          discountSetting: z
                            .object({
                              discountPercentage: z.number(),
                            })
                            .optional(),
                        })
                      ),
                    })
                  )
                  .optional(),
              })
              .nullable()
              .optional(),
          })
        ),
      }),
    }),
  }),
});

export async function syncEpicFreeGames(): Promise<NormalizedMediaItem[]> {
  const items: NormalizedMediaItem[] = [];

  try {
    const url =
      'https://store-site-backend-static.ak.epicgames.com/freeGamesPromotions?locale=en-US&country=US&allowCountries=US';
    const data = await fetchWithRetry(
      url,
      { timeoutMs: 6000, source: 'epic-games-promotions' },
      EpicFreeGamesSchema
    );

    const elements = data.data.Catalog.searchStore.elements || [];
    let rank = 1;

    for (const elem of elements) {
      // Find active promotions with 100% discount
      const activeOffers = elem.promotions?.promotionalOffers?.[0]?.promotionalOffers || [];
      const isCurrentlyFree = activeOffers.some(
        (offer) => offer.discountSetting?.discountPercentage === 0
      );

      if (isCurrentlyFree || activeOffers.length > 0) {
        const coverImg =
          elem.keyImages.find(
            (img) => img.type === 'DieselStoreFrontWide' || img.type === 'OfferImageWide'
          )?.url || elem.keyImages[0]?.url || '';

        items.push({
          id: `epic-${elem.id}`,
          source: 'epic',
          title: elem.title,
          creators: ['Epic Games Store'],
          cover: coverImg,
          releaseDate: activeOffers[0]?.startDate ? activeOffers[0].startDate.split('T')[0] : '',
          rank: rank++,
          chart: 'epic-free-games',
          region: 'global',
          fetchedAt: new Date(),
          extra: {
            epicId: elem.id,
            description: elem.description,
            freeUntil: activeOffers[0]?.endDate,
          },
        });
      }
    }
  } catch (err) {
    console.warn('Epic Games free games sync warning (falling back to cached data):', err);
    const cached = await getNormalizedMedia('games', { chart: 'epic-free-games', limit: 20 });
    return cached;
  }

  return items;
}

/**
 * Main Games Sync Entry Point: Orchestrates IGDB, Steam Top Sellers, and Epic Free Games
 * and stores normalized rows into DB.
 */
export async function syncAllGames(): Promise<{
  totalSynced: number;
  igdbCount: number;
  steamCount: number;
  epicCount: number;
}> {
  const [igdbGames, steamGames, epicGames] = await Promise.all([
    syncIGDBGames(),
    syncSteamTrending(),
    syncEpicFreeGames(),
  ]);

  const allItems: NormalizedMediaItem[] = [...igdbGames, ...steamGames, ...epicGames];

  if (allItems.length > 0) {
    await upsertNormalizedMedia('games', allItems);
  }

  return {
    totalSynced: allItems.length,
    igdbCount: igdbGames.length,
    steamCount: steamGames.length,
    epicCount: epicGames.length,
  };
}

