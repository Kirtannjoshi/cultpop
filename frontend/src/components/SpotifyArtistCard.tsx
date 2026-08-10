'use client';

import { useState, useEffect, useRef } from 'react';
import { useSession, signIn } from 'next-auth/react';

// ─── Types ────────────────────────────────────────────────────────────────────
interface SpotifyTrack {
  id: string;
  name: string;
  album: string;
  albumArt: string | null;
  durationMs: number;
  previewUrl: string | null;
  spotifyUrl: string;
}

interface SpotifyAlbum {
  id: string;
  name: string;
  art: string | null;
  releaseDate: string;
  type: string;
  spotifyUrl: string;
}

interface SpotifyArtistData {
  artist: {
    id: string;
    name: string;
    image: string | null;
    genres: string[];
    popularity: number;
    followers: number;
    spotifyUrl: string;
    spotifyUri: string;
  };
  topTracks: SpotifyTrack[];
  albums: SpotifyAlbum[];
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
function formatDuration(ms: number) {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function formatFollowers(n: number) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(0)}K`;
  return String(n);
}

// ─── Mini audio preview player ────────────────────────────────────────────────
function PreviewPlayer({
  previewUrl,
  trackName,
  isPlaying,
  onPlay,
}: {
  previewUrl: string;
  trackName: string;
  isPlaying: boolean;
  onPlay: () => void;
}) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!audioRef.current) {
      audioRef.current = new Audio(previewUrl);
      audioRef.current.ontimeupdate = () => {
        if (audioRef.current) {
          setProgress((audioRef.current.currentTime / audioRef.current.duration) * 100 || 0);
        }
      };
      audioRef.current.onended = () => setProgress(0);
    }
  }, [previewUrl]);

  useEffect(() => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.currentTime = 0;
      audioRef.current.play().catch(() => {});
    } else {
      audioRef.current.pause();
      setProgress(0);
    }
    return () => {
      if (audioRef.current && isPlaying) {
        audioRef.current.pause();
      }
    };
  }, [isPlaying]);

  return (
    <button
      onClick={onPlay}
      title={isPlaying ? 'Stop preview' : `Play 30s preview: ${trackName}`}
      className="relative w-7 h-7 flex-shrink-0 flex items-center justify-center rounded-full bg-[#1DB954]/20 hover:bg-[#1DB954]/40 border border-[#1DB954]/40 transition-all group cursor-pointer"
    >
      {/* Progress ring */}
      {isPlaying && (
        <svg className="absolute inset-0 w-7 h-7 -rotate-90" viewBox="0 0 28 28">
          <circle
            cx="14" cy="14" r="12"
            fill="none" stroke="#1DB954" strokeWidth="1.5"
            strokeDasharray={`${(progress / 100) * 75.4} 75.4`}
            strokeLinecap="round"
          />
        </svg>
      )}
      {isPlaying ? (
        <span className="w-2 h-2 flex gap-0.5">
          <span className="w-[3px] h-2 bg-[#1DB954] rounded-sm" />
          <span className="w-[3px] h-2 bg-[#1DB954] rounded-sm" />
        </span>
      ) : (
        <svg viewBox="0 0 12 12" className="w-3 h-3 fill-[#1DB954] ml-0.5">
          <path d="M2 1.5l8 4.5-8 4.5V1.5z" />
        </svg>
      )}
    </button>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────
export default function SpotifyArtistCard({ artistName }: { artistName: string }) {
  const { data: session } = useSession();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [playingTrackId, setPlayingTrackId] = useState<string | null>(null);
  const [ytMusicUrl, setYtMusicUrl] = useState<string>('');
  const [ytVideos, setYtVideos] = useState<any[]>([]);
  const [expanded, setExpanded] = useState(false);
  const [savedToSpotify, setSavedToSpotify] = useState(false);

  // Fetch artist data
  useEffect(() => {
    if (!artistName) return;
    setLoading(true);
    setError(null);
    fetch(`/api/spotify/artist?name=${encodeURIComponent(artistName)}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.error) throw new Error(d.error);
        setData(d);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));

    // Fetch YouTube Music search results and videos in parallel
    fetch(`/api/youtube/music?artist=${encodeURIComponent(artistName)}`)
      .then((r) => r.json())
      .then((d) => {
        setYtMusicUrl(d.searchUrl || '');
        setYtVideos(d.videos || []);
      })
      .catch(() => {});
  }, [artistName]);

  // Stop playback when track changes
  const handlePlay = (trackId: string) => {
    setPlayingTrackId((prev) => (prev === trackId ? null : trackId));
  };

  // Save artist to Spotify library (requires user to be signed in with Spotify)
  const handleSaveToSpotify = async () => {
    if (!session || session.provider !== 'spotify') {
      signIn('spotify');
      return;
    }
    if (!data?.artist?.id) return;
    try {
      const res = await fetch(`https://api.spotify.com/v1/me/following?type=artist&ids=${data.artist.id}`, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${session.accessToken}`,
          'Content-Type': 'application/json',
        },
      });
      if (res.ok || res.status === 204) {
        setSavedToSpotify(true);
        setTimeout(() => setSavedToSpotify(false), 3000);
      }
    } catch {
      // Silently fail — user still sees the deep-link button
    }
  };

  if (loading) {
    return (
      <div className="mt-6 bg-[#0d0d0d] border border-white/5 rounded-xl p-5 flex items-center gap-4 animate-pulse">
        <div className="w-16 h-16 rounded-full bg-white/10 flex-shrink-0" />
        <div className="flex flex-col gap-2 flex-grow">
          <div className="h-3 bg-white/10 rounded w-1/3" />
          <div className="h-2 bg-white/5 rounded w-1/2" />
        </div>
      </div>
    );
  }

  if (error) {
    const isPremiumError = error.includes('Active premium') || error.includes('403');
    return (
      <div className="mt-6 bg-gradient-to-br from-[#1e1414] via-[#0d0d0d] to-[#0d0d0d] border border-red-500/15 rounded-xl p-5 shadow-lg">
        <div className="flex items-start gap-4">
          <div className="w-10 h-10 rounded-full bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-400 flex-shrink-0 text-sm">
            ⚠️
          </div>
          <div className="flex-grow min-w-0">
            <h4 className="text-xs font-black text-white uppercase tracking-widest">Soundtrack Integration Limited</h4>
            <p className="text-[11px] text-white/50 mt-1.5 leading-relaxed">
              {isPremiumError
                ? "The Spotify Developer App owner must have an active Spotify Premium subscription to allow live API calls. You can still search for the artist directly:"
                : `Error fetching live Spotify data: ${error}`}
            </p>
            <div className="flex gap-2 mt-4 flex-wrap">
              <a
                href={`https://open.spotify.com/search/${encodeURIComponent(artistName)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 px-3 py-1.5 bg-[#1DB954] hover:bg-[#1DB954]/80 text-black font-bold text-[9px] uppercase tracking-widest rounded-full transition-colors cursor-pointer"
              >
                Search Spotify
              </a>
              <a
                href={ytMusicUrl || `https://music.youtube.com/search?q=${encodeURIComponent(artistName)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 px-3 py-1.5 bg-[#FF0000]/10 hover:bg-[#FF0000]/20 border border-[#FF0000]/30 text-[#FF0000] font-bold text-[9px] uppercase tracking-widest rounded-full transition-colors cursor-pointer"
              >
                YouTube Music
              </a>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!data) return null;

  if (data.fallback) {
    return (
      <div className="mt-6 bg-gradient-to-br from-[#1a0d0d] via-[#0d0d0d] to-[#0d0d0d] border border-[#FF0000]/15 rounded-xl overflow-hidden shadow-lg animate-fadeIn text-white">
        {/* Header */}
        <div className="flex items-center gap-4 p-5 border-b border-white/5">
          <div className="w-12 h-12 rounded-full bg-[#FF0000]/10 flex items-center justify-center text-[#FF0000] border border-[#FF0000]/30 flex-shrink-0 shadow-lg shadow-[#FF0000]/5 text-xl">
            🔴
          </div>
          <div className="flex-grow min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-base font-black text-white leading-tight">{artistName}</h3>
              <span className="text-[9px] uppercase font-bold tracking-widest text-[#FF0000] bg-[#FF0000]/10 px-2 py-0.5 rounded-full border border-[#FF0000]/20">
                YouTube Music Fallback
              </span>
            </div>
            <p className="text-[10px] text-white/40 mt-1">
              Spotify API is locked (Premium sync pending). Switched to YouTube Music.
            </p>
          </div>
          <div className="hidden sm:flex flex-col items-end gap-0.5 flex-shrink-0">
            <span className="text-[8px] text-white/30 uppercase font-bold tracking-widest">Soundtrack</span>
            <span className="text-[8px] text-white/20">via YouTube</span>
          </div>
        </div>

        {/* Tracks List */}
        {ytVideos.length > 0 ? (
          <div className="p-5 space-y-1">
            <h4 className="text-[9px] font-black uppercase tracking-widest text-white/30 mb-3">
              Official Tracks & Music Videos
            </h4>
            {ytVideos.map((video: any, idx: number) => (
              <a
                key={video.videoId}
                href={video.ytMusicUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 py-2.5 px-2.5 rounded-lg hover:bg-white/5 transition-colors group cursor-pointer"
              >
                {/* Video thumbnail */}
                <div className="w-14 aspect-video flex-shrink-0 rounded bg-white/5 overflow-hidden relative border border-white/5 group-hover:border-[#FF0000]/40 transition-colors">
                  {video.thumbnail ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={video.thumbnail} alt={video.title} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-xs text-white/25">📺</div>
                  )}
                  {/* Play icon overlay on hover */}
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <svg viewBox="0 0 24 24" className="w-5 h-5 fill-[#FF0000]">
                      <path d="M8 5v14l11-7z" />
                    </svg>
                  </div>
                </div>

                {/* Track number */}
                <span className="text-[10px] text-white/20 w-4 text-right flex-shrink-0">{idx + 1}</span>

                {/* Video info */}
                <div className="flex-grow min-w-0">
                  <span className="text-xs font-semibold text-white/90 group-hover:text-[#FF0000] transition-colors block truncate">
                    {video.title?.replace(/&quot;/g, '"')?.replace(/&#39;/g, "'") || 'Official Track'}
                  </span>
                  <p className="text-[9px] text-white/30 truncate mt-0.5">{video.channelTitle}</p>
                </div>

                {/* External link icon */}
                <svg viewBox="0 0 24 24" className="w-4 h-4 fill-white/20 group-hover:fill-white/50 transition-colors flex-shrink-0">
                  <path d="M19 19H5V5h7V3H5c-1.11 0-2 .9-2 2v14c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2v-7h-2v7zM14 3v2h3.59l-9.83 9.83 1.41 1.41L19 6.41V10h2V3h-7z" />
                </svg>
              </a>
            ))}
          </div>
        ) : (
          <div className="p-8 text-center text-xs text-white/35 italic">
            No music videos found for this artist. Use the direct search link below.
          </div>
        )}

        {/* CTA footer */}
        <div className="flex items-center gap-2 px-5 py-3.5 border-t border-white/5 bg-black/20 flex-wrap">
          <a
            href={ytMusicUrl || `https://music.youtube.com/search?q=${encodeURIComponent(artistName)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 px-4 py-2 bg-[#FF0000] hover:bg-[#FF0000]/80 text-white font-bold text-[10px] uppercase tracking-widest rounded-full transition-colors cursor-pointer"
          >
            <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-white">
              <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
            </svg>
            Open in YouTube Music
          </a>
          <a
            href={`https://open.spotify.com/search/${encodeURIComponent(artistName)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 px-4 py-2 bg-transparent hover:bg-white/5 border border-white/10 text-white/70 hover:text-white font-bold text-[10px] uppercase tracking-widest rounded-full transition-colors cursor-pointer"
          >
            Search on Spotify
          </a>
          <span className="ml-auto text-[8px] text-white/15 uppercase tracking-widest hidden sm:block">
            ⚡ Powered by YouTube Data API
          </span>
        </div>
      </div>
    );
  }

  const { artist, topTracks, albums } = data;
  const tracksWithPreview = topTracks.filter((t: any) => t.previewUrl);
  const displayTracks = expanded ? topTracks : topTracks.slice(0, 3);

  return (
    <div className="mt-6 bg-gradient-to-br from-[#0d1a0f] via-[#0d0d0d] to-[#0d0d0d] border border-[#1DB954]/15 rounded-xl overflow-hidden">
      {/* Header */}
      <div className="flex items-center gap-4 p-5 border-b border-white/5">
        {/* Artist image */}
        <div className="relative flex-shrink-0">
          {artist.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={artist.image}
              alt={artist.name}
              className="w-16 h-16 rounded-full object-cover border-2 border-[#1DB954]/30 shadow-lg shadow-[#1DB954]/10"
            />
          ) : (
            <div className="w-16 h-16 rounded-full bg-[#1DB954]/10 flex items-center justify-center text-2xl">
              🎵
            </div>
          )}
          {/* Spotify dot */}
          <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-[#1DB954] rounded-full flex items-center justify-center shadow-lg">
            <svg viewBox="0 0 24 24" className="w-3 h-3 fill-black">
              <path d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z" />
            </svg>
          </div>
        </div>

        {/* Artist info */}
        <div className="flex-grow min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="text-base font-black text-white leading-tight">{artist.name}</h3>
            {artist.genres.map((g: string) => (
              <span key={g} className="text-[9px] uppercase font-bold tracking-widest text-[#1DB954] bg-[#1DB954]/10 px-2 py-0.5 rounded-full border border-[#1DB954]/20">
                {g}
              </span>
            ))}
          </div>
          {artist.followers && (
            <p className="text-[10px] text-white/40 mt-0.5">
              {formatFollowers(artist.followers)} followers
            </p>
          )}
          {/* Popularity bar */}
          <div className="flex items-center gap-2 mt-1.5">
            <span className="text-[9px] text-white/30 uppercase tracking-wider">Popularity</span>
            <div className="flex-grow h-1 bg-white/10 rounded-full overflow-hidden max-w-[80px]">
              <div
                className="h-full bg-[#1DB954] rounded-full transition-all duration-1000"
                style={{ width: `${artist.popularity}%` }}
              />
            </div>
            <span className="text-[9px] text-[#1DB954] font-bold">{artist.popularity}</span>
          </div>
        </div>

        {/* Label */}
        <div className="hidden sm:flex flex-col items-end gap-0.5 flex-shrink-0">
          <span className="text-[8px] text-white/30 uppercase font-bold tracking-widest">Soundtrack</span>
          <span className="text-[8px] text-white/20">via Spotify</span>
        </div>
      </div>

      {/* Top Tracks */}
      {topTracks.length > 0 && (
        <div className="p-5 space-y-1">
          <h4 className="text-[9px] font-black uppercase tracking-widest text-white/30 mb-3">
            Top Tracks {tracksWithPreview.length > 0 && <span className="text-[#1DB954]">· {tracksWithPreview.length} with preview</span>}
          </h4>
          {displayTracks.map((track: any, idx: number) => (
            <div
              key={track.id}
              className="flex items-center gap-3 py-2 px-2 rounded-lg hover:bg-white/5 transition-colors group"
            >
              {/* Album art */}
              <div className="w-8 h-8 flex-shrink-0 rounded bg-white/5 overflow-hidden">
                {track.albumArt ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={track.albumArt} alt={track.album} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-[10px]">🎵</div>
                )}
              </div>

              {/* Track number */}
              <span className="text-[10px] text-white/20 w-4 text-right flex-shrink-0">{idx + 1}</span>

              {/* Track info */}
              <div className="flex-grow min-w-0">
                <a
                  href={track.spotifyUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-semibold text-white/90 hover:text-[#1DB954] transition-colors block truncate"
                >
                  {track.name}
                </a>
                <p className="text-[9px] text-white/30 truncate">{track.album}</p>
              </div>

              {/* Duration */}
              <span className="text-[9px] text-white/30 flex-shrink-0">{formatDuration(track.durationMs)}</span>

              {/* Preview player */}
              {track.previewUrl ? (
                <PreviewPlayer
                  previewUrl={track.previewUrl}
                  trackName={track.name}
                  isPlaying={playingTrackId === track.id}
                  onPlay={() => handlePlay(track.id)}
                />
              ) : (
                <div className="w-7 h-7 flex-shrink-0 flex items-center justify-center rounded-full bg-white/5 border border-white/10">
                  <span className="text-[8px] text-white/20">—</span>
                </div>
              )}
            </div>
          ))}

          {topTracks.length > 3 && (
            <button
              onClick={() => setExpanded(!expanded)}
              className="text-[9px] text-white/30 hover:text-[#1DB954] uppercase tracking-widest font-bold mt-1 pl-2 cursor-pointer transition-colors"
            >
              {expanded ? '▲ Show less' : `▼ Show ${topTracks.length - 3} more tracks`}
            </button>
          )}
        </div>
      )}

      {/* Albums strip */}
      {albums.length > 0 && (
        <div className="px-5 pb-4">
          <h4 className="text-[9px] font-black uppercase tracking-widest text-white/30 mb-2">Albums & Singles</h4>
          <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
            {albums.map((album: any) => (
              <a
                key={album.id}
                href={album.spotifyUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-shrink-0 w-20 group"
                title={album.name}
              >
                <div className="w-20 h-20 rounded-md overflow-hidden bg-white/5 border border-white/5 group-hover:border-[#1DB954]/40 transition-colors">
                  {album.art ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={album.art} alt={album.name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-xl">🎵</div>
                  )}
                </div>
                <p className="text-[8px] text-white/50 group-hover:text-white/80 mt-1 truncate leading-tight transition-colors">
                  {album.name}
                </p>
                <p className="text-[7px] text-white/20">
                  {album.releaseDate?.split('-')[0]}
                </p>
              </a>
            ))}
          </div>
        </div>
      )}

      {/* CTA row */}
      <div className="flex items-center gap-2 px-5 py-3 border-t border-white/5 bg-black/20 flex-wrap">
        {/* Open in Spotify */}
        <a
          href={artist.spotifyUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-1.5 px-3 py-1.5 bg-[#1DB954] hover:bg-[#1DB954]/80 text-black font-bold text-[10px] uppercase tracking-widest rounded-full transition-colors"
        >
          <svg viewBox="0 0 24 24" className="w-3 h-3 fill-black">
            <path d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z" />
          </svg>
          Open in Spotify
        </a>

        {/* Follow on Spotify */}
        <button
          onClick={handleSaveToSpotify}
          className={`flex items-center gap-1.5 px-3 py-1.5 border font-bold text-[10px] uppercase tracking-widest rounded-full transition-all cursor-pointer ${
            savedToSpotify
              ? 'border-[#1DB954] text-[#1DB954] bg-[#1DB954]/10'
              : 'border-white/20 text-white/60 hover:border-[#1DB954] hover:text-[#1DB954]'
          }`}
        >
          {savedToSpotify ? '✓ Following' : '+ Follow Artist'}
        </button>

        {/* YouTube Music */}
        {ytMusicUrl && (
          <a
            href={ytMusicUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 px-3 py-1.5 bg-[#FF0000]/10 hover:bg-[#FF0000]/20 border border-[#FF0000]/30 text-[#FF0000] font-bold text-[10px] uppercase tracking-widest rounded-full transition-colors"
          >
            <svg viewBox="0 0 24 24" className="w-3 h-3 fill-[#FF0000]">
              <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
            </svg>
            YouTube Music
          </a>
        )}

        <span className="ml-auto text-[8px] text-white/15 uppercase tracking-widest hidden sm:block">
          🎵 Powered by Spotify
        </span>
      </div>
    </div>
  );
}
