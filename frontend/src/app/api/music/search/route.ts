import { NextRequest, NextResponse } from 'next/server';

const toHighResArtwork = (url?: string | null) => {
  if (!url) return null;
  return url
    .replace('100x100bb.jpg', '600x600bb.jpg')
    .replace('200x200bb.jpg', '600x600bb.jpg')
    .replace('400x400bb.jpg', '600x600bb.jpg');
};

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get('q') || '';
    if (!q.trim()) {
      return NextResponse.json({ results: [], albums: [], artists: [] });
    }

    const [albumRes, artistRes] = await Promise.all([
      fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(q)}&entity=album&limit=12`, {
        headers: { 'User-Agent': 'Mozilla/5.0' }
      }),
      fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(q)}&entity=allArtist&limit=12`, {
        headers: { 'User-Agent': 'Mozilla/5.0' }
      })
    ]);

    const albums = albumRes.ok
      ? ((await albumRes.json()).results || [])
          .filter((album: any) => album.collectionId)
          .map((album: any) => ({
            id: album.collectionId,
            title: album.collectionName,
            artistName: album.artistName,
            artworkUrl: toHighResArtwork(album.artworkUrl100),
            releaseDate: album.releaseDate,
            primaryGenreName: album.primaryGenreName,
            kind: 'album' as const,
            artistId: album.artistId ? String(album.artistId) : undefined,
          }))
      : [];

    const artists = artistRes.ok
      ? ((await artistRes.json()).results || [])
          .filter((artist: any) => artist.artistId && artist.artistName)
          .map((artist: any) => ({
            id: String(artist.artistId),
            title: artist.artistName,
            artistName: artist.primaryGenreName || 'Artist',
            artworkUrl: toHighResArtwork(artist.artworkUrl100),
            kind: 'artist' as const,
            primaryGenreName: artist.primaryGenreName,
          }))
      : [];

    return NextResponse.json({
      results: albums,
      albums,
      artists,
    });
  } catch (error: any) {
    console.error('Music Search API error:', error);
    return NextResponse.json({ results: [], albums: [], artists: [] });
  }
}