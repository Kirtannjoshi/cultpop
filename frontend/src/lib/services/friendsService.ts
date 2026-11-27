'use client';

import { API_URL } from '@/lib/config';
import { isBackendToken } from '@/lib/services/guestMediaService';

export interface FriendUser {
  _id: string;
  username: string;
  avatar?: string;
  role?: string;
}

export interface FriendActivityItem {
  id: string;
  type: 'watched' | 'collection' | 'post';
  username: string;
  avatar?: string;
  movieId?: number;
  title?: string;
  poster_path?: string | null;
  rating?: number;
  review?: string;
  collectionId?: string;
  collectionName?: string;
  movieCount?: number;
  content?: string;
  timestamp: string;
}

export interface UserTeaPost {
  id: string;
  author: string;
  avatar?: string;
  content: string;
  movieTitle?: string;
  tags?: string[];
  timestamp: string;
}

const KEYS = {
  following: 'cultpop_following_friends',
  posts: 'cultpop_user_tea_posts',
};

export function getLocalFollowing(): FriendUser[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(KEYS.following);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLocalFollowing(list: FriendUser[]) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(KEYS.following, JSON.stringify(list));
    window.dispatchEvent(new Event('storage'));
  } catch {}
}

export async function fetchFriendsLists(): Promise<{
  following: FriendUser[];
  followers: FriendUser[];
}> {
  const token = typeof window !== 'undefined' ? localStorage.getItem('cultpop_token') : null;
  if (isBackendToken(token)) {
    try {
      const res = await fetch(`${API_URL}/api/users/friends`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        saveLocalFollowing(data.following || []);
        return {
          following: data.following || [],
          followers: data.followers || [],
        };
      }
    } catch {}
  }
  return { following: getLocalFollowing(), followers: [] };
}

export async function searchCultPopUsers(query: string): Promise<FriendUser[]> {
  const token = typeof window !== 'undefined' ? localStorage.getItem('cultpop_token') : null;
  if (isBackendToken(token)) {
    try {
      const res = await fetch(
        `${API_URL}/api/users/search?q=${encodeURIComponent(query)}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (res.ok) {
        const data = await res.json();
        return data.users || [];
      }
    } catch {}
  }
  return [];
}

export async function toggleFollowUser(target: FriendUser): Promise<boolean> {
  const token = typeof window !== 'undefined' ? localStorage.getItem('cultpop_token') : null;
  if (isBackendToken(token)) {
    try {
      const res = await fetch(`${API_URL}/api/users/${target._id}/follow`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        const current = getLocalFollowing();
        if (data.following) {
          if (!current.some((u) => u._id === target._id)) {
            saveLocalFollowing([...current, target]);
          }
        } else {
          saveLocalFollowing(current.filter((u) => u._id !== target._id));
        }
        return Boolean(data.following);
      }
    } catch {}
  }
  const current = getLocalFollowing();
  const exists = current.some((u) => u._id === target._id);
  if (exists) {
    saveLocalFollowing(current.filter((u) => u._id !== target._id));
    return false;
  }
  saveLocalFollowing([...current, target]);
  return true;
}

export function getLocalUserTeaPosts(): UserTeaPost[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(KEYS.posts);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function addLocalUserTeaPost(post: Omit<UserTeaPost, 'id' | 'timestamp'>): UserTeaPost {
  const created: UserTeaPost = {
    ...post,
    id: `tea-${Date.now()}`,
    timestamp: new Date().toISOString(),
  };
  const next = [created, ...getLocalUserTeaPosts()];
  if (typeof window !== 'undefined') {
    localStorage.setItem(KEYS.posts, JSON.stringify(next));
    window.dispatchEvent(new Event('storage'));
  }
  return created;
}

export async function fetchFriendsActivity(): Promise<FriendActivityItem[]> {
  const token = typeof window !== 'undefined' ? localStorage.getItem('cultpop_token') : null;
  if (isBackendToken(token)) {
    try {
      const res = await fetch(`${API_URL}/api/friends/activity`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        return data.activity || [];
      }
    } catch {}
  }
  return [];
}

