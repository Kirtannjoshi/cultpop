export type Visibility = 'public' | 'friends' | 'private';
export type DmPolicy = 'everyone' | 'friends' | 'nobody';

export interface PrivacySettings {
  profileVisibility: Visibility;
  logsVisibility: Visibility;
  libraryVisibility: Visibility;
  linesVisibility: Visibility;
  whoCanMessage: DmPolicy;
  // Legacy mirrors kept in sync for existing callers
  isPublicProfile: boolean;
  showActivity: boolean;
  showWatchlist: boolean;
  allowMessages: boolean;
}

export interface NotificationSettings {
  likes: boolean;
  followers: boolean;
  messages: boolean;
  friendRequests: boolean;
  groupInvites: boolean;
  lineJoinRequests: boolean;
  announcements: boolean;
}

export const DEFAULT_PRIVACY: PrivacySettings = {
  profileVisibility: 'public',
  logsVisibility: 'public',
  libraryVisibility: 'public',
  linesVisibility: 'public',
  whoCanMessage: 'everyone',
  isPublicProfile: true,
  showActivity: true,
  showWatchlist: true,
  allowMessages: true,
};

export const DEFAULT_NOTIFICATIONS: NotificationSettings = {
  likes: true,
  followers: true,
  messages: true,
  friendRequests: true,
  groupInvites: true,
  lineJoinRequests: true,
  announcements: true,
};

const VALID_VISIBILITY = new Set<Visibility>(['public', 'friends', 'private']);
const VALID_DM_POLICY = new Set<DmPolicy>(['everyone', 'friends', 'nobody']);

export function normalizePrivacy(raw?: Record<string, unknown> | null): PrivacySettings {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_PRIVACY };

  const profileVisibility: Visibility = VALID_VISIBILITY.has(raw.profileVisibility as Visibility)
    ? (raw.profileVisibility as Visibility)
    : raw.isPublicProfile === false
      ? 'private'
      : 'public';

  const logsVisibility: Visibility = VALID_VISIBILITY.has(raw.logsVisibility as Visibility)
    ? (raw.logsVisibility as Visibility)
    : raw.showActivity === false
      ? 'private'
      : 'public';

  const libraryVisibility: Visibility = VALID_VISIBILITY.has(raw.libraryVisibility as Visibility)
    ? (raw.libraryVisibility as Visibility)
    : raw.showWatchlist === false
      ? 'private'
      : 'public';

  const linesVisibility: Visibility = VALID_VISIBILITY.has(raw.linesVisibility as Visibility)
    ? (raw.linesVisibility as Visibility)
    : 'public';

  const whoCanMessage: DmPolicy = VALID_DM_POLICY.has(raw.whoCanMessage as DmPolicy)
    ? (raw.whoCanMessage as DmPolicy)
    : raw.allowMessages === false
      ? 'friends'
      : 'everyone';

  return {
    profileVisibility,
    logsVisibility,
    libraryVisibility,
    linesVisibility,
    whoCanMessage,
    isPublicProfile: profileVisibility !== 'private',
    showActivity: logsVisibility !== 'private',
    showWatchlist: libraryVisibility !== 'private',
    allowMessages: whoCanMessage !== 'nobody',
  };
}

export function normalizeNotifications(raw?: Record<string, unknown> | null): NotificationSettings {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_NOTIFICATIONS };
  return {
    likes: raw.likes !== false,
    followers: raw.followers !== false,
    messages: raw.messages !== false,
    friendRequests: raw.friendRequests !== false,
    groupInvites: raw.groupInvites !== false,
    lineJoinRequests: raw.lineJoinRequests !== false,
    announcements: raw.announcements !== false,
  };
}

export interface ViewerRelation {
  isSelf: boolean;
  isFriend: boolean;
  isBlocked?: boolean;
}

export function canViewResource(visibility: Visibility, relation: ViewerRelation): boolean {
  if (relation.isSelf) return true;
  if (relation.isBlocked) return false;
  if (visibility === 'public') return true;
  if (visibility === 'friends') return relation.isFriend;
  return false;
}

export function canSendMessage(
  dmPolicy: DmPolicy,
  relation: ViewerRelation
): { allowed: boolean; reason?: string } {
  if (relation.isSelf) return { allowed: false, reason: 'You cannot message yourself.' };
  if (relation.isBlocked) return { allowed: false, reason: "This user isn't accepting messages." };
  if (dmPolicy === 'everyone') return { allowed: true };
  if (dmPolicy === 'friends') {
    return relation.isFriend
      ? { allowed: true }
      : { allowed: false, reason: 'This user only accepts messages from connected friends.' };
  }
  return { allowed: false, reason: "This user isn't accepting messages." };
}

export function describeVisibility(v: Visibility): string {
  if (v === 'public') return 'Anyone on CultPop can see this.';
  if (v === 'friends') return 'Only mutual friends/followers can see this.';
  return 'Only you can see this.';
}

export function describeDmPolicy(p: DmPolicy): string {
  if (p === 'everyone') return 'Anyone on CultPop can start a DM with you.';
  if (p === 'friends') return 'Only connected friends can send you DMs.';
  return 'No one can send you new direct messages.';
}

