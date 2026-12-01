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
    <div className="min-h-screen bg-[var(--background)] text-[var(--text-primary)] w-full py-8 pb-24 md:pb-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-6">
      <div className="flex items-center gap-3 text-xs text-[var(--text-secondary)]">
        <Link
          href="/explore?tab=music"
          className="inline-flex items-center gap-1.5 hover:text-[var(--text-primary)] transition-colors"
        >
          <ArrowLeft size={15} strokeWidth={1.5} />
          <span>Back to Music</span>
        </Link>
      </div>

      <MediaChartsView
        mediaType="music"
        title="Official music charts"
        subtitle="Ranked lists and cover grids synced from Apple Music Top 50, Deezer Charts, and Last.fm"
        chartOptions={[
          { id: 'top-songs', label: 'Top songs', icon: <Music2 size={15} strokeWidth={1.5} /> },
          { id: 'top-albums', label: 'Top albums', icon: <Disc size={15} strokeWidth={1.5} /> },
          { id: 'trending', label: 'Trending', icon: <Flame size={15} strokeWidth={1.5} /> },
        ]}
        defaultChart="top-songs"
        regionOptions={[
          { id: 'global', label: 'Global' },
          { id: 'us', label: 'United States' },
          { id: 'in', label: 'India' },
          { id: 'gb', label: 'United Kingdom' },
        ]}
      />
    </div>
  );
}
