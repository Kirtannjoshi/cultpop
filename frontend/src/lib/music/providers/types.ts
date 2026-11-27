export type MusicProviderName = 'itunes' | 'spotify' | 'youtube';

export interface NormalizedMusicTrack {
  id: string;
  provider: MusicProviderName;
  title: string;
  artistName: string;
  artistId?: string;
  albumName?: string;
  albumId?: string;
  artworkUrl: string | null;
  durationMs: number;
  previewUrl: string | null;
  externalUrl: string | null;
  releaseDate?: string | null;
}

export interface NormalizedMusicAlbum {
  id: string;
  provider: MusicProviderName;
  title: string;
  artistName: string;
  artistId?: string;
  artworkUrl: string | null;
  releaseDate?: string | null;
  trackCount?: number;
  externalUrl: string | null;
  tracks?: NormalizedMusicTrack[];
}

export interface NormalizedMusicArtist {
  id: string;
  provider: MusicProviderName;
  name: string;
  artworkUrl: string | null;
  genres?: string[];
  externalUrl: string | null;
}

export interface MusicProvider {
  name: MusicProviderName;
  searchTracks(query: string, limit?: number): Promise<NormalizedMusicTrack[]>;
  searchAlbums(query: string, limit?: number): Promise<NormalizedMusicAlbum[]>;
  searchArtists(query: string, limit?: number): Promise<NormalizedMusicArtist[]>;
}

