'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { SourceModal } from './SourceModal';
import { VideoPlayer } from './VideoPlayer';
import WhereToWatch from './WhereToWatch';
import SutraFeed from './SutraFeed';
import SpotifyArtistCard from './SpotifyArtistCard';
import { API_URL } from '../lib/config';

interface Movie {
  id: number;
  title: string;
  poster_path: string | null;
  backdrop_path: string | null;
  vote_average?: number;
  release_date?: string;
  overview?: string;
  runtime?: number;
  genres?: { id: number; name: string }[];
  imdb_id?: string;
  isTv?: boolean;
  number_of_seasons?: number;
  number_of_episodes?: number;
  watch_providers?: any;
  imdbRating?: string;
  rottenTomatoes?: string;
}

const Thunder3D = ({ active }: { active: boolean }) => (
  <svg 
    viewBox="0 0 64 64" 
    className={`w-10 h-10 transition-transform duration-300 ${active ? 'scale-110' : 'opacity-60 hover:opacity-100 hover:scale-105'}`}
  >
    <style>{`
      @keyframes float3d {
        0%, 100% { transform: translateY(0) rotateX(15deg); }
        50% { transform: translateY(-4px) rotateX(15deg); }
      }
      .thunder-bolt {
        animation: float3d 2s ease-in-out infinite;
        transform-style: preserve-3d;
      }
    `}</style>
    <g className="thunder-bolt">
      <path d="M35 22L20 38h12v14l15-18H35V22z" fill="#B38F00" transform="translate(2, 2)" />
      <path d="M35 22L20 38h12v14l15-18H35V22z" fill="#E8FF00" />
      <path d="M35 22L26 31.6h6V43l6.5-7.8H35V22z" fill="#FFF6A3" opacity="0.6" />
    </g>
  </svg>
);

const ThunderMax3D = ({ active }: { active: boolean }) => (
  <svg 
    viewBox="0 0 64 64" 
    className={`w-10 h-10 transition-transform duration-300 ${active ? 'scale-110' : 'opacity-60 hover:opacity-100 hover:scale-105'}`}
  >
    <style>{`
      @keyframes activeMax {
        0%, 100% { transform: translateY(0) scale(1) rotate(0deg); }
        50% { transform: translateY(-5px) scale(1.05) rotate(5deg); }
      }
      .thunder-max-bolt {
        animation: ${active ? 'activeMax 1.2s ease-in-out infinite' : 'none'};
      }
    `}</style>
    <g className="thunder-max-bolt">
      <path d="M36 14L16 38h16v18l20-22H36V14z" fill="#008EA6" transform="translate(2.5, 2.5)" />
      <path d="M36 14L16 38h16v18l20-22H36V14z" fill="#00E5FF" />
      <path d="M36 14L24.8 28.4h11.2V41l8.8-9.6H36V14z" fill="#B2F7FF" opacity="0.7" />
    </g>
  </svg>
);

const Thunderstrike3D = ({ active }: { active: boolean }) => (
  <svg 
    viewBox="0 0 64 64" 
    className={`w-10 h-10 overflow-visible transition-transform duration-300 ${active ? 'scale-110' : 'opacity-60 hover:opacity-100 hover:scale-105'}`}
  >
    <style>{`
      @keyframes strikeParticles {
        0% { transform: translate(0, 0) scale(0); opacity: 0; }
        50% { opacity: 1; }
        100% { transform: translate(var(--x), var(--y)) scale(1.2); opacity: 0; }
      }
      @keyframes shake3d {
        0%, 100% { transform: scale(1) rotate(0deg); }
        25% { transform: scale(1.05) rotate(-3deg); }
        75% { transform: scale(0.98) rotate(3deg); }
      }
      .strike-bolt {
        animation: ${active ? 'shake3d 0.8s ease-in-out infinite' : 'none'};
      }
      .particle {
        animation: strikeParticles 1.5s ease-out infinite;
        fill: #A855F7;
      }
    `}</style>
    {active && (
      <>
        <circle className="particle" cx="12" cy="20" r="2.5" style={{ '--x': '-12px', '--y': '-8px' } as any} />
        <circle className="particle" cx="52" cy="24" r="2" style={{ '--x': '14px', '--y': '-6px' } as any} />
        <circle className="particle" cx="16" cy="48" r="1.5" style={{ '--x': '-10px', '--y': '10px' } as any} />
        <circle className="particle" cx="48" cy="46" r="2.5" style={{ '--x': '12px', '--y': '8px' } as any} />
      </>
    )}
    <g className="strike-bolt">
      <path d="M37 8L14 36h19v20l22-26H37V8z" fill="#6A22B0" transform="translate(3, 3)" />
      <path d="M37 8L14 36h19v20l22-26H37V8z" fill="#A855F7" />
      <path d="M37 8L22.6 27h15.4v14l11-13H37V8z" fill="#E6C2FF" opacity="0.75" />
    </g>
  </svg>
);

const TinyThunder = () => (
  <span className="inline-flex items-center gap-1">
    <svg viewBox="0 0 64 64" className="w-3.5 h-3.5 fill-current">
      <path d="M35 22L20 38h12v14l15-18H35V22z" fill="#E8FF00" />
    </svg>
  </span>
);
const TinyThunderMax = () => (
  <span className="inline-flex items-center gap-1">
    <svg viewBox="0 0 64 64" className="w-3.5 h-3.5 fill-current">
      <path d="M36 14L16 38h16v18l20-22H36V14z" fill="#00E5FF" />
    </svg>
  </span>
);
const TinyThunderstrike = () => (
  <span className="inline-flex items-center gap-1">
    <svg viewBox="0 0 64 64" className="w-3.5 h-3.5 fill-current">
      <path d="M37 8L14 36h19v20l22-26H37V8z" fill="#A855F7" />
    </svg>
  </span>
);

