'use client';

import { useState, useEffect } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Compass, Film, Disc } from 'lucide-react';
import { HomeClientLayout } from '@/components/HomeClientLayout';
import { MusicHub } from '@/components/MusicHub';
import { CuratedMovie } from '@/lib/data/curatedMovies';
import { isCategoryEnabled } from '@/config/features';

type ExploreTab = 'all' | 'movies' | 'music';

interface ExploreHubClientProps {
  trendingMovies: CuratedMovie[];
}

export function ExploreHubClient({ trendingMovies }: ExploreHubClientProps) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const musicEnabled = isCategoryEnabled('music');

  const paramTab = searchParams?.get('tab') as ExploreTab | null;
  const [activeTab, setActiveTab] = useState<ExploreTab>(
    paramTab === 'movies' || paramTab === 'music' ? paramTab : 'all'
  );

  useEffect(() => {
    if (paramTab === 'movies' || paramTab === 'music' || paramTab === 'all') {
      setActiveTab(paramTab);
    }
  }, [paramTab]);

  const handleTabChange = (tab: ExploreTab) => {
    setActiveTab(tab);
    const params = new URLSearchParams(searchParams?.toString() || '');
    if (tab === 'all') {
      params.delete('tab');
    } else {
      params.set('tab', tab);
    }
    const qs = params.toString();
    router.replace(qs ? `/explore?${qs}` : '/explore', { scroll: false });
  };

  const tabs: { id: ExploreTab; label: string; icon: typeof Compass }[] = [
    { id: 'all', label: 'All', icon: Compass },
    { id: 'movies', label: 'Movies', icon: Film },
    ...(musicEnabled ? [{ id: 'music' as ExploreTab, label: 'Music', icon: Disc }] : []),
  ];

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--text-primary)] pb-24 md:pb-12">
      {/* Sticky Explore Filter Bar */}
      <div className="sticky top-14 z-20 w-full bg-[var(--background)]/92 backdrop-blur-md border-b border-[var(--border-subtle)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Compass size={18} strokeWidth={1.5} className="text-[var(--accent)]" />
            <div>
              <h1 className="text-base sm:text-lg font-medium font-display tracking-[-0.01em] text-[var(--text-primary)] leading-tight">
                Explore
              </h1>
              <p className="text-xs text-[var(--text-secondary)]">
                Movies and music curated across charts and releases
              </p>
            </div>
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
                  className={`px-3.5 py-1.5 rounded-[8px] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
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
      {(activeTab === 'all' || activeTab === 'movies') && (
        <HomeClientLayout trendingMovies={trendingMovies} />
      )}

      {musicEnabled && (activeTab === 'all' || activeTab === 'music') && (
        <div className={activeTab === 'all' ? 'border-t border-[var(--border-subtle)] pt-4' : ''}>
          <MusicHub />
        </div>
      )}
    </div>
  );
}

