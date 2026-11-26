'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import { Disc, ExternalLink, Music2 } from 'lucide-react';

interface SoundtrackPayload {
  found: boolean;
  soundtrack: {
    albumName: string;
    artistName: string;
    coverUrl: string | null;
    source: 'spotify' | 'itunes';
    spotifyUrl?: string | null;
    itunesUrl?: string | null;
    embedUrl?: string | null;
    releaseDate?: string | null;
  } | null;
}

interface MovieSoundtrackProps {
  movieId?: number | string;
  movieTitle: string;
  releaseYear?: number | string | null;
}

export function MovieSoundtrack({ movieId, movieTitle, releaseYear }: MovieSoundtrackProps) {
  const [data, setData] = useState<SoundtrackPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [coverError, setCoverError] = useState(false);
  const [showEmbed, setShowEmbed] = useState(true);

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
    };
  }, [movieId, movieTitle, releaseYear]);

  // While loading, display a subtle minimal skeleton
  if (loading) {
    return (
      <div className="w-full max-w-2xl p-4 bg-white/5 border border-white/10 rounded-2xl animate-pulse flex items-center gap-4 my-6">
        <div className="w-16 h-16 bg-white/10 rounded-xl shrink-0" />
        <div className="flex-1 space-y-2">
          <div className="h-4 bg-white/10 rounded w-1/3" />
          <div className="h-3 bg-white/5 rounded w-1/4" />
        </div>
      </div>
    );
  }

  // If title similarity or release year check failed, show nothing!
  if (!data || !data.found || !data.soundtrack) {
    return null;
  }

  const ost = data.soundtrack;
  const isSpotify = ost.source === 'spotify';
  const outLink = ost.spotifyUrl || ost.itunesUrl;
  const releaseYearDisplay = ost.releaseDate ? ost.releaseDate.slice(0, 4) : null;

  return (
    <section className="w-full max-w-2xl my-6 space-y-3">
      {/* Small Section Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="p-1 rounded-lg bg-[#FF4B2B]/15 text-[#FF4B2B]">
            <Disc size={14} />
          </div>
          <h3 className="text-xs font-black uppercase tracking-wider text-[#F2EDE4]">
            Official Soundtrack
          </h3>
          {releaseYearDisplay && (
            <span className="text-[10px] text-[#8C857A] font-mono">({releaseYearDisplay})</span>
          )}
        </div>

        {isSpotify && (
          <span className="text-[10px] font-bold text-[#1ED760] bg-[#1ED760]/10 px-2 py-0.5 rounded-full border border-[#1ED760]/20">
            Spotify
          </span>
        )}
        {!isSpotify && (
          <span className="text-[10px] font-bold text-[#FA2D48] bg-[#FA2D48]/10 px-2 py-0.5 rounded-full border border-[#FA2D48]/20">
            Apple Music
          </span>
        )}
      </div>

      {/* Small Soundtrack Card */}
      <div className="bg-white/5 border border-white/10 rounded-2xl p-3.5 sm:p-4 backdrop-blur-xl shadow-lg flex flex-col gap-3">
        <div className="flex items-center gap-3.5">
          {/* Cover Art with Error Fallback */}
          <div className="relative w-14 h-14 sm:w-16 sm:h-16 rounded-xl overflow-hidden bg-[#181512] border border-white/10 shrink-0 shadow-sm">
            {ost.coverUrl && !coverError ? (
              <Image
                src={ost.coverUrl}
                alt={ost.albumName}
                width={80}
                height={80}
                className="w-full h-full object-cover"
                onError={() => setCoverError(true)}
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#1E1B17] to-[#0B0A09] text-[#8C857A]">
                <Music2 size={20} />
              </div>
            )}
          </div>

          {/* Title & Artist */}
          <div className="min-w-0 flex-1">
            <h4 className="text-xs sm:text-sm font-bold text-[#F2EDE4] truncate" title={ost.albumName}>
              {ost.albumName}
            </h4>
            <p className="text-[11px] text-[#8C857A] truncate mt-0.5" title={ost.artistName}>
              {ost.artistName}
            </p>
          </div>

          {/* External Link Out Button */}
          {outLink && (
            <a
              href={outLink}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={isSpotify ? 'Listen to soundtrack on Spotify' : 'Listen to soundtrack on Apple Music'}
              title={isSpotify ? 'Listen on Spotify' : 'Listen on Apple Music'}
              className={`shrink-0 flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all shadow-sm active:scale-95 cursor-pointer ${
                isSpotify
                  ? 'bg-[#1ED760]/15 hover:bg-[#1ED760]/25 text-[#1ED760] border border-[#1ED760]/30'
                  : 'bg-[#FA2D48]/15 hover:bg-[#FA2D48]/25 text-[#FA2D48] border border-[#FA2D48]/30'
              }`}
            >
              <span>{isSpotify ? 'Listen on Spotify' : 'Listen on Apple Music'}</span>
              <ExternalLink size={12} />
            </a>
          )}
        </div>

        {/* Compact Embed Widget if available (No Playback SDK) */}
        {ost.embedUrl && showEmbed && (
          <div className="mt-1 pt-3 border-t border-white/5">
            <iframe
              src={ost.embedUrl}
              width="100%"
              height="80"
              frameBorder="0"
              allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
              loading="lazy"
              className="rounded-xl overflow-hidden bg-black/40"
              title={`${ost.albumName} Player`}
            />
          </div>
        )}
      </div>
    </section>
  );
}

export default MovieSoundtrack;
