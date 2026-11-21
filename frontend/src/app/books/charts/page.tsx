export const dynamic = 'force-dynamic';

import { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, Award, BookOpen, Layers } from 'lucide-react';
import { MediaChartsView } from '@/components/MediaChartsView';

export const metadata: Metadata = {
  title: 'NYT Bestsellers & Graphic Novel Charts — CultPop',
  description: 'Track official New York Times bestsellers, Google Books fiction charts, and Comic Vine graphic novels.',
};

export default function BooksChartsPage() {
  return (
    <div className="min-h-screen text-[#F2EDE4] w-full py-8 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-6">
      <div className="flex items-center gap-3 text-xs text-neutral-400">
        <Link
          href="/books"
          className="flex items-center gap-1.5 hover:text-white transition"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Books Hub</span>
        </Link>
      </div>

      <MediaChartsView
        mediaType="books"
        title="Literary Bestsellers & Graphic Novel Leaderboard"
        subtitle="Ranked lists and jacket cover grids from The New York Times, Google Books Fiction, and Comic Vine"
        chartOptions={[
          { id: 'bestsellers', label: 'NYT Bestsellers', icon: <Award className="w-3.5 h-3.5" /> },
          { id: 'trending-books', label: 'Google Books / Fiction', icon: <BookOpen className="w-3.5 h-3.5" /> },
          { id: 'popular-comics', label: 'Graphic Novels & Comics', icon: <Layers className="w-3.5 h-3.5" /> },
        ]}
        defaultChart="bestsellers"
        regionOptions={[
          { id: 'us', label: 'United States', flag: '🇺🇸' },
          { id: 'global', label: 'Global', flag: '🌍' },
        ]}
        defaultRegion="us"
      />
    </div>
  );
}

