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
    <div className="min-h-screen bg-[var(--background)] text-[var(--text-primary)] pb-24 md:pb-12">
      {/* Scroll-Aware Sticky Discover Bar */}
      <div
        className={`sticky top-14 z-20 w-full bg-[var(--background)]/92 backdrop-blur-md border-b border-[var(--border-subtle)] transition-[transform,opacity] duration-200 ease-out ${
          barVisible ? 'translate-y-0 opacity-100' : '-translate-y-full opacity-0 pointer-events-none'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Compass size={18} strokeWidth={1.5} className="text-[var(--accent)]" />
            <h1 className="text-base sm:text-lg font-medium font-display tracking-[-0.01em] text-[var(--text-primary)]">
              Discover
            </h1>
          </div>

          <div className="flex items-center gap-1 bg-[var(--surface)] p-1 rounded-[10px] border border-[var(--border-subtle)] w-fit">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleTabChange(tab.id)}
                  className={`h-8 px-3 rounded-[8px] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                    isActive
                      ? 'bg-[var(--surface-elevated)] text-[var(--text-primary)] border border-[var(--border-subtle)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Icon
                    size={15}
                    strokeWidth={1.5}
                    className={isActive ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'}
                  />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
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

