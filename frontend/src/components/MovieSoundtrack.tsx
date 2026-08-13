'use client';

import { useState, useEffect, useRef } from 'react';
import { Play, Pause, Music } from 'lucide-react';

interface Track {
  trackId: number;
  trackName: string;
  artistName: string;
  previewUrl: string;
  collectionViewUrl: string;
}

interface SoundtrackData {
  albumName: string;
  artworkUrl: string;
  artistName: string;
  collectionViewUrl: string;
  tracks: Track[];
}

export default function MovieSoundtrack({ movieTitle, composer, genres, releaseDate }: { movieTitle: string; composer?: string; genres?: any; releaseDate?: string }) {
  const [data, setData] = useState<SoundtrackData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [playingTrackId, setPlayingTrackId] = useState<number | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(30);

  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    async function fetchSoundtrack() {
      setLoading(true);
      setError(null);
      try {
        const genresParam = genres ? `&genres=${encodeURIComponent(JSON.stringify(genres))}` : '';
        const composerParam = composer ? `&composer=${encodeURIComponent(composer)}` : '';
        const releaseYear = releaseDate ? new Date(releaseDate).getFullYear().toString() : '';
        const yearParam = releaseYear ? `&releaseYear=${encodeURIComponent(releaseYear)}` : '';
        const res = await fetch(`/api/movies/${encodeURIComponent(movieTitle)}/soundtrack?title=${encodeURIComponent(movieTitle)}${genresParam}${composerParam}${yearParam}`);
        if (res.ok) {
          const json = await res.json();
          setData(json);
        } else {
          setError('No soundtrack information found.');
        }
      } catch (err) {
        setError('Failed to load soundtrack.');
      } finally {
        setLoading(false);
      }
    }
    if (movieTitle) {
      fetchSoundtrack();
    }

    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
      }
    };
  }, [movieTitle, composer, genres, releaseDate]);

  const handlePlayPause = (track: Track) => {
    if (playingTrackId === track.trackId) {
      if (audioRef.current) {
        audioRef.current.pause();
        setPlayingTrackId(null);
      }
    } else {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.ontimeupdate = null;
        audioRef.current.onloadedmetadata = null;
        audioRef.current.onended = null;
      }
      const newAudio = new Audio(track.previewUrl);
      newAudio.volume = 0.5;
      newAudio.play();
      audioRef.current = newAudio;
      setPlayingTrackId(track.trackId);
      setCurrentTime(0);

      newAudio.onloadedmetadata = () => {
        setDuration(newAudio.duration || 30);
      };

      newAudio.ontimeupdate = () => {
        setCurrentTime(newAudio.currentTime);
      };

      newAudio.onended = () => {
        setPlayingTrackId(null);
        setCurrentTime(0);
      };
    }
  };

  const formatTime = (time: number) => {
    const s = Math.floor(time % 60);
    return `0:${s < 10 ? '0' : ''}${s}`;
  };

  if (loading) {
    return (
      <div className="w-full max-w-4xl p-6 bg-zinc-900/40 border border-white/5 rounded-2xl animate-pulse space-y-4">
        <div className="h-4 bg-white/10 rounded w-1/3" />
        <div className="flex gap-4">
          <div className="w-32 h-32 bg-white/10 rounded-xl" />
          <div className="flex-1 space-y-2">
            <div className="h-6 bg-white/10 rounded w-2/3" />
            <div className="h-4 bg-white/10 rounded w-1/2" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-8 text-center text-sm text-zinc-500 bg-zinc-900/20 border border-white/5 rounded-2xl">
        {error || 'No soundtrack available.'}
      </div>
    );
  }

  return (
    <div className="w-full max-w-4xl space-y-6">
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 flex flex-col md:flex-row gap-6">
        <div className="relative w-36 h-36 mx-auto md:mx-0 rounded-lg overflow-hidden bg-zinc-950 flex-shrink-0">
          {data.artworkUrl ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img src={data.artworkUrl} alt={data.albumName} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-zinc-800 text-zinc-600">
              <Music size={40} />
            </div>
          )}
        </div>
        <div className="flex-grow flex flex-col justify-between text-center md:text-left">
          <div>
            <span className="text-[10px] font-black uppercase tracking-widest text-[#E8FF00] block mb-1">Soundtrack Album</span>
            <h2 className="text-xl font-bold text-white leading-tight">{data.albumName}</h2>
            <p className="text-sm text-zinc-400 mt-1">by {data.artistName}</p>
          </div>

          <div className="mt-4 pt-4 border-t border-zinc-800/60">
            <span className="text-[10px] font-black uppercase tracking-widest text-zinc-500 block mb-2">Listen on Full Platforms</span>
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-3">
              {/* Apple Music Link */}
              <a
                href={data.collectionViewUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 p-2 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 rounded-lg text-zinc-300 hover:text-white transition-colors cursor-pointer"
                title="Apple Music"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <rect width="24" height="24" rx="5" fill="#FC3C44"/>
                  <path d="M15.5 5.5V13.8c0 .9-.5 1.7-1.3 2.1-.8.4-1.8.3-2.5-.3-.7-.6-1.1-1.5-1.1-2.4 0-1.7 1.4-3.1 3.1-3.1.5 0 .9.1 1.3.3V8.3l-5.5 1.3v5.9c0 .9-.5 1.7-1.3 2.1-.8.4-1.8.3-2.5-.3-.7-.6-1.1-1.5-1.1-2.4 0-1.7 1.4-3.1 3.1-3.1.5 0 .9.1 1.3.3V6.5l8-1.5z" fill="white"/>
                </svg>
                <span className="text-xs font-semibold">Apple Music</span>
              </a>

              {/* Spotify Link */}
              <a
                href={`https://open.spotify.com/search/${encodeURIComponent(movieTitle + ' soundtrack')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 p-2 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 rounded-lg text-zinc-300 hover:text-white transition-colors cursor-pointer"
                title="Spotify"
              >
                <svg className="w-4 h-4 fill-current text-[#1DB954]" viewBox="0 0 24 24">
                  <path d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z"/>
                </svg>
                <span className="text-xs font-semibold">Spotify</span>
              </a>

              {/* YouTube Music Link */}
              <a
                href={`https://music.youtube.com/search?q=${encodeURIComponent(movieTitle + ' soundtrack')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 p-2 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 rounded-lg text-zinc-300 hover:text-white transition-colors cursor-pointer"
                title="YouTube Music"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <circle cx="12" cy="12" r="10" fill="#FF0000"/>
                  <circle cx="12" cy="12" r="6" stroke="white" strokeWidth="1.5"/>
                  <path d="M10.5 9V15L15 12L10.5 9Z" fill="white"/>
                </svg>
                <span className="text-xs font-semibold">YT Music</span>
              </a>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-zinc-900/50 border border-zinc-800/70 rounded-xl p-3 md:p-4">
        <h3 className="text-[10px] font-black uppercase tracking-widest text-zinc-500 mb-3">Tracklist ({data.tracks.length})</h3>
        <div className="space-y-2">
          {data.tracks.map((track, idx) => {
            const isPlaying = playingTrackId === track.trackId;
            return (
              <div key={track.trackId} className="rounded-lg bg-zinc-950/60 px-3 py-3 transition-colors hover:bg-zinc-900/70">
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-2 w-12 shrink-0">
                    <span className="text-[11px] font-semibold text-zinc-600">{idx + 1}</span>
                    {track.previewUrl && (
                      <button
                        onClick={() => handlePlayPause(track)}
                        className="flex h-7 w-7 items-center justify-center rounded-full border border-zinc-700 bg-zinc-900/80 text-zinc-400 transition-colors hover:bg-[#E8FF00] hover:text-zinc-950 cursor-pointer"
                      >
                        {isPlaying ? <Pause size={14} /> : <Play size={14} className="ml-0.5" />}
                      </button>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-white">{track.trackName}</p>
                    <p className="truncate text-xs text-zinc-400">{track.artistName || data.artistName}</p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-xs font-medium text-zinc-500">0:30</span>
                  </div>
                </div>

                <div className="mt-2 ml-14 h-[1px] overflow-hidden bg-zinc-800">
                  <div
                    className="h-full bg-[#E8FF00] transition-all duration-200"
                    style={{ width: isPlaying ? `${Math.max(0.5, (currentTime / duration) * 100)}%` : '0%' }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
