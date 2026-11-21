export const dynamic = 'force-dynamic';

import { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, Music2, Disc, Flame } from 'lucide-react';
import { MediaChartsView } from '@/components/MediaChartsView';

export const metadata: Metadata = {
  title: 'Official Music Charts & Top 50 Rankings — CultPop',
  description: 'Explore live official music charts curated from Apple Music Top 50, Deezer Charts, and Last.fm rankings.',
  openGraph: {
    title: 'Official Music Charts — CultPop',
    description: 'Explore live official music charts curated from Apple Music, Deezer, and Last.fm.',
  },
};

export default function MusicChartsPage() {
  return (
    <div className="min-h-screen text-[#F2EDE4] w-full py-8 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-6">
      <div className="flex items-center gap-3 text-xs text-neutral-400">
        <Link
          href="/music"
          className="flex items-center gap-1.5 hover:text-white transition"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Music Hub</span>
        </Link>
      </div>

      <MediaChartsView
        mediaType="music"
        title="Official Music Charts & Leaderboard"
        subtitle="Ranked lists and cover grids synced from Apple Music Top 50, Deezer Charts, and Last.fm"
        chartOptions={[
          { id: 'top-songs', label: 'Top Songs', icon: <Music2 className="w-3.5 h-3.5" /> },
          { id: 'top-albums', label: 'Top Albums', icon: <Disc className="w-3.5 h-3.5" /> },
          { id: 'trending', label: 'Trending Viral', icon: <Flame className="w-3.5 h-3.5" /> },
        ]}
        defaultChart="top-songs"
        regionOptions={[
          { id: 'global', label: 'Global', flag: '🌍' },
          { id: 'us', label: 'United States', flag: '🇺🇸' },
          { id: 'in', label: 'India', flag: '🇮🇳' },
          { id: 'gb', label: 'United Kingdom', flag: '🇬🇧' },
        ]}
      />
    </div>
  );
}

