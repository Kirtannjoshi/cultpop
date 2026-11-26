export const dynamic = 'force-dynamic';

import { Metadata } from 'next';
import { Suspense } from 'react';
import { HomeClientLayout } from '@/components/HomeClientLayout';
import {
  getTrendingMoviesLive,
  getNowPlayingMoviesLive,
  getRecommendedMoviesLive,
} from '@/lib/data/curatedMovies';

export const metadata: Metadata = {
  title: 'CultPop — Track Your Entertainment',
  description: 'Log what you watch, rate movies, track your cultural taste, and spill the tea.',
};

export default async function Home() {
  const [trendingMovies, nowPlayingMovies, recommendedMovies] = await Promise.all([
    getTrendingMoviesLive(),
    getNowPlayingMoviesLive(),
    getRecommendedMoviesLive(),
  ]);

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--text-primary)] w-full selection:bg-[var(--accent)] selection:text-[var(--accent-foreground)]">
      <Suspense
        fallback={
          <div className="min-h-[50vh] flex items-center justify-center">
            <div className="flex flex-col items-center gap-3">
              <div className="w-8 h-8 rounded-full border-2 border-t-[var(--accent)] border-[var(--border)] animate-spin" />
              <span className="text-xs text-[var(--text-muted)]">Loading your cultural feed...</span>
            </div>
          </div>
        }
      >
        <HomeClientLayout
          trendingMovies={trendingMovies}
          nowPlayingMovies={nowPlayingMovies}
          recommendedMovies={recommendedMovies}
        />
      </Suspense>
    </div>
  );
}
