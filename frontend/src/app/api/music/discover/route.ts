import { NextRequest, NextResponse } from 'next/server';

const toHighResArtwork = (url?: string | null) => {
  if (!url) return null;
  return url
    .replace('100x100bb.jpg', '600x600bb.jpg')
    .replace('200x200bb.jpg', '600x600bb.jpg')
    .replace('400x400bb.jpg', '600x600bb.jpg')
    .replace('1000x1000bb.jpg', '1000x1000bb.jpg');
};

const formatReleaseDate = (value?: string | null) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.getFullYear().toString();
};

const buildFallbackAvatar = () =>
  `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600"><rect width="600" height="600" fill="#18181b"/><circle cx="300" cy="260" r="120" fill="#3f3f46"/><rect x="140" y="420" width="320" height="180" rx="90" fill="#3f3f46"/></svg>`)}`;

const normalizeSeeds = (value?: string | null) =>
  (value || '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, 6);

async function fetchAlbums(term: string, limit: number, offset: number) {
  const url = `https://itunes.apple.com/search?term=${encodeURIComponent(term)}&entity=album&limit=${limit}&offset=${offset}`;
  const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } });

  if (!res.ok) return [];
  const data = await res.json();
  return (data.results || [])
    .filter((album: any) => album.collectionId && album.artworkUrl100)
    .map((album: any) => ({
      collectionId: album.collectionId,
      collectionName: album.collectionName,
      artistName: album.artistName,
      artworkUrl: toHighResArtwork(album.artworkUrl100),
      releaseDate: formatReleaseDate(album.releaseDate),
      primaryGenreName: album.primaryGenreName,
      collectionViewUrl: album.collectionViewUrl,
    }));
}

async function fetchArtists(term: string, limit: number) {
  const url = `https://itunes.apple.com/search?term=${encodeURIComponent(term)}&entity=allArtist&limit=${limit}`;
  const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } });

  if (!res.ok) return [];
  const data = await res.json();
  return (data.results || [])
    .filter((artist: any) => artist.artistId && artist.artistName)
    .map((artist: any) => ({
      id: String(artist.artistId),
      name: artist.artistName,
      avatar: toHighResArtwork(artist.artworkUrl100) || buildFallbackAvatar(),
    }));
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = 12;
    const offset = (page - 1) * limit;
    const seeds = normalizeSeeds(searchParams.get('seed'));

    const queryTerms = [...new Set([...seeds, 'soundtrack', 'cinematic', 'pop', 'hip hop', 'indie', 'jazz', 'electronic', 'classical', 'afrobeats', 'rnb', 'latin'])].slice(0, 8);

    const [dailyData, weeklyData, algorithmicData, artistData] = await Promise.all([
      Promise.all(queryTerms.map((term) => fetchAlbums(term, 4, offset))),
      Promise.all(['new release', 'soundtrack', 'cinematic'].map((term) => fetchAlbums(term, 4, offset))),
      Promise.all((seeds.length ? seeds : ['cinematic', 'soundtrack']).map((term) => fetchAlbums(term, 4, offset))),
      Promise.all(queryTerms.map((term) => fetchArtists(term, 4))),
    ]);

    const dailyUpdates = [...new Map(dailyData.flat().map((item) => [item.collectionId, item])).values()].slice(0, 12);
    const weeklyUpdates = [...new Map(weeklyData.flat().map((item) => [item.collectionId, item])).values()].slice(0, 12);
    const algorithmicSuggestions = [...new Map(algorithmicData.flat().map((item) => [item.collectionId, item])).values()].slice(0, 12);
    const featuredArtists = [...new Map(artistData.flat().map((artist) => [artist.id, artist])).values()].slice(0, 24);

    return NextResponse.json({
      dailyUpdates,
      weeklyUpdates,
      algorithmicSuggestions,
      featuredArtists,
      trendingAlbums: dailyUpdates,
      topArtists: featuredArtists,
    });
  } catch (error: any) {
    console.error('Discover Music API error:', error);
    return NextResponse.json({ error: error.message || 'Server error' }, { status: 500 });
  }
}