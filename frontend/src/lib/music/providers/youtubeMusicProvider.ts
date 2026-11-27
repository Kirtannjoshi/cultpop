import {
  MusicProvider,
  NormalizedMusicAlbum,
  NormalizedMusicArtist,
  NormalizedMusicTrack,
} from './types';

export const YouTubeMusicProvider: MusicProvider = {
  name: 'youtube',

  async searchTracks(query: string, limit = 10): Promise<NormalizedMusicTrack[]> {
    const apiKey = process.env.YOUTUBE_API_KEY || process.env.NEXT_PUBLIC_YOUTUBE_API_KEY;
    if (!apiKey) return [];
    try {
      const res = await fetch(
        `https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&videoCategoryId=10&maxResults=${limit}&q=${encodeURIComponent(query)}&key=${apiKey}`,
        { next: { revalidate: 1800 } }
      );
      if (!res.ok) return [];
      const data = await res.json();
      return (data.items || []).map((item: any) => ({
        id: item.id?.videoId || '',
        provider: 'youtube',
        title: item.snippet?.title || 'Track',
        artistName: item.snippet?.channelTitle || 'YouTube Music',
        artworkUrl: item.snippet?.thumbnails?.high?.url || item.snippet?.thumbnails?.default?.url || null,
        durationMs: 0,
        previewUrl: null,
        externalUrl: item.id?.videoId ? `https://music.youtube.com/watch?v=${item.id.videoId}` : null,
        releaseDate: item.snippet?.publishedAt || null,
      }));
    } catch {
      return [];
    }
  },

  async searchAlbums(): Promise<NormalizedMusicAlbum[]> {
    return [];
  },

  async searchArtists(): Promise<NormalizedMusicArtist[]> {
    return [];
  },
};

