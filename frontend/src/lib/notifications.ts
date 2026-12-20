import { ObjectId, type Db } from 'mongodb';
import { normalizeNotifications, type NotificationSettings } from '@/lib/privacy';

export type NotificationType =
  | 'friend_request'
  | 'friend_accepted'
  | 'group_invite'
  | 'line_join_request'
  | 'line_join_approved'
  | 'like'
  | 'follow'
  | 'message'
  | 'announcement';

const TYPE_TO_SETTING: Record<NotificationType, keyof NotificationSettings> = {
  friend_request: 'friendRequests',
  friend_accepted: 'friendRequests',
  group_invite: 'groupInvites',
  line_join_request: 'lineJoinRequests',
  line_join_approved: 'lineJoinRequests',
  like: 'likes',
  follow: 'followers',
  message: 'messages',
  announcement: 'announcements',
};

export interface CreateNotificationInput {
  recipientId: string;
  type: NotificationType;
  actorId: string;
  actorUsername: string;
  message: string;
  targetType?: 'user' | 'line' | 'group' | 'post' | 'media';
  targetId?: string;
  targetUrl?: string;
}

/**
 * Inserts a notification document only if the recipient has not disabled
 * that notification category in Settings.
 */
export async function createNotification(db: Db, input: CreateNotificationInput): Promise<boolean> {
  try {
    if (!input.recipientId || input.recipientId === input.actorId) return false;

    const recipientQuery = ObjectId.isValid(input.recipientId)
      ? { _id: new ObjectId(input.recipientId) }
      : { username: input.recipientId };
    const recipient = await db
      .collection('users')
      .findOne(recipientQuery, { projection: { notifications: 1 } });

    if (recipient) {
      const prefs = normalizeNotifications(recipient.notifications);
      const prefKey = TYPE_TO_SETTING[input.type];
      if (prefKey && prefs[prefKey] === false) {
        return false;
      }
    }

    await db.collection('notifications').insertOne({
      recipientId: input.recipientId,
      type: input.type,
      actorId: input.actorId,
      actorUsername: input.actorUsername,
      message: input.message,
      targetType: input.targetType || null,
      targetId: input.targetId || null,
      targetUrl: input.targetUrl || null,
      readAt: null,
      createdAt: new Date(),
    });
    return true;
  } catch {
    return false;
  }
}

