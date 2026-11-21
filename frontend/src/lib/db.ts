import { MongoClient, Db, Collection, IndexDescription } from 'mongodb';
import { NormalizedMediaItem, MediaType } from './types/mediaSchema';

const uri = process.env.MONGODB_URI || process.env.MONGO_URI || '';
const DB_NAME = 'cultpop';

let client: MongoClient | null = null;
let clientPromise: Promise<MongoClient> | null = null;

declare global {
  // eslint-disable-next-line no-var
  var _mongoClientPromise: Promise<MongoClient> | undefined;
}

export async function getMongoClient(): Promise<MongoClient> {
  if (!uri) {
    throw new Error('MONGODB_URI is not set in environment variables');
  }

  if (process.env.NODE_ENV === 'development') {
    if (!global._mongoClientPromise) {
      client = new MongoClient(uri, {
        maxPoolSize: 10,
        serverSelectionTimeoutMS: 5000,
        connectTimeoutMS: 10000,
      });
      global._mongoClientPromise = client.connect();
    }
    return global._mongoClientPromise;
  } else {
    if (!clientPromise) {
      client = new MongoClient(uri, {
        maxPoolSize: 10,
        serverSelectionTimeoutMS: 5000,
        connectTimeoutMS: 10000,
      });
      clientPromise = client.connect();
    }
    return clientPromise;
  }
}

export async function getDb(): Promise<Db> {
  const client = await getMongoClient();
  return client.db(DB_NAME);
}

export function getCollectionName(mediaType: MediaType): string {
  switch (mediaType) {
    case 'music':
      return 'media_music';
    case 'games':
      return 'media_games';
    case 'books':
      return 'media_books';
  }
}

let indexesEnsured: Record<string, boolean> = {};

export async function getMediaCollection(mediaType: MediaType): Promise<Collection<NormalizedMediaItem>> {
  const db = await getDb();
  const collName = getCollectionName(mediaType);
  const collection = db.collection<NormalizedMediaItem>(collName);

  if (!indexesEnsured[collName]) {
    try {
      await collection.createIndex(
        { id: 1, chart: 1, region: 1 },
        { unique: true, background: true }
      );
      await collection.createIndex(
        { chart: 1, region: 1, rank: 1 },
        { background: true }
      );
      await collection.createIndex(
        { fetchedAt: -1 },
        { background: true }
      );
      indexesEnsured[collName] = true;
    } catch (e) {
      console.warn(`Failed to create index for ${collName}:`, e);
    }
  }

  return collection;
}

export async function upsertNormalizedMedia(
  mediaType: MediaType,
  items: NormalizedMediaItem[]
): Promise<{ upsertedCount: number; modifiedCount: number }> {
  if (!items || items.length === 0) return { upsertedCount: 0, modifiedCount: 0 };

  const collection = await getMediaCollection(mediaType);
  const now = new Date();

  // Dedupe incoming items by unique compound key (id + chart + region) before bulkWrite
  const dedupedOpsMap = new Map<string, NormalizedMediaItem>();
  for (const item of items) {
    const key = `${item.id}:${item.chart || ''}:${item.region || ''}`;
    dedupedOpsMap.set(key, item);
  }
  const uniqueItems = Array.from(dedupedOpsMap.values());

  const operations = uniqueItems.map((item) => ({
    updateOne: {
      filter: {
        id: item.id,
        chart: item.chart,
        region: item.region,
      },
      update: {
        $set: {
          ...item,
          fetchedAt: now,
        },
      },
      upsert: true,
    },
  }));

  const res = await collection.bulkWrite(operations, { ordered: false });
  return {
    upsertedCount: res.upsertedCount,
    modifiedCount: res.modifiedCount,
  };
}

export async function getNormalizedMedia(
  mediaType: MediaType,
  filter?: {
    chart?: string;
    region?: string;
    limit?: number;
    source?: string;
  }
): Promise<NormalizedMediaItem[]> {
  const collection = await getMediaCollection(mediaType);
  const query: any = {};

  if (filter?.chart) query.chart = filter.chart;
  if (filter?.region) query.region = filter.region;
  if (filter?.source) query.source = filter.source;

  const limit = filter?.limit || 50;
  // Overfetch slightly to ensure we return `limit` items after deduping by id
  const rawItems = await collection
    .find(query)
    .sort({ rank: 1, fetchedAt: -1 })
    .limit(limit * 2)
    .toArray();

  const seenIds = new Set<string>();
  const deduped: NormalizedMediaItem[] = [];
  for (const item of rawItems) {
    if (!seenIds.has(item.id)) {
      seenIds.add(item.id);
      deduped.push(item);
      if (deduped.length >= limit) break;
    }
  }

  return deduped;
}

