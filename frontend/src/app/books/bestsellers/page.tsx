export const dynamic = 'force-dynamic';

import { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, Award, BookOpen, Layers } from 'lucide-react';
import { MediaChartsView } from '@/components/MediaChartsView';

export const metadata: Metadata = {
  title: 'Official Bestsellers & Graphic Novel Charts — CultPop',
  description: 'Track the official New York Times bestsellers, hardcover fiction, and top graphic novels on CultPop.',
  openGraph: {
    title: 'The New York Times Bestsellers — CultPop',
    description: 'Track official NYT bestsellers and leading literary works.',
  },
};

export default function BooksBestsellersPage() {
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
        title="Official Bestsellers"
        subtitle="Ranked lists and jacket cover grids from The New York Times, Google Books, and Comic Vine"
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

