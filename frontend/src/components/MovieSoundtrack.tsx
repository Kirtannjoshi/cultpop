'use client';

import { useState, useEffect } from 'react';
import AlbumDetailView from './AlbumDetailView';
import { VideoPlayer } from './VideoPlayer';
import { Video, ExternalLink, Play, Disc } from 'lucide-react';

interface SoundtrackPayload {
  collectionId: number;
  albumName: string;
  artistName: string;
  artworkUrl: string;
  collectionViewUrl: string;
  spotifyUrl: string;
  spotifyUri: string | null;
  youtubeVideoId: string | null;
  youtubeTitle: string | null;
  youtubeSearchUrl: string;
  tracks: any[];
}

export default function MovieSoundtrack({ movieTitle }: { movieTitle: string }) {
  const [collectionId, setCollectionId] = useState<number | null>(null);
  const [soundtrackData, setSoundtrackData] = useState<SoundtrackPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showVideoPlayer, setShowVideoPlayer] = useState(false);

  useEffect(() => {
    async function fetchSoundtrack() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/movies/${encodeURIComponent(movieTitle)}/soundtrack`);
        if (res.ok) {
          const json = await res.json();
          if (json.collectionId) {
            setCollectionId(json.collectionId);
            setSoundtrackData(json);
          } else {
            setError('No soundtrack information found.');
          }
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
  }, [movieTitle]);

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

  if (error || !collectionId) {
    return (
      <div className="p-8 text-center space-y-4 bg-zinc-900/20 border border-white/5 rounded-2xl">
        <p className="text-sm text-zinc-400">{error || 'No soundtrack available.'}</p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <a
            href={`https://open.spotify.com/search/${encodeURIComponent(movieTitle + ' soundtrack')}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-xs text-white border border-white/10 transition-colors"
          >
            Search on Spotify <ExternalLink size={12} />
          </a>
          <a
            href={`https://www.youtube.com/results?search_query=${encodeURIComponent(movieTitle + ' soundtrack official audio')}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-xs text-white border border-white/10 transition-colors"
          >
            Search on YouTube <ExternalLink size={12} />
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Multi-Source Header Toolbar */}
      {soundtrackData && (
        <div className="bg-zinc-900/50 border border-white/10 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-[#E8FF00]/10 border border-[#E8FF00]/20 text-[#E8FF00]">
              <Disc size={20} />
            </div>
            <div>
              <span className="text-[10px] font-black uppercase tracking-widest text-[#E8FF00]">Multi-Source Soundtrack Fusion</span>
              <h4 className="text-sm font-bold text-white mt-0.5">{soundtrackData.albumName}</h4>
              <p className="text-xs text-zinc-400">{soundtrackData.artistName}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {soundtrackData.youtubeVideoId && (
              <button
                onClick={() => setShowVideoPlayer(!showVideoPlayer)}
                className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-red-600/20 hover:bg-red-600/30 text-red-400 border border-red-500/30 text-xs font-bold transition-all cursor-pointer"
              >
                <Video size={14} />
                {showVideoPlayer ? 'Close OST Video' : 'Watch OST Video'}
              </button>
            )}

            {soundtrackData.spotifyUrl && (
              <a
                href={soundtrackData.spotifyUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#1DB954]/10 hover:bg-[#1DB954]/20 text-[#1DB954] border border-[#1DB954]/30 text-xs font-bold transition-all cursor-pointer"
              >
                Spotify <ExternalLink size={12} />
              </a>
            )}
          </div>
        </div>
      )}

      {/* Embedded Video Player */}
      {showVideoPlayer && soundtrackData?.youtubeVideoId && (
        <div className="rounded-2xl overflow-hidden shadow-2xl border border-white/10 animate-fadeIn">
          <VideoPlayer
            src={`https://www.youtube.com/watch?v=${soundtrackData.youtubeVideoId}`}
            title={soundtrackData.youtubeTitle || `${movieTitle} Soundtrack`}
            onClose={() => setShowVideoPlayer(false)}
            onChangeSource={() => {
              window.open(soundtrackData.youtubeSearchUrl, '_blank');
            }}
          />
        </div>
      )}

      <AlbumDetailView albumId={collectionId.toString()} isEmbed={true} />
    </div>
  );
}