export function MovieDetailView({ movie, isTv = false }: { movie: Movie; isTv?: boolean }) {
  const router = useRouter();
  const [showModal, setShowModal] = useState(false);
  const [activeSource, setActiveSource] = useState<string | null>(null);
  const [isWatchlisted, setIsWatchlisted] = useState(false);
  const [watchlistLoading, setWatchlistLoading] = useState(false);
  const [isWatchLater, setIsWatchLater] = useState(false);
  const [watchLaterLoading, setWatchLaterLoading] = useState(false);
  const [collections, setCollections] = useState<any[]>([]);
  const [selectedColId, setSelectedColId] = useState('');
  const [isWatched, setIsWatched] = useState(false);
  const [watchedLoading, setWatchedLoading] = useState(false);
  const [credits, setCredits] = useState<{ cast: any[], crew: any[] }>({ cast: [], crew: [] });
  const [trailerId, setTrailerId] = useState<string | null>(null);
  const [showTrailerModal, setShowTrailerModal] = useState(false);
  const [hasStreaming, setHasStreaming] = useState<boolean | null>(null);
  // Personalised poster: re-fetched on mount with JWT so affinity engine can select artwork
  const [personalizedPosterPath, setPersonalizedPosterPath] = useState<string | null>(null);

  const [currentUser, setCurrentUser] = useState<{ username: string; avatar: string } | null>(null);
  const [followedActors, setFollowedActors] = useState<any[]>([]);

  // Tab State
  const [activeTab, setActiveTab] = useState<'reviews' | 'sutra'>('reviews');

  // Soundtrack / Music
  const [soundtrackArtist, setSoundtrackArtist] = useState<string>('');
  const [artistSearchInput, setArtistSearchInput] = useState<string>('');
  const [showArtistCard, setShowArtistCard] = useState(false);

  // Reviews States
  const [reviews, setReviews] = useState<any[]>([]);
  const [userRating, setUserRating] = useState(3);
  const [reviewContent, setReviewContent] = useState('');
  const [reviewAuthor, setReviewAuthor] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  // GIF Picker States
  const [selectedGif, setSelectedGif] = useState<string>('');
  const [gifQuery, setGifQuery] = useState('');
  const [gifResults, setGifResults] = useState<string[]>([]);
  const [searchingGifs, setSearchingGifs] = useState(false);
  const [showGifPicker, setShowGifPicker] = useState(false);

  const handleGifSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setSearchingGifs(true);
    try {
      const url = gifQuery.trim()
        ? `https://api.giphy.com/v1/gifs/search?api_key=dc6zaTOxFJmzC&q=${encodeURIComponent(gifQuery)}&limit=12`
        : `https://api.giphy.com/v1/gifs/trending?api_key=dc6zaTOxFJmzC&limit=12`;
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        const urls = data.data.map((item: any) => item.images.fixed_height.url);
        setGifResults(urls);
      }
    } catch (err) {
      console.error('Failed to search GIFs:', err);
    } finally {
      setSearchingGifs(false);
    }
  };

  useEffect(() => {
    if (showGifPicker && gifResults.length === 0) {
      handleGifSearch();
    }
  }, [showGifPicker]);

  const fetchReviews = async () => {
    try {
      const res = await fetch(`${API_URL}/api/reviews/${movie.id}`);
      if (res.ok) {
        const data = await res.json();
        setReviews(data);
      }
    } catch (err) {
      console.error('Failed to fetch reviews:', err);
    }
  };

  // Fetch personalised poster on client mount (sends JWT so backend can apply genre affinity)
  useEffect(() => {
    const token = localStorage.getItem('cultpop_token');
    if (!token || !movie.id) return;
    const apiBase = movie.isTv ? 'tv' : 'movies';
    fetch(`${API_URL}/api/${apiBase}/${movie.id}`, {
      headers: { 'Authorization': `Bearer ${token}` }
    })
      .then(r => r.ok ? r.json() : null)
      .then(data => {
        if (data?.poster_path) {
          setPersonalizedPosterPath(data.poster_path);
        }
      })
      .catch(() => {});
  }, [movie.id, movie.isTv]);

  useEffect(() => {
    async function checkWatchlist() {
      const token = localStorage.getItem('cultpop_token');
      if (!token) return;
      try {
        const res = await fetch(`${API_URL}/api/watchlist/check/${movie.id}?listType=watchlist`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setIsWatchlisted(data.isWatchlisted);
        }

        const resLater = await fetch(`${API_URL}/api/watchlist/check/${movie.id}?listType=watch_later`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (resLater.ok) {
          const dataLater = await resLater.json();
          setIsWatchLater(dataLater.isWatchlisted);
        }
      } catch (err) {
        console.error('Failed to check watchlist status:', err);
      }
    }
    async function fetchCollections() {
      const token = localStorage.getItem('cultpop_token');
      if (!token) return;
      try {
        const res = await fetch(`${API_URL}/api/collections`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setCollections(data);
        }
      } catch {}
    }
    async function fetchCredits() {
      try {
        const apiBase = isTv ? 'tv' : 'movies';
        const res = await fetch(`${API_URL}/api/${apiBase}/${movie.id}/credits`);
        if (res.ok) {
          const data = await res.json();
          setCredits(data);
        }
      } catch (err) {
        console.error('Failed to fetch credits:', err);
      }
    }
    async function fetchTrailer() {
      try {
        const apiBase = isTv ? 'tv' : 'movies';
        const res = await fetch(`${API_URL}/api/${apiBase}/${movie.id}/videos`);
        if (res.ok) {
          const data = await res.json();
          const official = data.results?.find((v: any) => v.type === 'Trailer' && v.site === 'YouTube');
          if (official?.key) {
            setTrailerId(official.key);
          } else if (data.results?.[0]?.key) {
            setTrailerId(data.results[0].key);
          }
        }
      } catch (err) {
        console.error('Failed to fetch trailer:', err);
      }
    }
    async function checkWatched() {
      const token = localStorage.getItem('cultpop_token');
      if (!token) return;
      try {
        const res = await fetch(`${API_URL}/api/diary/check/${movie.id}`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setIsWatched(data.isWatched);
        }
      } catch (err) {
        console.error('Failed to check watched status:', err);
      }
    }
    checkWatchlist();
    checkWatched();
    fetchCollections();
    fetchReviews();
    fetchCredits();
    fetchTrailer();
  }, [movie.id, movie.title]);

  // Auto-detect soundtrack composer from credits once loaded
  useEffect(() => {
    if (credits.crew.length === 0) return;
    const composer = credits.crew.find(
      (c: any) => c.job === 'Original Music Composer' || c.job === 'Composer' || c.department === 'Sound'
    );
    if (composer?.name) {
      setSoundtrackArtist(composer.name);
      setArtistSearchInput(composer.name);
    }
  }, [credits.crew]);

  useEffect(() => {
    const saved = localStorage.getItem('cultpop_followed_actors');
    if (saved) {
      setFollowedActors(JSON.parse(saved));
    }
    const savedUser = localStorage.getItem('cultpop_user');
    if (savedUser) {
      const parsed = JSON.parse(savedUser);
      setCurrentUser(parsed);
      setReviewAuthor(parsed.username);
    }
    const handleStorage = () => {
      const savedUser = localStorage.getItem('cultpop_user');
      if (savedUser) {
        const parsed = JSON.parse(savedUser);
        setCurrentUser(parsed);
        setReviewAuthor(parsed.username);
      } else {
        setCurrentUser(null);
        setReviewAuthor('');
        setIsWatchlisted(false);
        setIsWatched(false);
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  // Actor actions migrated to dedicated route /person/[id]};

  const handleWatchedToggle = async () => {
    const token = localStorage.getItem('cultpop_token');
    if (!token) {
      window.dispatchEvent(new CustomEvent('open-login-modal'));
      return;
    }
    setWatchedLoading(true);
    try {
      if (isWatched) {
        const res = await fetch(`${API_URL}/api/diary/${movie.id}`, {
          method: 'DELETE',
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          setIsWatched(false);
        }
      } else {
        const res = await fetch(`${API_URL}/api/diary`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({
            movieId: movie.id,
            title: movie.title,
            poster_path: movie.poster_path,
            vote_average: movie.vote_average,
            release_date: movie.release_date,
            genres: movie.genres || []
          })
        });
        if (res.ok) {
          setIsWatched(true);
        }
      }
      window.dispatchEvent(new Event('storage'));
    } catch (err) {
      console.error('Failed to toggle watched status:', err);
    } finally {
      setWatchedLoading(false);
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = localStorage.getItem('cultpop_token');
    if (!token) {
      window.dispatchEvent(new CustomEvent('open-login-modal'));
      return;
    }
    
    const ratingLabels: Record<number, string> = {
      3: 'Thunder',
      4: 'Thunder Max',
      5: 'Thunderstrike'
    };
    const finalContent = reviewContent.trim() || `Marked as ${ratingLabels[userRating] || 'Thunder'}`;

    setSubmittingReview(true);
    try {
      const res = await fetch(`${API_URL}/api/reviews`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          movieId: movie.id,
          rating: userRating,
          content: finalContent,
          gifUrl: selectedGif
        })
      });
      if (res.ok) {
        setReviewContent('');
        setSelectedGif('');
        setUserRating(5);
        fetchReviews();

        // Automatically log movie into user's Diary Log upon review submission with attached review
        try {
          const diaryRes = await fetch(`${API_URL}/api/diary`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
              movieId: movie.id,
              title: movie.title,
              poster_path: movie.poster_path,
              vote_average: movie.vote_average,
              release_date: movie.release_date,
              userRating: userRating,
              reviewContent: finalContent,
              genres: movie.genres || []
            })
          });
          if (diaryRes.ok) {
            setIsWatched(true);
            window.dispatchEvent(new Event('storage'));
          }
        } catch (diaryErr) {
          console.error('Failed to auto-add to diary on review submit:', diaryErr);
        }
      }
    } catch (err) {
      console.error('Failed to submit review:', err);
    } finally {
      setSubmittingReview(false);
    }
  };


  const handleWatchLaterToggle = async () => {
    const token = localStorage.getItem('cultpop_token');
    if (!token) {
      window.dispatchEvent(new CustomEvent('open-login-modal'));
      return;
    }
    setWatchLaterLoading(true);
    try {
      if (isWatchLater) {
        const res = await fetch(`${API_URL}/api/watchlist/${movie.id}?listType=watch_later`, {
          method: 'DELETE',
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          setIsWatchLater(false);
        }
      } else {
        const res = await fetch(`${API_URL}/api/watchlist`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({
            movieId: movie.id,
            title: movie.title,
            poster_path: movie.poster_path,
            vote_average: movie.vote_average,
            release_date: movie.release_date,
            listType: 'watch_later'
          })
        });
        if (res.ok) {
          setIsWatchLater(true);
        }
      }
      window.dispatchEvent(new Event('storage'));
    } catch (err) {
      console.error('Failed to toggle watch later:', err);
    } finally {
      setWatchLaterLoading(false);
    }
  };

  const handleAddToCollection = async (colId: string) => {
    if (!colId) return;
    const token = localStorage.getItem('cultpop_token');
    if (!token) return;
    try {
      const res = await fetch(`${API_URL}/api/collections/${colId}/movies`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          movieId: movie.id,
          title: movie.title,
          poster_path: movie.poster_path
        })
      });
      if (res.ok) {
        alert('Added to collection successfully!');
        setSelectedColId('');
      } else {
        const d = await res.json();
        alert(d.error || 'Failed to add to collection');
      }
    } catch {
      alert('Error adding to collection');
    }
  };

  const handleWatchlistToggle = async () => {
    const token = localStorage.getItem('cultpop_token');
    if (!token) {
      window.dispatchEvent(new CustomEvent('open-login-modal'));
      return;
    }
    setWatchlistLoading(true);
    try {
      if (isWatchlisted) {
        const res = await fetch(`${API_URL}/api/watchlist/${movie.id}?listType=watchlist`, {
          method: 'DELETE',
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          setIsWatchlisted(false);
        }
      } else {
        const res = await fetch(`${API_URL}/api/watchlist`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({
            movieId: movie.id,
            title: movie.title,
            poster_path: movie.poster_path,
            vote_average: movie.vote_average,
            release_date: movie.release_date,
            listType: 'watchlist'
          })
        });
        if (res.ok) {
          setIsWatchlisted(true);
        }
      }
      window.dispatchEvent(new Event('storage'));
    } catch (err) {
      console.error('Failed to toggle watchlist:', err);
    } finally {
      setWatchlistLoading(false);
    }
  };

  const displayBackdrop = movie.backdrop_path
    ? `https://image.tmdb.org/t/p/original${movie.backdrop_path}`
    : null;
  // Use personalizedPosterPath (from client-side JWT fetch with genre affinity) when available
  const activePosterPath = personalizedPosterPath || movie.poster_path;
  const displayPoster = activePosterPath
    ? `https://image.tmdb.org/t/p/w500${activePosterPath}`
    : null;

  return (
    <div className="min-h-screen bg-[#111111] text-white">
      <div className="relative w-full min-h-[40vh] md:h-[60vh] bg-black overflow-hidden flex items-center justify-center">
        {activeSource ? (
          <div className="w-full h-full max-w-6xl mx-auto flex items-center justify-center p-4">
            <VideoPlayer
              src={activeSource}
              title={movie.title}
              onClose={() => setActiveSource(null)}
              onChangeSource={() => setShowModal(true)}
            />
          </div>
        ) : (
          <>
            {displayBackdrop ? (
              <div
                className="absolute inset-0 bg-cover bg-center"
                style={{ backgroundImage: `url(${displayBackdrop})` }}
              />
            ) : (
              <div className="absolute inset-0 bg-white/5" />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-[#111111] via-[#111111]/60 to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-r from-[#111111]/80 via-transparent to-transparent" />
          </>
        )}
      </div>

      <div className="max-w-6xl mx-auto px-6 lg:px-12 -mt-20 md:-mt-48 relative z-10 pb-20">
        <div className="flex flex-col md:flex-row gap-8">
          {displayPoster && (
            <div className="flex-shrink-0 w-full max-w-md mx-auto md:mx-0 md:w-64 flex flex-col gap-4">
              <div className="border border-white/10 shadow-2xl shadow-black/50 overflow-hidden bg-white/5 aspect-[2/3] relative">
                <Image
                  src={displayPoster}
                  alt={movie.title}
                  fill
                  sizes="(max-width: 768px) 100vw, 256px"
                  className="object-cover"
                  priority
                />
              </div>
              <WhereToWatch 
                title={movie.title} 
                year={movie.release_date ? new Date(movie.release_date).getFullYear().toString() : ''} 
                imdbId={movie.id.toString()} 
                isTv={isTv}
                releaseDate={movie.release_date}
                watchProviders={movie.watch_providers}
                onAvailabilityLoaded={(streaming) => setHasStreaming(streaming)}
              />
            </div>
          )}

          <div className="flex flex-col justify-end gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-4xl md:text-6xl font-bold text-white leading-tight">
                {movie.title}
              </h1>
              {hasStreaming !== null && (
                <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                  hasStreaming 
                    ? 'bg-green-500/10 border border-green-500/20 text-green-400' 
                    : isTv
                      ? 'bg-blue-500/10 border border-blue-500/20 text-blue-400'
                      : 'bg-[#E8FF00]/10 border border-[#E8FF00]/20 text-[#E8FF00]'
                }`}>
                  {hasStreaming ? '📺 Streaming Now' : isTv ? '🔍 Check JustWatch' : '🎟️ In Theaters Only'}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-4 text-sm text-white/60">
              {movie.release_date && (
                <span>{new Date(movie.release_date).getFullYear()}</span>
              )}
              {isTv && (movie as any).number_of_seasons && (
                <span className="text-white/80 font-semibold">{(movie as any).number_of_seasons} Season{(movie as any).number_of_seasons > 1 ? 's' : ''}</span>
              )}
              {isTv && (movie as any).number_of_episodes && (
                <span>{(movie as any).number_of_episodes} Episodes</span>
              )}
              {!isTv && movie.runtime && (
                <span>{Math.floor(movie.runtime / 60)}h {movie.runtime % 60}m</span>
              )}
              {isTv && movie.runtime && (
                <span>~{movie.runtime}min / ep</span>
              )}
              {movie.vote_average && (
                <span className="flex items-center gap-1 text-[#E8FF00] font-semibold" title="TMDB User Score">
                  <span className="text-[10px] text-white/40 font-bold mr-0.5">TMDB</span>
                  <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 20 20">
                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                  </svg>
                  {movie.vote_average.toFixed(1)}
                </span>
              )}
              {movie.imdbRating && movie.imdbRating !== 'N/A' && (
                <span className="flex items-center gap-1 text-yellow-400 font-semibold" title="IMDb Rating">
                  <span className="text-[10px] text-white/40 font-bold mr-0.5">IMDb</span>
                  <span>⭐ {movie.imdbRating}</span>
                </span>
              )}
              {movie.rottenTomatoes && movie.rottenTomatoes !== 'N/A' && (
                <span className="flex items-center gap-1 text-red-500 font-semibold" title="Rotten Tomatoes Score">
                  <span className="text-[10px] text-white/40 font-bold mr-0.5">RT</span>
                  <span>🍅 {movie.rottenTomatoes}</span>
                </span>
              )}
            </div>

            {movie.genres && movie.genres.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {movie.genres.map((g) => (
                  <button
                    key={g.id}
                    onClick={() => router.push(`/search?genre=${g.id}`)}
                    className="px-3 py-1 border border-white/20 text-xs text-white/70 hover:text-[#E8FF00] hover:border-[#E8FF00] transition-colors uppercase tracking-wider cursor-pointer"
                  >
                    {g.name}
                  </button>
                ))}
              </div>
            )}

            {/* Respectful Energy Meter UI */}
            {(() => {
              const totalRatings = reviews.reduce((sum, r) => sum + r.rating, 0);
              const averageRating = reviews.length > 0 ? totalRatings / reviews.length : 0;

              let chargeLabel = 'No Charge';
              let chargeColor = 'text-gray-600';
              let chargeBg = 'bg-transparent border-0 shadow-none p-0';
              let boltElement = <svg viewBox="0 0 24 24" className="w-14 h-14 fill-current text-gray-500"><path d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>;

              if (averageRating > 0) {
                if (averageRating < 3.5) {
                  chargeLabel = 'Thunder Charge';
                  chargeColor = 'text-[#E8FF00]';
                  chargeBg = 'bg-transparent border-0 shadow-none p-0';
                  boltElement = <Thunder3D active={true} />;
                } else if (averageRating < 4.5) {
                  chargeLabel = 'Thunder Max Charge';
                  chargeColor = 'text-[#3B82F6]';
                  chargeBg = 'bg-transparent border-0 shadow-none p-0';
                  boltElement = <ThunderMax3D active={true} />;
                } else {
                  chargeLabel = 'Thunderstrike Charge';
                  chargeColor = 'text-[#A855F7]';
                  chargeBg = 'bg-transparent border-0 shadow-none p-0';
                  boltElement = <Thunderstrike3D active={true} />;
                }
              }

              return (
                <div className={`mt-6 flex items-center gap-5 transition-all duration-300 ${chargeBg}`}>
                  <div className="relative flex-shrink-0">
                    {boltElement}
                  </div>
                  <div>
                    <span className="text-[9px] font-black uppercase tracking-widest text-white/40 block mb-1">Movie Charge State</span>
                    <h3 className={`text-base font-black uppercase tracking-wider transition-colors duration-300 ${chargeColor}`}>{chargeLabel}</h3>
                    <span className="text-xs text-gray-400 block mt-1">
                      {reviews.length > 0 
                        ? `Power Index: ${averageRating.toFixed(1)} / 5.0 (${reviews.length} readings)` 
                        : 'Awaiting first energy reading'}
                    </span>
                  </div>
                </div>
              );
            })()}

            {/* Seasons strip for TV shows */}
            {isTv && (movie as any).seasons && (movie as any).seasons.length > 0 && (
              <div className="mt-2">
                <h3 className="text-[10px] font-bold uppercase tracking-wider text-white/40 mb-2">Seasons</h3>
                <div className="flex gap-2 flex-wrap">
                  {((movie as any).seasons as any[])
                    .filter(s => s.season_number > 0) // skip specials (season 0)
                    .map((s: any) => (
                      <div
                        key={s.id}
                        title={s.name}
                        className="flex flex-col items-center bg-white/5 border border-white/10 rounded-lg px-3 py-2 hover:border-[#E8FF00]/40 hover:bg-[#E8FF00]/5 transition-all cursor-default"
                      >
                        <span className="text-[10px] font-black text-[#E8FF00] uppercase tracking-widest">S{s.season_number}</span>
                        <span className="text-[8px] text-white/40 mt-0.5">{s.episode_count} eps</span>
                        {s.air_date && (
                          <span className="text-[8px] text-white/30">{s.air_date.split('-')[0]}</span>
                        )}
                      </div>
                    ))}
                </div>
              </div>
            )}

            {movie.overview && (
              <p className="text-white/70 text-base md:text-lg leading-relaxed max-w-2xl">
                {movie.overview}
              </p>
            )}

            {credits.cast.length > 0 && (
              <div className="mt-4 max-w-2xl">
                <h3 className="text-[10px] font-bold uppercase tracking-wider text-white/40 mb-3">Cast & Crew</h3>
                <div className="flex gap-4 overflow-x-auto pb-2 scrollbar-thin scrollbar-thumb-white/10">
                  {credits.crew.filter(c => c.job === 'Director').map(dir => (
                    <div key={dir.name} className="flex-shrink-0 w-20 bg-white/5 border border-white/5 rounded p-2 text-center flex flex-col justify-center min-h-[72px]">
                      <span className="text-[8px] text-[#E8FF00] font-bold uppercase tracking-wider block mb-0.5">Director</span>
                      <p className="text-[10px] font-bold text-white line-clamp-2 leading-tight">{dir.name}</p>
                    </div>
                  ))}
                  {credits.cast.slice(0, 10).map((actor) => (
                    <Link
                      key={actor.name}
                      href={`/person/${actor.id}`}
                      className="flex-shrink-0 w-16 flex flex-col gap-1 text-center cursor-pointer hover:scale-105 transition-transform"
                    >
                      <div className="w-12 h-12 rounded-full overflow-hidden bg-white/5 border border-white/10 mx-auto aspect-square">
                        {actor.profile_path ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img
                            src={`https://image.tmdb.org/t/p/w185${actor.profile_path}`}
                            alt={actor.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-[10px] font-bold text-white/30">
                            {actor.name[0]}
                          </div>
                        )}
                      </div>
                      <p className="text-[10px] font-bold text-white line-clamp-1 leading-tight">{actor.name}</p>
                      <p className="text-[8px] text-white/50 line-clamp-1 leading-none">{actor.character}</p>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {/* ── Soundtrack & Music ───────────────────────────────────────── */}
            {(() => {
              const composer = credits.crew?.find(
                (c: any) => c.job === 'Original Music Composer' || c.job === 'Composer' || c.job === 'Music'
              );
              
              const artistName = composer?.name || soundtrackArtist;
              const displayProfile = composer?.profile_path 
                ? `https://image.tmdb.org/t/p/w185${composer.profile_path}`
                : null;

              return (
                <div className="mt-8 border-t border-white/5 pt-6 max-w-2xl">
                  <h3 className="text-[10px] font-bold uppercase tracking-widest text-white/40 mb-3">
                    Soundtrack & Composer
                  </h3>
                  
                  {artistName ? (
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 py-3 border-b border-white/5">
                      <div className="flex items-center gap-3.5">
                        <div className="w-12 h-12 rounded-full overflow-hidden bg-white/10 border border-white/10 flex-shrink-0 relative">
                          {displayProfile ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={displayProfile} alt={artistName} className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-xs font-bold text-white/30">
                              {artistName[0]}
                            </div>
                          )}
                        </div>
                        <div>
                          <span className="text-[9px] text-[#E8FF00] font-black uppercase tracking-widest block">Original Score</span>
                          <h4 className="text-sm font-bold text-white leading-tight mt-0.5">{artistName}</h4>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        <a
                          href={`https://open.spotify.com/search/${encodeURIComponent(artistName)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-9 h-9 rounded-full bg-[#1DB954]/10 hover:bg-[#1DB954]/20 border border-[#1DB954]/20 hover:border-[#1DB954]/50 flex items-center justify-center transition-all duration-200 cursor-pointer"
                          title="Search on Spotify"
                        >
                          <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current text-[#1DB954]">
                            <path d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z" />
                          </svg>
                        </a>
                        <a
                          href={`https://music.youtube.com/search?q=${encodeURIComponent(artistName)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-9 h-9 rounded-full bg-[#FF0000]/10 hover:bg-[#FF0000]/20 border border-[#FF0000]/20 hover:border-[#FF0000]/50 flex items-center justify-center transition-all duration-200 cursor-pointer"
                          title="Search on YouTube Music"
                        >
                          <svg viewBox="0 0 24 24" className="w-5 h-5">
                            <circle cx="12" cy="12" r="10" fill="#FF0000" />
                            <circle cx="12" cy="12" r="7" fill="none" stroke="#FFFFFF" strokeWidth="1.2" />
                            <polygon points="10.5,9 15.5,12 10.5,15" fill="#FFFFFF" />
                          </svg>
                        </a>
                      </div>
                    </div>
                  ) : (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (artistSearchInput.trim()) {
                          setSoundtrackArtist(artistSearchInput.trim());
                        }
                      }}
                      className="flex gap-2"
                    >
                      <input
                        type="text"
                        value={artistSearchInput}
                        onChange={(e) => setArtistSearchInput(e.target.value)}
                        placeholder="Search soundtrack artist…"
                        className="flex-grow bg-black/40 border border-white/10 focus:border-[#E8FF00]/50 px-3 py-2 text-xs text-white placeholder-white/20 outline-none transition-colors rounded-l"
                      />
                      <button
                        type="submit"
                        className="px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/10 text-white font-bold text-[10px] uppercase tracking-wider rounded-r transition-colors cursor-pointer"
                      >
                        Search
                      </button>
                    </form>
                  )}
                </div>
              );
            })()}

            {(() => {
              const imdbId = movie.imdb_id || (movie as any).imdb_id;
              const wikipediaUrl = `https://en.wikipedia.org/w/index.php?search=${encodeURIComponent(movie.title + ' film')}`;
              const imdbUrl = imdbId ? `https://www.imdb.com/title/${imdbId}/` : `https://www.imdb.com/find?q=${encodeURIComponent(movie.title)}`;
              const letterboxdUrl = imdbId ? `https://letterboxd.com/imdb/${imdbId}/` : `https://letterboxd.com/search/${encodeURIComponent(movie.title)}/`;
              const googleUrl = `https://www.google.com/search?q=${encodeURIComponent(movie.title + ' movie')}`;
              const spotifySearchUrl = `https://open.spotify.com/search/${encodeURIComponent(movie.title + ' soundtrack')}`;
              const youtubeMusicSearchUrl = `https://music.youtube.com/search?q=${encodeURIComponent(movie.title + ' soundtrack')}`;
              const redditUrl = `https://www.reddit.com/search/?q=${encodeURIComponent(movie.title + ' film')}`;
              const twitterUrl = `https://x.com/search?q=${encodeURIComponent(movie.title + ' movie')}`;

              return (
                <div className="flex flex-wrap items-center gap-4 mt-2">
                  <div className="flex flex-wrap gap-3">
                    {trailerId && (
                      <button
                        onClick={() => setShowTrailerModal(true)}
                        className="px-6 py-3 border border-white/20 text-white font-bold text-sm uppercase tracking-wider hover:border-[#E8FF00] hover:text-[#E8FF00] transition-colors cursor-pointer"
                      >
                        🎬 Trailer
                      </button>
                    )}
                    <button
                      onClick={handleWatchlistToggle}
                      disabled={watchlistLoading}
                      className={`px-6 py-3 border text-sm uppercase tracking-wider transition-colors disabled:opacity-50 cursor-pointer ${
                        isWatchlisted
                          ? 'border-[#E8FF00] text-[#E8FF00] bg-[#E8FF00]/10 hover:bg-[#E8FF00]/20'
                          : 'border-white/30 text-white hover:border-[#E8FF00] hover:text-[#E8FF00]'
                      }`}
                    >
                      {watchlistLoading ? '...' : isWatchlisted ? '✓ Watchlist' : '+ Watchlist'}
                    </button>
                    <button
                      onClick={handleWatchLaterToggle}
                      disabled={watchLaterLoading}
                      className={`px-6 py-3 border text-sm uppercase tracking-wider transition-colors disabled:opacity-50 cursor-pointer ${
                        isWatchLater
                          ? 'border-[#E8FF00] text-[#E8FF00] bg-[#E8FF00]/10 hover:bg-[#E8FF00]/20'
                          : 'border-white/30 text-white hover:border-[#E8FF00] hover:text-[#E8FF00]'
                      }`}
                    >
                      {watchLaterLoading ? '...' : isWatchLater ? '✓ Watch Later' : '+ Watch Later'}
                    </button>
                    <button
                      onClick={handleWatchedToggle}
                      disabled={watchedLoading}
                      className={`px-6 py-3 border text-sm uppercase tracking-wider transition-colors disabled:opacity-50 cursor-pointer ${
                        isWatched
                          ? 'border-green-500 text-green-500 bg-green-500/10 hover:bg-green-500/20'
                          : 'border-white/30 text-white hover:border-green-500 hover:text-green-500'
                      }`}
                    >
                      {watchedLoading ? '...' : isWatched ? '✓ Watched' : '👁 Watched'}
                    </button>

                    {collections.length > 0 && (
                      <div className="relative">
                        <select
                          value={selectedColId}
                          onChange={(e) => {
                            const val = e.target.value;
                            setSelectedColId(val);
                            handleAddToCollection(val);
                          }}
                          className="px-4 py-3 bg-[#181818] border border-white/20 text-white font-bold text-xs uppercase tracking-wider rounded transition-colors cursor-pointer outline-none focus:border-[#E8FF00]"
                        >
                          <option value="">+ Add to Collection</option>
                          {collections.map((col) => (
                            <option key={col._id} value={col._id}>{col.name}</option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-4 border-l border-white/10 pl-4 h-10">
                    <a
                      href={wikipediaUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="opacity-50 hover:opacity-100 transition-opacity hover:scale-105 transform duration-200"
                      title="Search Wikipedia"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src="https://upload.wikimedia.org/wikipedia/commons/8/80/Wikipedia-logo-v2.svg" alt="Wikipedia" className="w-5 h-5 invert" />
                    </a>
                    <a
                      href={imdbUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="opacity-50 hover:opacity-100 transition-opacity hover:scale-105 transform duration-200"
                      title="View on IMDb"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src="https://upload.wikimedia.org/wikipedia/commons/6/69/IMDB_Logo_2016.svg" alt="IMDb" className="h-4" />
                    </a>
                    <a
                      href={letterboxdUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="opacity-50 hover:opacity-100 transition-opacity hover:scale-105 transform duration-200 flex items-center justify-center"
                      title="View on Letterboxd"
                    >
                      <svg viewBox="0 0 50 16" className="h-3 w-10 text-white fill-current">
                        <circle cx="8" cy="8" r="7" fill="#FF8000" />
                        <circle cx="18" cy="8" r="7" fill="#00C030" />
                        <circle cx="28" cy="8" r="7" fill="#00B0EA" />
                      </svg>
                    </a>
                    <a
                      href={redditUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="opacity-50 hover:opacity-100 transition-opacity hover:scale-105 transform duration-200 flex items-center justify-center"
                      title="Search Reddit Discussions"
                    >
                      <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current text-[#FF4500]">
                        <path d="M24 11.5c0-1.65-1.35-3-3-3-.96 0-1.86.48-2.42 1.24-1.64-1-3.75-1.64-5.99-1.72l1.22-3.8 3.99.88c.04.97.85 1.74 1.83 1.74 1.02 0 1.85-.83 1.85-1.85s-.83-1.85-1.85-1.85c-.88 0-1.62.62-1.8 1.44l-4.39-.97c-.24-.06-.49.07-.57.3l-1.42 4.41c-2.31.06-4.5.71-6.19 1.73-.55-.73-1.43-1.19-2.41-1.19-1.65 0-3 1.35-3 3 0 1.12.61 2.1 1.53 2.61-.06.3-.1.6-.1.9 0 3.72 4.44 6.75 9.9 6.75s9.9-3.03 9.9-6.75c0-.3-.04-.6-.1-.9.89-.51 1.49-1.48 1.49-2.59zM6 13.5c0-1.1.9-2 2-2s2 .9 2 2-.9 2-2 2-2-.9-2-2zm10.96 4.3c-1.31 1.31-3.78 1.41-4.96 1.41s-3.65-.1-4.96-1.41c-.19-.19-.19-.51 0-.7.19-.19.51-.19.7 0 1.02 1.02 3.1 1.11 4.26 1.11 1.15 0 3.24-.09 4.26-1.11.19-.19.51-.19.7 0 .19.19.19.51 0 .7zm-.96-2.3c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2z"/>
                      </svg>
                    </a>
                    <a
                      href={twitterUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="opacity-50 hover:opacity-100 transition-opacity hover:scale-105 transform duration-200 flex items-center justify-center"
                      title="Search X Discussions"
                    >
                      <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current text-white">
                        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                      </svg>
                    </a>
                    <a
                      href={spotifySearchUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="opacity-50 hover:opacity-100 transition-opacity hover:scale-105 transform duration-200 flex items-center justify-center"
                      title="Search Soundtrack on Spotify"
                    >
                      <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current text-[#1DB954]">
                        <path d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z" />
                      </svg>
                    </a>
                    <a
                      href={youtubeMusicSearchUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="opacity-50 hover:opacity-100 transition-opacity hover:scale-105 transform duration-200 flex items-center justify-center"
                      title="Search Soundtrack on YouTube Music"
                    >
                      <svg viewBox="0 0 24 24" className="w-5 h-5">
                        <circle cx="12" cy="12" r="10" fill="#FF0000" />
                        <circle cx="12" cy="12" r="7" fill="none" stroke="#FFFFFF" strokeWidth="1.2" />
                        <polygon points="10.5,9 15.5,12 10.5,15" fill="#FFFFFF" />
                      </svg>
                    </a>
                    <a
                      href={googleUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="opacity-50 hover:opacity-100 transition-opacity hover:scale-105 transform duration-200"
                      title="Google Search"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src="https://upload.wikimedia.org/wikipedia/commons/2/2f/Google_2015_logo.svg" alt="Google" className="h-4" />
                    </a>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-6 lg:px-12 pb-20 mt-16 border-t border-white/5 pt-12">
        <div className="flex gap-8 border-b border-white/5 mb-8">
          <button
            onClick={() => setActiveTab('reviews')}
            className={`pb-4 text-lg font-bold border-b-2 transition-all outline-none cursor-pointer ${
              activeTab === 'reviews'
                ? 'border-[#E8FF00] text-[#E8FF00]'
                : 'border-transparent text-white/40 hover:text-white'
            }`}
          >
            Reviews ({reviews.length})
          </button>
          <button
            onClick={() => setActiveTab('sutra')}
            className={`pb-4 text-lg font-bold border-b-2 transition-all outline-none cursor-pointer ${
              activeTab === 'sutra'
                ? 'border-[#E8FF00] text-[#E8FF00]'
                : 'border-transparent text-white/40 hover:text-white'
            }`}
          >
            Feed
          </button>
        </div>

        {activeTab === 'reviews' ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-12 animate-fadeIn">
            <div className="lg:col-span-1 bg-transparent p-0 border-0 shadow-none flex flex-col gap-6">
              <h3 className="text-lg font-semibold text-white/90">Add Your Review</h3>
              {currentUser ? (
                <form onSubmit={handleReviewSubmit} className="flex flex-col gap-4">
                  <div className="flex flex-col gap-2">
                    <span className="text-xs text-white/60 uppercase tracking-wider">Rating</span>
                    <div className="flex gap-4">
                      {([
                        { rating: 3, activeColor: 'scale-115 opacity-100', color: 'opacity-40 hover:opacity-100 hover:scale-110', icon: <Thunder3D active={userRating === 3} /> },
                        { rating: 4, activeColor: 'scale-115 opacity-100', color: 'opacity-40 hover:opacity-100 hover:scale-110', icon: <ThunderMax3D active={userRating === 4} /> },
                        { rating: 5, activeColor: 'scale-115 opacity-100', color: 'opacity-40 hover:opacity-100 hover:scale-110', icon: <Thunderstrike3D active={userRating === 5} /> }
                      ]).map((tag) => (
                        <button
                          key={tag.rating}
                          type="button"
                          onClick={() => setUserRating(tag.rating)}
                          className={`w-12 h-12 flex items-center justify-center transition-all duration-300 active:translate-y-0.5 cursor-pointer bg-transparent border-0 outline-none ${
                            userRating === tag.rating ? tag.activeColor : tag.color
                          }`}
                        >
                          {tag.icon}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center gap-3 bg-black/20 p-3 border border-white/5 rounded">
                    <div className="w-8 h-8 rounded-full bg-[#E8FF00] flex items-center justify-center text-black font-bold text-sm">
                      {currentUser.avatar}
                    </div>
                    <div>
                      <span className="text-[10px] text-white/40 block uppercase font-bold tracking-wider">Reviewing as</span>
                      <span className="text-xs font-bold text-[#E8FF00] block">{currentUser.username}</span>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2">
                    <span className="text-xs text-white/60 uppercase tracking-wider">Review</span>
                    <textarea
                      rows={4}
                      placeholder="Share your thoughts about this movie (optional)..."
                      value={reviewContent}
                      onChange={(e) => setReviewContent(e.target.value)}
                      className="bg-black/40 border border-white/10 focus:border-[#E8FF00] px-4 py-2.5 text-sm text-white placeholder-white/20 outline-none transition-colors resize-none"
                    />
                  </div>

                  {/* GIF Trigger & Selected Preview */}
                  <div className="flex flex-col gap-2">
                    <div className="flex justify-between items-center">
                      <span className="text-xs text-white/60 uppercase tracking-wider">Reaction GIF</span>
                      <button
                        type="button"
                        onClick={() => setShowGifPicker(!showGifPicker)}
                        className="text-[10px] uppercase font-black tracking-widest text-[#E8FF00] hover:underline cursor-pointer"
                      >
                        {showGifPicker ? 'Close Picker' : '+ Add GIF/Sticker'}
                      </button>
                    </div>

                    {selectedGif && (
                      <div className="relative w-36 aspect-video border border-white/10 rounded overflow-hidden bg-black/40">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={selectedGif} alt="Selected GIF" className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() => setSelectedGif('')}
                          className="absolute top-1 right-1 w-5 h-5 bg-black/85 text-white text-[10px] rounded-full flex items-center justify-center font-bold hover:bg-red-500 cursor-pointer"
                        >
                          ✕
                        </button>
                      </div>
                    )}

                    {showGifPicker && (
                      <div className="space-y-3 p-3 bg-black/45 border border-white/5 rounded">
                        <div className="flex gap-2">
                          <input
                            type="text"
                            placeholder="Search GIPHY (e.g. Cinema)..."
                            value={gifQuery}
                            onChange={(e) => setGifQuery(e.target.value)}
                            className="flex-grow bg-black/40 border border-white/10 focus:border-[#E8FF00] px-3 py-1.5 text-xs text-white outline-none"
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                handleGifSearch(e);
                              }
                            }}
                          />
                          <button
                            type="button"
                            onClick={() => handleGifSearch()}
                            className="px-3 bg-white/10 text-white text-xs font-bold uppercase rounded hover:bg-white/20 cursor-pointer"
                          >
                            Find
                          </button>
                        </div>
                        {searchingGifs && <div className="text-[10px] text-white/40 italic">Searching GIPHY...</div>}
                        {gifResults.length > 0 && (
                          <div className="grid grid-cols-3 gap-1.5 max-h-32 overflow-y-auto pr-1">
                            {gifResults.map((url, idx) => (
                              <button
                                key={idx}
                                type="button"
                                onClick={() => {
                                  setSelectedGif(url);
                                  setShowGifPicker(false);
                                }}
                                className="relative aspect-video border border-white/5 rounded overflow-hidden hover:border-[#E8FF00] focus:border-[#E8FF00] transition-colors cursor-pointer"
                              >
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img src={url} alt="gif preview" className="w-full h-full object-cover" />
                              </button>
                            ))}
                          </div>
                        )}
                        <div className="text-[9px] text-white/30 text-right uppercase tracking-wider font-bold">
                          ⚡ Powered by GIPHY
                        </div>
                      </div>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={submittingReview}
                    className="w-full py-3 bg-[#E8FF00] text-[#111111] font-bold text-sm uppercase tracking-wider hover:bg-[#E8FF00]/90 transition-colors disabled:opacity-50 mt-2"
                  >
                    {submittingReview ? 'Submitting...' : 'Submit Review'}
                  </button>
                </form>
              ) : (
                <div className="text-center py-10 bg-black/20 border border-white/5 rounded flex flex-col items-center justify-center gap-4">
                  <p className="text-xs text-white/40">You must be logged in to review movies.</p>
                  <button
                    type="button"
                    onClick={() => {
                      window.dispatchEvent(new CustomEvent('open-login-modal'));
                    }}
                    className="px-5 py-2.5 bg-[#E8FF00] text-black font-bold text-xs uppercase tracking-wider hover:bg-[#E8FF00]/80 transition-colors"
                  >
                    Log In / Sign Up
                  </button>
                </div>
              )}
            </div>

            <div className="lg:col-span-2 flex flex-col gap-6">
              <h3 className="text-lg font-semibold text-white/90">Community Reviews</h3>
              
              {reviews.length > 0 ? (
                <div className="flex flex-col gap-5 max-h-[600px] overflow-y-auto pr-2">
                  {reviews.map((rev) => {
                    const initials = rev.author ? rev.author[0].toUpperCase() : '?';
                    const ratingTag = (rev.rating === 1 || rev.rating === 3) 
                      ? { label: 'THUNDER', color: 'text-[#E8FF00] border-white/10 bg-amber-500/10', icon: <TinyThunder /> }
                      : rev.rating === 4 
                        ? { label: 'THUNDER MAX', color: 'text-[#3B82F6] border-white/10 bg-cyan-500/10', icon: <TinyThunderMax /> }
                        : { label: 'THUNDERSTRIKE', color: 'text-[#A855F7] border-white/10 bg-purple-500/10', icon: <TinyThunderstrike /> };
                    return (
                      <div key={rev._id} className="flex gap-3 border-b border-white/5 pb-5">
                        {/* Avatar chip */}
                        <div className="w-8 h-8 rounded-full bg-white/10 flex-shrink-0 flex items-center justify-center text-xs font-black text-white/70 border border-white/10 mt-0.5">
                          {initials}
                        </div>
                        <div className="flex-grow min-w-0">
                          <div className="flex justify-between items-center mb-1.5 gap-2">
                            <div>
                              <span className="font-bold text-white/90 text-sm">{rev.author}</span>
                              <span className="text-[10px] text-white/25 ml-2">{new Date(rev.createdAt).toLocaleDateString()}</span>
                            </div>
                            <span className={`text-[9px] font-black uppercase tracking-widest px-2.5 py-1 border rounded-full flex-shrink-0 flex items-center gap-1 ${ratingTag.color}`}>
                              {ratingTag.icon}
                              <span>{ratingTag.label}</span>
                            </span>
                          </div>
                          <p className="text-white/65 text-sm leading-relaxed whitespace-pre-wrap">{rev.content}</p>
                          {rev.gifUrl && (
                            <div className="mt-3 max-w-[240px] rounded border border-white/10 overflow-hidden bg-black/40">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img src={rev.gifUrl} alt="Reaction GIF" className="w-full h-auto object-cover" />
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-12 bg-white/5 border border-white/10 flex flex-col justify-center items-center">
                  <span className="text-white/20 text-4xl mb-2">✍</span>
                  <p className="text-white/30 text-sm">No reviews yet. Be the first to share your thoughts!</p>
                </div>
              )}
            </div>
          </div>
        ) : (
          <SutraFeed movie={movie} />
        )}
      </div>

      {showModal && (
        <SourceModal
          movieTitle={movie.title}
          onConfirm={(url) => {
            setActiveSource(url);
            setShowModal(false);
          }}
          onClose={() => setShowModal(false)}
        />
      )}

      {showTrailerModal && trailerId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 animate-fadeIn">
          <div className="relative w-full max-w-4xl aspect-video bg-black rounded-lg border border-white/10 overflow-hidden">
            <button
              onClick={() => setShowTrailerModal(false)}
              className="absolute top-3 right-3 z-10 px-3 py-1.5 bg-black/60 hover:bg-black border border-white/10 text-white text-xs uppercase tracking-wider rounded cursor-pointer transition-colors"
            >
              Close ✕
            </button>
            <iframe
              src={`https://www.youtube.com/embed/${trailerId}?autoplay=1`}
              title={`${movie.title} Trailer`}
              className="w-full h-full border-none"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
          {/* Actor Detail Modal removed - now handles via dedicated /person/[id] route */}
        </div>
      )}
    </div>
  );
}
