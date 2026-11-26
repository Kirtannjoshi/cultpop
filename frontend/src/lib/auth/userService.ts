import { ObjectId } from 'mongodb';
import bcrypt from 'bcryptjs';
import { getDb } from '@/lib/db';

export const CURRENT_TERMS_VERSION = '1.0';
export const MAX_FAILED_ATTEMPTS = 5;
export const LOCKOUT_DURATION_MS = 15 * 60 * 1000; // 15 minutes
export const IP_RATE_LIMIT_MAX = 10;
export const IP_RATE_LIMIT_WINDOW_MS = 5 * 60 * 1000; // 5 minutes

export const RESERVED_USERNAMES = new Set([
  'admin',
  'administrator',
  'root',
  'system',
  'cultpop',
  'mod',
  'moderator',
  'support',
  'help',
  'security',
  'staff',
  'api',
  'auth',
  'login',
  'signin',
  'signup',
  'register',
  'logout',
  'settings',
  'profile',
  'terms',
  'privacy',
  'legal',
  'explore',
  'movies',
  'music',
  'books',
  'games',
  'tea',
  'feed',
  'search',
  'dashboard',
  'null',
  'undefined',
  'anonymous',
  'guest',
  'bot',
  'about',
  'contact',
  'status',
  'official',
  'verified',
]);

