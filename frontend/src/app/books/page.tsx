export const dynamic = 'force-dynamic';

import { redirect } from 'next/navigation';
import { isCategoryEnabled } from '@/config/features';
import { CategoryTabs } from '@/components/CategoryTabs';
import { BooksHub } from '@/components/BooksHub';

export default function BooksPage() {
  const enabled = isCategoryEnabled('books');

  if (!enabled) {
    redirect('/');
  }

  return (
    <div className="min-h-screen text-[#F2EDE4] w-full">
      <CategoryTabs activeTab="books" />
      <BooksHub />
    </div>
  );
}
