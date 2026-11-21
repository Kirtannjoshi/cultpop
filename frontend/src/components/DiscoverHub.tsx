'use client';

import { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { MovieGrid } from './MovieGrid';
import { PersonalizedRecommendations } from './PersonalizedRecommendations';
import { MusicHub } from './MusicHub';
import { BooksHub } from './BooksHub';
import { GamesHub } from './GamesHub';
import { CategoryTabs, CategoryId } from './CategoryTabs';

interface Movie {
  id: number;
  title: string;
  poster_path: string;
  vote_average?: number;
  release_date?: string;
  overview?: string;
}

interface DiscoverHubProps {
  trendingMovies: Movie[];
  newReleases: Movie[];
  defaultTab?: CategoryId;
}

export function DiscoverHub({ trendingMovies, newReleases, defaultTab = 'movies' }: DiscoverHubProps) {
  const searchParams = useSearchParams();
  const paramTab = searchParams?.get('tab') as CategoryId | null;

  const [activeMediaTab, setActiveMediaTab] = useState<CategoryId>(
    paramTab || defaultTab || 'movies'
  );

  useEffect(() => {
    if (paramTab) {
      setActiveMediaTab(paramTab);
    } else if (defaultTab) {
      setActiveMediaTab(defaultTab);
    }
  }, [paramTab, defaultTab]);

  return (
    <div className="flex flex-col gap-0 pb-20">
      {/* ═══════════════════════════════════════════ */}
      {/* CATEGORY TAB BAR — 8 Consistent Categories  */}
      {/* ═══════════════════════════════════════════ */}
      <CategoryTabs activeTab={activeMediaTab} />

      {/* ═══════════════════════════════════════════ */}
      {/* TAB CONTENT                                 */}
      {/* ═══════════════════════════════════════════ */}
      <div className="animate-fadeIn">
        {activeMediaTab === 'movies' && (
          <div className="flex flex-col gap-10 md:gap-14 px-4 sm:px-8 lg:px-16 max-w-[2000px] mx-auto w-full pt-8">
            {newReleases.length > 0 && (
              <MovieGrid
                movies={newReleases}
                title="New Releases & Recent Premieres"
                endpoint="/api/movies/new-releases"
                initialLimit={6}
              />
            )}

            <PersonalizedRecommendations />

            <MovieGrid
              movies={trendingMovies}
              title="Trending Movies & TV Right Now"
              endpoint="/api/movies/trending"
              initialLimit={6}
            />
          </div>
        )}

        {activeMediaTab === 'music' && <MusicHub />}

        {activeMediaTab === 'books' && <BooksHub />}

        {activeMediaTab === 'games' && <GamesHub />}
      </div>
    </div>
  );
}
