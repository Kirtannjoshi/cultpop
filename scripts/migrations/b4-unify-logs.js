const fs = require('fs');
const path = require('path');
const { MongoClient, ObjectId } = require(path.join(process.cwd(), 'frontend/node_modules/mongodb'));

function loadUri() {
  const envPath = path.join(process.cwd(), 'frontend/.env.local');
  const raw = fs.readFileSync(envPath, 'utf8');
  for (const line of raw.split(/\r?\n/)) {
    const m = line.match(/^MONGODB_URI=(.+)$/);
    if (m) return m[1].trim().replace(/^["']|["']$/g, '');
  }
  throw new Error('MONGODB_URI not found');
}

function classifyDiaryMediaType(d) {
  if (d.mediaType === 'music') return 'music';
  if (String(d.poster_path || '').includes('mzstatic.com')) return 'music';
  if (Array.isArray(d.genres) && d.genres.some((g) => Number(g?.id) === 9999)) return 'music';
  return d.isTv ? 'tv' : 'movie';
}

(async () => {
  const execute = process.argv.includes('--execute');
  const backupArg = process.argv.find((a) => a.startsWith('--backup-dir='));
  const backupDir = backupArg ? backupArg.split('=')[1] : null;

  const client = new MongoClient(loadUri());
  await client.connect();
  const db = client.db('cultpop');

  const [diaries, watchlists, existingLogs] = await Promise.all([
    db.collection('diaries').find({}).toArray(),
    db.collection('watchlists').find({}).toArray(),
    db.collection('entertainmentlogs').find({}).toArray(),
  ]);

  const byKey = new Map();
  for (const l of existingLogs) {
    const key = `${String(l.userId)}:${l.mediaType}:${String(l.mediaId)}`;
    byKey.set(key, { doc: l, origin: 'existing' });
  }

  let migrated = 0;
  let merged = 0;
  let conflicts = 0;
  let skipped = 0;
  const ops = [];

  for (const d of diaries) {
    if (!d.userId || d.movieId === undefined || d.movieId === null) {
      skipped++;
      continue;
    }
    const uid = ObjectId.isValid(String(d.userId)) ? new ObjectId(String(d.userId)) : d.userId;
    const mediaType = classifyDiaryMediaType(d);
    const mediaId = String(d.movieId);
    const source = mediaType === 'music' ? 'itunes' : 'tmdb';
    const key = `${String(uid)}:${mediaType}:${mediaId}`;

    const dDate = new Date(d.watchedAt || d.createdAt || Date.now());
    const entry = byKey.get(key);
    if (entry) {
      merged++;
      const prevDate = new Date(entry.doc.loggedAt || 0);
      const useDiaryRating =
        typeof d.userRating === 'number' &&
        (entry.doc.rating === undefined || dDate >= prevDate);
      if (
        typeof d.userRating === 'number' &&
        typeof entry.doc.rating === 'number' &&
        d.userRating !== entry.doc.rating
      ) {
        conflicts++;
      }
      const nextDoc = {
        ...entry.doc,
        source: entry.doc.source || source,
        mediaKey: entry.doc.mediaKey || `${source}:${mediaId}`,
        rating: useDiaryRating ? d.userRating : entry.doc.rating,
        review: d.reviewContent && dDate >= prevDate ? d.reviewContent : entry.doc.review || d.reviewContent || '',
        loggedAt: dDate > prevDate ? dDate : prevDate,
        updatedAt: new Date(),
      };
      byKey.set(key, { doc: nextDoc, origin: 'merged' });
      ops.push({ key, doc: nextDoc });
    } else {
      migrated++;
      const nextDoc = {
        userId: uid,
        source,
        mediaId,
        mediaType,
        mediaKey: `${source}:${mediaId}`,
        title: d.title || 'Untitled',
        subtitle: '',
        posterUrl: d.poster_path
          ? String(d.poster_path).startsWith('http')
            ? d.poster_path
            : `https://image.tmdb.org/t/p/w500${d.poster_path}`
          : '',
        releaseYear: d.release_date ? String(d.release_date).slice(0, 4) : '',
        status: 'completed',
        ...(typeof d.userRating === 'number' ? { rating: d.userRating } : {}),
        review: d.reviewContent || '',
        isLiked: false,
        isRevisit: false,
        genres: Array.isArray(d.genres) ? d.genres.map((g) => (typeof g === 'string' ? g : g?.name)).filter(Boolean) : [],
        loggedAt: dDate,
        createdAt: dDate,
        updatedAt: new Date(),
      };
      byKey.set(key, { doc: nextDoc, origin: 'diary' });
      ops.push({ key, doc: nextDoc });
    }
  }

  for (const w of watchlists) {
    if (!w.userId || w.movieId === undefined || w.movieId === null) {
      skipped++;
      continue;
    }
    const uid = ObjectId.isValid(String(w.userId)) ? new ObjectId(String(w.userId)) : w.userId;
    const mediaType = 'movie';
    const mediaId = String(w.movieId);
    const key = `${String(uid)}:${mediaType}:${mediaId}`;
    const isLike = w.listType === 'likes';
    const wDate = new Date(w.addedAt || Date.now());

    const entry = byKey.get(key);
    if (entry) {
      merged++;
      const nextDoc = {
        ...entry.doc,
        isLiked: Boolean(entry.doc.isLiked || isLike),
        updatedAt: new Date(),
      };
      byKey.set(key, { doc: nextDoc, origin: 'merged' });
      ops.push({ key, doc: nextDoc });
    } else {
      migrated++;
      const nextDoc = {
        userId: uid,
        source: 'tmdb',
        mediaId,
        mediaType,
        mediaKey: `tmdb:${mediaId}`,
        title: w.title || 'Untitled',
        subtitle: '',
        posterUrl: w.poster_path
          ? String(w.poster_path).startsWith('http')
            ? w.poster_path
            : `https://image.tmdb.org/t/p/w500${w.poster_path}`
          : '',
        releaseYear: w.release_date ? String(w.release_date).slice(0, 4) : '',
        status: isLike ? 'liked' : 'planned',
        isLiked: isLike,
        isRevisit: false,
        genres: [],
        loggedAt: wDate,
        createdAt: wDate,
        updatedAt: new Date(),
      };
      byKey.set(key, { doc: nextDoc, origin: 'watchlist' });
      ops.push({ key, doc: nextDoc });
    }
  }

  if (execute) {
    if (!backupDir) throw new Error('--backup-dir=... is required for --execute');
    fs.mkdirSync(backupDir, { recursive: true });
    fs.writeFileSync(path.join(backupDir, 'diaries.backup.json'), JSON.stringify(diaries, null, 2));
    fs.writeFileSync(path.join(backupDir, 'watchlists.backup.json'), JSON.stringify(watchlists, null, 2));
    fs.writeFileSync(path.join(backupDir, 'entertainmentlogs.backup.json'), JSON.stringify(existingLogs, null, 2));

    for (const { doc } of ops) {
      const { _id, ...rest } = doc;
      await db.collection('entertainmentlogs').updateOne(
        { userId: doc.userId, mediaType: doc.mediaType, mediaId: doc.mediaId },
        { $set: rest },
        { upsert: true }
      );
    }
  }

  const afterCount = execute ? await db.collection('entertainmentlogs').countDocuments() : byKey.size;

  console.log(
    JSON.stringify(
      {
        mode: execute ? 'EXECUTE' : 'DRY_RUN',
        before: {
          diaries: diaries.length,
          watchlists: watchlists.length,
          entertainmentlogs: existingLogs.length,
        },
        counts: {
          migrated,
          merged,
          conflicts,
          skipped,
          projectedTotalEntertainmentLogs: afterCount,
        },
      },
      null,
      2
    )
  );
  await client.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
