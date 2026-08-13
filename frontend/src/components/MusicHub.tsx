'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { Disc, Users, Sparkles, CalendarDays, TrendingUp } from 'lucide-react';

interface Album {
  collectionId: number;
  collectionName: string;
  artistName: string;
  artworkUrl: string;
  releaseDate: string;
  primaryGenreName: string;
}

interface Artist {
  id: string;
  name: string;
  avatar: string;
}

function getSeedTerms() {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem('music_preferences');
    const parsed = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is string => typeof item === 'string').slice(0, 4);
  } catch {
    return [];
  }
}

function AlbumGrid({ albums, title, icon: Icon }: { albums: Album[]; title: string; icon: typeof Disc }) {
  return (
    <div>
      <div className="flex items-center gap-2 mb-6">
        <Icon className="w-4 h-4 text-cultpop-yellow" />
        <h2 className="text-sm font-bold uppercase tracking-widest text-cultpop-white/60 border-l-4 border-cultpop-yellow pl-4">
          {title}
        </h2>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-6 sm:gap-8">
        {albums.map((album) => {
          const releaseYear = album.releaseDate ? new Date(album.releaseDate).getFullYear() : '';
          return (
            <Link
              key={album.collectionId}
              href={`/music/album/${album.collectionId}`}
              className="group rounded-xl bg-zinc-900/40 border border-white/5 hover:border-white/10 transition-all p-3 cursor-pointer flex flex-col hover:scale-[1.02] transform duration-300"
            >
              <div className="w-full aspect-square rounded-lg overflow-hidden bg-zinc-950 relative flex-shrink-0">
                {album.artworkUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={album.artworkUrl}
                    alt={album.collectionName}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-zinc-700">
                    <Disc size={40} />
                  </div>
                )}
              </div>
              <div className="mt-3 min-w-0 flex-grow">
                <h4 className="font-bold text-white text-sm line-clamp-1 group-hover:text-[#E8FF00] transition-colors">
                  {album.collectionName}
                </h4>
                <p className="text-xs text-zinc-400 mt-0.5 truncate">{album.artistName}</p>
                {releaseYear && <p className="text-[10px] text-zinc-500 mt-1">{releaseYear}</p>}
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

export function MusicHub() {
  const [dailyUpdates, setDailyUpdates] = useState<Album[]>([]);
  const [weeklyUpdates, setWeeklyUpdates] = useState<Album[]>([]);
  const [algorithmicSuggestions, setAlgorithmicSuggestions] = useState<Album[]>([]);
  const [artists, setArtists] = useState<Artist[]>([]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [seedTerms, setSeedTerms] = useState<string[]>([]);

  const observerTarget = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const nextSeeds = getSeedTerms();
    setSeedTerms(nextSeeds);

    async function fetchDiscoverMusic() {
      setLoading(true);
      setError(null);
      try {
        const seedParam = nextSeeds.length ? `&seed=${encodeURIComponent(nextSeeds.join(','))}` : '';
        const res = await fetch(`/api/music/discover?page=1${seedParam}`);
        if (res.ok) {
          const json = await res.json();
          setDailyUpdates(json.dailyUpdates || json.trendingAlbums || []);
          setWeeklyUpdates(json.weeklyUpdates || []);
          setAlgorithmicSuggestions(json.algorithmicSuggestions || []);
          setArtists(json.featuredArtists || json.topArtists || []);
          if ((json.dailyUpdates || json.trendingAlbums || []).length < 12) {
            setHasMore(false);
          }
        } else {
          setError('Failed to fetch music discover feed.');
        }
      } catch (err) {
        setError('Failed to load music hub.');
      } finally {
        setLoading(false);
      }
    }

    fetchDiscoverMusic();
  }, []);

  useEffect(() => {
    if (loading || !hasMore) return;

    const observer = new IntersectionObserver(
      async (entries) => {
        if (entries[0].isIntersecting && !loadingMore) {
          setLoadingMore(true);
          const nextPage = page + 1;
          try {
            const seedParam = seedTerms.length ? `&seed=${encodeURIComponent(seedTerms.join(','))}` : '';
            const res = await fetch(`/api/music/discover?page=${nextPage}${seedParam}`);
            if (res.ok) {
              const json = await res.json();
              const nextAlbums = json.dailyUpdates || json.trendingAlbums || [];
              if (nextAlbums.length === 0) {
                setHasMore(false);
              } else {
                setDailyUpdates((prev) => {
                  const existingIds = new Set(prev.map((a) => a.collectionId));
                  const filteredNew = nextAlbums.filter((a: Album) => !existingIds.has(a.collectionId));
                  return [...prev, ...filteredNew];
                });
                setPage(nextPage);
                if (nextAlbums.length < 12) {
                  setHasMore(false);
                }
              }
            } else {
              setHasMore(false);
            }
          } catch (err) {
            console.error('Failed to load more music:', err);
            setHasMore(false);
          } finally {
            setLoadingMore(false);
          }
        }
      },
      { threshold: 0.1, rootMargin: '200px' }
    );

    const currentTarget = observerTarget.current;
    if (currentTarget) {
      observer.observe(currentTarget);
    }

    return () => {
      if (currentTarget) {
        observer.unobserve(currentTarget);
      }
    };
  }, [page, loading, loadingMore, hasMore, seedTerms]);

  if (loading) {
    return (
      <div className="w-full max-w-[2000px] mx-auto px-6 sm:px-8 lg:px-16 py-12 md:py-16 space-y-12 animate-pulse">
        <div className="space-y-4">
          <div className="h-4 bg-white/10 rounded w-1/4" />
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="aspect-square bg-white/10 rounded-xl" />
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

  return (
    <div className="w-full max-w-[2000px] mx-auto px-6 sm:px-8 lg:px-16 py-12 md:py-16 space-y-16 animate-fadeIn">
      <div className="rounded-2xl border border-white/5 bg-zinc-900/30 p-5">
        <div className="flex flex-wrap items-center gap-2 text-[11px] font-black uppercase tracking-[0.24em] text-zinc-400">
          <Sparkles className="w-4 h-4 text-cultpop-yellow" />
          Your listening pulse
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {seedTerms.length > 0 ? (
            seedTerms.map((term) => (
              <span key={term} className="rounded-full border border-white/10 bg-zinc-950/70 px-3 py-1 text-xs text-zinc-300">
                {term}
              </span>
            ))
          ) : (
            <span className="rounded-full border border-white/10 bg-zinc-950/70 px-3 py-1 text-xs text-zinc-300">
              Fresh daily picks from the global iTunes catalog
            </span>
          )}
        </div>
      </div>

      <div>
        <div className="flex items-center gap-2 mb-6">
          <Users className="w-4 h-4 text-cultpop-yellow" />
          <h2 className="text-sm font-bold uppercase tracking-widest text-cultpop-white/60 border-l-4 border-cultpop-yellow pl-4">
            Featured Artists
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-8 justify-center md:justify-start">
          {artists.map((artist) => (
            <Link
              key={artist.id}
              href={`/music/artist/${artist.id}`}
              className="flex flex-col items-center justify-center group cursor-pointer"
            >
              <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full overflow-hidden bg-zinc-900 shadow-md border border-zinc-800/80 hover:scale-105 transition-transform duration-300 relative flex-shrink-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={artist.avatar} alt={artist.name} className="w-full h-full object-cover" />
              </div>
              <h4 className="text-xs text-center font-semibold text-zinc-300 mt-3 group-hover:text-[#E8FF00] transition-colors">
                {artist.name}
              </h4>
            </Link>
          ))}
        </div>
      </div>

      <AlbumGrid albums={dailyUpdates} title="Daily Updates" icon={CalendarDays} />
      <AlbumGrid albums={weeklyUpdates} title="Weekly Highlights" icon={TrendingUp} />
      <AlbumGrid albums={algorithmicSuggestions} title="For You" icon={Sparkles} />

      {hasMore && (
        <div ref={observerTarget} className="w-full py-12 flex justify-center">
          {loadingMore ? (
            <div className="w-6 h-6 rounded-full border-2 border-t-[#E8FF00] border-zinc-800 animate-spin" />
          ) : (
            <span className="text-[10px] text-cultpop-white/30 uppercase tracking-widest font-black">Scroll to Load More</span>
          )}
        </div>
      )}
    </div>
  );
}