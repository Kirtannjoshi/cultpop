'use client';

import { useEffect, useRef } from 'react';
import { useSession } from 'next-auth/react';
import { API_URL } from '@/lib/config';

/**
 * Synchronizes an authenticated NextAuth session (Google OAuth or Credentials)
 * into localStorage (`cultpop_token` & `cultpop_user`) so profile, settings,
 * diary API calls, and Navbar recognize the signed-in user immediately.
 */
export function SessionSync() {
  const { data: session, status } = useSession();
  const syncedEmailRef = useRef<string | null>(null);

  useEffect(() => {
    if (status !== 'authenticated' || !session?.user) return;

    const existingToken = localStorage.getItem('cultpop_token');
    const existingUser = localStorage.getItem('cultpop_user');
    const sessionEmail = session.user.email || session.user.name || 'user';

    if (existingToken && existingUser && syncedEmailRef.current === sessionEmail) {
      return;
    }

    syncedEmailRef.current = sessionEmail;

    async function syncWithBackend() {
      const email = session?.user?.email;
      const name =
        session?.user?.name ||
        (session?.user as any)?.username ||
        (email ? email.split('@')[0] : 'cultpop_user');

      // If we already have a backend token & user, just ensure avatar/google metadata are fresh
      if (existingToken && existingUser && existingToken !== 'nextauth_session') {
        return;
      }

      if (email && session?.provider === 'google') {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 4000);
        try {
          const res = await fetch(`${API_URL}/api/auth/google`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, name }),
            signal: controller.signal,
          });
          clearTimeout(timeoutId);

          if (res.ok) {
            const data = await res.json();
            if (data.token && data.user) {
              const mergedUser = {
                ...data.user,
                avatar: session.user?.image || data.user.avatar,
                authProvider: 'google',
              };
              localStorage.setItem('cultpop_token', data.token);
              localStorage.setItem('cultpop_user', JSON.stringify(mergedUser));
              localStorage.setItem('cultpop_conn_google', email);
              window.dispatchEvent(new Event('storage'));
              return;
            }
          }
        } catch {
          clearTimeout(timeoutId);
          // Backend sleeping (e.g. Render free tier) — fall back to NextAuth session user below
        }
      }

      // Fallback: populate client user from NextAuth session so UI never bounce-redirects
      const fallbackUser = {
        id: (session?.user as any)?.id || email || name,
        username: (session?.user as any)?.username || name,
        email: email || undefined,
        role: (session?.user as any)?.role || 'user',
        avatar: session?.user?.image || name.slice(0, 2).toUpperCase(),
        authProvider: session?.provider || 'google',
      };
      if (!existingUser) {
        localStorage.setItem('cultpop_user', JSON.stringify(fallbackUser));
      }
      if (!existingToken) {
        localStorage.setItem('cultpop_token', 'nextauth_session');
      }
      if (email) {
        localStorage.setItem('cultpop_conn_google', email);
      }
      window.dispatchEvent(new Event('storage'));
    }

    syncWithBackend();
  }, [session, status]);

  return null;
}

