export const dynamic = 'force-dynamic';

import { Metadata } from 'next';
import { Suspense } from 'react';
import { ExploreHubClient } from '@/components/ExploreHubClient';
import {
  getTrendingMoviesLive,
  getNowPlayingMoviesLive,
  getRecommendedMoviesLive,
} from '@/lib/data/curatedMovies';

export const metadata: Metadata = {
  title: 'CultPop — Discover Movies & Music',
  description: 'Discover trending movies and music, log what you watch and listen to, and spill the tea on CultPop.',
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
              <div className="w-7 h-7 rounded-full border-2 border-t-[var(--accent)] border-[var(--border)] animate-spin" />
              <span className="text-xs text-[var(--text-muted)]">Loading Discover</span>
            </div>
          </div>
        }
      >
        <ExploreHubClient
          trendingMovies={trendingMovies}
          nowPlayingMovies={nowPlayingMovies}
          recommendedMovies={recommendedMovies}
        />
      </Suspense>
    </div>
  );
}
