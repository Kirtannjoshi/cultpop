export const dynamic = 'force-dynamic';

import { redirect } from 'next/navigation';
import { isCategoryEnabled } from '@/config/features';
import { CategoryTabs } from '@/components/CategoryTabs';
import { MusicHub } from '@/components/MusicHub';

export default function MusicPage() {
  const enabled = isCategoryEnabled('music');

  if (!enabled) {
    redirect('/');
  }

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--text-primary)] w-full">
      <CategoryTabs activeTab="music" />
      <MusicHub />
    </div>
  );
}
