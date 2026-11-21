export const dynamic = 'force-dynamic';

import { notFound, redirect } from 'next/navigation';
import { isCategoryEnabled } from '@/config/features';
import { GameDetailView } from '@/components/GameDetailView';
import { fetchGameDetails } from '@/lib/igdb';

export default async function GameDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  if (!isCategoryEnabled('games')) {
    redirect('/');
  }

  const { id } = await params;
  if (!id) notFound();

  const game = await fetchGameDetails(id);
  if (!game) notFound();

  let soundtrack = null;
  try {
    const stUrl = `https://itunes.apple.com/search?term=${encodeURIComponent(game.name + ' Original Game Soundtrack')}&entity=album&limit=1`;
    const res = await fetch(stUrl, { cache: 'no-store' });
    if (res.ok) {
      const stData = await res.json();
      const first = stData.results?.[0];
      if (first) {
        soundtrack = {
          collectionId: first.collectionId,
          albumName: first.collectionName,
          artistName: first.artistName,
          artworkUrl: first.artworkUrl100?.replace('100x100bb.jpg', '600x600bb.jpg'),
          collectionViewUrl: first.collectionViewUrl,
        };
      }
    }
  } catch {
    // ignore
  }

  return <GameDetailView game={game} soundtrack={soundtrack} />;
}
