export const dynamic = 'force-dynamic';

import { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, Trophy, Flame, Sparkles } from 'lucide-react';
import { MediaChartsView } from '@/components/MediaChartsView';

export const metadata: Metadata = {
  title: 'Trending Video Games & Hyped Releases — CultPop',
  description: 'Track today’s most played, hyped, and community-trending video games on CultPop.',
  openGraph: {
    title: 'Trending Video Games — CultPop',
    description: 'Track today’s most played and community-trending video games.',
  },
};

export default function GamesTrendingPage() {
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
        title="Trending Video Games"
        subtitle="Ranked list of community-trending and hyped titles synced from IGDB, Steam, and Epic Games"
        chartOptions={[
          { id: 'trending', label: 'IGDB Trending', icon: <Flame className="w-3.5 h-3.5" /> },
          { id: 'steam-top-sellers', label: 'Steam Top Sellers', icon: <Trophy className="w-3.5 h-3.5" /> },
          { id: 'epic-free-games', label: 'Epic Free Promotions', icon: <Sparkles className="w-3.5 h-3.5" /> },
        ]}
        defaultChart="trending"
        regionOptions={[]}
      />
    </div>
  );
}

