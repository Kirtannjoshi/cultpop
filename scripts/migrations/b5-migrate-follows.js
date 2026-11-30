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

function inferPersonCanonicalId(fa) {
  const rawId = String(fa?.id || '').trim();
  if (!rawId) return null;
  if (rawId.includes(':')) return rawId;
  const role = String(fa?.role || '').toLowerCase();
  const img = String(fa?.profile_path || '');
  if (img.includes('mzstatic.com') || role.includes('music') || role.includes('pop') || role.includes('singer') || role.includes('musician')) {
    return `itunes:${rawId}`;
  }
  if (/^\d+$/.test(rawId)) {
    return `tmdb:${rawId}`;
  }
  return null;
}

(async () => {
  const execute = process.argv.includes('--execute');
  const backupArg = process.argv.find((a) => a.startsWith('--backup-dir='));
  const backupDir = backupArg ? backupArg.split('=')[1] : null;

  const client = new MongoClient(loadUri());
  await client.connect();
  const db = client.db('cultpop');

  const users = await db
    .collection('users')
    .find({}, { projection: { _id: 1, followedArtists: 1, following: 1 } })
    .toArray();

  const personFollows = [];
  const userFollows = [];
  const unresolved = [];

  for (const u of users) {
    const followerId = u._id instanceof ObjectId ? u._id : new ObjectId(String(u._id));

    for (const fa of u.followedArtists || []) {
      const canonicalId = inferPersonCanonicalId(fa);
      if (!canonicalId) {
        unresolved.push({ userId: String(followerId), artist: fa });
        continue;
      }
      personFollows.push({
        followerId,
        targetType: 'person',
        targetId: canonicalId,
        name: fa.name || '',
        role: fa.role || 'Creator',
        createdAt: fa.followedAt ? new Date(fa.followedAt) : new Date(),
      });
    }

    for (const target of u.following || []) {
      const targetStr = String(target);
      if (!ObjectId.isValid(targetStr)) continue;
      userFollows.push({
        followerId,
        targetType: 'user',
        targetId: targetStr,
        createdAt: new Date(),
      });
    }
  }

  if (execute) {
    if (!backupDir) throw new Error('--backup-dir=... is required for --execute');
    fs.mkdirSync(backupDir, { recursive: true });
    fs.writeFileSync(path.join(backupDir, 'users.follows.backup.json'), JSON.stringify(users, null, 2));

    const followsCol = db.collection('follows');
    await followsCol.createIndex({ followerId: 1, targetType: 1, targetId: 1 }, { unique: true, background: true });
    await followsCol.createIndex({ targetType: 1, targetId: 1 }, { background: true });

    for (const doc of [...personFollows, ...userFollows]) {
      await followsCol.updateOne(
        { followerId: doc.followerId, targetType: doc.targetType, targetId: doc.targetId },
        { $setOnInsert: doc },
        { upsert: true }
      );
    }
  }

  const existingFollows = await db.collection('follows').countDocuments().catch(() => 0);
  console.log(
    JSON.stringify(
      {
        mode: execute ? 'EXECUTE' : 'DRY_RUN',
        beforeFollowsCount: existingFollows,
        personFollowsToMigrate: personFollows.length,
        userFollowsToMigrate: userFollows.length,
        unresolvedCount: unresolved.length,
        unresolved,
        sampleResolvedPersons: personFollows.slice(0, 5).map((p) => ({
          targetId: p.targetId,
          name: p.name,
          role: p.role,
        })),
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
