export const dynamic = 'force-dynamic';

import { redirect } from 'next/navigation';
import { isCategoryEnabled } from '@/config/features';
import { CategoryTabs } from '@/components/CategoryTabs';
import { GamesHub } from '@/components/GamesHub';

export default function GamesPage() {
  const enabled = isCategoryEnabled('games');

  if (!enabled) {
    redirect('/');
  }

  return (
    <div className="min-h-screen text-[#F2EDE4] w-full">
      <CategoryTabs activeTab="games" />
      <GamesHub />
    </div>
  );
}
