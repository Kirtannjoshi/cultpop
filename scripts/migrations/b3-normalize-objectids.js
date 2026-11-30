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

const TARGET_FIELDS = [
  { col: 'diaries', field: 'userId' },
  { col: 'watchlists', field: 'userId' },
  { col: 'collections', field: 'userId' },
  { col: 'entertainmentlogs', field: 'userId' },
  { col: 'notifications', field: 'recipientId' },
  { col: 'notifications', field: 'actorId' },
  { col: 'friend_requests', field: 'fromUserId' },
  { col: 'friend_requests', field: 'toUserId' },
  { col: 'messages', field: 'senderId' },
  { col: 'messages', field: 'recipientId' },
  { col: 'social_reactions', field: 'userId' },
  { col: 'social_comments', field: 'authorId' },
  { col: 'social_posts', field: 'authorId' },
];

(async () => {
  const execute = process.argv.includes('--execute');
  const backupArg = process.argv.find((a) => a.startsWith('--backup-dir='));
  const backupDir = backupArg ? backupArg.split('=')[1] : null;

  const client = new MongoClient(loadUri());
  await client.connect();
  const db = client.db('cultpop');

  const report = [];
  for (const { col, field } of TARGET_FIELDS) {
    const docs = await db.collection(col).find({}, { projection: { _id: 1, [field]: 1 } }).toArray();
    let alreadyObjectId = 0;
    let stringConvertible = 0;
    let invalidOrNonOid = 0;
    const toConvert = [];

    for (const d of docs) {
      const val = d[field];
      if (val instanceof ObjectId) {
        alreadyObjectId++;
      } else if (typeof val === 'string' && ObjectId.isValid(val) && String(new ObjectId(val)) === val) {
        stringConvertible++;
        toConvert.push({ _id: d._id, nextVal: new ObjectId(val) });
      } else {
        invalidOrNonOid++;
      }
    }

    if (execute && toConvert.length > 0) {
      if (!backupDir) throw new Error('--backup-dir=... is required for --execute');
      fs.mkdirSync(backupDir, { recursive: true });
      const fullDocs = await db
        .collection(col)
        .find({ _id: { $in: toConvert.map((x) => x._id) } })
        .toArray();
      fs.writeFileSync(path.join(backupDir, `${col}.${field}.backup.json`), JSON.stringify(fullDocs, null, 2));

      for (const item of toConvert) {
        await db.collection(col).updateOne({ _id: item._id }, { $set: { [field]: item.nextVal } });
      }
    }

    report.push({
      collection: col,
      field,
      total: docs.length,
      alreadyObjectId,
      stringConvertible,
      invalidOrNonOid,
      updated: execute ? toConvert.length : 0,
    });
  }

  // Also check users.following & users.followers array elements
  const users = await db.collection('users').find({}, { projection: { _id: 1, following: 1, followers: 1 } }).toArray();
  let arrayStringRefs = 0;
  for (const u of users) {
    for (const arrField of ['following', 'followers']) {
      const arr = Array.isArray(u[arrField]) ? u[arrField] : [];
      for (const el of arr) {
        if (typeof el === 'string' && ObjectId.isValid(el)) arrayStringRefs++;
      }
    }
  }

  console.log(JSON.stringify({ mode: execute ? 'EXECUTE' : 'DRY_RUN', report, arrayStringRefs }, null, 2));
  await client.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
