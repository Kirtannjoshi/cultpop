import { redirect } from 'next/navigation';

export default async function ExplorePage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const sp = await searchParams;
  if (sp?.tab === 'music' || sp?.tab === 'movies') {
    redirect(`/?tab=${sp.tab}`);
  }
  redirect('/');
}
