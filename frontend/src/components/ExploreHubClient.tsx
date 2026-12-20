'use client';

import { useState, useEffect, useRef } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Compass, Film, Disc } from 'lucide-react';
import { HomeClientLayout } from '@/components/HomeClientLayout';
import { MusicHub } from '@/components/MusicHub';
import { CuratedMovie } from '@/lib/data/curatedMovies';
import { isCategoryEnabled } from '@/config/features';

type ExploreTab = 'movies' | 'music';

interface ExploreHubClientProps {
  trendingMovies: CuratedMovie[];
  nowPlayingMovies?: CuratedMovie[];
  recommendedMovies?: CuratedMovie[];
}

export function ExploreHubClient({
  trendingMovies,
  nowPlayingMovies = [],
  recommendedMovies = [],
}: ExploreHubClientProps) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const musicEnabled = isCategoryEnabled('music');

  const paramTab = searchParams?.get('tab') as ExploreTab | null;
  const [activeTab, setActiveTab] = useState<ExploreTab>(
    paramTab === 'music' && musicEnabled ? 'music' : 'movies'
  );
  const [barVisible, setBarVisible] = useState(true);
  const lastScrollY = useRef(0);

  useEffect(() => {
    if (paramTab === 'music' && musicEnabled) {
      setActiveTab('music');
    } else if (paramTab === 'movies') {
      setActiveTab('movies');
    }
  }, [paramTab, musicEnabled]);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      if (y < 72) {
        setBarVisible(true);
      } else if (y > lastScrollY.current + 6) {
        setBarVisible(false);
      } else if (y < lastScrollY.current - 6) {
        setBarVisible(true);
      }
      lastScrollY.current = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleTabChange = (tab: ExploreTab) => {
    setActiveTab(tab);
    const params = new URLSearchParams(searchParams?.toString() || '');
    if (tab === 'movies') {
      params.delete('tab');
    } else {
      params.set('tab', tab);
    }
    const qs = params.toString();
    router.replace(qs ? `/?${qs}` : '/', { scroll: false });
  };

  const tabs: { id: ExploreTab; label: string; icon: typeof Compass }[] = [
    { id: 'movies', label: 'Movies', icon: Film },
    ...(musicEnabled ? [{ id: 'music' as ExploreTab, label: 'Music', icon: Disc }] : []),
  ];

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--text-primary)] pb-24 md:pb-12 relative">
      <h1 className="sr-only">Discover</h1>

      {/* Transparent Floating Movies / Music Switcher (no opaque bar or visible heading) */}
      <div
        className={`fixed top-[62px] left-1/2 -translate-x-1/2 z-30 transition-[transform,opacity] duration-200 ease-out ${
          barVisible ? 'translate-y-0 opacity-100' : '-translate-y-4 opacity-0 pointer-events-none'
        }`}
      >
        <div
          role="tablist"
          aria-label="Discover categories"
          className="inline-flex items-center gap-1 bg-black/40 backdrop-blur-md p-1 rounded-full border border-white/15 shadow-lg"
        >
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => handleTabChange(tab.id)}
                className={`h-7 px-3.5 rounded-full text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                  isActive
                    ? 'bg-white/20 text-white border border-white/25'
                    : 'text-white/75 hover:text-white border border-transparent'
                }`}
              >
                <Icon
                  size={13}
                  strokeWidth={1.6}
                  className={isActive ? 'text-[var(--accent)]' : 'text-white/65'}
                />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Content */}
      {activeTab === 'movies' && (
        <HomeClientLayout
          trendingMovies={trendingMovies}
          nowPlayingMovies={nowPlayingMovies}
          recommendedMovies={recommendedMovies}
        />
      )}

      {musicEnabled && activeTab === 'music' && <MusicHub />}
    </div>
  );
}