export interface UserDocument {
  _id?: ObjectId;
  username: string; // unique, lowercase, [a-z0-9_], 3-20 chars
  passwordHash?: string; // bcrypt hash for credentials
  password?: string; // legacy password hash
  email?: string; // optional for credentials users, populated if linked to Google
  googleId?: string; // Google sub ID (Phase 2)
  termsAcceptedAt: Date;
  termsVersion: string;
  failedLoginAttempts?: number;
  lockoutUntil?: Date | null;
  lastFailedLoginAt?: Date | null;
  role?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface RateLimitDocument {
  _id?: ObjectId;
  key: string; // e.g. "ip:127.0.0.1"
  attempts: number;
  firstAttemptAt: Date;
  expiresAt: Date;
}

let indexesInitialized = false;

export async function ensureUserIndexes(): Promise<void> {
  if (indexesInitialized) return;
  try {
    const db = await getDb();
    const usersCol = db.collection<UserDocument>('users');
    const rateLimitCol = db.collection<RateLimitDocument>('login_rate_limits');

    // 1. Unique index on username
    await usersCol.createIndex(
      { username: 1 },
      { unique: true, name: 'username_1', background: true }
    );

    // 2. Sparse unique index on googleId (for Phase 2 account linking)
    await usersCol.createIndex(
      { googleId: 1 },
      { unique: true, sparse: true, name: 'googleId_1', background: true }
    );

    // 3. Ensure email index is sparse if present so accounts without email don't clash
    try {
      const existingIndexes = await usersCol.indexes();
      const emailIdx = existingIndexes.find((idx) => idx.name === 'email_1');
      if (emailIdx && !emailIdx.sparse) {
        // Drop non-sparse email index and re-create as sparse unique
        await usersCol.dropIndex('email_1');
        await usersCol.createIndex(
          { email: 1 },
          { unique: true, sparse: true, name: 'email_1', background: true }
        );
      }
    } catch (e) {
      console.warn('Notice on email index conversion:', e);
    }

    // 4. Rate limit TTL index (automatically delete expired records)
    await rateLimitCol.createIndex(
      { expiresAt: 1 },
      { expireAfterSeconds: 0, name: 'rate_limit_ttl', background: true }
    );
    await rateLimitCol.createIndex(
      { key: 1 },
      { unique: true, name: 'rate_limit_key', background: true }
    );

    indexesInitialized = true;
  } catch (err) {
    console.error('Failed to ensure user indexes:', err);
  }
}

/**
 * Validates a candidate username according to rules:
 * - 3-20 characters
 * - lowercase [a-z0-9_]
 * - not on reserved-word blocklist
 */
export function validateUsername(username: unknown): { valid: boolean; normalized: string; error?: string } {
  if (typeof username !== 'string') {
    return { valid: false, normalized: '', error: 'Username must be a string.' };
  }

  const normalized = username.trim().toLowerCase();

  if (normalized.length < 3 || normalized.length > 20) {
    return {
      valid: false,
      normalized,
      error: 'Username must be between 3 and 20 characters.',
    };
  }

  if (!/^[a-z0-9_]+$/.test(normalized)) {
    return {
      valid: false,
      normalized,
      error: 'Username can only contain lowercase letters, numbers, and underscores.',
    };
  }

  if (RESERVED_USERNAMES.has(normalized)) {
    return {
      valid: false,
      normalized,
      error: 'This username is reserved. Please choose another username.',
    };
  }

  return { valid: true, normalized };
}

/**
 * Validates password rules:
 * - Minimum 8 characters, maximum 128 characters
 */
export function validatePassword(password: unknown): { valid: boolean; error?: string } {
  if (typeof password !== 'string') {
    return { valid: false, error: 'Password must be a string.' };
  }

  if (password.length < 8) {
    return { valid: false, error: 'Password must be at least 8 characters long.' };
  }

  if (password.length > 128) {
    return { valid: false, error: 'Password cannot exceed 128 characters.' };
  }

  return { valid: true };
}

/**
 * Checks if a username is available in MongoDB.
 */
export async function checkUsernameAvailability(rawUsername: string): Promise<{ available: boolean; error?: string }> {
  const validation = validateUsername(rawUsername);
  if (!validation.valid) {
    return { available: false, error: validation.error };
  }

  await ensureUserIndexes();
  const db = await getDb();
  const existing = await db
    .collection<UserDocument>('users')
    .findOne({ username: validation.normalized }, { projection: { _id: 1 } });

  if (existing) {
    return { available: false, error: 'Username is already taken.' };
  }

  return { available: true };
}

/**
 * Checks and increments rate limit for a specific key (e.g. "ip:<ip>" or "user:<username>").
 * Returns { allowed: boolean, remainingAttempts: number }
 */
export async function checkRateLimit(
  key: string,
  maxAttempts: number,
  windowMs: number
): Promise<{ allowed: boolean; remainingAttempts: number }> {
  try {
    const db = await getDb();
    const col = db.collection<RateLimitDocument>('login_rate_limits');
    const now = new Date();
    const expiresAt = new Date(now.getTime() + windowMs);

    const doc = await col.findOneAndUpdate(
      { key },
      {
        $setOnInsert: { firstAttemptAt: now },
        $set: { expiresAt },
        $inc: { attempts: 1 },
      },
      { upsert: true, returnDocument: 'after' }
    );

    const currentAttempts = doc?.attempts || 1;
    if (currentAttempts > maxAttempts) {
      return { allowed: false, remainingAttempts: 0 };
    }

    return { allowed: true, remainingAttempts: Math.max(0, maxAttempts - currentAttempts) };
  } catch (err) {
    console.error('Rate limit check error:', err);
    // Fail open on unexpected rate-limiting collection error to prevent permanent denial of service
    return { allowed: true, remainingAttempts: 1 };
  }
}

/**
 * Resets rate limit key upon successful login.
 */
export async function resetRateLimit(key: string): Promise<void> {
  try {
    const db = await getDb();
    await db.collection<RateLimitDocument>('login_rate_limits').deleteOne({ key });
  } catch (e) {
    console.warn('Failed to reset rate limit key:', key, e);
  }
}

/**
 * Creates a new user with Credentials.
 * Re-validates all fields server-side and catches race condition duplicate keys.
 */
export async function createCredentialsUser(params: {
  username: string;
  password: string;
  termsAccepted: boolean;
  termsVersion: string;
}): Promise<{ success: boolean; user?: UserDocument; error?: string; status?: number }> {
  const { username, password, termsAccepted, termsVersion } = params;

  // 1. Server-side validation of username
  const userValidation = validateUsername(username);
  if (!userValidation.valid) {
    return { success: false, error: userValidation.error, status: 400 };
  }

  // 2. Server-side validation of password
  const passValidation = validatePassword(password);
  if (!passValidation.valid) {
    return { success: false, error: passValidation.error, status: 400 };
  }

  // 3. Server-side validation of terms acceptance
  if (termsAccepted !== true) {
    return {
      success: false,
      error: 'You must accept the Terms of Service and Privacy Policy to continue.',
      status: 400,
    };
  }

  if (termsVersion !== CURRENT_TERMS_VERSION) {
    return {
      success: false,
      error: `Invalid terms version. Expected ${CURRENT_TERMS_VERSION}.`,
      status: 400,
    };
  }

  await ensureUserIndexes();
  const db = await getDb();
  const usersCol = db.collection<UserDocument>('users');

  // Pre-check for duplicate username
  const existing = await usersCol.findOne({ username: userValidation.normalized });
  if (existing) {
    return { success: false, error: 'Username is already taken.', status: 409 };
  }

  // 4. Hash password with bcrypt (salt rounds: 12)
  const passwordHash = await bcrypt.hash(password, 12);
  const now = new Date();

  const newUser: UserDocument = {
    username: userValidation.normalized,
    passwordHash,
    termsAcceptedAt: now,
    termsVersion,
    failedLoginAttempts: 0,
    lockoutUntil: null,
    lastFailedLoginAt: null,
    role: 'user',
    createdAt: now,
    updatedAt: now,
  };

  try {
    const result = await usersCol.insertOne(newUser as any);
    newUser._id = result.insertedId;
    return { success: true, user: newUser, status: 201 };
  } catch (err: any) {
    // 5. Handle duplicate-key race conditions from MongoDB unique index
    if (err?.code === 11000 || err?.message?.includes('E11000')) {
      return { success: false, error: 'Username is already taken.', status: 409 };
    }
    console.error('Error inserting user:', err);
    return { success: false, error: 'Failed to create account. Please try again.', status: 500 };
  }
}

/**
 * Authenticates user credentials with:
 * - Rate limiting per IP
 * - Rate limiting per username
 * - Account lockout after repeated failures
 * - Generic error message for security
 */
export async function authenticateCredentials(
  rawUsername: string,
  rawPassword: string,
  ipAddress: string
): Promise<{
  success: boolean;
  user?: UserDocument;
  error?: string;
  lockedOut?: boolean;
}> {
  const GENERIC_ERROR = 'Invalid username or password.';

  await ensureUserIndexes();

  // 1. Check IP rate limit (10 attempts per 5 minutes)
  const ipKey = `ip:${ipAddress || 'unknown'}`;
  const ipLimit = await checkRateLimit(ipKey, IP_RATE_LIMIT_MAX, IP_RATE_LIMIT_WINDOW_MS);
  if (!ipLimit.allowed) {
    return {
      success: false,
      error: 'Too many login attempts from this network. Please wait a few minutes and try again.',
    };
  }

  // 2. Validate format
  const userValidation = validateUsername(rawUsername);
  if (!userValidation.valid || typeof rawPassword !== 'string' || !rawPassword) {
    return { success: false, error: GENERIC_ERROR };
  }

  const usernameKey = `user:${userValidation.normalized}`;
  const db = await getDb();
  const usersCol = db.collection<UserDocument>('users');

  // 3. Find user in MongoDB
  const user = await usersCol.findOne({ username: userValidation.normalized });

  // If user does not exist, increment username rate limit counter to prevent timing/probing attacks
  if (!user) {
    await checkRateLimit(usernameKey, MAX_FAILED_ATTEMPTS, LOCKOUT_DURATION_MS);
    return { success: false, error: GENERIC_ERROR };
  }

  const now = new Date();

  // 4. Check if account is temporarily locked out
  if (user.lockoutUntil && new Date(user.lockoutUntil) > now) {
    const minutesLeft = Math.ceil((new Date(user.lockoutUntil).getTime() - now.getTime()) / 60000);
    return {
      success: false,
      lockedOut: true,
      error: `Account temporarily locked due to repeated failed login attempts. Please try again in ${minutesLeft} minute${
        minutesLeft === 1 ? '' : 's'
      }.`,
    };
  }

  // 5. Compare password with bcrypt (supports both new passwordHash and legacy password fields)
  const hash = user.passwordHash || user.password;
  if (!hash) {
    return { success: false, error: GENERIC_ERROR };
  }

  const passwordValid = await bcrypt.compare(rawPassword, hash);

  if (!passwordValid) {
    // Increment failed attempts
    const newFailedCount = (user.failedLoginAttempts || 0) + 1;
    const isLockedNow = newFailedCount >= MAX_FAILED_ATTEMPTS;
    const lockoutUntil = isLockedNow ? new Date(now.getTime() + LOCKOUT_DURATION_MS) : null;

    await usersCol.updateOne(
      { _id: user._id },
      {
        $set: {
          failedLoginAttempts: newFailedCount,
          lockoutUntil,
          lastFailedLoginAt: now,
          updatedAt: now,
        },
      }
    );

    // Also record attempt in rate limit collection
    await checkRateLimit(usernameKey, MAX_FAILED_ATTEMPTS, LOCKOUT_DURATION_MS);

    if (isLockedNow) {
      return {
        success: false,
        lockedOut: true,
        error: 'Account temporarily locked due to repeated failed login attempts. Please try again in 15 minutes.',
      };
    }

    return { success: false, error: GENERIC_ERROR };
  }

  // 6. Login succeeded: Reset failure counters and lockouts
  await usersCol.updateOne(
    { _id: user._id },
    {
      $set: {
        failedLoginAttempts: 0,
        lockoutUntil: null,
        updatedAt: now,
      },
    }
  );

  await resetRateLimit(ipKey);
  await resetRateLimit(usernameKey);

  return { success: true, user };
}

