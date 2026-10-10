import { NextRequest, NextResponse } from 'next/server';
import { fetchGameDetails } from '@/lib/igdb';
import { mapGameToMediaItem } from '@/types/media';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    if (!id) {
      return NextResponse.json({ error: 'Game ID is required' }, { status: 400 });
    }

    const game = await fetchGameDetails(id);
    if (!game) {
      return NextResponse.json({ error: 'Game not found on IGDB' }, { status: 404 });
    }

    // Resolve official game soundtrack link on iTunes
    let soundtrack = null;
    try {
      const stUrl = `https://itunes.apple.com/search?term=${encodeURIComponent(game.name + ' Original Game Soundtrack')}&entity=album&limit=1`;
      const res = await fetch(stUrl);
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

    const mediaItem = mapGameToMediaItem(game);

    return NextResponse.json({
      game: {
        ...mediaItem,
        ...game,
      },
      mediaItem,
      soundtrack,
    });
  } catch (error: any) {
    console.error('Game detail API error:', error);
    return NextResponse.json({ error: error.message || 'Server error' }, { status: 500 });
  }
}
