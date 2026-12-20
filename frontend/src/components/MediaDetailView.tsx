'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { Play, Plus, Check, Heart, Repeat, BookmarkPlus, MoreHorizontal, Star, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { SourceModal } from './SourceModal';
import { VideoPlayer } from './VideoPlayer';
import SutraFeed from './SutraFeed';
import MovieSoundtrack from './MovieSoundtrack';
import SpotifyArtistCard from './SpotifyArtistCard';
import { FranchiseEcosystem } from './FranchiseEcosystem';
import { API_URL } from '../lib/config';
import { getSafePosterUrl, getSafeBackdropUrl } from '@/lib/utils/movieImage';
import { BackButton } from '@/components/BackButton';
import { MediaTitle } from '@/components/MediaTitle';
import {
  isBackendToken,
  isInGuestWatchlist,
  toggleGuestWatchlist,
  isInGuestLikes,
  toggleGuestLike,
  getGuestDiaryEntry,
  saveGuestDiaryEntry,
  removeGuestDiaryEntry,
  getGuestCollections,
  createGuestCollection,
  addMovieToGuestCollection,
} from '@/lib/services/guestMediaService';
import {
  getLocalFollowedArtists,
  syncFollowedArtistsFromBackend,
  toggleFollowArtist,
  FOLLOWED_ARTISTS_EVENT,
} from '@/lib/services/followedArtistsService';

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
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const moreMenuRef = useRef<HTMLDivElement>(null);
  const [isSynopsisExpanded, setIsSynopsisExpanded] = useState(false);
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
  const [followedArtistIds, setFollowedArtistIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    setFollowedArtistIds(new Set(getLocalFollowedArtists().map((a) => a.id)));
    syncFollowedArtistsFromBackend().then((list) => {
      setFollowedArtistIds(new Set(list.map((a) => a.id)));
    });
    const onUpdate = () => {
      setFollowedArtistIds(new Set(getLocalFollowedArtists().map((a) => a.id)));
    };
    window.addEventListener(FOLLOWED_ARTISTS_EVENT, onUpdate);
    return () => window.removeEventListener(FOLLOWED_ARTISTS_EVENT, onUpdate);
  }, []);

  const handleToggleFollowPerson = async (
    e: React.MouseEvent,
    person: { id: number | string; name: string; profile_path?: string | null },
    role: string
  ) => {
    e.preventDefault();
    e.stopPropagation();
    if (!person?.id || !person?.name) return;
    const { followed, list } = await toggleFollowArtist({
      id: String(person.id),
      name: person.name,
      role,
      profile_path: person.profile_path || '',
    });
    setFollowedArtistIds(new Set(list.map((a) => a.id)));
    toast.success(followed ? `Following ${person.name}` : `Unfollowed ${person.name}`);
  };

  const [currentUser, setCurrentUser] = useState<{ username: string; avatar: string } | null>(null);
  const [followedActors, setFollowedActors] = useState<any[]>([]);

  // Close more menu on click outside
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (moreMenuRef.current && !moreMenuRef.current.contains(e.target as Node)) {
        setShowMoreMenu(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  // Lock body scroll when any modal is open
  useEffect(() => {
    if (showLogModal || showTrailerModal || showColPopover) {
      const orig = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
          setShowLogModal(false);
          setShowTrailerModal(false);
          setShowColPopover(false);
          setShowMoreMenu(false);
        }
      };
      window.addEventListener('keydown', handleKeyDown);
      return () => {
        document.body.style.overflow = orig;
        window.removeEventListener('keydown', handleKeyDown);
      };
    }
  }, [showLogModal, showTrailerModal, showColPopover]);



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
      if (!isBackendToken(token)) {
        setIsWatchlisted(isInGuestWatchlist(movie.id));
        return;
      }
      try {
        const res = await fetch(`${API_URL}/api/watchlist/check/${movie.id}?listType=watchlist`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setIsWatchlisted(data.isWatchlisted);
        } else {
          setIsWatchlisted(isInGuestWatchlist(movie.id));
        }
      } catch {
        setIsWatchlisted(isInGuestWatchlist(movie.id));
      }
    }
    async function checkLiked() {
      const token = localStorage.getItem('cultpop_token');
      if (!isBackendToken(token)) {
        setIsLiked(isInGuestLikes(movie.id));
        return;
      }
      try {
        const res = await fetch(`${API_URL}/api/watchlist/check/${movie.id}?listType=likes`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setIsLiked(data.isWatchlisted);
        } else {
          setIsLiked(isInGuestLikes(movie.id));
        }
      } catch {
        setIsLiked(isInGuestLikes(movie.id));
      }
    }
    async function fetchCollections() {
      const token = localStorage.getItem('cultpop_token');
      if (!isBackendToken(token)) {
        setCollections(getGuestCollections());
        return;
      }
      try {
        const res = await fetch(`${API_URL}/api/collections`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setCollections(data);
        } else {
          setCollections(getGuestCollections());
        }
      } catch {
        setCollections(getGuestCollections());
      }
    }
    async function fetchCredits() {
      try {
        const apiBase = isTv ? 'tv' : 'movies';
        let res = await fetch(`${API_URL}/api/${apiBase}/${movie.id}/credits`).catch(() => null);
        if (!res || !res.ok) {
          const tmdbEndpoint = isTv ? 'tv' : 'movie';
          res = await fetch(
            `https://api.themoviedb.org/3/${tmdbEndpoint}/${movie.id}/credits?api_key=13bcc74d628998142ed24057c461d6a8`
          ).catch(() => null);
        }
        if (res && res.ok) {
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
      if (!isBackendToken(token)) {
        const guestEntry = getGuestDiaryEntry(movie.id);
        if (guestEntry) {
          setIsWatched(true);
          setDiaryEntry(guestEntry);
          setLogRating(guestEntry.userRating || 0);
          setLogThoughts(guestEntry.reviewContent || '');
        }
        return;
      }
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
      } catch {
        const guestEntry = getGuestDiaryEntry(movie.id);
        if (guestEntry) {
          setIsWatched(true);
          setDiaryEntry(guestEntry);
          setLogRating(guestEntry.userRating || 0);
          setLogThoughts(guestEntry.reviewContent || '');
        }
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
    setWatchedLoading(true);
    const payload = {
      movieId: movie.id,
      title: movie.title,
      poster_path: movie.poster_path,
      vote_average: movie.vote_average,
      release_date: movie.release_date,
      genres: movie.genres || [],
      userRating: logRating > 0 ? logRating : undefined,
      reviewContent: logThoughts.trim() || undefined,
      isTv,
    };
    if (!isBackendToken(token)) {
      const saved = saveGuestDiaryEntry(payload);
      setIsWatched(true);
      setDiaryEntry(saved);
      setShowLogModal(false);
      setWatchedLoading(false);
      toast.success('Logged to your diary!');
      return;
    }
    try {
      const res = await fetch(`${API_URL}/api/diary`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        const data = await res.json();
        setIsWatched(true);
        setDiaryEntry(data.item);
        setShowLogModal(false);
        toast.success(data.updated ? 'Log entry updated!' : 'Logged to diary!');
      } else {
        const saved = saveGuestDiaryEntry(payload);
        setIsWatched(true);
        setDiaryEntry(saved);
        setShowLogModal(false);
        toast.success('Saved to local diary!');
      }
      window.dispatchEvent(new Event('storage'));
    } catch {
      const saved = saveGuestDiaryEntry(payload);
      setIsWatched(true);
      setDiaryEntry(saved);
      setShowLogModal(false);
      toast.success('Saved to local diary!');
    } finally {
      setWatchedLoading(false);
    }
  };

  const handleRemoveLog = async () => {
    const token = localStorage.getItem('cultpop_token');
    if (!confirm('Are you sure you want to remove this log entry?')) return;
    setWatchedLoading(true);
    if (!isBackendToken(token)) {
      removeGuestDiaryEntry(movie.id);
      setIsWatched(false);
      setDiaryEntry(null);
      setLogRating(0);
      setLogThoughts('');
      setWatchedLoading(false);
      toast.success('Removed log entry');
      return;
    }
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
        toast.success('Removed log entry');
      }
      window.dispatchEvent(new Event('storage'));
    } catch {
      removeGuestDiaryEntry(movie.id);
      setIsWatched(false);
      setDiaryEntry(null);
      setLogRating(0);
      setLogThoughts('');
      toast.success('Removed log entry');
    } finally {
      setWatchedLoading(false);
    }
  };

  const requireSignedIn = (): boolean => {
    if (typeof window === 'undefined') return false;
    const hasUser = Boolean(localStorage.getItem('cultpop_user') || localStorage.getItem('cultpop_token'));
    if (!hasUser) {
      toast.error('Please sign in to save to your watchlist & diary');
      window.dispatchEvent(new CustomEvent('open-login-modal'));
      return false;
    }
    return true;
  };

  const handleWatchedToggle = async () => {
    if (!requireSignedIn()) return;
    if (isWatched) {
      handleRemoveLog();
    } else {
      setShowLogModal(true);
    }
  };

  const handleInlineRate = async (star: number) => {
    if (!requireSignedIn()) return;
    const token = localStorage.getItem('cultpop_token');
    const nextRating = logRating === star ? 0 : star;
    setLogRating(nextRating);
    const payload = {
      movieId: movie.id,
      title: movie.title,
      poster_path: movie.poster_path,
      vote_average: movie.vote_average,
      release_date: movie.release_date,
      genres: movie.genres || [],
      userRating: nextRating > 0 ? nextRating : undefined,
      reviewContent: logThoughts.trim() || undefined,
      isTv,
    };
    if (!isBackendToken(token)) {
      const saved = saveGuestDiaryEntry(payload);
      setIsWatched(true);
      setDiaryEntry(saved);
      toast.success(nextRating > 0 ? `Rated ${nextRating}★` : 'Rating cleared');
      return;
    }
    try {
      const res = await fetch(`${API_URL}/api/diary`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        const data = await res.json();
        setIsWatched(true);
        setDiaryEntry(data.item);
        toast.success(nextRating > 0 ? `Rated ${nextRating}★` : 'Rating cleared');
      } else {
        const saved = saveGuestDiaryEntry(payload);
        setIsWatched(true);
        setDiaryEntry(saved);
        toast.success(nextRating > 0 ? `Rated ${nextRating}★` : 'Rating cleared');
      }
      window.dispatchEvent(new Event('storage'));
    } catch {
      const saved = saveGuestDiaryEntry(payload);
      setIsWatched(true);
      setDiaryEntry(saved);
      toast.success(nextRating > 0 ? `Rated ${nextRating}★` : 'Rating cleared');
    }
  };

  const handleAddToCollection = async (colId: string) => {
    if (!colId) return;
    const token = localStorage.getItem('cultpop_token');
    if (!isBackendToken(token) || colId.startsWith('local-')) {
      const updated = addMovieToGuestCollection(colId, {
        movieId: movie.id,
        title: movie.title,
        poster_path: movie.poster_path,
      });
      setCollections(updated);
      toast.success('Added to collection!');
      setSelectedColId('');
      return;
    }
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
        toast.success('Added to collection!');
        setSelectedColId('');
      } else {
        const d = await res.json();
        toast.error(d.error || 'Failed to add to collection');
      }
    } catch {
      toast.error('Error adding to collection');
    }
  };

  const handleCreateInlineCollection = async () => {
    if (!newCollectionName.trim()) return;
    const token = localStorage.getItem('cultpop_token');
    if (!isBackendToken(token)) {
      const created = createGuestCollection(newCollectionName.trim());
      const updated = addMovieToGuestCollection(created._id, {
        movieId: movie.id,
        title: movie.title,
        poster_path: movie.poster_path,
      });
      setCollections(updated);
      setNewCollectionName('');
      toast.success(`Added to "${created.name}"`);
      return;
    }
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
        handleAddToCollection(newCol._id);
      } else {
        toast.error('Failed to create collection');
      }
    } catch {
      toast.error('Error creating collection');
    }
  };

  const handleWatchlistToggle = async () => {
    if (!requireSignedIn()) return;
    const token = localStorage.getItem('cultpop_token');
    const payload = {
      movieId: movie.id,
      title: movie.title,
      poster_path: movie.poster_path,
      vote_average: movie.vote_average,
      release_date: movie.release_date,
      isTv,
    };
    if (!isBackendToken(token)) {
      const next = toggleGuestWatchlist(payload);
      setIsWatchlisted(next);
      toast.success(next ? 'Saved to Watchlist' : 'Removed from Watchlist');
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
          toast.success('Removed from Watchlist');
        } else {
          const next = toggleGuestWatchlist(payload);
          setIsWatchlisted(next);
        }
      } else {
        const res = await fetch(`${API_URL}/api/watchlist`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({ ...payload, listType: 'watchlist' })
        });
        if (res.ok) {
          setIsWatchlisted(true);
          toast.success('Saved to Watchlist');
        } else {
          const next = toggleGuestWatchlist(payload);
          setIsWatchlisted(next);
          toast.success('Saved to Watchlist');
        }
      }
      window.dispatchEvent(new Event('storage'));
    } catch {
      const next = toggleGuestWatchlist(payload);
      setIsWatchlisted(next);
      toast.success(next ? 'Saved to Watchlist' : 'Removed from Watchlist');
    } finally {
      setWatchlistLoading(false);
    }
  };

  const handleLikeToggle = async () => {
    if (!requireSignedIn()) return;
    const token = localStorage.getItem('cultpop_token');
    const payload = {
      movieId: movie.id,
      title: movie.title,
      poster_path: movie.poster_path,
      vote_average: movie.vote_average,
      release_date: movie.release_date,
      isTv,
    };
    if (!isBackendToken(token)) {
      const next = toggleGuestLike(payload);
      setIsLiked(next);
      toast.success(next ? 'Liked!' : 'Removed like');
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
          body: JSON.stringify({ ...payload, listType: 'likes' })
        });
        if (res.ok) {
          setIsLiked(true);
        }
      }
      window.dispatchEvent(new Event('storage'));
    } catch {
      const next = toggleGuestLike(payload);
      setIsLiked(next);
    } finally {
      setLikeLoading(false);
    }
  };

  const displayBackdrop = getSafeBackdropUrl(movie.backdrop_path);
  // Use personalizedPosterPath (from client-side JWT fetch with genre affinity) when available
  const activePosterPath = personalizedPosterPath || movie.poster_path;
  const displayPoster = getSafePosterUrl(activePosterPath);
  const backdropBlurDataUrl =
    'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxNiIgaGVpZ2h0PSI5Ij48cmVjdCB3aWR0aD0iMTYiIGhlaWdodD0iOSIgZmlsbD0iIzE2MTgxZCIvPjwvc3ZnPg==';

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--text-primary)] relative">
      {/* Backdrop Header */}
      <div className="relative w-full h-[34vh] min-h-[240px] max-h-[540px] sm:h-[44vh] md:h-[54vh] overflow-hidden bg-[var(--surface-deepest)]">
        {/* Clean Back navigation inside hero */}
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 relative z-30">
          <div className="inline-flex items-center px-3 py-1.5 rounded-[8px] bg-[var(--surface)]/90 backdrop-blur-md border border-[var(--border)] shadow-sm">
            <BackButton label="Back" />
          </div>
        </div>
        {displayBackdrop ? (
          <Image
            src={displayBackdrop}
            alt=""
            fill
            priority
            sizes="100vw"
            placeholder="blur"
            blurDataURL={backdropBlurDataUrl}
            className="object-cover object-[50%_25%] opacity-65"
          />
        ) : displayPoster ? (
          <Image
            src={displayPoster}
            alt=""
            fill
            priority
            sizes="100vw"
            placeholder="blur"
            blurDataURL={backdropBlurDataUrl}
            className="object-cover object-center blur-2xl scale-110 opacity-35"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-[var(--surface-elevated)] via-[var(--surface)] to-[var(--background)]" />
        )}
        {/* Seamless readability gradients into theme background */}
        <div className="absolute inset-0 bg-gradient-to-t from-[var(--background)] via-[var(--background)]/70 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-transparent to-[var(--background)]" />

        {activeSource && (
          <div className="relative z-20 w-full h-full max-w-5xl mx-auto flex items-center justify-center p-3 sm:p-4">
            <VideoPlayer
              src={activeSource}
              title={movie.title}
              onClose={() => setActiveSource(null)}
              onChangeSource={() => setShowModal(true)}
            />
          </div>
        )}
      </div>

      {/* Main Content: Poster overlay, then Title/Meta, then Actions */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 -mt-16 sm:-mt-24 md:-mt-32 relative z-10 pb-[calc(5.5rem+env(safe-area-inset-bottom,0px))] md:pb-24">
        <div className="flex flex-col sm:flex-row gap-6 md:gap-8 items-start">
          {/* Poster Overlay */}
          {displayPoster && (
            <div className="flex-shrink-0 mx-auto sm:mx-0">
              <div className="w-32 sm:w-40 md:w-56">
                <div className="border border-[var(--border)] overflow-hidden bg-[var(--surface)] aspect-[2/3] relative rounded-[12px]">
                  <Image
                    src={displayPoster}
                    alt={movie.title}
                    fill
                    sizes="(max-width: 640px) 128px, (max-width: 768px) 160px, 224px"
                    className="object-cover"
                    priority
                  />
                </div>
              </div>
            </div>
          )}

          {/* Details Column: Title/Meta, then Actions, Genres, Synopsis, etc. */}
          <div className="flex flex-col flex-1 min-w-0 w-full">
            {/* Shared MediaTitle parity with hero */}
            <MediaTitle
              title={movie.title}
              logoUrl={(movie as any).logoUrl || null}
              size="detail"
            />

            {/* Meta: Year, Age Rating, Runtime, TMDB rating ONLY */}
            <div className="flex flex-wrap items-center gap-3 mt-3 text-xs text-[var(--text-secondary)]">
              {movie.release_date && (
                <span className="font-medium text-[var(--text-primary)] tabular-nums">
                  {new Date(movie.release_date).getFullYear()}
                </span>
              )}
              {movie.ageRating && movie.ageRating !== 'N/A' && (
                <span className="px-1.5 py-0.5 border border-[var(--border)] text-[var(--text-secondary)] text-xs font-medium rounded-[4px]">
                  {movie.ageRating}
                </span>
              )}
              {!isTv && movie.runtime ? (
                <span className="tabular-nums">{Math.floor(movie.runtime / 60)}h {movie.runtime % 60}m</span>
              ) : null}
              {isTv && (movie as any).number_of_seasons ? (
                <span className="text-[var(--text-primary)] font-medium tabular-nums">
                  {(movie as any).number_of_seasons} Season{(movie as any).number_of_seasons > 1 ? 's' : ''}
                </span>
              ) : null}
              {isTv && (movie as any).number_of_episodes ? (
                <span className="tabular-nums">{(movie as any).number_of_episodes} eps</span>
              ) : null}

              {/* TMDB User Rating Only - Single source of truth */}
              {movie.vote_average != null && movie.vote_average > 0 && (
                <span
                  className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[4px] bg-[var(--surface)] border border-[var(--border-subtle)] text-[var(--text-primary)] text-xs font-medium tabular-nums"
                  title="TMDB Rating"
                  aria-label={`TMDB rating ${movie.vote_average.toFixed(1)} out of 10`}
                >
                  <span className="text-[var(--text-muted)]">TMDB</span>
                  <Star size={12} strokeWidth={1.5} className="text-[var(--rating)]" fill="currentColor" />
                  <span>{movie.vote_average.toFixed(1)}</span>
                </span>
              )}
            </div>

            {/* Actions: Responsive clean action bar with Log, Rate, Watchlist, Trailer, Like, and More */}
            <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 my-4" role="group" aria-label="Movie actions">
              {/* Primary: Log */}
              <button
                type="button"
                onClick={handleWatchedToggle}
                disabled={watchedLoading}
                aria-label={isWatched ? 'Logged as watched. Click to manage diary entry.' : 'Log this movie as watched'}
                title={isWatched ? 'Logged (Click to manage)' : 'Log movie'}
                className={`h-10 sm:h-9 px-3.5 font-medium text-xs rounded-[8px] transition-colors duration-150 flex items-center gap-1.5 cursor-pointer ${
                  isWatched
                    ? 'bg-[var(--accent)] text-[var(--accent-foreground)] border border-[var(--accent)] hover:opacity-90'
                    : 'bg-[var(--surface)] text-[var(--text-primary)] border border-[var(--border)] hover:bg-[var(--surface-elevated)]'
                }`}
              >
                <Check size={14} strokeWidth={1.5} />
                <span>{isWatched ? 'Logged' : 'Log'}</span>
              </button>

              {/* Primary: Watchlist */}
              <button
                type="button"
                onClick={handleWatchlistToggle}
                disabled={watchlistLoading}
                aria-label={isWatchlisted ? 'Remove from Watchlist' : 'Add to Watchlist'}
                title={isWatchlisted ? 'In Watchlist (Click to remove)' : 'Add to Watchlist'}
                className={`h-10 sm:h-9 px-3.5 font-medium text-xs rounded-[8px] transition-colors duration-150 flex items-center gap-1.5 cursor-pointer ${
                  isWatchlisted
                    ? 'bg-[var(--accent)] text-[var(--accent-foreground)] border border-[var(--accent)] hover:opacity-90'
                    : 'bg-[var(--surface)] text-[var(--text-primary)] border border-[var(--border)] hover:bg-[var(--surface-elevated)]'
                }`}
              >
                <Plus size={14} strokeWidth={1.5} className={`transition-transform duration-150 ${isWatchlisted ? 'rotate-45' : ''}`} />
                <span>{isWatchlisted ? 'In watchlist' : 'Watchlist'}</span>
              </button>

              {/* Primary: Watch Trailer (directly accessible on mobile & desktop) */}
              {trailerId && (
                <button
                  type="button"
                  onClick={() => setShowTrailerModal(true)}
                  aria-label="Watch Trailer"
                  title="Watch official trailer"
                  className="h-10 sm:h-9 px-3.5 bg-[var(--surface)] text-[var(--text-primary)] border border-[var(--border)] hover:bg-[var(--surface-elevated)] hover:border-[var(--accent)] font-medium text-xs rounded-[8px] transition-colors duration-150 flex items-center gap-1.5 cursor-pointer"
                >
                  <Play size={14} strokeWidth={1.5} className="fill-[var(--accent)] text-[var(--accent)]" />
                  <span>Trailer</span>
                </button>
              )}

              {/* Primary: Like */}
              <button
                type="button"
                onClick={handleLikeToggle}
                disabled={likeLoading}
                aria-label={isLiked ? 'Unlike movie' : 'Like movie'}
                title={isLiked ? 'Unlike movie' : 'Like movie'}
                className={`h-10 sm:h-9 px-3 font-medium text-xs rounded-[8px] transition-colors duration-150 flex items-center gap-1.5 cursor-pointer border ${
                  isLiked
                    ? 'bg-[var(--accent-soft)] text-[var(--accent)] border-[var(--accent)]/40'
                    : 'bg-[var(--surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border-[var(--border)] hover:bg-[var(--surface-elevated)]'
                }`}
              >
                <Heart size={14} strokeWidth={1.5} className={isLiked ? 'fill-[var(--accent)] text-[var(--accent)]' : ''} />
                <span>{isLiked ? 'Liked' : 'Like'}</span>
              </button>

              {/* Primary: Rate (inline stars) */}
              <div
                className="flex items-center gap-1.5 h-10 sm:h-9 px-3 bg-[var(--surface)] border border-[var(--border)] rounded-[8px]"
                role="group"
                aria-label="Rate this movie"
              >
                <button
                  type="button"
                  onClick={() => setShowLogModal(true)}
                  className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors duration-150 cursor-pointer"
                  aria-label="Open rating dialog"
                  title="Open rating dialog"
                >
                  Rate
                </button>
                <div className="flex items-center gap-0.5">
                  {[1, 2, 3, 4, 5].map((star) => {
                    const isFilled = (logRatingHover || logRating) >= star;
                    return (
                      <button
                        key={star}
                        type="button"
                        onClick={() => handleInlineRate(star)}
                        onMouseEnter={() => setLogRatingHover(star)}
                        onMouseLeave={() => setLogRatingHover(0)}
                        aria-label={`Rate ${star} out of 5 stars`}
                        title={`Rate ${star} star${star > 1 ? 's' : ''}`}
                        className="p-0.5 transition-colors duration-150 cursor-pointer leading-none"
                      >
                        <span className={`text-sm ${isFilled ? 'text-[var(--rating)]' : 'text-[var(--text-muted)]/40'}`}>
                          ★
                        </span>
                      </button>
                    );
                  })}
                </div>
                {logRating > 0 && (
                  <span className="text-xs font-mono font-medium tabular-nums text-[var(--rating)] ml-0.5">
                    {logRating}
                  </span>
                )}
              </div>

              {/* More Menu Dropdown (Rewatch, Add to collection) */}
              <div className="relative" ref={moreMenuRef}>
                <button
                  type="button"
                  onClick={() => setShowMoreMenu(!showMoreMenu)}
                  aria-label="More actions"
                  title="More actions"
                  aria-expanded={showMoreMenu}
                  className="h-10 sm:h-9 px-3 bg-[var(--surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border)] hover:bg-[var(--surface-elevated)] font-medium text-xs rounded-[8px] transition-colors duration-150 flex items-center gap-1.5 cursor-pointer"
                >
                  <MoreHorizontal size={16} strokeWidth={1.5} />
                  <span className="hidden sm:inline">More</span>
                </button>

                {showMoreMenu && (
                  <div className="absolute right-0 sm:left-0 sm:right-auto top-full mt-2 w-52 bg-[var(--surface)] border border-[var(--border)] rounded-[12px] p-1.5 shadow-lg z-40 animate-fadeIn space-y-1">
                    {isWatched && (
                      <button
                        type="button"
                        onClick={() => {
                          setShowMoreMenu(false);
                          handleRewatch();
                        }}
                        aria-label="Log a rewatch"
                        title="Log a rewatch"
                        className="w-full text-left px-3 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--surface-elevated)] rounded-[8px] transition-colors duration-150 flex items-center gap-2 cursor-pointer"
                      >
                        <Repeat size={14} strokeWidth={1.5} className="text-[var(--text-muted)]" />
                        <span>{rewatchCount > 0 ? `Rewatch (${rewatchCount})` : 'Rewatch'}</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setShowMoreMenu(false);
                        setShowColPopover(true);
                      }}
                      aria-label="Add to collection or list"
                      title="Add to collection or list"
                      className="w-full text-left px-3 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--surface-elevated)] rounded-[8px] transition-colors duration-150 flex items-center gap-2 cursor-pointer"
                    >
                      <BookmarkPlus size={14} strokeWidth={1.5} className="text-[var(--text-muted)]" />
                      <span>Add to list...</span>
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Genre Chips as small pills */}
            {movie.genres && movie.genres.length > 0 && (
              <div className="flex flex-wrap gap-1.5 my-2.5" aria-label="Genres">
                {movie.genres.map((g) => (
                  <button
                    key={g.id}
                    onClick={() => router.push(`/search?genre=${g.id}`)}
                    aria-label={`Filter by genre ${g.name}`}
                    title={`Filter by genre ${g.name}`}
                    className="px-3 py-1 rounded-full bg-[var(--surface)] border border-[var(--border-subtle)] hover:border-[var(--accent)] hover:text-[var(--accent)] text-xs font-medium text-[var(--text-secondary)] transition-colors cursor-pointer"
                  >
                    {g.name}
                  </button>
                ))}
              </div>
            )}

            {/* Seasons strip for TV shows */}
            {isTv && (movie as any).seasons && (movie as any).seasons.length > 0 && (
              <div className="mt-3">
                <h3 className="text-xs font-medium text-[var(--text-muted)] mb-2">Seasons</h3>
                <div className="flex gap-2 flex-wrap">
                  {((movie as any).seasons as any[])
                    .filter(s => s.season_number > 0) // skip specials (season 0)
                    .map((s: any) => (
                      <div
                        key={s.id}
                        title={s.name}
                        className="flex flex-col items-center bg-[var(--surface)] border border-[var(--border-subtle)] rounded-lg px-3 py-2 hover:border-[var(--accent)] transition-colors cursor-default"
                      >
                        <span className="text-xs font-semibold text-[var(--accent)]">S{s.season_number}</span>
                        <span className="text-[11px] text-[var(--text-secondary)] mt-0.5 tabular-nums">{s.episode_count} eps</span>
                        {s.air_date && (
                          <span className="text-[11px] text-[var(--text-muted)] tabular-nums">{s.air_date.split('-')[0]}</span>
                        )}
                      </div>
                    ))}
                </div>
              </div>
            )}

            {/* Synopsis: 15-16px, 4-line clamp + "Read more" */}
            {movie.overview && (
              <div className="my-3 max-w-2xl">
                <p
                  className={`text-[15px] sm:text-[16px] text-[var(--text-secondary)] leading-relaxed transition-all ${
                    isSynopsisExpanded ? '' : 'line-clamp-4'
                  }`}
                >
                  {movie.overview}
                </p>
                {movie.overview.length > 200 && (
                  <button
                    type="button"
                    onClick={() => setIsSynopsisExpanded(!isSynopsisExpanded)}
                    aria-label={isSynopsisExpanded ? 'Show less synopsis' : 'Read full synopsis'}
                    className="mt-1.5 text-xs font-semibold text-[var(--accent)] hover:underline transition-colors cursor-pointer"
                  >
                    {isSynopsisExpanded ? 'Read less' : 'Read more'}
                  </button>
                )}
              </div>
            )}

            {/* Cast & Crew: uniform portrait cards linking to /person/[id] with inline Follow */}
            {(credits.cast.length > 0 || credits.crew.length > 0) && (() => {
              const keyCrewRoles: Array<{ match: (c: any) => boolean; label: string }> = [
                { match: (c) => c.job === 'Director', label: 'Director' },
                { match: (c) => c.job === 'Screenplay' || c.job === 'Writer' || c.job === 'Story', label: 'Writer' },
                { match: (c) => c.job === 'Original Music Composer' || c.job === 'Composer', label: 'Composer' },
                { match: (c) => c.job === 'Director of Photography', label: 'Cinematographer' },
                { match: (c) => c.job === 'Producer', label: 'Producer' },
              ];
              const crewSeen = new Set<string>();
              const featuredCrew: Array<{ person: any; roleLabel: string }> = [];
              for (const roleDef of keyCrewRoles) {
                for (const member of credits.crew.filter(roleDef.match).slice(0, 2)) {
                  const dedupeKey = `${member.id || member.name}-${roleDef.label}`;
                  if (!crewSeen.has(dedupeKey)) {
                    crewSeen.add(dedupeKey);
                    featuredCrew.push({ person: member, roleLabel: roleDef.label });
                  }
                }
              }

              return (
                <div className="mt-6 max-w-3xl">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-sm font-medium text-[var(--text-primary)]">
                      Cast & crew
                    </h3>
                    <span className="text-xs text-[var(--text-muted)]">Select a person for filmography or star to follow</span>
                  </div>

                  <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide">
                    {featuredCrew.map(({ person, roleLabel }, idx) => {
                      const href = person.id ? `/person/${person.id}` : '#';
                      const portraitUrl = getSafePosterUrl(person.profile_path);
                      const isFollowing = person.id && followedArtistIds.has(String(person.id));
                      return (
                        <Link
                          key={`crew-${person.id || person.name}-${roleLabel}-${idx}`}
                          href={href}
                          className="relative flex-shrink-0 w-24 sm:w-28 bg-[var(--surface)] hover:bg-[var(--surface-elevated)] border border-[var(--border-subtle)] hover:border-[var(--accent)] transition-colors rounded-xl overflow-hidden group cursor-pointer"
                        >
                          <div className="aspect-[3/4] w-full bg-[var(--surface-elevated)] overflow-hidden relative">
                            {portraitUrl ? (
                              /* eslint-disable-next-line @next/next/no-img-element */
                              <img
                                src={portraitUrl}
                                alt={person.name}
                                className="w-full h-full object-cover object-top"
                                loading="lazy"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-base font-medium text-[var(--text-muted)]">
                                {person.name ? person.name[0] : '?'}
                              </div>
                            )}
                            {person.id && (
                              <button
                                type="button"
                                onClick={(e) => handleToggleFollowPerson(e, person, roleLabel)}
                                aria-label={isFollowing ? `Unfollow ${person.name}` : `Follow ${person.name}`}
                                title={isFollowing ? `Following ${person.name}` : `Follow ${person.name}`}
                                className={`absolute top-1.5 right-1.5 p-1.5 rounded-full backdrop-blur-sm border transition-colors cursor-pointer ${
                                  isFollowing
                                    ? 'bg-[var(--accent)] text-[var(--accent-foreground)] border-transparent'
                                    : 'bg-black/55 text-white/85 border-white/15 hover:border-[var(--accent)]'
                                }`}
                              >
                                <Star size={12} strokeWidth={1.75} fill={isFollowing ? 'currentColor' : 'none'} />
                              </button>
                            )}
                          </div>
                          <div className="p-2 space-y-0.5">
                            <span className="text-[11px] font-medium text-[var(--accent)] block truncate">
                              {roleLabel}
                            </span>
                            <p className="text-xs font-medium text-[var(--text-primary)] line-clamp-1 leading-tight">
                              {person.name}
                            </p>
                          </div>
                        </Link>
                      );
                    })}

                    {credits.cast.slice(0, 14).map((actor, idx) => {
                      const href = actor.id ? `/person/${actor.id}` : '#';
                      const portraitUrl = getSafePosterUrl(actor.profile_path);
                      const isFollowing = actor.id && followedArtistIds.has(String(actor.id));
                      return (
                        <Link
                          key={`cast-${actor.id || actor.name}-${idx}`}
                          href={href}
                          className="relative flex-shrink-0 w-24 sm:w-28 bg-[var(--surface)] hover:bg-[var(--surface-elevated)] border border-[var(--border-subtle)] hover:border-[var(--accent)] transition-colors rounded-xl overflow-hidden group cursor-pointer"
                          aria-label={`${actor.name} as ${actor.character || 'Cast member'}`}
                        >
                          <div className="aspect-[3/4] w-full bg-[var(--surface-elevated)] overflow-hidden relative">
                            {portraitUrl ? (
                              /* eslint-disable-next-line @next/next/no-img-element */
                              <img
                                src={portraitUrl}
                                alt={actor.name}
                                className="w-full h-full object-cover object-top"
                                loading="lazy"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-base font-medium text-[var(--text-muted)]">
                                {actor.name ? actor.name[0] : 'A'}
                              </div>
                            )}
                            {actor.id && (
                              <button
                                type="button"
                                onClick={(e) => handleToggleFollowPerson(e, actor, 'Actor')}
                                aria-label={isFollowing ? `Unfollow ${actor.name}` : `Follow ${actor.name}`}
                                title={isFollowing ? `Following ${actor.name}` : `Follow ${actor.name}`}
                                className={`absolute top-1.5 right-1.5 p-1.5 rounded-full backdrop-blur-sm border transition-colors cursor-pointer ${
                                  isFollowing
                                    ? 'bg-[var(--accent)] text-[var(--accent-foreground)] border-transparent'
                                    : 'bg-black/55 text-white/85 border-white/15 hover:border-[var(--accent)]'
                                }`}
                              >
                                <Star size={12} strokeWidth={1.75} fill={isFollowing ? 'currentColor' : 'none'} />
                              </button>
                            )}
                          </div>
                          <div className="p-2 space-y-0.5">
                            <p className="text-xs font-medium text-[var(--text-primary)] group-hover:text-[var(--accent)] transition-colors line-clamp-1 leading-tight">
                              {actor.name}
                            </p>
                            <p className="text-[11px] text-[var(--text-secondary)] line-clamp-1 leading-tight">
                              {actor.character || 'Cast'}
                            </p>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              );
            })()}

            {/* Verified Soundtrack Section: label links, hide if no verified match */}
            <div className="mt-4 max-w-2xl">
              <MovieSoundtrack
                movieId={movie.id}
                movieTitle={movie.title}
                releaseYear={movie.release_date ? movie.release_date.slice(0, 4) : undefined}
              />
            </div>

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
                    <div className="p-4 bg-[var(--surface)] border border-[var(--border-subtle)] rounded-[12px] max-w-2xl animate-fadeIn">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-[var(--accent)] bg-[var(--accent-soft)] px-2.5 py-0.5 rounded">
                          Your log & thoughts
                        </span>
                        <div className="flex gap-2">
                          <button
                            onClick={() => setShowLogModal(true)}
                            className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                          >
                            Edit
                          </button>
                          <span className="text-[var(--border)] text-xs">|</span>
                          <button
                            onClick={handleRemoveLog}
                            className="text-xs font-medium text-[var(--text-muted)] hover:text-[var(--error)] cursor-pointer"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                      <div className="mt-2.5 flex items-center gap-2">
                        {logRating > 0 ? (
                          <div className="flex gap-0.5 text-[var(--rating)] text-sm">
                            {Array.from({ length: 5 }).map((_, i) => (
                              <span key={i}>{i < logRating ? '★' : '☆'}</span>
                            ))}
                          </div>
                        ) : (
                          <span className="text-xs text-[var(--text-muted)] font-medium">No rating</span>
                        )}
                        <span className="text-[var(--text-muted)] text-xs">•</span>
                        <span className="text-xs text-[var(--text-muted)]">
                          Logged on {diaryEntry?.watchedAt ? new Date(diaryEntry.watchedAt).toLocaleDateString() : new Date().toLocaleDateString()}
                        </span>
                      </div>
                      {logThoughts && (
                        <p className="text-xs text-[var(--text-secondary)] italic mt-3 border-l-2 border-[var(--border)] pl-3 leading-relaxed">
                          &ldquo;{logThoughts}&rdquo;
                        </p>
                      )}
                    </div>
                  )}

                  {/* Social & Database Links Row */}
                  <div className="flex flex-wrap items-center gap-4 pt-4 border-t border-[var(--border-subtle)]">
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
                      className="opacity-60 hover:opacity-100 transition-opacity flex items-center justify-center text-[var(--text-primary)]"
                      title="Search X Discussions"
                    >
                      <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current">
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
                    <div className="flex items-center gap-3 mt-4 pt-4 border-t border-[var(--border-subtle)]">
                      <span className="text-xs font-medium text-[var(--text-secondary)]">Stream on</span>
                      <div className="flex items-center gap-2">
                        {availabilityPlatforms
                          .filter(p => p.type === 'stream' || !p.type)
                          .map((platform) => {
                            const q = encodeURIComponent(movie.title);
                            const nameLower = String(platform.name || '').toLowerCase();
                            const getDirectStreamUrl = () => {
                              if (nameLower.includes('netflix')) return `https://www.netflix.com/search?q=${q}`;
                              if (nameLower.includes('amazon') || nameLower.includes('prime')) return `https://www.primevideo.com/search/ref=atv_nb_sr?phrase=${q}`;
                              if (nameLower.includes('hotstar') || nameLower.includes('jiohotstar')) return `https://www.hotstar.com/in/explore?search_query=${q}`;
                              if (nameLower.includes('disney')) return `https://www.disneyplus.com/search?q=${q}`;
                              if (nameLower.includes('apple')) return `https://tv.apple.com/search?term=${q}`;
                              if (nameLower.includes('jiocinema')) return `https://www.jiocinema.com/search/${q}`;
                              if (nameLower.includes('zee5')) return `https://www.zee5.com/search?q=${q}`;
                              if (nameLower.includes('sonyliv')) return `https://www.sonyliv.com/search?q=${q}`;
                              if (nameLower.includes('youtube')) return `https://www.youtube.com/results?search_query=${q}`;
                              if (platform.url && platform.url.includes(encodeURIComponent(movie.title).slice(0, 5))) return platform.url;
                              return `https://www.justwatch.com/in/search?q=${q}`;
                            };
                            const providerUrl = getDirectStreamUrl();
                            return (
                              <a
                                key={platform.name}
                                href={providerUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                title={`Watch ${movie.title} on ${platform.name}`}
                              >
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                  src={platform.icon}
                                  alt={platform.name}
                                  className="w-7 h-7 rounded-md object-contain opacity-85 hover:opacity-100 transition-opacity"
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

      {/* Community Tea & Feed Section */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pb-12 mt-8 border-t border-[var(--border-subtle)] pt-8">
        <div className="mb-6">
          <h2 className="text-lg font-medium text-[var(--text-primary)] font-display flex items-center gap-2">
            <span>Community tea & feed</span>
          </h2>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">Discussions, reviews, and diary entries for {movie.title}</p>
        </div>

        <SutraFeed movie={movie} />

        {/* Cross-Media Ecosystem & Adaptations */}
        <div className="mt-8">
          <FranchiseEcosystem title={movie.title} currentType={isTv ? 'tv' : 'movie'} currentId={movie.id} />
        </div>

        {/* TMDB Attribution Line */}
        <footer className="pt-12 pb-6 border-t border-[var(--border-subtle)] text-center">
          <p className="text-xs text-[var(--text-muted)] leading-relaxed">
            This product uses the TMDB API but is not endorsed or certified by{' '}
            <a
              href="https://www.themoviedb.org"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] underline underline-offset-2 transition-colors"
            >
              TMDB
            </a>
            .
          </p>
        </footer>
      </div>

      {/* Add to Collection Modal */}
      {showColPopover && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Add to collection">
          <div className="relative w-full max-w-sm bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-4 shadow-2xl animate-fadeIn">
            <div className="flex items-center justify-between mb-3 pb-2 border-b border-[var(--border-subtle)]">
              <h4 className="text-sm font-medium text-[var(--text-primary)]">Add to collection</h4>
              <button
                type="button"
                onClick={() => setShowColPopover(false)}
                className="text-[var(--text-muted)] hover:text-[var(--text-primary)] text-xs p-1 cursor-pointer"
                aria-label="Close collection dialog"
              >
                ✕
              </button>
            </div>
            <div className="max-h-48 overflow-y-auto space-y-1.5 scrollbar-thin">
              {collections.length > 0 ? (
                collections.map((col) => (
                  <button
                    key={col._id}
                    type="button"
                    onClick={() => {
                      handleAddToCollection(col._id);
                      setShowColPopover(false);
                    }}
                    className="w-full text-left px-3 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--surface-elevated)] rounded-lg transition-colors cursor-pointer"
                  >
                    {col.name}
                  </button>
                ))
              ) : (
                <span className="text-xs text-[var(--text-muted)] block px-2 py-3">No collections found. Create one below:</span>
              )}
            </div>
            <div className="flex items-center gap-2 mt-3 pt-3 border-t border-[var(--border-subtle)]">
              <input
                type="text"
                placeholder="New collection name..."
                value={newCollectionName}
                onChange={(e) => setNewCollectionName(e.target.value)}
                className="w-full bg-[var(--background)] border border-[var(--border)] rounded-lg px-2.5 py-1.5 text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
              />
              <button
                type="button"
                onClick={() => {
                  handleCreateInlineCollection();
                  setShowColPopover(false);
                }}
                disabled={!newCollectionName.trim()}
                aria-label="Create new collection"
                title="Create collection"
                className="px-3 py-1.5 bg-[var(--accent)] text-[var(--accent-foreground)] font-medium text-xs rounded-lg disabled:opacity-50 cursor-pointer"
              >
                Add
              </button>
            </div>
          </div>
        </div>
      )}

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
          <div className="fixed inset-0 bg-black/75 backdrop-blur-md" onClick={() => setShowLogModal(false)} />
          <div className="flex min-h-full items-center justify-center p-3 sm:p-4 text-center">
            <div className="relative w-full max-w-md bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-6 shadow-2xl space-y-6 text-left my-auto animate-fadeIn" onClick={(e) => e.stopPropagation()}>
              <button
                onClick={() => setShowLogModal(false)}
                className="absolute top-4 right-4 text-[var(--text-muted)] hover:text-[var(--text-primary)] text-base cursor-pointer"
              >
                ✕
              </button>
              <div className="text-center">
                <h3 className="text-lg font-medium text-[var(--text-primary)] font-display">Log & thoughts</h3>
                <p className="text-xs text-[var(--text-muted)] mt-1">{movie.title}</p>
              </div>
            
            <div className="space-y-4">
              {/* Star Rating Select */}
              <div className="space-y-2 text-center">
                <label className="text-xs font-medium text-[var(--text-secondary)] block">Rating</label>
                <div className="flex justify-center gap-1.5 text-2xl">
                  {Array.from({ length: 5 }).map((_, i) => {
                    const starVal = i + 1;
                    const active = starVal <= (logRatingHover || logRating);
                    return (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setLogRating(starVal)}
                        onMouseEnter={() => setLogRatingHover(starVal)}
                        onMouseLeave={() => setLogRatingHover(0)}
                        aria-label={`Rate ${starVal} out of 5 stars`}
                        title={`Rate ${starVal} star${starVal > 1 ? 's' : ''}`}
                        className={`transition-colors cursor-pointer text-3xl ${active ? 'text-[var(--rating)]' : 'text-[var(--border)] hover:text-[var(--text-muted)]'}`}
                      >
                        ★
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Thoughts Area */}
              <div className="space-y-2">
                <label className="text-xs font-medium text-[var(--text-secondary)] block">Thoughts & caption</label>
                <textarea
                  rows={4}
                  placeholder="Write your private thoughts or notes..."
                  value={logThoughts}
                  onChange={(e) => setLogThoughts(e.target.value)}
                  className="w-full bg-[var(--background)] border border-[var(--border)] focus:border-[var(--accent)] rounded-lg p-3 text-xs text-[var(--text-primary)] outline-none resize-none leading-relaxed"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => setShowLogModal(false)}
                  className="flex-1 py-2.5 bg-[var(--surface-elevated)] hover:border-[var(--border)] border border-[var(--border-subtle)] text-[var(--text-primary)] font-medium text-xs rounded-lg transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveLog}
                  disabled={watchedLoading}
                  className="flex-1 py-2.5 bg-[var(--accent)] text-[var(--accent-foreground)] font-medium text-xs rounded-lg transition-opacity hover:opacity-90 cursor-pointer disabled:opacity-50"
                >
                  Save log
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

