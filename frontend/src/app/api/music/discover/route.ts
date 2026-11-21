import { NextRequest, NextResponse } from 'next/server';
import { getNormalizedNewReleases } from '@/lib/services/musicReleaseService';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const forceRefresh = searchParams.get('refresh') === 'true';

    const payload = await getNormalizedNewReleases(forceRefresh);

    // Map payload into backward-compatible properties for UI components
    const legacyAlbums = payload.newAlbums.map((item) => ({
      collectionId: item.id,
      collectionName: item.title,
      artistName: item.artist,
      artworkUrl: item.artwork,
      releaseDate: item.releaseDate,
      primaryGenreName: item.genre,
      collectionViewUrl: item.externalUrl,
      previewUrl: item.previewUrl,
    }));

    const legacyArtists = payload.featuredArtists.map((artist) => ({
      id: artist.id,
      name: artist.name,
      avatar: artist.avatar,
    }));

    return NextResponse.json({
      notableReleases: payload.notableReleases,
      newSongs: payload.newSongs,
      newAlbums: payload.newAlbums,
      newSoundtracks: payload.newSoundtracks,
      indianReleases: payload.indianReleases,
      youtubeCharts: payload.youtubeCharts,
      spotifyCharts: payload.spotifyCharts,
      trending: payload.trending,
      featuredArtists: payload.featuredArtists,
      diagnostics: payload.diagnostics,

      // Backward compatibility fields
      dailyUpdates: legacyAlbums.slice(0, 12),
      weeklyUpdates: payload.newSoundtracks.map((item) => ({
        collectionId: item.id,
        collectionName: item.title,
        artistName: item.artist,
        artworkUrl: item.artwork,
        releaseDate: item.releaseDate,
        primaryGenreName: 'Soundtrack',
        collectionViewUrl: item.externalUrl,
        previewUrl: item.previewUrl,
      })),
      algorithmicSuggestions: payload.newSongs.map((item) => ({
        collectionId: item.id,
        collectionName: item.title,
        artistName: item.artist,
        artworkUrl: item.artwork,
        releaseDate: item.releaseDate,
        primaryGenreName: item.genre,
        collectionViewUrl: item.externalUrl,
        previewUrl: item.previewUrl,
      })),
      trendingAlbums: legacyAlbums,
      topArtists: legacyArtists,
      cachedAt: payload.cachedAt,
    });
  } catch (error: any) {
    console.error('Discover Music API error:', error);
    return NextResponse.json({ error: error.message || 'Server error' }, { status: 500 });
  }
}