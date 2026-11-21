export const dynamic = 'force-dynamic';

import { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, Trophy, Flame, Sparkles } from 'lucide-react';
import { MediaChartsView } from '@/components/MediaChartsView';

export const metadata: Metadata = {
  title: 'Steam & Gaming Leaderboard Charts — CultPop',
  description: 'Track official Steam Store top sellers, IGDB trending titles, and Epic Games free promotions on CultPop.',
};

export default function GamesChartsPage() {
  return (
    <div className="min-h-screen text-[#F2EDE4] w-full py-8 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-6">
      <div className="flex items-center gap-3 text-xs text-neutral-400">
        <Link
          href="/games"
          className="flex items-center gap-1.5 hover:text-white transition"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Games Hub</span>
        </Link>
      </div>

      <MediaChartsView
        mediaType="games"
        title="Gaming Leaderboard & Store Top Sellers"
        subtitle="Ranked lists and box art grids synced from Steam Store Top Sellers, IGDB Trending, and Epic Free Games"
        chartOptions={[
          { id: 'steam-top-sellers', label: 'Steam Top Sellers', icon: <Trophy className="w-3.5 h-3.5" /> },
          { id: 'trending', label: 'IGDB Trending', icon: <Flame className="w-3.5 h-3.5" /> },
          { id: 'epic-free-games', label: 'Epic Free Promotions', icon: <Sparkles className="w-3.5 h-3.5" /> },
        ]}
        defaultChart="steam-top-sellers"
        regionOptions={[]}
      />
    </div>
  );
}

