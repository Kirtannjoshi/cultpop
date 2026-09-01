'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { Disc, TrendingUp, Play, Pause, ExternalLink, Music2, Video, Film, Clock, Flame, Tag, Radio, Sparkles } from 'lucide-react';
import toast from 'react-hot-toast';
import { CultPopMusicItem, CultPopArtistItem } from '@/lib/services/musicReleaseService';
import { VideoPlayer } from './VideoPlayer';

interface YouTubeVideo {
  videoId: string;
  title: string;
  thumbnail: string;
  channelTitle: string;
  url: string;
}

export function MusicHub() {
  const [notableReleases, setNotableReleases] = useState<CultPopMusicItem[]>([]);
  const [newSongs, setNewSongs] = useState<CultPopMusicItem[]>([]);
  const [newAlbums, setNewAlbums] = useState<CultPopMusicItem[]>([]);
  const [newSoundtracks, setNewSoundtracks] = useState<CultPopMusicItem[]>([]);
  const [indianReleases, setIndianReleases] = useState<CultPopMusicItem[]>([]);
  const [trending, setTrending] = useState<CultPopMusicItem[]>([]);
  const [artists, setArtists] = useState<CultPopArtistItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters & State
  const [soundtrackCategory, setSoundtrackCategory] = useState<'all' | 'movie' | 'tv' | 'game' | 'score'>('all');
  const [selectedGenre, setSelectedGenre] = useState<string>('All');
  const [genreItems, setGenreItems] = useState<CultPopMusicItem[]>([]);
  const [loadingGenre, setLoadingGenre] = useState(false);

  // YouTube Watch & Listen
  const [watchVideos, setWatchVideos] = useState<YouTubeVideo[]>([]);
  const [activeVideoUrl, setActiveVideoUrl] = useState<string | null>(null);
  const [activeVideoTitle, setActiveVideoTitle] = useState<string>('');

  // Audio Preview Player State
  const [playingItemId, setPlayingItemId] = useState<string | null>(null);
  const [playingTrackTitle, setPlayingTrackTitle] = useState<string>('');
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const GENRES = ['All', 'Pop', 'Rock', 'Hip-Hop', 'Bollywood', 'Gujarati', 'Soundtracks', 'Electronic'];

  useEffect(() => {
    async function fetchNewReleases() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch('/api/music/discover');
        if (res.ok) {
          const data = await res.json();
          setNotableReleases(data.notableReleases || data.newAlbums || []);
          setNewSongs(data.newSongs || []);
          setNewAlbums(data.newAlbums || []);
          setNewSoundtracks(data.newSoundtracks || []);
          setIndianReleases(data.indianReleases || []);
          setTrending(data.trending || []);
          setArtists(data.featuredArtists || []);
        } else {
          setError('Failed to fetch music release catalog.');
        }
      } catch (err) {
        setError('Failed to load music hub.');
      } finally {
        setLoading(false);
      }
    }

    async function fetchWatchVideos() {
      try {
        const res = await fetch('/api/youtube/music?artist=Top+Music+Videos');
        if (res.ok) {
          const data = await res.json();
          if (data.videos && data.videos.length > 0) {
            setWatchVideos(data.videos);
          } else {
            // Fallback videos
            setWatchVideos([
              { videoId: 'kJQP7kiw5Fk', title: 'Luis Fonsi - Despacito ft. Daddy Yankee', thumbnail: 'https://img.youtube.com/vi/kJQP7kiw5Fk/hqdefault.jpg', channelTitle: 'Luis Fonsi VEVO', url: 'https://www.youtube.com/watch?v=kJQP7kiw5Fk' },
              { videoId: 'JGwWNGJdvx8', title: 'Ed Sheeran - Shape of You (Official Music Video)', thumbnail: 'https://img.youtube.com/vi/JGwWNGJdvx8/hqdefault.jpg', channelTitle: 'Ed Sheeran', url: 'https://www.youtube.com/watch?v=JGwWNGJdvx8' },
              { videoId: 'fJ9rUzIMcZQ', title: 'Queen – Bohemian Rhapsody (Official Video)', thumbnail: 'https://img.youtube.com/vi/fJ9rUzIMcZQ/hqdefault.jpg', channelTitle: 'Queen Official', url: 'https://www.youtube.com/watch?v=fJ9rUzIMcZQ' },
              { videoId: 'OPf0YbXqDm0', title: 'Mark Ronson - Uptown Funk ft. Bruno Mars', thumbnail: 'https://img.youtube.com/vi/OPf0YbXqDm0/hqdefault.jpg', channelTitle: 'MarkRonsonVEVO', url: 'https://www.youtube.com/watch?v=OPf0YbXqDm0' },
            ]);
          }
        }
      } catch {
        // ignore
      }
    }

    fetchNewReleases();
    fetchWatchVideos();

    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
      }
    };
  }, []);

  const handleGenreSelect = async (genre: string) => {
    setSelectedGenre(genre);
    if (genre === 'All') {
      setGenreItems([]);
      return;
    }
    setLoadingGenre(true);
    try {
      const res = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(genre)}&entity=song&limit=12`);
      if (res.ok) {
        const data = await res.json();
        const mapped = (data.results || []).map((item: any): CultPopMusicItem => ({
          id: `genre-${item.trackId}`,
          source: 'itunes',
          type: 'single',
          title: item.trackName || item.collectionName || '',
          artist: item.artistName || '',
          artwork: item.artworkUrl100 ? item.artworkUrl100.replace('100x100bb.jpg', '600x600bb.jpg') : '',
          releaseDate: item.releaseDate || '',
          releaseDatePrecision: 'day',
          genre,
          externalUrl: item.collectionViewUrl || item.trackViewUrl,
          previewUrl: item.previewUrl,
          isSoundtrack: genre.toLowerCase().includes('soundtrack'),
          sourceIds: { itunes: String(item.trackId || item.collectionId) },
        }));
        setGenreItems(mapped);
      }
    } catch {
      toast.error(`Failed to fetch ${genre} tracks`);
    } finally {
      setLoadingGenre(false);
    }
  };

  const handlePlayPreview = (item: CultPopMusicItem, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (playingItemId === item.id && isPlaying) {
      if (audioRef.current) {
        audioRef.current.pause();
        setIsPlaying(false);
      }
      return;
    }

    if (audioRef.current) {
      audioRef.current.pause();
    }

    if (item.previewUrl) {
      const audio = new Audio(item.previewUrl);
      audio.volume = 0.5;
      audio.play();
      audioRef.current = audio;
      setPlayingItemId(item.id);
      setPlayingTrackTitle(`${item.title} - ${item.artist}`);
      setIsPlaying(true);
      audio.onended = () => setIsPlaying(false);
    } else if (item.sourceIds.itunes) {
      fetch(`https://itunes.apple.com/lookup?id=${item.sourceIds.itunes}&entity=song&limit=1`)
        .then((res) => res.json())
        .then((data) => {
          const song = data.results?.find((r: any) => r.wrapperType === 'track');
          if (song?.previewUrl) {
            const audio = new Audio(song.previewUrl);
            audio.volume = 0.5;
            audio.play();
            audioRef.current = audio;
            setPlayingItemId(item.id);
            setPlayingTrackTitle(`${song.trackName} - ${item.artist}`);
            setIsPlaying(true);
            audio.onended = () => setIsPlaying(false);
          } else {
            toast.error('Preview audio not available');
          }
        })
        .catch(() => toast.error('Could not load audio preview'));
    } else {
      toast.error('Preview audio not available');
    }
  };

  const formatDateDisplay = (dateStr: string) => {
    if (!dateStr) return '';
    try {
      const d = new Date(dateStr);
      if (Number.isNaN(d.getTime())) return dateStr;
      return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    } catch {
      return dateStr;
    }
  };

  const filterSoundtracks = () => {
    if (soundtrackCategory === 'movie') {
      return newSoundtracks.filter((item) => (item.parentMedia && item.parentMedia.type === 'movie') || item.title.toLowerCase().includes('motion picture') || item.title.toLowerCase().includes('movie'));
    }
    if (soundtrackCategory === 'tv') {
      return newSoundtracks.filter((item) => (item.parentMedia && item.parentMedia.type === 'tv') || item.title.toLowerCase().includes('series') || item.title.toLowerCase().includes('tv'));
    }
    if (soundtrackCategory === 'game') {
      return newSoundtracks.filter((item) => (item.parentMedia && item.parentMedia.type === 'game') || item.title.toLowerCase().includes('game') || item.source === 'igdb');
    }
    if (soundtrackCategory === 'score') {
      return newSoundtracks.filter((item) => item.title.toLowerCase().includes('score') || item.title.toLowerCase().includes('original score'));
    }
    return newSoundtracks;
  };

  const renderCardGrid = (items: CultPopMusicItem[]) => (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4 sm:gap-6">
      {items.map((item) => {
        const isThisPlaying = playingItemId === item.id && isPlaying;
        const formattedDate = formatDateDisplay(item.releaseDate);

        return (
          <div
            key={item.id}
            className="group relative rounded-2xl bg-zinc-900/40 border border-white/5 hover:border-white/20 transition-all p-3 flex flex-col justify-between hover:scale-[1.02] transform duration-300 shadow-xl"
          >
            <div>
              <Link href={item.sourceIds.itunes ? `/music/album/${item.sourceIds.itunes}` : item.externalUrl || '#'} className="block">
                <div className="w-full aspect-square rounded-xl overflow-hidden bg-zinc-950 relative flex-shrink-0 border border-white/10 shadow-md">
                  {item.artwork ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={item.artwork}
                      alt={item.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-zinc-700">
                      <Disc size={40} />
                    </div>
                  )}

                  {/* Source badge */}
                  <span className={`absolute top-2 left-2 px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-wider ${
                    item.source === 'spotify' ? 'bg-[#1DB954] text-black' : item.source === 'igdb' ? 'bg-purple-600 text-white' : 'bg-pink-600 text-white'
                  }`}>
                    {item.source}
                  </span>

                  {/* Parent Media Badge if soundtrack */}
                  {item.parentMedia && (
                    <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded bg-black/80 backdrop-blur-md border border-white/20 text-[#E8FF00] text-[8px] font-bold truncate max-w-[70%]">
                      {item.parentMedia.type === 'movie' ? '🎬 Movie' : item.parentMedia.type === 'game' ? '🎮 Game' : '📺 TV'}
                    </span>
                  )}

                  {/* 30s Audio Preview Overlay */}
                  <button
                    onClick={(e) => handlePlayPreview(item, e)}
                    className={`absolute bottom-2 right-2 p-2.5 rounded-full border shadow-2xl transition-all cursor-pointer z-10 hover:scale-110 ${
                      isThisPlaying
                        ? 'bg-[#E8FF00] text-zinc-950 border-[#E8FF00]'
                        : 'bg-black/70 backdrop-blur-md text-white border-white/20 hover:bg-black/90 hover:border-[#E8FF00]'
                    }`}
                    title={isThisPlaying ? 'Pause Preview' : 'Play 30s Audio Preview'}
                  >
                    {isThisPlaying ? <Pause size={13} fill="black" /> : <Play size={13} className="ml-0.5" fill="white" />}
                  </button>
                </div>

                <div className="mt-3 min-w-0">
                  <h4 className="font-bold text-white text-xs line-clamp-1 group-hover:text-[#E8FF00] transition-colors" title={item.title}>
                    {item.title}
                  </h4>
                  <p className="text-[10px] text-zinc-400 mt-0.5 truncate">{item.artist}</p>
                </div>
              </Link>
            </div>

            <div className="mt-3 pt-2 border-t border-white/5 flex items-center justify-between text-[9px] font-bold text-zinc-500">
              <span className="flex items-center gap-1 text-zinc-400">
                <Clock size={10} className="text-[#E8FF00]" /> {formattedDate}
              </span>
              {item.externalUrl && (
                <a
                  href={item.externalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#E8FF00] transition-colors"
                  title="Open external link"
                >
                  <ExternalLink size={11} />
                </a>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );

  if (loading) {
    return (
      <div className="w-full max-w-[2000px] mx-auto px-4 sm:px-8 lg:px-16 py-12 space-y-12 animate-pulse">
        <div className="space-y-4">
          <div className="h-6 bg-white/10 rounded w-1/4" />
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="aspect-square bg-white/10 rounded-2xl" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-8 text-center text-sm text-zinc-500 bg-zinc-900/20 border border-white/5 rounded-2xl">
        {error}
      </div>
    );
  }

  const activeSoundtracks = filterSoundtracks();

  return (
    <div className="w-full max-w-[2000px] mx-auto px-4 sm:px-8 lg:px-16 py-8 space-y-16 animate-fadeIn relative pb-28">
      {/* Page Title */}
      <div className="flex items-center justify-between border-b border-white/5 pb-4">
        <div>
          <span className="text-[10px] font-black uppercase tracking-widest text-[#E8FF00]">CultPop Discovery Engine</span>
          <h1 className="text-2xl sm:text-4xl font-black text-white tracking-tight mt-1">MUSIC & SOUNDTRACKS</h1>
        </div>
        <div className="flex items-center gap-2">
          <span className="px-3 py-1 rounded-full bg-[#E8FF00]/10 border border-[#E8FF00]/20 text-[#E8FF00] text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5">
            <Sparkles size={12} /> Live Multi-Pipeline Catalog
          </span>
        </div>
      </div>

      {/* 1. 🔥 NOTABLE NEW RELEASES */}
      <div className="space-y-6">
        <div className="flex items-center justify-between border-b border-white/5 pb-4">
          <div className="flex items-center gap-3">
            <Flame className="w-6 h-6 text-orange-500" />
            <div>
              <span className="text-[9px] font-black uppercase tracking-widest text-orange-400">High-Impact Hits</span>
              <h2 className="text-lg font-black text-white uppercase tracking-wider">🔥 Notable New Releases</h2>
            </div>
          </div>
          <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400 bg-zinc-900 px-3 py-1 rounded-full border border-white/10">
            Top New Major Releases
          </span>
        </div>

        {renderCardGrid(notableReleases.slice(0, 12))}
      </div>

      {/* 2. 🎵 NEW SONGS & SINGLES */}
      <div className="space-y-6">
        <div className="flex items-center justify-between border-b border-white/5 pb-4">
          <div className="flex items-center gap-3">
            <Music2 className="w-6 h-6 text-emerald-400" />
            <div>
              <span className="text-[9px] font-black uppercase tracking-widest text-emerald-400">Fresh Tracks</span>
              <h2 className="text-lg font-black text-white uppercase tracking-wider">🎵 New Songs & Singles</h2>
            </div>
          </div>
          <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400 bg-zinc-900 px-3 py-1 rounded-full border border-white/10">
            Released Last 45 Days
          </span>
        </div>

        {renderCardGrid(newSongs.slice(0, 12))}
      </div>

      {/* 3. 💿 NEW ALBUMS & EPs */}
      <div className="space-y-6">
        <div className="flex items-center justify-between border-b border-white/5 pb-4">
          <div className="flex items-center gap-3">
            <Disc className="w-6 h-6 text-[#E8FF00]" />
            <div>
              <span className="text-[9px] font-black uppercase tracking-widest text-[#E8FF00]">Full Length & EPs</span>
              <h2 className="text-lg font-black text-white uppercase tracking-wider">💿 New Albums & EPs</h2>
            </div>
          </div>
          <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400 bg-zinc-900 px-3 py-1 rounded-full border border-white/10">
            Released Last 60 Days
          </span>
        </div>

        {renderCardGrid(newAlbums.slice(0, 12))}
      </div>

      {/* 4. 🎬 NEW SOUNDTRACKS (with Movie / TV / Game / Score filters) */}
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/5 pb-4">
          <div className="flex items-center gap-3">
            <Film className="w-6 h-6 text-purple-400" />
            <div>
              <span className="text-[9px] font-black uppercase tracking-widest text-purple-400">Cinematic Scores & Media Audio</span>
              <h2 className="text-lg font-black text-white uppercase tracking-wider">🎬 New Soundtracks</h2>
            </div>
          </div>

          {/* Sub-filters */}
          <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide">
            {[
              { id: 'all', label: 'All Soundtracks' },
              { id: 'movie', label: 'Movie OST' },
              { id: 'tv', label: 'TV Series' },
              { id: 'game', label: 'Game Audio' },
              { id: 'score', label: 'Original Score' },
            ].map((cat) => (
              <button
                key={cat.id}
                onClick={() => setSoundtrackCategory(cat.id as any)}
                className={`px-3 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                  soundtrackCategory === cat.id
                    ? 'bg-purple-500 text-white font-black shadow-md'
                    : 'bg-zinc-900 text-zinc-400 hover:text-white border border-white/5'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {activeSoundtracks.length > 0 ? (
          renderCardGrid(activeSoundtracks.slice(0, 12))
        ) : (
          <p className="text-xs text-zinc-500 italic">No soundtracks found matching this category.</p>
        )}
      </div>

      {/* 5. 🇮🇳 NEW IN INDIAN MUSIC */}
      <div className="space-y-6">
        <div className="flex items-center justify-between border-b border-white/5 pb-4">
          <div className="flex items-center gap-3">
            <span className="text-xl">🇮🇳</span>
            <div>
              <span className="text-[9px] font-black uppercase tracking-widest text-amber-400">Bollywood & Regional Pulse</span>
              <h2 className="text-lg font-black text-white uppercase tracking-wider">New In Indian Music</h2>
            </div>
          </div>
          <span className="text-[10px] font-black uppercase tracking-widest text-zinc-400 bg-zinc-900 px-3 py-1 rounded-full border border-white/10">
            Hindi, Bollywood & Regional
          </span>
        </div>

        {indianReleases.length > 0 ? (
          renderCardGrid(indianReleases.slice(0, 12))
        ) : (
          <p className="text-xs text-zinc-500 italic">Loading Indian music releases...</p>
        )}
      </div>

      {/* 6. 📈 TRENDING NOW */}
      <div className="space-y-6">
        <div className="flex items-center gap-3 border-b border-white/5 pb-4">
          <TrendingUp className="w-6 h-6 text-emerald-400" />
          <div>
            <span className="text-[9px] font-black uppercase tracking-widest text-emerald-400">Global Streaming Pulse</span>
            <h2 className="text-lg font-black text-white uppercase tracking-wider">Trending Now</h2>
          </div>
        </div>

        {renderCardGrid((trending.length > 0 ? trending : [...newSongs.slice(6), ...newAlbums.slice(6)]).slice(0, 12))}
      </div>

      {/* 7. 🎵 EXPLORE BY GENRE */}
      <div className="space-y-6 bg-zinc-900/40 border border-white/10 rounded-3xl p-6 sm:p-8">
        <div className="flex items-center gap-3 border-b border-white/5 pb-4">
          <Tag className="w-6 h-6 text-[#E8FF00]" />
          <div>
            <span className="text-[9px] font-black uppercase tracking-widest text-[#E8FF00]">Genre Navigator</span>
            <h2 className="text-lg font-black text-white uppercase tracking-wider">Explore By Genre</h2>
          </div>
        </div>

        <div className="flex flex-wrap gap-2.5">
          {GENRES.map((genre) => (
            <button
              key={genre}
              onClick={() => handleGenreSelect(genre)}
              className={`px-5 py-2.5 rounded-2xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer border ${
                selectedGenre === genre
                  ? 'bg-[#E8FF00] text-zinc-950 border-[#E8FF00] shadow-[0_0_15px_rgba(232,255,0,0.3)]'
                  : 'bg-zinc-950 text-zinc-300 hover:text-white border-white/10 hover:border-white/20'
              }`}
            >
              {genre}
            </button>
          ))}
        </div>

        {selectedGenre !== 'All' && (
          <div className="pt-4">
            {loadingGenre ? (
              <div className="py-8 flex justify-center">
                <div className="w-6 h-6 border-2 border-t-[#E8FF00] border-zinc-800 rounded-full animate-spin" />
              </div>
            ) : genreItems.length > 0 ? (
              renderCardGrid(genreItems)
            ) : (
              <p className="text-xs text-zinc-500 italic">No tracks found for {selectedGenre}.</p>
            )}
          </div>
        )}
      </div>

      {/* 8. ▶ WATCH & LISTEN (YouTube Section) */}
      <div className="space-y-6">
        <div className="flex items-center justify-between border-b border-white/5 pb-4">
          <div className="flex items-center gap-3">
            <Video className="w-6 h-6 text-red-500" />
            <div>
              <span className="text-[9px] font-black uppercase tracking-widest text-red-500">Official Videos & Live Shows</span>
              <h2 className="text-lg font-black text-white uppercase tracking-wider">Watch & Listen</h2>
            </div>
          </div>
          <a
            href="https://music.youtube.com"
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs font-bold text-red-400 hover:underline flex items-center gap-1"
          >
            YouTube Music <ExternalLink size={12} />
          </a>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {watchVideos.map((vid) => (
            <div
              key={vid.videoId}
              className="group bg-zinc-900/50 border border-white/10 rounded-2xl overflow-hidden hover:border-red-500/50 transition-all flex flex-col justify-between shadow-xl"
            >
              <div className="relative aspect-video bg-zinc-950 overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={vid.thumbnail}
                  alt={vid.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <button
                  onClick={() => {
                    setActiveVideoUrl(`https://www.youtube.com/watch?v=${vid.videoId}`);
                    setActiveVideoTitle(vid.title);
                  }}
                  className="absolute inset-0 m-auto w-12 h-12 rounded-full bg-red-600/90 text-white flex items-center justify-center shadow-2xl hover:scale-110 transition-transform cursor-pointer"
                >
                  <Play size={18} fill="white" className="ml-0.5" />
                </button>
              </div>

              <div className="p-4 space-y-2">
                <h4 className="font-bold text-xs text-white line-clamp-2 leading-snug group-hover:text-red-400 transition-colors">
                  {vid.title}
                </h4>
                <p className="text-[10px] text-zinc-500 font-semibold">{vid.channelTitle}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Embedded YouTube Video Modal */}
      {activeVideoUrl && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xl flex items-center justify-center p-4">
          <div className="w-full max-w-4xl bg-zinc-950 border border-white/10 rounded-3xl overflow-hidden shadow-2xl space-y-3">
            <VideoPlayer
              src={activeVideoUrl}
              title={activeVideoTitle}
              onClose={() => setActiveVideoUrl(null)}
              onChangeSource={() => {
                window.open(activeVideoUrl, '_blank');
              }}
            />
          </div>
        </div>
      )}

      {/* Floating Audio Preview Bar */}
      {playingItemId && (
        <div className="fixed bottom-16 md:bottom-6 left-4 right-4 max-w-md mx-auto z-40 bg-zinc-900/95 border border-[#E8FF00]/40 rounded-2xl p-3.5 shadow-2xl backdrop-blur-2xl animate-fadeIn flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2 rounded-xl bg-[#E8FF00]/10 text-[#E8FF00] shrink-0">
              <Music2 size={18} className="animate-pulse" />
            </div>
            <div className="min-w-0">
              <span className="text-[9px] font-black uppercase tracking-widest text-[#E8FF00] block">30s Audio Preview</span>
              <p className="text-xs font-bold text-white truncate">{playingTrackTitle}</p>
            </div>
          </div>

          <button
            onClick={() => {
              if (audioRef.current) {
                audioRef.current.pause();
                setIsPlaying(false);
              }
              setPlayingItemId(null);
            }}
            className="p-1.5 rounded-full hover:bg-white/10 text-zinc-400 hover:text-white transition-colors cursor-pointer shrink-0"
          >
            ✕
          </button>
        </div>
      )}
    </div>
  );
}