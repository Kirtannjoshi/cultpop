import { Collection, Document } from 'mongodb';
import { getDb } from '@/lib/db';
import type {
  UserDoc,
  EntertainmentLogDoc,
  MediaCacheDoc,
  PersonDoc,
  FollowDoc,
  BlockDoc,
  NotificationDoc,
  ReactionDoc,
  CommentDoc,
  ReportDoc,
} from './types';

async function col<T extends Document>(name: string): Promise<Collection<T>> {
  const db = await getDb();
  return db.collection<T>(name);
}

export const dbCollections = {
  users: () => col<UserDoc>('users'),
  logs: () => col<EntertainmentLogDoc>('entertainmentlogs'),
  mediaCache: () => col<MediaCacheDoc>('media_cache'),
  people: () => col<PersonDoc>('people'),
  follows: () => col<FollowDoc>('follows'),
  blocks: () => col<BlockDoc>('blocks'),
  notifications: () => col<NotificationDoc>('notifications'),
  reactions: () => col<ReactionDoc>('social_reactions'),
  comments: () => col<CommentDoc>('social_comments'),
  reports: () => col<ReportDoc>('reports'),
  messages: () => col<Document>('messages'),
  communities: () => col<Document>('communities'),
  socialPosts: () => col<Document>('social_posts'),
  friendRequests: () => col<Document>('friend_requests'),
};
