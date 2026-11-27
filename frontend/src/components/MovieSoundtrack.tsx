'use client';

import { useState, useEffect, useRef } from 'react';
import Image from 'next/image';
import { Disc, ExternalLink, Music2, ChevronDown, ChevronUp, Play, Pause } from 'lucide-react';

interface SoundtrackTrack {
  trackNumber: number;
  name: string;
  durationMs: number;
  previewUrl?: string | null;
  externalUrl?: string | null;
}

interface SoundtrackPayload {
  found: boolean;
  soundtrack: {
    albumName: string;
    artistName: string;
    coverUrl: string | null;
    source: 'spotify' | 'itunes';
    spotifyUrl?: string | null;
    spotifyArtistUrl?: string | null;
    itunesUrl?: string | null;
    embedUrl?: string | null;
    releaseDate?: string | null;
    tracks?: SoundtrackTrack[];
  } | null;
}

interface MovieSoundtrackProps {
  movieId?: number | string;
  movieTitle: string;
  releaseYear?: number | string | null;
}

function formatDuration(ms: number) {
  if (!ms || ms <= 0) return '';
  const totalSec = Math.floor(ms / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function MovieSoundtrack({ movieId, movieTitle, releaseYear }: MovieSoundtrackProps) {
  const [data, setData] = useState<SoundtrackPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [coverError, setCoverError] = useState(false);
  const [showTracklist, setShowTracklist] = useState(false);
  const [playingUrl, setPlayingUrl] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    let isCancelled = false;

    async function loadSoundtrack() {
      if (!movieTitle && !movieId) {
        setLoading(false);
        return;
      }

      setLoading(true);
      try {
        const idParam = movieId ? String(movieId) : encodeURIComponent(movieTitle);
        const queryParams = new URLSearchParams();
        if (movieTitle) queryParams.set('title', movieTitle);
        if (releaseYear) queryParams.set('year', String(releaseYear));

        const res = await fetch(`/api/movies/${idParam}/soundtrack?${queryParams.toString()}`);
        if (res.ok) {
          const json: SoundtrackPayload = await res.json();
          if (!isCancelled) {
            setData(json);
          }
        } else {
          if (!isCancelled) setData({ found: false, soundtrack: null });
        }
      } catch {
        if (!isCancelled) setData({ found: false, soundtrack: null });
      } finally {
        if (!isCancelled) setLoading(false);
      }
    }

    loadSoundtrack();

    return () => {
      isCancelled = true;
      if (audioRef.current) {
        audioRef.current.pause();
      }
    };
  }, [movieId, movieTitle, releaseYear]);

  const toggleTrackPreview = (previewUrl?: string | null) => {
    if (!previewUrl) return;
    if (playingUrl === previewUrl) {
      audioRef.current?.pause();
      setPlayingUrl(null);
      return;
    }
    if (audioRef.current) {
      audioRef.current.pause();
    }
    const audio = new Audio(previewUrl);
    audio.volume = 0.6;
    audio.onended = () => setPlayingUrl(null);
    audio.play().catch(() => setPlayingUrl(null));
    audioRef.current = audio;
    setPlayingUrl(previewUrl);
  };

  if (loading) {
    return (
      <div className="w-full max-w-2xl p-4 bg-[var(--surface)] border border-[var(--border-subtle)] rounded-xl flex items-center gap-4 my-6">
        <div className="w-14 h-14 bg-[var(--surface-elevated)] rounded-lg shrink-0" />
        <div className="flex-1 space-y-2">
          <div className="h-4 bg-[var(--surface-elevated)] rounded w-1/3" />
          <div className="h-3 bg-[var(--surface-elevated)] rounded w-1/4" />
        </div>
      </div>
    );
  }

  if (!data || !data.found || !data.soundtrack) {
    return null;
  }

  const ost = data.soundtrack;
  const isSpotify = ost.source === 'spotify';
  const outLink = ost.spotifyUrl || ost.itunesUrl;
  const releaseYearDisplay = ost.releaseDate ? ost.releaseDate.slice(0, 4) : null;
  const composerSpotifyUrl =
    ost.spotifyArtistUrl || `https://open.spotify.com/search/${encodeURIComponent(ost.artistName)}`;
  const composerImdbUrl = `https://www.imdb.com/find/?q=${encodeURIComponent(ost.artistName)}&s=nm`;
  const tracks = ost.tracks || [];

  return (
    <section className="w-full max-w-2xl my-6 space-y-3">
      {/* Section Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Disc size={16} strokeWidth={1.5} className="text-[var(--accent)]" />
          <h3 className="text-sm font-medium text-[var(--text-primary)] font-display">
            Official soundtrack
          </h3>
          {releaseYearDisplay && (
            <span className="text-xs text-[var(--text-muted)] tabular-nums">({releaseYearDisplay})</span>
          )}
        </div>

        <span className="text-[11px] font-medium text-[var(--text-secondary)] bg-[var(--surface)] px-2.5 py-0.5 rounded-full border border-[var(--border-subtle)]">
          {isSpotify ? 'Spotify' : 'Apple Music'}
        </span>
      </div>

      {/* Soundtrack Card */}
      <div className="bg-[var(--surface)] border border-[var(--border-subtle)] rounded-xl p-4 flex flex-col gap-3">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3.5">
          <div className="flex items-center gap-3.5 min-w-0 flex-1">
            {/* Cover Art */}
            <div className="relative w-14 h-14 sm:w-16 sm:h-16 rounded-lg overflow-hidden bg-[var(--surface-elevated)] border border-[var(--border-subtle)] shrink-0">
              {ost.coverUrl && !coverError ? (
                <Image
                  src={ost.coverUrl}
                  alt={ost.albumName}
                  width={80}
                  height={80}
                  unoptimized
                  className="w-full h-full object-cover"
                  onError={() => setCoverError(true)}
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-[var(--text-muted)]">
                  <Music2 size={20} strokeWidth={1.5} />
                </div>
              )}
            </div>

            {/* Album Title & Composer Links */}
            <div className="min-w-0 flex-1 space-y-1">
              <h4 className="text-sm font-medium text-[var(--text-primary)] truncate" title={ost.albumName}>
                {ost.albumName}
              </h4>
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[var(--text-secondary)]">
                <span className="truncate font-medium" title={ost.artistName}>
                  {ost.artistName}
                </span>
                <a
                  href={composerSpotifyUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[11px] text-[var(--accent)] hover:underline inline-flex items-center gap-0.5"
                >
                  <span>Spotify</span>
                  <ExternalLink size={10} />
                </a>
                <a
                  href={composerImdbUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:underline inline-flex items-center gap-0.5"
                >
                  <span>IMDb</span>
                  <ExternalLink size={10} />
                </a>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2 shrink-0">
            {tracks.length > 0 && (
              <button
                type="button"
                onClick={() => setShowTracklist((prev) => !prev)}
                className="h-8 px-3 rounded-lg bg-[var(--surface-elevated)] border border-[var(--border)] text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent)] transition-colors inline-flex items-center gap-1.5 cursor-pointer"
              >
                <span>Tracklist ({tracks.length})</span>
                {showTracklist ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
              </button>
            )}

            {outLink && (
              <a
                href={outLink}
                target="_blank"
                rel="noopener noreferrer"
                className="h-8 px-3 rounded-lg bg-[var(--accent)] text-[var(--accent-foreground)] text-xs font-medium inline-flex items-center gap-1.5 hover:opacity-90 transition-opacity"
              >
                <span>Open album</span>
                <ExternalLink size={12} />
              </a>
            )}
          </div>
        </div>

        {/* Expandable Tracklist */}
        {showTracklist && tracks.length > 0 && (
          <div className="pt-3 border-t border-[var(--border-subtle)] space-y-1 max-h-64 overflow-y-auto pr-1">
            {tracks.map((track) => {
              const isPlaying = Boolean(track.previewUrl && playingUrl === track.previewUrl);
              return (
                <div
                  key={`${track.trackNumber}-${track.name}`}
                  className="flex items-center justify-between gap-3 px-2.5 py-1.5 rounded-lg hover:bg-[var(--surface-elevated)] transition-colors text-xs"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {track.previewUrl ? (
                      <button
                        type="button"
                        onClick={() => toggleTrackPreview(track.previewUrl)}
                        aria-label={isPlaying ? `Pause ${track.name}` : `Preview ${track.name}`}
                        className="w-6 h-6 rounded-full bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center shrink-0 cursor-pointer"
                      >
                        {isPlaying ? <Pause size={11} /> : <Play size={11} />}
                      </button>
                    ) : (
                      <span className="w-6 text-center text-[var(--text-muted)] tabular-nums shrink-0">
                        {track.trackNumber}
                      </span>
                    )}
                    <span className="text-[var(--text-primary)] truncate">{track.name}</span>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {track.durationMs > 0 && (
                      <span className="text-[11px] text-[var(--text-muted)] tabular-nums">
                        {formatDuration(track.durationMs)}
                      </span>
                    )}
                    {track.externalUrl && (
                      <a
                        href={track.externalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[var(--text-muted)] hover:text-[var(--accent)]"
                        title="Open track"
                      >
                        <ExternalLink size={11} />
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Compact Spotify Embed Widget */}
        {ost.embedUrl && (
          <div className="pt-2 border-t border-[var(--border-subtle)]">
            <iframe
              src={ost.embedUrl}
              width="100%"
              height="80"
              frameBorder="0"
              allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
              loading="lazy"
              className="rounded-lg overflow-hidden"
              title={`${ost.albumName} Player`}
            />
          </div>
        )}
      </div>
    </section>
  );
}

export default MovieSoundtrack;
