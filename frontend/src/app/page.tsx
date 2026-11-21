export const dynamic = 'force-dynamic';

import { Metadata } from 'next';
import { HomeClientLayout } from '@/components/HomeClientLayout';
import { API_URL } from '@/lib/config';
import { Suspense } from 'react';

export const metadata: Metadata = {
  title: 'CultPop — Track Your Entertainment',
  description: 'Log what you watch, rate movies, track your cultural taste, and spill the tea.',
};

const TMDB_API_KEY = process.env.TMDB_API_KEY || process.env.NEXT_PUBLIC_TMDB_API_KEY || '';
const TMDB_TOKEN = process.env.TMDB_TOKEN;

async function fetchDirectTMDB(endpoint: string, params: Record<string, string> = {}) {
  try {
    const headers: Record<string, string> = { accept: 'application/json' };
    if (TMDB_TOKEN) {
      headers['Authorization'] = `Bearer ${TMDB_TOKEN}`;
    }
    const query = new URLSearchParams(params);
    if (!TMDB_TOKEN) {
      query.set('api_key', TMDB_API_KEY);
    }
    const res = await fetch(`https://api.themoviedb.org/3${endpoint}?${query.toString()}`, {
      headers,
      next: { revalidate: 3600 },
    });
    if (!res.ok) return [];
    const data = await res.json();
    return data.results || [];
  } catch {
    return [];
  }
}

async function getTrendingMovies() {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 400);
    const res = await fetch(`${API_URL}/api/movies/trending`, {
      cache: 'no-store',
      signal: controller.signal,
    }).catch(() => null);
    clearTimeout(timeoutId);

    if (res && res.ok) {
      const data = await res.json();
      if (Array.isArray(data.results) && data.results.length > 0) {
        return data.results;
      }
    }
  } catch {}

  // Seamless fallback to direct TMDB API if local backend is offline
  return await fetchDirectTMDB('/trending/movie/week');
}

export default async function Home() {
  const trendingMovies = await getTrendingMovies();

  return (
    <div className="min-h-screen text-[#F2EDE4] w-full selection:bg-[#FF4B2B] selection:text-[#0B0A09]">
      <Suspense
        fallback={
          <div className="min-h-[50vh] flex items-center justify-center">
            <div className="flex flex-col items-center gap-3">
              <div className="w-8 h-8 rounded-full border-2 border-t-[#FF4B2B] border-[#3A332B] animate-spin" />
              <span className="text-xs text-[#8C857A]">Loading your cultural feed...</span>
            </div>
          </div>
        }
      >
        <HomeClientLayout trendingMovies={trendingMovies} />
      </Suspense>
    </div>
  );
}
