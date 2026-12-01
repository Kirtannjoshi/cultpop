'use client';

import { useState, useEffect, useRef } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { Play, Pause, Disc, ExternalLink, Clock, Music2 } from 'lucide-react';
import { BackButton } from '@/components/BackButton';

interface TrackDetail {
  trackId: number;
  trackName: string;
  artistName: string;
  artistId?: number;
  collectionName?: string;
  collectionId?: number;
  artworkUrl100?: string;
  previewUrl?: string;
  trackViewUrl?: string;
  trackTimeMillis?: number;
  releaseDate?: string;
  primaryGenreName?: string;
}

function formatDuration(ms?: number) {
  if (!ms || ms <= 0) return '—';
  const totalSec = Math.floor(ms / 1000);
  return `${Math.floor(totalSec / 60)}:${(totalSec % 60).toString().padStart(2, '0')}`;
}

export default function MusicTrackPage() {
  const params = useParams();
  const id = params?.id;
  const [track, setTrack] = useState<TrackDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [playing, setPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    fetch(`https://itunes.apple.com/lookup?id=${encodeURIComponent(String(id))}&entity=song`)
      .then((r) => (r.ok ? r.json() : { results: [] }))
      .then((d) => {
        const hit = (d.results || []).find((r: any) => r.wrapperType === 'track') || d.results?.[0] || null;
        setTrack(hit);
      })
      .catch(() => setTrack(null))
      .finally(() => setLoading(false));

    return () => {
      audioRef.current?.pause();
    };
  }, [id]);

  const togglePlay = () => {
    if (!track?.previewUrl) return;
    if (playing) {
      audioRef.current?.pause();
      setPlaying(false);
      return;
    }
    const audio = new Audio(track.previewUrl);
    audio.volume = 0.7;
    audio.onended = () => setPlaying(false);
    audio.play().catch(() => setPlaying(false));
    audioRef.current = audio;
    setPlaying(true);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[var(--background)] flex items-center justify-center">
        <div className="w-7 h-7 rounded-full border-2 border-t-[var(--accent)] border-[var(--border)] animate-spin" />
      </div>
    );
  }

  if (!track) {
    return (
      <div className="min-h-screen bg-[var(--background)] flex flex-col items-center justify-center gap-3 text-center p-6">
        <Music2 size={28} strokeWidth={1.5} className="text-[var(--text-muted)]" />
        <p className="text-sm text-[var(--text-secondary)]">Track not found</p>
        <BackButton label="Back to Music" href="/explore?tab=music" />
      </div>
    );
  }

  const art = track.artworkUrl100 ? track.artworkUrl100.replace('100x100bb', '600x600bb') : null;

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--text-primary)] pb-24">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        <BackButton label="Back" />

        <div className="p-6 rounded-[14px] bg-[var(--surface)] border border-[var(--border-subtle)] flex flex-col sm:flex-row gap-6 items-start sm:items-center">
          <div className="w-40 h-40 rounded-[10px] overflow-hidden bg-[var(--surface-elevated)] border border-[var(--border)] shrink-0">
            {art ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img src={art} alt={track.trackName} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-[var(--text-muted)]">
                <Disc size={32} />
              </div>
            )}
          </div>

          <div className="flex-1 min-w-0 space-y-3">
            <span className="text-xs font-medium text-[var(--accent)]">
              {track.primaryGenreName || 'Track'}
            </span>
            <h1 className="text-2xl sm:text-3xl font-medium font-display text-[var(--text-primary)]">
              {track.trackName}
            </h1>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--text-secondary)]">
              {track.artistId ? (
                <Link href={`/music/artist/${track.artistId}`} className="font-medium text-[var(--text-primary)] hover:text-[var(--accent)]">
                  {track.artistName}
                </Link>
              ) : (
                <span className="font-medium text-[var(--text-primary)]">{track.artistName}</span>
              )}
              {track.collectionName && (
                track.collectionId ? (
                  <Link href={`/music/album/${track.collectionId}`} className="hover:underline">
                    Album: {track.collectionName}
                  </Link>
                ) : (
                  <span>Album: {track.collectionName}</span>
                )
              )}
              <span className="inline-flex items-center gap-1 tabular-nums">
                <Clock size={12} /> {formatDuration(track.trackTimeMillis)}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-2">
              {track.previewUrl && (
                <button
                  type="button"
                  onClick={togglePlay}
                  className="h-9 px-4 rounded-lg bg-[var(--accent)] text-[var(--accent-foreground)] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {playing ? <Pause size={14} /> : <Play size={14} />}
                  <span>{playing ? 'Pause preview' : 'Play 30s preview'}</span>
                </button>
              )}
              {track.trackViewUrl && (
                <a
                  href={track.trackViewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-9 px-4 rounded-lg bg-[var(--surface-elevated)] border border-[var(--border)] text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent)] inline-flex items-center gap-1.5"
                >
                  <span>Apple Music</span>
                  <ExternalLink size={12} />
                </a>
              )}
              <a
                href={`https://open.spotify.com/search/${encodeURIComponent(`${track.trackName} ${track.artistName}`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="h-9 px-4 rounded-lg bg-[var(--surface-elevated)] border border-[var(--border)] text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent)] inline-flex items-center gap-1.5"
              >
                <span>Spotify</span>
                <ExternalLink size={12} />
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

