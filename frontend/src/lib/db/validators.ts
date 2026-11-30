import { ObjectId } from 'mongodb';
import type { MediaKind, MediaSource, LogStatus, SocialTargetType, ReactionType } from './types';

const VALID_MEDIA_SOURCES = new Set<MediaSource>([
  'tmdb',
  'igdb',
  'itunes',
  'google_books',
  'openlibrary',
  'youtube',
  'cultpop',
]);

const VALID_MEDIA_KINDS = new Set<MediaKind>(['movie', 'tv', 'music', 'book', 'game']);
const VALID_LOG_STATUSES = new Set<LogStatus>(['completed', 'in_progress', 'planned', 'dropped', 'liked']);
const VALID_SOCIAL_TARGETS = new Set<SocialTargetType>(['post', 'activity', 'review', 'comment', 'media', 'user']);
const VALID_REACTIONS = new Set<ReactionType>(['like', 'fire', 'mindblown', 'clap']);

export function isValidObjectId(val: unknown): val is string {
  return typeof val === 'string' && ObjectId.isValid(val) && String(new ObjectId(val)) === val;
}

export function toObjectId(val: unknown): ObjectId | null {
  if (val instanceof ObjectId) return val;
  if (typeof val === 'string' && ObjectId.isValid(val)) {
    return new ObjectId(val);
  }
  return null;
}

/** Strict guard so new writes never persist stringified ObjectIds or invalid refs. */
export function requireObjectId(val: unknown, fieldName = 'id'): ObjectId {
  const oid = toObjectId(val);
  if (!oid) {
    throw new Error(`Invalid ObjectId for ${fieldName}`);
  }
  return oid;
}

/** Matches both ObjectId and legacy string userId representations during migration. */
export function userIdFilter(userId: string | ObjectId) {
  const str = String(userId);
  const oid = toObjectId(str);
  return oid ? { $in: [str, oid] } : str;
}

export function parseMediaSource(val: unknown, fallback: MediaSource = 'cultpop'): MediaSource {
  const s = String(val || '').trim().toLowerCase() as MediaSource;
  return VALID_MEDIA_SOURCES.has(s) ? s : fallback;
}

export function parseMediaKind(val: unknown): MediaKind | null {
  const s = String(val || '').trim().toLowerCase();
  if (s === 'album' || s === 'track') return 'music';
  if (s === 'film') return 'movie';
  return VALID_MEDIA_KINDS.has(s as MediaKind) ? (s as MediaKind) : null;
}

export function parseLogStatus(val: unknown, fallback: LogStatus = 'completed'): LogStatus {
  const s = String(val || '').trim().toLowerCase() as LogStatus;
  return VALID_LOG_STATUSES.has(s) ? s : fallback;
}

export function parseSocialTargetType(val: unknown, fallback: SocialTargetType = 'post'): SocialTargetType {
  const s = String(val || '').trim().toLowerCase() as SocialTargetType;
  return VALID_SOCIAL_TARGETS.has(s) ? s : fallback;
}

export function parseReactionType(val: unknown): ReactionType | null {
  const s = String(val || '').trim().toLowerCase() as ReactionType;
  return VALID_REACTIONS.has(s) ? s : null;
}

export function inferMediaSource(mediaType: MediaKind, externalId?: string): MediaSource {
  if (mediaType === 'movie' || mediaType === 'tv') return 'tmdb';
  if (mediaType === 'music') return 'itunes';
  if (mediaType === 'game') return 'igdb';
  if (mediaType === 'book') {
    return externalId && externalId.startsWith('OL') ? 'openlibrary' : 'google_books';
  }
  return 'cultpop';
}

