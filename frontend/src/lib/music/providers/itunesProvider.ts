import {
  MusicProvider,
  NormalizedMusicAlbum,
  NormalizedMusicArtist,
  NormalizedMusicTrack,
} from './types';

export const iTunesProvider: MusicProvider = {
  name: 'itunes',

  async searchTracks(query: string, limit = 15): Promise<NormalizedMusicTrack[]> {
    try {
      const res = await fetch(
        `https://itunes.apple.com/search?term=${encodeURIComponent(query)}&entity=song&limit=${limit}`,
        { next: { revalidate: 1800 } }
      );
      if (!res.ok) return [];
      const data = await res.json();
      return (data.results || []).map((t: any) => ({
        id: String(t.trackId),
        provider: 'itunes',
        title: t.trackName || 'Untitled Track',
        artistName: t.artistName || 'Unknown Artist',
        artistId: t.artistId ? String(t.artistId) : undefined,
        albumName: t.collectionName || undefined,
        albumId: t.collectionId ? String(t.collectionId) : undefined,
        artworkUrl: t.artworkUrl100 ? t.artworkUrl100.replace('100x100bb', '600x600bb') : null,
        durationMs: Number(t.trackTimeMillis || 0),
        previewUrl: t.previewUrl || null,
        externalUrl: t.trackViewUrl || null,
        releaseDate: t.releaseDate || null,
      }));
    } catch {
      return [];
    }
  },

  async searchAlbums(query: string, limit = 12): Promise<NormalizedMusicAlbum[]> {
    try {
      const res = await fetch(
        `https://itunes.apple.com/search?term=${encodeURIComponent(query)}&entity=album&limit=${limit}`,
        { next: { revalidate: 1800 } }
      );
      if (!res.ok) return [];
      const data = await res.json();
      return (data.results || []).map((a: any) => ({
        id: String(a.collectionId),
        provider: 'itunes',
        title: a.collectionName || 'Untitled Album',
        artistName: a.artistName || 'Unknown Artist',
        artistId: a.artistId ? String(a.artistId) : undefined,
        artworkUrl: a.artworkUrl100 ? a.artworkUrl100.replace('100x100bb', '600x600bb') : null,
        releaseDate: a.releaseDate || null,
        trackCount: Number(a.trackCount || 0),
        externalUrl: a.collectionViewUrl || null,
      }));
    } catch {
      return [];
    }
  },

  async searchArtists(query: string, limit = 10): Promise<NormalizedMusicArtist[]> {
    try {
      const res = await fetch(
        `https://itunes.apple.com/search?term=${encodeURIComponent(query)}&entity=musicArtist&limit=${limit}`,
        { next: { revalidate: 1800 } }
      );
      if (!res.ok) return [];
      const data = await res.json();
      return (data.results || []).map((ar: any) => ({
        id: String(ar.artistId),
        provider: 'itunes',
        name: ar.artistName || 'Unknown Artist',
        artworkUrl: null,
        genres: ar.primaryGenreName ? [ar.primaryGenreName] : [],
        externalUrl: ar.artistLinkUrl || null,
      }));
    } catch {
      return [];
    }
  },
};

