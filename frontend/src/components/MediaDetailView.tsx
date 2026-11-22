'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { Play, Plus, Check, FolderPlus, RotateCcw, Bookmark, Heart, Repeat, BookmarkPlus } from 'lucide-react';
import toast from 'react-hot-toast';
import { SourceModal } from './SourceModal';
import { VideoPlayer } from './VideoPlayer';
import SutraFeed from './SutraFeed';
import MovieSoundtrack from './MovieSoundtrack';
import SpotifyArtistCard from './SpotifyArtistCard';
import { FranchiseEcosystem } from './FranchiseEcosystem';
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
  ageRating?: string;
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
      <path d="M35 22L20 38h12v14l15-18H35V22z" fill="#FF4B2B" />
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
      <path d="M35 22L20 38h12v14l15-18H35V22z" fill="#FF4B2B" />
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

export function MediaDetailView({ movie, isTv = false }: { movie: Movie; isTv?: boolean }) {
  const router = useRouter();
  const [showModal, setShowModal] = useState(false);
  const [activeSource, setActiveSource] = useState<string | null>(null);
  const [isWatchlisted, setIsWatchlisted] = useState(false);
  const [watchlistLoading, setWatchlistLoading] = useState(false);
  const [isLiked, setIsLiked] = useState(false);
  const [likeLoading, setLikeLoading] = useState(false);
  const [collections, setCollections] = useState<any[]>([]);
  const [selectedColId, setSelectedColId] = useState('');
  const [showColPopover, setShowColPopover] = useState(false);
  const [newCollectionName, setNewCollectionName] = useState('');
  const [activeDetailTab, setActiveDetailTab] = useState<'feed' | 'soundtrack'>('feed');
  const [isWatched, setIsWatched] = useState(false);
  const [watchedLoading, setWatchedLoading] = useState(false);
  const [credits, setCredits] = useState<{ cast: any[], crew: any[] }>({ cast: [], crew: [] });
  const [trailerId, setTrailerId] = useState<string | null>(null);
  const [showTrailerModal, setShowTrailerModal] = useState(false);
  const [showLogModal, setShowLogModal] = useState(false);
  const [logRating, setLogRating] = useState(0);
  const [logRatingHover, setLogRatingHover] = useState(0);
  const [logThoughts, setLogThoughts] = useState('');
  const [diaryEntry, setDiaryEntry] = useState<any | null>(null);
  const [hasStreaming, setHasStreaming] = useState<boolean | null>(null);
  // Personalised poster: re-fetched on mount with JWT so affinity engine can select artwork
  const [personalizedPosterPath, setPersonalizedPosterPath] = useState<string | null>(null);

  const [currentUser, setCurrentUser] = useState<{ username: string; avatar: string } | null>(null);
  const [followedActors, setFollowedActors] = useState<any[]>([]);

  // Lock body scroll when any modal is open
  useEffect(() => {
    if (showLogModal || showTrailerModal) {
      const orig = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
          setShowLogModal(false);
          setShowTrailerModal(false);
        }
      };
      window.addEventListener('keydown', handleKeyDown);
      return () => {
        document.body.style.overflow = orig;
        window.removeEventListener('keydown', handleKeyDown);
      };
    }
  }, [showLogModal, showTrailerModal]);



  // Soundtrack / Music
  const [soundtrackArtist, setSoundtrackArtist] = useState<string>('');
  const [artistSearchInput, setArtistSearchInput] = useState<string>('');
  const [showArtistCard, setShowArtistCard] = useState(false);



  // Rewatch & Availability States
  const [rewatchCount, setRewatchCount] = useState(0);
  const [isRewatching, setIsRewatching] = useState(false);
  const [availabilityPlatforms, setAvailabilityPlatforms] = useState<any[]>([]);

  useEffect(() => {
    const savedUser = localStorage.getItem('cultpop_user');
    if (savedUser) {
      const parsed = JSON.parse(savedUser);
      const key = `rewatch_${parsed.id || parsed._id || parsed.username}_${movie.id}`;
      const savedCount = localStorage.getItem(key);
      if (savedCount) {
        setRewatchCount(parseInt(savedCount));
      } else {
        setRewatchCount(0);
      }
    }
  }, [movie.id, currentUser]);

  useEffect(() => {
    const fetchAvailability = async () => {
      let targetCountry = localStorage.getItem('cultpop_user_country') || 'US';
      if (!localStorage.getItem('cultpop_user_country')) {
        try {
          const geoRes = await fetch('https://ipapi.co/json/');
          const geoData = await geoRes.json();
          if (geoData.country_code) {
            targetCountry = geoData.country_code;
          }
        } catch (e) {
          // Quietly fallback
        }
      }
      try {
        const { scraperService } = await import('@/lib/services/scraper');
        const data = await scraperService.getAvailability(
          movie.id.toString(),
          movie.title,
          movie.release_date ? new Date(movie.release_date).getFullYear().toString() : '',
          targetCountry,
          isTv
        );
        let allPlatforms = data.platforms || [];

        if (movie.watch_providers) {
          const flat = movie.watch_providers.flatrate || [];
          const rent = movie.watch_providers.rent || [];
          const buy = movie.watch_providers.buy || [];
          const mappedTmdb = [
            ...flat.map((p: any) => ({ ...p, type: 'stream' })),
            ...rent.map((p: any) => ({ ...p, type: 'rent' })),
            ...buy.map((p: any) => ({ ...p, type: 'buy' }))
          ];

          mappedTmdb.forEach((mp: any) => {
            const exists = allPlatforms.find((ap: any) => 
              ap.name.toLowerCase() === mp.name.toLowerCase() && ap.type === mp.type
            );
            if (!exists) {
              allPlatforms.push(mp);
            }
          });
        }
        setAvailabilityPlatforms(allPlatforms);
        
        const hasStrm = allPlatforms.some((p: any) => p.type === 'stream' || !p.type);
        setHasStreaming(hasStrm);
      } catch (err) {
        console.error('Failed to load availability:', err);
      }
    };
    if (movie.id) {
      fetchAvailability();
    }
  }, [movie.id, movie.title, movie.release_date, movie.watch_providers, isTv]);

  const handleRewatch = async () => {
    const token = localStorage.getItem('cultpop_token');
    if (!token) {
      window.dispatchEvent(new CustomEvent('open-login-modal'));
      return;
    }
    
    // Trigger retweet/repost style spin animation
    setIsRewatching(true);
    setTimeout(() => setIsRewatching(false), 600);

    const newCount = rewatchCount + 1;
    setRewatchCount(newCount);
    const savedUser = localStorage.getItem('cultpop_user');
    let userKey = '';
    if (savedUser) {
      const parsed = JSON.parse(savedUser);
      userKey = `rewatch_${parsed.id || parsed._id || parsed.username}_${movie.id}`;
      localStorage.setItem(userKey, newCount.toString());
    }
    try {
      await fetch(`${API_URL}/api/diary`, {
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
      setIsWatched(true);
      window.dispatchEvent(new Event('storage'));

      toast.success((t) => (
        <span className="flex items-center gap-3">
          <span>Rewatch logged!</span>
          <button
            onClick={async () => {
              toast.dismiss(t.id);
              setRewatchCount(prev => {
                const nextCount = Math.max(0, prev - 1);
                if (userKey) {
                  localStorage.setItem(userKey, nextCount.toString());
                }
                return nextCount;
              });
              try {
                await fetch(`${API_URL}/api/diary/${movie.id}`, {
                  method: 'DELETE',
                  headers: {
                    'Authorization': `Bearer ${token}`
                  }
                });
                window.dispatchEvent(new Event('storage'));
                toast('Rewatch undone', { style: { background: '#18181b', color: '#fff' } });
              } catch (err) {
                console.error('Failed to undo rewatch:', err);
              }
            }}
            className="px-2 py-0.5 bg-zinc-800 hover:bg-zinc-700 text-[10px] font-bold text-white uppercase tracking-wider rounded border border-zinc-700 transition-colors cursor-pointer"
          >
            Undo
          </button>
        </span>
      ), {
        style: { background: '#18181b', color: '#fff' },
        duration: 5000
      });
    } catch (err) {
      console.error('Failed to save rewatch:', err);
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
      } catch (err) {
        console.error('Failed to check watchlist status:', err);
      }
    }
    async function checkLiked() {
      const token = localStorage.getItem('cultpop_token');
      if (!token) return;
      try {
        const res = await fetch(`${API_URL}/api/watchlist/check/${movie.id}?listType=likes`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setIsLiked(data.isWatchlisted);
        }
      } catch (err) {
        console.error('Failed to check liked status:', err);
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
          if (data.entry) {
            setDiaryEntry(data.entry);
            setLogRating(data.entry.userRating || 0);
            setLogThoughts(data.entry.reviewContent || '');
          } else {
            setDiaryEntry(null);
          }
        }
      } catch (err) {
        console.error('Failed to check watched status:', err);
      }
    }
    checkWatchlist();
    checkLiked();
    checkWatched();
    fetchCollections();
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
    }
    const handleStorage = () => {
      const savedUser = localStorage.getItem('cultpop_user');
      if (savedUser) {
        const parsed = JSON.parse(savedUser);
        setCurrentUser(parsed);
      } else {
        setCurrentUser(null);
        setIsWatchlisted(false);
        setIsWatched(false);
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  // Actor actions migrated to dedicated route /person/[id]};

  const handleSaveLog = async () => {
    const token = localStorage.getItem('cultpop_token');
    if (!token) return;
    setWatchedLoading(true);
    try {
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
          genres: movie.genres || [],
          userRating: logRating > 0 ? logRating : undefined,
          reviewContent: logThoughts.trim() || undefined
        })
      });
      if (res.ok) {
        const data = await res.json();
        setIsWatched(true);
        setDiaryEntry(data.item);
        setShowLogModal(false);
        toast.success(data.updated ? 'Log entry updated!' : 'Logged to diary!', { style: { background: '#18181b', color: '#fff' } });
      }
      window.dispatchEvent(new Event('storage'));
    } catch (err) {
      console.error('Failed to save log entry:', err);
      toast.error('Failed to save log entry');
    } finally {
      setWatchedLoading(false);
    }
  };

  const handleRemoveLog = async () => {
    const token = localStorage.getItem('cultpop_token');
    if (!token) return;
    if (!confirm('Are you sure you want to remove this log entry?')) return;
    setWatchedLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/diary/${movie.id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        setIsWatched(false);
        setDiaryEntry(null);
        setLogRating(0);
        setLogThoughts('');
        toast.success('Removed log entry', { style: { background: '#18181b', color: '#fff' } });
      }
      window.dispatchEvent(new Event('storage'));
    } catch (err) {
      console.error('Failed to delete log entry:', err);
      toast.error('Failed to remove log entry');
    } finally {
      setWatchedLoading(false);
    }
  };

  const handleWatchedToggle = async () => {
    const token = localStorage.getItem('cultpop_token');
    if (!token) {
      window.dispatchEvent(new CustomEvent('open-login-modal'));
      return;
    }
    if (isWatched) {
      handleRemoveLog();
    } else {
      setShowLogModal(true);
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
        toast.success('Added to collection!', { style: { background: '#18181b', color: '#fff' } });
        setSelectedColId('');
      } else {
        const d = await res.json();
        toast.error(d.error || 'Failed to add to collection', { style: { background: '#18181b', color: '#fff' } });
      }
    } catch {
      toast.error('Error adding to collection', { style: { background: '#18181b', color: '#fff' } });
    }
  };

  const handleCreateInlineCollection = async () => {
    if (!newCollectionName.trim()) return;
    const token = localStorage.getItem('cultpop_token');
    if (!token) return;
    try {
      const res = await fetch(`${API_URL}/api/collections`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ name: newCollectionName.trim() })
      });
      if (res.ok) {
        const newCol = await res.json();
        setCollections(prev => [...prev, newCol]);
        setNewCollectionName('');
        // Instantly add this movie to the newly created collection!
        handleAddToCollection(newCol._id);
      } else {
        toast.error('Failed to create collection', { style: { background: '#18181b', color: '#fff' } });
      }
    } catch (err) {
      console.error('Failed to create inline collection:', err);
      toast.error('Error creating collection', { style: { background: '#18181b', color: '#fff' } });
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

  const handleLikeToggle = async () => {
    const token = localStorage.getItem('cultpop_token');
    if (!token) {
      window.dispatchEvent(new CustomEvent('open-login-modal'));
      return;
    }
    setLikeLoading(true);
    try {
      if (isLiked) {
        const res = await fetch(`${API_URL}/api/watchlist/${movie.id}?listType=likes`, {
          method: 'DELETE',
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          setIsLiked(false);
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
            listType: 'likes'
          })
        });
        if (res.ok) {
          setIsLiked(true);
        }
      }
      window.dispatchEvent(new Event('storage'));
    } catch (err) {
      console.error('Failed to toggle like:', err);
    } finally {
      setLikeLoading(false);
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
    <div className="min-h-screen bg-[#0B0A09] text-[#F2EDE4] relative">
      {movie.backdrop_path && (
        <div className="absolute top-0 left-0 w-full h-[65vh] md:h-[80vh] z-0 overflow-hidden pointer-events-none">
          <div className="absolute inset-0 bg-cover bg-center opacity-30 mix-blend-luminosity" style={{ backgroundImage: `url(https://image.tmdb.org/t/p/original${movie.backdrop_path})` }} />
          {/* Seamless gradient into CultPop Ink background */}
          <div className="absolute inset-0 bg-gradient-to-t from-[#0B0A09] via-[#0B0A09]/80 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0B0A09] via-[#0B0A09]/50 to-transparent" />
        </div>
      )}

      <div className="relative w-full min-h-[40vh] md:h-[60vh] bg-transparent overflow-hidden flex items-center justify-center z-10">
        {activeSource && (
          <div className="w-full h-full max-w-6xl mx-auto flex items-center justify-center p-4">
            <VideoPlayer
              src={activeSource}
              title={movie.title}
              onClose={() => setActiveSource(null)}
              onChangeSource={() => setShowModal(true)}
            />
          </div>
        )}
      </div>

      <div className="max-w-6xl mx-auto px-6 lg:px-12 -mt-20 md:-mt-48 relative z-10 pb-20">
      {/* Back button — fixed pill, top-left below navbar */}
      <button
        onClick={() => router.back()}
        className="fixed top-[4.25rem] left-3 z-50 flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#181512]/90 backdrop-blur-md border border-[#3A332B] text-[#8C857A] hover:text-[#F2EDE4] hover:border-[#FF4B2B] text-xs font-semibold active:scale-95 transition-all shadow-lg cursor-pointer"
        aria-label="Go back"
        style={{ WebkitTapHighlightColor: 'transparent' }}
      >
        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
        </svg>
        Back
      </button>

        {/* Always flex-row: poster left-anchored beside title on all screen sizes */}
        <div className="flex flex-row gap-5 md:gap-8 items-start">
          {displayPoster && (
            <div className="flex-shrink-0">
              <div className="w-28 sm:w-36 md:w-64">
                <div className="border border-[#3A332B] shadow-2xl shadow-black/80 overflow-hidden bg-[#181512] aspect-[2/3] relative rounded-[10px] hover:border-[#FF4B2B]/60 transition-colors">
                  <Image
                    src={displayPoster}
                    alt={movie.title}
                    fill
                    sizes="(max-width: 640px) 112px, (max-width: 768px) 144px, 256px"
                    className="object-cover hover:scale-[1.02] transition-transform duration-500"
                    priority
                  />
                </div>
              </div>
            </div>
          )}

          <div className="flex flex-col justify-end gap-3 min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-2xl md:text-5xl font-extrabold text-[#F2EDE4] font-display leading-tight">
                {movie.title}
              </h1>
            </div>

            {/* Prestige Letterboxd Unified Action Dock */}
            <div className="flex flex-wrap items-center gap-2 my-2.5">
              {trailerId && (
                <button
                  onClick={() => setShowTrailerModal(true)}
                  className="px-3.5 py-2 bg-[#181512] hover:bg-[#25201b] text-[#F2EDE4] border border-[#3A332B] hover:border-[#FF4B2B] font-semibold text-xs rounded-[8px] transition-all flex items-center gap-1.5 cursor-pointer shadow-sm"
                >
                  <Play size={13} className="fill-[#FF4B2B] text-[#FF4B2B]" /> Trailer
                </button>
              )}

              <button
                onClick={handleWatchedToggle}
                className={`px-3.5 py-2 font-semibold text-xs rounded-[8px] transition-all flex items-center gap-1.5 cursor-pointer shadow-sm ${
                  isWatched ? 'bg-[#FF4B2B] text-[#0B0A09] border border-[#FF4B2B]' : 'bg-[#181512] text-[#F2EDE4] border border-[#3A332B] hover:border-[#FF4B2B]'
                }`}
              >
                <Check className="w-3.5 h-3.5" /> {isWatched ? 'Logged' : 'Log'}
              </button>

              <button
                onClick={() => setShowLogModal(true)}
                className="px-3.5 py-2 bg-[#181512] text-[#F2EDE4] border border-[#3A332B] hover:border-[#FF4B2B] font-semibold text-xs rounded-[8px] transition-all flex items-center gap-1.5 cursor-pointer shadow-sm"
              >
                <span className="text-[#FF4B2B]">★</span> Rate
              </button>

              <button
                onClick={handleWatchlistToggle}
                disabled={watchlistLoading}
                className={`px-3.5 py-2 font-semibold text-xs rounded-[8px] transition-all flex items-center gap-1.5 cursor-pointer shadow-sm ${
                  isWatchlisted ? 'bg-[#FF4B2B] text-[#0B0A09] border border-[#FF4B2B]' : 'bg-[#181512] text-[#F2EDE4] border border-[#3A332B] hover:border-[#FF4B2B]'
                }`}
              >
                <Plus className="w-3.5 h-3.5" /> {isWatchlisted ? 'In Watchlist' : 'Watchlist'}
              </button>

              <button
                onClick={handleLikeToggle}
                disabled={likeLoading}
                className={`px-3.5 py-2 font-semibold text-xs rounded-[8px] transition-all flex items-center gap-1.5 cursor-pointer shadow-sm ${
                  isLiked ? 'bg-[#FF4B2B]/20 text-[#FF4B2B] border border-[#FF4B2B]' : 'bg-[#181512] text-[#8C857A] hover:text-[#F2EDE4] border border-[#3A332B] hover:border-[#FF4B2B]'
                }`}
              >
                <Heart size={13} className={isLiked ? 'fill-[#FF4B2B] text-[#FF4B2B]' : ''} /> {isLiked ? 'Liked' : 'Like'}
              </button>

              {isWatched && (
                <button
                  onClick={handleRewatch}
                  className="px-3.5 py-2 bg-[#181512] text-[#8C857A] hover:text-[#F2EDE4] border border-[#3A332B] hover:border-[#FF4B2B] font-semibold text-xs rounded-[8px] transition-all flex items-center gap-1.5 cursor-pointer shadow-sm"
                  title="Rewatch"
                >
                  <Repeat size={13} className="transition-transform duration-300 active:rotate-180" />
                  {rewatchCount > 0 ? rewatchCount : 'Rewatch'}
                </button>
              )}

              {/* Add to Collection Popover */}
              <div className="relative">
                <button
                  onClick={() => setShowColPopover(!showColPopover)}
                  title="Add to Collection"
                  className="p-2 bg-[#181512] text-[#8C857A] hover:text-[#F2EDE4] border border-[#3A332B] hover:border-[#FF4B2B] rounded-[8px] transition-all cursor-pointer shadow-sm"
                >
                  <BookmarkPlus size={14} />
                </button>

                {showColPopover && (
                  <div className="absolute left-0 top-full mt-2 w-56 bg-[#181512] border border-[#3A332B] rounded-[10px] p-3 shadow-2xl z-30 animate-fadeIn">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-[#8C857A] block mb-2">Select Collection</span>
                    <div className="max-h-36 overflow-y-auto space-y-1 scrollbar-thin">
                      {collections.length > 0 ? (
                        collections.map((col) => (
                          <button
                            key={col._id}
                            onClick={() => {
                              handleAddToCollection(col._id);
                              setShowColPopover(false);
                            }}
                            className="w-full text-left px-2 py-1.5 text-xs text-[#F2EDE4] hover:bg-[#0B0A09] rounded-[6px] transition-colors cursor-pointer"
                          >
                            {col.name}
                          </button>
                        ))
                      ) : (
                        <span className="text-[10px] text-[#8C857A] block px-2">No collections found.</span>
                      )}
                    </div>
                    
                    <div className="flex items-center gap-2 mt-2 pt-2 border-t border-[#3A332B]">
                      <input 
                        type="text" 
                        placeholder="New collection..." 
                        value={newCollectionName} 
                        onChange={(e) => setNewCollectionName(e.target.value)}
                        className="w-full bg-[#0B0A09] border border-[#3A332B] rounded-[6px] px-2 py-1 text-xs text-[#F2EDE4] focus:outline-none focus:border-[#FF4B2B]"
                      />
                      <button 
                        onClick={() => {
                          handleCreateInlineCollection();
                          setShowColPopover(false);
                        }}
                        disabled={!newCollectionName.trim()}
                        className="p-1.5 bg-[#FF4B2B] hover:bg-[#e04020] text-black font-bold rounded-[6px] disabled:opacity-50 cursor-pointer"
                      >
                        <Plus size={13} />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-sm text-white/60">
              {movie.release_date && (
                <span>{new Date(movie.release_date).getFullYear()}</span>
              )}
              {movie.ageRating && movie.ageRating !== 'N/A' && (
                <span className="px-1.5 py-0.5 border border-white/30 text-white/90 text-xs font-bold rounded uppercase tracking-wider">
                  {movie.ageRating}
                </span>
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
                <span className="flex items-center gap-1 text-[#FF4B2B] font-semibold" title="TMDB User Score">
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
                    className="px-3 py-1 border border-white/20 text-xs text-white/70 hover:text-[#FF4B2B] hover:border-[#FF4B2B] transition-colors uppercase tracking-wider cursor-pointer"
                  >
                    {g.name}
                  </button>
                ))}
              </div>
            )}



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
                        className="flex flex-col items-center bg-white/5 border border-white/10 rounded-lg px-3 py-2 hover:border-[#FF4B2B]/40 hover:bg-[#FF4B2B]/5 transition-all cursor-default"
                      >
                        <span className="text-[10px] font-black text-[#FF4B2B] uppercase tracking-widest">S{s.season_number}</span>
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
                <h3 className="text-[10px] font-bold uppercase tracking-widest text-[#8C857A] mb-3">Cast & Crew</h3>
                <div className="flex gap-4 overflow-x-auto pb-2 scrollbar-hide">
                  {credits.crew.filter(c => c.job === 'Director').map(dir => (
                    <div key={dir.name} className="flex-shrink-0 w-24 bg-[#181512] border border-[#3A332B] rounded-[8px] p-2.5 text-center flex flex-col justify-center min-h-[72px]">
                      <span className="text-[8px] text-[#FF4B2B] font-bold uppercase tracking-wider block mb-0.5">Director</span>
                      <p className="text-[11px] font-bold text-[#F2EDE4] line-clamp-2 leading-tight">{dir.name}</p>
                    </div>
                  ))}
                  {credits.cast.slice(0, 10).map((actor) => (
                    <Link
                      key={actor.name}
                      href={`/person/${actor.id}`}
                      className="flex-shrink-0 w-16 flex flex-col gap-1 text-center cursor-pointer hover:scale-105 transition-transform"
                    >
                      <div className="w-12 h-12 rounded-full overflow-hidden bg-[#181512] border border-[#3A332B] mx-auto aspect-square">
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

            {/* â”€â”€ Soundtrack & Music â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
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
                          <span className="text-[9px] text-[#FF4B2B] font-black uppercase tracking-widest block">Original Score</span>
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
                        placeholder="Search soundtrack artistâ€¦"
                        className="flex-grow bg-black/40 border border-white/10 focus:border-[#FF4B2B]/50 px-3 py-2 text-xs text-white placeholder-white/20 outline-none transition-colors rounded-l"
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
                <div className="flex flex-col gap-6 mt-6">
                  {isWatched && (
                    <div className="p-4 bg-[#181512] border border-[#3A332B] rounded-[12px] max-w-2xl animate-fadeIn">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-black uppercase tracking-widest text-[#FF4B2B] bg-[#FF4B2B]/10 px-2 py-0.5 rounded">
                          Your Log & Thoughts
                        </span>
                        <div className="flex gap-2">
                          <button
                            onClick={() => setShowLogModal(true)}
                            className="text-[10px] font-bold text-zinc-400 hover:text-white uppercase tracking-wider cursor-pointer"
                          >
                            Edit
                          </button>
                          <span className="text-zinc-700 text-xs">|</span>
                          <button
                            onClick={handleRemoveLog}
                            className="text-[10px] font-bold text-zinc-500 hover:text-red-400 uppercase tracking-wider cursor-pointer"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                      <div className="mt-2.5 flex items-center gap-2">
                        {logRating > 0 ? (
                          <div className="flex gap-0.5 text-yellow-400 text-sm">
                            {Array.from({ length: 5 }).map((_, i) => (
                              <span key={i}>{i < logRating ? '★' : '☆'}</span>
                            ))}
                          </div>
                        ) : (
                          <span className="text-[10px] text-zinc-500 font-bold uppercase">No Rating</span>
                        )}
                        <span className="text-zinc-600 text-xs">•</span>
                        <span className="text-[10px] text-zinc-500 font-medium">
                          Logged on {diaryEntry?.watchedAt ? new Date(diaryEntry.watchedAt).toLocaleDateString() : new Date().toLocaleDateString()}
                        </span>
                      </div>
                      {logThoughts && (
                        <p className="text-xs text-zinc-300 italic mt-3 border-l-2 border-zinc-700/60 pl-3 leading-relaxed">
                          &ldquo;{logThoughts}&rdquo;
                        </p>
                      )}
                    </div>
                  )}

                  {/* Social & Database Links Row */}
                  <div className="flex flex-wrap items-center gap-4 pt-4 border-t border-white/5">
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

                  {/* Stream On Row */}
                  {availabilityPlatforms.length > 0 && (
                    <div className="flex items-center gap-3 mt-4 pt-4 border-t border-zinc-800/60">
                      <span className="text-xs font-black uppercase tracking-wider text-white/50">Stream On:</span>
                      <div className="flex items-center gap-2">
                        {availabilityPlatforms
                          .filter(p => p.type === 'stream' || !p.type)
                          .map((platform) => {
                            const providerUrl = platform.url || `https://www.justwatch.com/us/search?q=${encodeURIComponent(movie.title)}`;
                            return (
                              <a
                                key={platform.name}
                                href={providerUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                title={`Stream on ${platform.name}`}
                              >
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                  src={platform.icon}
                                  alt={platform.name}
                                  className="w-7 h-7 rounded-md object-contain opacity-80 hover:opacity-100 transition-opacity"
                                />
                              </a>
                            );
                          })}
                      </div>
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-6 lg:px-12 pb-20 mt-16 border-t border-white/5 pt-12">
        <div className="flex gap-8 border-b border-white/5 mb-8">
          <button
            onClick={() => setActiveDetailTab('feed')}
            className={`pb-4 text-lg font-bold border-b-2 transition-all outline-none cursor-pointer ${
              activeDetailTab === 'feed'
                ? 'border-[#FF4B2B] text-[#FF4B2B]'
                : 'border-transparent text-white/40 hover:text-white'
            }`}
          >
            Feed
          </button>
          <button
            onClick={() => setActiveDetailTab('soundtrack')}
            className={`pb-4 text-lg font-bold border-b-2 transition-all outline-none cursor-pointer ${
              activeDetailTab === 'soundtrack'
                ? 'border-[#FF4B2B] text-[#FF4B2B]'
                : 'border-transparent text-white/40 hover:text-white'
            }`}
          >
            Soundtrack
          </button>
        </div>

        {activeDetailTab === 'feed' ? (
          <SutraFeed movie={movie} />
        ) : (
          <MovieSoundtrack
            movieId={movie.id}
            movieTitle={movie.title}
            releaseYear={movie.release_date ? movie.release_date.slice(0, 4) : undefined}
          />
        )}

        {/* Cross-Media Ecosystem & Adaptations */}
        <FranchiseEcosystem title={movie.title} currentType={isTv ? 'tv' : 'movie'} currentId={movie.id} />

        {/* TMDB Attribution Line */}
        <footer className="pt-12 pb-6 border-t border-white/5 text-center">
          <p className="text-[11px] text-[#8C857A] leading-relaxed">
            This product uses the TMDB API but is not endorsed or certified by{' '}
            <a
              href="https://www.themoviedb.org"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#B8B0A2] hover:text-[#F2EDE4] underline underline-offset-2 transition-colors"
            >
              TMDB
            </a>
            .
          </p>
        </footer>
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
        <div className="fixed inset-0 z-50 overflow-y-auto" role="dialog" aria-modal="true">
          <div className="fixed inset-0 bg-black/90 backdrop-blur-md" onClick={() => setShowTrailerModal(false)} />
          <div className="flex min-h-full items-center justify-center p-3 sm:p-4">
            <div className="relative w-full max-w-4xl aspect-video bg-black rounded-xl border border-white/10 overflow-hidden shadow-2xl my-auto animate-fadeIn" onClick={(e) => e.stopPropagation()}>
              <button
                onClick={() => setShowTrailerModal(false)}
                className="absolute top-3 right-3 z-10 px-3 py-1.5 bg-black/60 hover:bg-black border border-white/10 text-white text-xs uppercase tracking-wider rounded cursor-pointer transition-colors"
              >
                Close ✖
              </button>
              <iframe
                src={`https://www.youtube.com/embed/${trailerId}?autoplay=1`}
                title={`${movie.title} Trailer`}
                className="w-full h-full border-none"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          </div>
        </div>
      )}

      {showLogModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto" role="dialog" aria-modal="true">
          <div className="fixed inset-0 bg-black/85 backdrop-blur-md" onClick={() => setShowLogModal(false)} />
          <div className="flex min-h-full items-center justify-center p-3 sm:p-4 text-center">
            <div className="relative w-full max-w-md bg-[#141210] border border-[#241F1A] rounded-2xl p-6 shadow-2xl space-y-6 text-left my-auto animate-fadeIn" onClick={(e) => e.stopPropagation()}>
              <button
                onClick={() => setShowLogModal(false)}
                className="absolute top-4 right-4 text-gray-400 hover:text-white text-base cursor-pointer"
              >
                ✕
              </button>
              <div className="text-center">
                <h3 className="text-lg font-black text-white">Log & Thoughts</h3>
                <p className="text-xs text-white/40 mt-1">{movie.title}</p>
              </div>
            
            <div className="space-y-4">
              {/* Star Rating Select */}
              <div className="space-y-2 text-center">
                <label className="text-[10px] font-black uppercase tracking-widest text-white/40 block">Rating</label>
                <div className="flex justify-center gap-1.5 text-2xl text-zinc-600">
                  {Array.from({ length: 5 }).map((_, i) => {
                    const starVal = i + 1;
                    const active = starVal <= (logRatingHover || logRating);
                    return (
                      <button
                        key={i}
                        onClick={() => setLogRating(starVal)}
                        onMouseEnter={() => setLogRatingHover(starVal)}
                        onMouseLeave={() => setLogRatingHover(0)}
                        className={`transition-colors cursor-pointer text-3xl ${active ? 'text-yellow-400' : 'text-zinc-700 hover:text-zinc-500'}`}
                      >
                        ★
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Thoughts Area */}
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-white/40 block">Thoughts & Caption</label>
                <textarea
                  rows={4}
                  placeholder="Write your private thoughts or notes..."
                  value={logThoughts}
                  onChange={(e) => setLogThoughts(e.target.value)}
                  className="w-full bg-black/40 border border-white/10 focus:border-[#FF4B2B] rounded p-3 text-xs text-white outline-none resize-none leading-relaxed"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => setShowLogModal(false)}
                  className="flex-1 py-2.5 bg-zinc-800 hover:bg-zinc-700 text-white font-bold text-xs uppercase tracking-wider rounded transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveLog}
                  disabled={watchedLoading}
                  className="flex-1 py-2.5 bg-[#FF4B2B] hover:bg-yellow-400 text-zinc-950 font-bold text-xs uppercase tracking-wider rounded transition-colors cursor-pointer disabled:opacity-50"
                >
                  Save Log
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    )}
    </div>
  );
}

