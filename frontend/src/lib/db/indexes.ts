import type { Db } from 'mongodb';

let indexesEnsured = false;

/**
 * Ensures critical indexes exist once per warm server instance so profile,
 * messaging, Lines, notifications, and recommendation queries stay fast.
 */
export async function ensureCoreIndexes(db: Db): Promise<void> {
  if (indexesEnsured) return;
  indexesEnsured = true;
  try {
    await Promise.all([
      db.collection('entertainmentlogs').createIndex({ userId: 1, loggedAt: -1 }),
      db.collection('diaries').createIndex({ userId: 1, watchedAt: -1 }),
      db.collection('social_posts').createIndex({ authorId: 1, timestamp: -1 }),
      db.collection('collections').createIndex({ userId: 1, createdAt: -1 }),
      db.collection('messages').createIndex({ recipientId: 1, senderId: 1, createdAt: -1 }),
      db.collection('notifications').createIndex({ recipientId: 1, readAt: 1, createdAt: -1 }),
      db.collection('communities').createIndex({ slug: 1 }, { unique: true, sparse: true }),
      db.collection('recommendation_events').createIndex({ variant: 1, event: 1, createdAt: -1 }),
    ]);
  } catch (err) {
    indexesEnsured = false;
    console.warn('[ensureCoreIndexes] skipped:', (err as Error)?.message);
  }
}

