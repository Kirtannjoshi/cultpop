import {
  MusicProvider,
  NormalizedMusicAlbum,
  NormalizedMusicArtist,
  NormalizedMusicTrack,
} from './types';

async function getSpotifyToken(): Promise<string | null> {
  const clientId = process.env.SPOTIFY_CLIENT_ID || process.env.NEXT_PUBLIC_SPOTIFY_CLIENT_ID;
  const clientSecret = process.env.SPOTIFY_CLIENT_SECRET;
  if (!clientId || !clientSecret) return null;
  try {
    const res = await fetch('https://accounts.spotify.com/api/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Authorization: 'Basic ' + Buffer.from(`${clientId}:${clientSecret}`).toString('base64'),
      },
      body: 'grant_type=client_credentials',
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data.access_token || null;
  } catch {
    return null;
  }
}

export const SpotifyProvider: MusicProvider = {
  name: 'spotify',

  async searchTracks(query: string, limit = 15): Promise<NormalizedMusicTrack[]> {
    const token = await getSpotifyToken();
    if (!token) return [];
    try {
      const res = await fetch(
        `https://api.spotify.com/v1/search?q=${encodeURIComponent(query)}&type=track&limit=${limit}`,
        { headers: { Authorization: `Bearer ${token}` }, cache: 'no-store' }
      );
      if (!res.ok) return [];
      const data = await res.json();
      return (data.tracks?.items || []).map((t: any) => ({
        id: t.id,
        provider: 'spotify',
        title: t.name,
        artistName: t.artists?.map((a: any) => a.name).join(', ') || 'Unknown Artist',
        artistId: t.artists?.[0]?.id,
        albumName: t.album?.name,
        albumId: t.album?.id,
        artworkUrl: t.album?.images?.[0]?.url || null,
        durationMs: Number(t.duration_ms || 0),
        previewUrl: t.preview_url || null,
        externalUrl: t.external_urls?.spotify || null,
        releaseDate: t.album?.release_date || null,
      }));
    } catch {
      return [];
    }
  },

  async searchAlbums(query: string, limit = 12): Promise<NormalizedMusicAlbum[]> {
    const token = await getSpotifyToken();
    if (!token) return [];
    try {
      const res = await fetch(
        `https://api.spotify.com/v1/search?q=${encodeURIComponent(query)}&type=album&limit=${limit}`,
        { headers: { Authorization: `Bearer ${token}` }, cache: 'no-store' }
      );
      if (!res.ok) return [];
      const data = await res.json();
      return (data.albums?.items || []).map((a: any) => ({
        id: a.id,
        provider: 'spotify',
        title: a.name,
        artistName: a.artists?.map((ar: any) => ar.name).join(', ') || 'Unknown Artist',
        artistId: a.artists?.[0]?.id,
        artworkUrl: a.images?.[0]?.url || null,
        releaseDate: a.release_date || null,
        trackCount: Number(a.total_tracks || 0),
        externalUrl: a.external_urls?.spotify || null,
      }));
    } catch {
      return [];
    }
  },

  async searchArtists(query: string, limit = 10): Promise<NormalizedMusicArtist[]> {
    const token = await getSpotifyToken();
    if (!token) return [];
    try {
      const res = await fetch(
        `https://api.spotify.com/v1/search?q=${encodeURIComponent(query)}&type=artist&limit=${limit}`,
        { headers: { Authorization: `Bearer ${token}` }, cache: 'no-store' }
      );
      if (!res.ok) return [];
      const data = await res.json();
      return (data.artists?.items || []).map((ar: any) => ({
        id: ar.id,
        provider: 'spotify',
        name: ar.name,
        artworkUrl: ar.images?.[0]?.url || null,
        genres: ar.genres || [],
        externalUrl: ar.external_urls?.spotify || null,
      }));
    } catch {
      return [];
    }
  },
};

