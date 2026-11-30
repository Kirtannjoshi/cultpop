import { ObjectId } from 'mongodb';

export type MediaSource = 'tmdb' | 'igdb' | 'itunes' | 'google_books' | 'openlibrary' | 'youtube' | 'cultpop';
export type MediaKind = 'movie' | 'tv' | 'music' | 'book' | 'game';
export type LogStatus = 'completed' | 'in_progress' | 'planned' | 'dropped' | 'liked';
export type FollowTargetType = 'user' | 'person';
export type SocialTargetType = 'post' | 'activity' | 'review' | 'comment' | 'media' | 'user';
export type ReactionType = 'like' | 'fire' | 'mindblown' | 'clap';

export interface UserDoc {
  _id: ObjectId;
  username: string;
  email?: string;
  passwordHash?: string;
  password?: string;
  googleId?: string;
  role: 'user' | 'admin';
  isBanned?: boolean;
  displayName?: string;
  bio?: string;
  avatar?: string;
  bannerUrl?: string;
  bannerGradient?: string;
  profileBgPattern?: string;
  profileBgOpacity?: number;
  socialLinks?: {
    instagram?: string;
    twitter?: string;
    letterboxd?: string;
    spotify?: string;
    website?: string;
  };
  privacy?: {
    isPublicProfile?: boolean;
    showActivity?: boolean;
    showWatchlist?: boolean;
    allowMessages?: boolean;
  };
  notifications?: {
    likes?: boolean;
    followers?: boolean;
    messages?: boolean;
    friendRequests?: boolean;
    announcements?: boolean;
  };
  genreAffinities?: Record<string, number>;
  followedArtists?: Array<{
    id: string;
    name: string;
    role?: string;
    profile_path?: string;
    followedAt?: Date;
  }>;
  following?: Array<ObjectId | string>;
  followers?: Array<ObjectId | string>;
  acceptedMessagePeers?: string[];
  createdAt?: Date;
  lastActiveAt?: Date;
}

export interface MediaCacheDoc {
  _id?: ObjectId;
  canonicalKey: string; // `${source}:${externalId}`
  source: MediaSource;
  externalId: string;
  mediaType: MediaKind;
  title: string;
  subtitle?: string;
  posterUrl?: string;
  releaseYear?: string;
  genres?: string[];
  updatedAt: Date;
  expiresAt?: Date;
}

export interface PersonDoc {
  _id?: ObjectId;
  canonicalId: string; // e.g. `tmdb:35029` or `itunes:979458609`
  name: string;
  primaryRole: 'actor' | 'director' | 'musician' | 'author' | 'creator';
  roles: string[];
  biography?: string;
  avatarUrl?: string;
  birthDate?: string;
  placeOfBirth?: string;
  externalIds: Record<string, string>;
  knownFor: Array<{
    mediaId: string;
    mediaType: MediaKind;
    title: string;
    role: string;
    year: string;
    posterUrl: string;
  }>;
  createdAt?: Date;
  updatedAt: Date;
}

export interface EntertainmentLogDoc {
  _id?: ObjectId;
  userId: ObjectId | string;
  source?: MediaSource;
  mediaId: string;
  mediaType: MediaKind;
  mediaKey?: string; // `${source}:${mediaId}`
  title: string;
  subtitle?: string;
  posterUrl?: string;
  releaseYear?: string;
  status: LogStatus;
  rating?: number;
  review?: string;
  isLiked?: boolean;
  isRevisit?: boolean;
  genres?: string[];
  externalIds?: Record<string, unknown>;
  loggedAt: Date;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface FollowDoc {
  _id?: ObjectId;
  followerId: ObjectId;
  targetType: FollowTargetType;
  targetId: string; // ObjectId hex for user, canonicalId for person
  createdAt: Date;
}

export interface BlockDoc {
  _id?: ObjectId;
  blockerId: ObjectId;
  blockedId: ObjectId;
  createdAt: Date;
}

export interface NotificationDoc {
  _id?: ObjectId;
  userId: ObjectId | string; // canonical recipient ObjectId
  recipientId?: string; // legacy alias during transition
  type: string;
  actorId: string;
  actorUsername?: string;
  targetType?: SocialTargetType;
  targetId?: string;
  message: string;
  readAt: Date | null;
  createdAt: Date;
}

export interface ReactionDoc {
  _id?: ObjectId;
  targetType: SocialTargetType;
  targetId: string;
  userId: string;
  username?: string;
  reaction: ReactionType;
  createdAt: Date;
}

export interface CommentDoc {
  _id?: ObjectId;
  targetType?: SocialTargetType;
  targetId: string;
  parentId: string | null;
  authorId: string;
  authorUsername: string;
  authorAvatar?: string;
  content: string;
  createdAt: Date;
}

export interface ReportDoc {
  _id?: ObjectId;
  reporterId: string;
  reporterUsername?: string;
  targetType: 'user' | 'review' | 'post' | 'comment';
  targetId: string;
  reason: string;
  details?: string;
  status: 'open' | 'resolved' | 'dismissed';
  createdAt: Date;
  resolvedAt?: Date | null;
}
