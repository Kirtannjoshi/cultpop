const fs = require('fs');
const path = require('path');
const { MongoClient } = require(path.join(process.cwd(), 'frontend/node_modules/mongodb'));

function loadUri() {
  const envPath = path.join(process.cwd(), 'frontend/.env.local');
  const raw = fs.readFileSync(envPath, 'utf8');
  for (const line of raw.split(/\r?\n/)) {
    const m = line.match(/^MONGODB_URI=(.+)$/);
    if (m) return m[1].trim().replace(/^["']|["']$/g, '');
  }
  throw new Error('MONGODB_URI not found');
}

const DESIRED_INDEXES = [
  { col: 'media_cache', key: { canonicalKey: 1 }, options: { unique: true, name: 'canonicalKey_1' } },
  { col: 'media_cache', key: { expiresAt: 1 }, options: { expireAfterSeconds: 0, name: 'expiresAt_ttl' } },
  { col: 'blocks', key: { blockerId: 1, blockedId: 1 }, options: { unique: true, name: 'blocker_blocked_unique' } },
  { col: 'blocks', key: { blockedId: 1 }, options: { name: 'blockedId_1' } },
  { col: 'notifications', key: { recipientId: 1, createdAt: -1 }, options: { name: 'recipient_createdAt' } },
  { col: 'notifications', key: { userId: 1, createdAt: -1 }, options: { name: 'userId_createdAt' } },
  { col: 'friend_requests', key: { toUserId: 1, status: 1 }, options: { name: 'toUser_status' } },
  { col: 'friend_requests', key: { fromUserId: 1, toUserId: 1 }, options: { name: 'fromUser_toUser' } },
  { col: 'messages', key: { senderId: 1, recipientId: 1, createdAt: -1 }, options: { name: 'sender_recipient_createdAt' } },
  { col: 'messages', key: { recipientId: 1, readAt: 1 }, options: { name: 'recipient_readAt' } },
  { col: 'social_reactions', key: { targetType: 1, targetId: 1, userId: 1, reaction: 1 }, options: { unique: true, name: 'reaction_unique' } },
  { col: 'social_comments', key: { targetId: 1, createdAt: 1 }, options: { name: 'target_createdAt' } },
  { col: 'social_posts', key: { createdAt: -1 }, options: { name: 'createdAt_desc' } },
  { col: 'social_posts', key: { communityId: 1, createdAt: -1 }, options: { name: 'community_createdAt' } },
];

(async () => {
  const execute = process.argv.includes('--execute');
  const backupArg = process.argv.find((a) => a.startsWith('--backup-dir='));
  const backupDir = backupArg ? backupArg.split('=')[1] : null;

  const client = new MongoClient(loadUri());
  await client.connect();
  const db = client.db('cultpop');

  const missingReactionsTargetType = await db.collection('social_reactions').countDocuments({ targetType: { $exists: false } });
  const watchlistIndexes = await db.collection('watchlists').indexes().catch(() => []);
  const hasRedundantWatchlistIdx = watchlistIndexes.some((i) => i.name === 'userId_1_movieId_1');

  const toCreate = [];
  for (const spec of DESIRED_INDEXES) {
    const existing = await db.collection(spec.col).indexes().catch(() => []);
    const found = existing.some((i) => i.name === spec.options.name);
    if (!found) toCreate.push(spec);
  }

  if (execute) {
    if (!backupDir) throw new Error('--backup-dir=... is required for --execute');
    fs.mkdirSync(backupDir, { recursive: true });
    const reactionsBackup = await db.collection('social_reactions').find({}).toArray();
    fs.writeFileSync(path.join(backupDir, 'social_reactions.backup.json'), JSON.stringify(reactionsBackup, null, 2));

    if (missingReactionsTargetType > 0) {
      await db.collection('social_reactions').updateMany(
        { targetType: { $exists: false } },
        { $set: { targetType: 'post' } }
      );
    }

    if (hasRedundantWatchlistIdx) {
      await db.collection('watchlists').dropIndex('userId_1_movieId_1').catch(() => {});
    }

    for (const spec of toCreate) {
      await db.collection(spec.col).createIndex(spec.key, { ...spec.options, background: true });
    }
  }

  const exMsg = await db.collection('messages').find({ recipientId: 'sample', readAt: null }).explain('executionStats');
  const exReact = await db.collection('social_reactions').find({ targetType: 'post', targetId: 'sample' }).explain('executionStats');

  console.log(
    JSON.stringify(
      {
        mode: execute ? 'EXECUTE' : 'DRY_RUN',
        missingReactionsTargetType,
        hasRedundantWatchlistIdx,
        indexesToCreate: toCreate.map((s) => `${s.col}.${s.options.name}`),
        explains: {
          messages_unread: {
            stage: exMsg.executionStats?.executionStages?.stage,
            totalDocsExamined: exMsg.executionStats?.totalDocsExamined,
          },
          social_reactions_by_target: {
            stage: exReact.executionStats?.executionStages?.stage,
            totalDocsExamined: exReact.executionStats?.totalDocsExamined,
          },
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
