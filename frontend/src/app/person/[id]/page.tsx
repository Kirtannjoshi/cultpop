'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { API_URL } from '../../../lib/config';
import { getSafePosterUrl } from '@/lib/utils/movieImage';
import { BackButton } from '@/components/BackButton';
import { ExternalLink, Images, X as CloseIcon } from 'lucide-react';
import {
  getLocalFollowedArtists,
  syncFollowedArtistsFromBackend,
  toggleFollowArtist,
  FOLLOWED_ARTISTS_EVENT,
} from '@/lib/services/followedArtistsService';
import toast from 'react-hot-toast';

// --- Inline SVG Social Icons (no external image deps) ---

const InstagramIcon = () => (
  <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current" xmlns="http://www.w3.org/2000/svg">
    <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z"/>
  </svg>
);

const XIcon = () => (
  <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" xmlns="http://www.w3.org/2000/svg">
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
  </svg>
);

const FacebookIcon = () => (
  <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current" xmlns="http://www.w3.org/2000/svg">
    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
  </svg>
);

const LetterboxdIcon = () => (
  <svg viewBox="0 0 50 20" className="h-4 w-12">
    <circle cx="10" cy="10" r="9" fill="#FF8000" />
    <circle cx="25" cy="10" r="9" fill="#00C030" />
    <circle cx="40" cy="10" r="9" fill="#00B0EA" />
  </svg>
);

const RedditIcon = () => (
  <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current text-orange-500" xmlns="http://www.w3.org/2000/svg">
    <path d="M12 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0zm5.01 4.744c.688 0 1.25.561 1.25 1.249a1.25 1.25 0 0 1-2.498.056l-2.597-.547-.8 3.747c1.824.07 3.48.632 4.674 1.488.308-.309.73-.491 1.207-.491.968 0 1.754.786 1.754 1.754 0 .716-.435 1.333-1.01 1.614a3.111 3.111 0 0 1 .042.52c0 2.694-3.13 4.87-7.004 4.87-3.874 0-7.004-2.176-7.004-4.87 0-.183.015-.366.043-.534A1.748 1.748 0 0 1 4.028 12c0-.968.786-1.754 1.754-1.754.463 0 .898.196 1.207.49 1.207-.883 2.878-1.43 4.744-1.487l.885-4.182a.342.342 0 0 1 .14-.197.35.35 0 0 1 .238-.042l2.906.617a1.214 1.214 0 0 1 1.108-.701zM9.25 12C8.561 12 8 12.562 8 13.25c0 .687.561 1.248 1.25 1.248.687 0 1.248-.561 1.248-1.249 0-.688-.561-1.249-1.249-1.249zm5.5 0c-.687 0-1.248.561-1.248 1.25 0 .687.561 1.248 1.249 1.248.688 0 1.249-.561 1.249-1.249 0-.687-.562-1.249-1.25-1.249zm-5.466 3.99a.327.327 0 0 0-.231.094.33.33 0 0 0 0 .463c.842.842 2.484.913 2.961.913.477 0 2.105-.056 2.961-.913a.361.361 0 0 0 .029-.463.33.33 0 0 0-.464 0c-.547.533-1.684.73-2.512.73-.828 0-1.979-.196-2.512-.73a.326.326 0 0 0-.232-.095z"/>
  </svg>
);

const WikipediaIcon = () => (
  <span className="inline-flex items-center gap-1 px-2 py-1 rounded-[6px] bg-[var(--surface-elevated)] border border-[var(--border)] text-[var(--text-primary)] text-xs font-serif font-semibold leading-none">
    <span>W</span>
    <span className="font-sans text-[11px] font-medium text-[var(--text-secondary)]">Wikipedia</span>
  </span>
);

const ImdbPersonBadge = () => (
  <span className="inline-flex items-center px-2 py-1 rounded-[6px] bg-[#F5C518] text-black text-[11px] font-bold leading-none tracking-tight">
    IMDb
  </span>
);

export default function PersonPage() {
  const params = useParams();
  const id = params?.id;
  const [actorDetails, setActorDetails] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [starredArtists, setStarredArtists] = useState<string[]>([]);
  const [creditTab, setCreditTab] = useState<'all' | 'acting' | 'directing' | 'crew' | 'tv'>('all');
  const [bioExpanded, setBioExpanded] = useState(false);
  const [lightboxPhoto, setLightboxPhoto] = useState<string | null>(null);

  useEffect(() => {
    setStarredArtists(getLocalFollowedArtists().map((a) => a.id));
    syncFollowedArtistsFromBackend().then((list) => {
      setStarredArtists(list.map((a) => a.id));
    });
    const onUpdate = () => {
      setStarredArtists(getLocalFollowedArtists().map((a) => a.id));
    };
    window.addEventListener(FOLLOWED_ARTISTS_EVENT, onUpdate);
    return () => window.removeEventListener(FOLLOWED_ARTISTS_EVENT, onUpdate);
  }, []);

  useEffect(() => {
    if (!id) return;
    async function fetchActor() {
      setLoading(true);
      try {
        let res = await fetch(`/api/person/${id}`).catch(() => null);
        if (!res || !res.ok) {
          res = await fetch(`${API_URL}/api/person/${id}`).catch(() => null);
        }
        if (!res || !res.ok) {
          res = await fetch(
            `https://api.themoviedb.org/3/person/${id}?api_key=13bcc74d628998142ed24057c461d6a8&append_to_response=combined_credits,external_ids,images`
          ).catch(() => null);
        }
        if (res && res.ok) {
          const data = await res.json();
          setActorDetails(data);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    fetchActor();
  }, [id]);

  const handleFollowActor = async () => {
    if (!actorDetails) return;
    const { followed, list } = await toggleFollowArtist({
      id: String(actorDetails.id),
      name: actorDetails.name,
      role: actorDetails.known_for_department || 'Artist',
      profile_path: actorDetails.profile_path || '',
    });
    setStarredArtists(list.map((a) => a.id));
    toast.success(
      followed
        ? `Following ${actorDetails.name}`
        : `Unfollowed ${actorDetails.name}`
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[var(--background)] text-[var(--text-primary)] pb-20">
        <div className="w-full bg-[var(--surface)] border-b border-[var(--border-subtle)] py-12 px-6 lg:px-12">
          <div className="max-w-6xl mx-auto flex flex-col md:flex-row gap-10 items-start">
            <div className="w-44 h-64 bg-[var(--surface-elevated)] border border-[var(--border-subtle)] rounded-xl flex-shrink-0 mx-auto md:mx-0" />
            <div className="flex-grow space-y-4 w-full">
              <div className="h-8 w-1/3 bg-[var(--surface-elevated)] rounded" />
              <div className="h-4 w-1/4 bg-[var(--surface-elevated)] rounded" />
              <div className="space-y-2">
                <div className="h-3 w-full bg-[var(--surface-elevated)] rounded" />
                <div className="h-3 w-5/6 bg-[var(--surface-elevated)] rounded" />
              </div>
            </div>
          </div>
        </div>
        <div className="max-w-6xl mx-auto px-6 lg:px-12 mt-12">
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-6 sm:gap-8">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="relative aspect-[2/3] w-full overflow-hidden bg-[var(--surface)] border border-[var(--border-subtle)] rounded-xl" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!actorDetails) {
    return (
      <div className="min-h-screen bg-[var(--background)] flex flex-col items-center justify-center text-center space-y-4">
        <p className="text-[var(--text-secondary)]">Failed to load artist information.</p>
        <Link href="/" className="text-sm text-[var(--accent)] hover:underline">Go Home</Link>
      </div>
    );
  }

  const isFollowing = starredArtists.includes(String(actorDetails.id));
  const ext = actorDetails.external_ids || {};

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--text-primary)] pb-20 animate-fadeIn">
      {/* Back navigation */}
      <div className="w-full max-w-6xl mx-auto px-6 lg:px-12 pt-6 pb-4">
        <div className="inline-flex items-center h-8 px-3 rounded-[8px] bg-[var(--surface)] border border-[var(--border)]">
          <BackButton label="Back" />
        </div>
      </div>

      {/* Actor Header Section */}
      <div className="w-full bg-[var(--surface)] border-y border-[var(--border-subtle)] py-10 px-6 lg:px-12">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row gap-8 items-start">
          {/* Photo — w500 for crisp quality, object-top to keep face in frame */}
          <div className="w-44 h-64 bg-[var(--surface-elevated)] border border-[var(--border)] rounded-[12px] overflow-hidden flex-shrink-0 mx-auto md:mx-0">
            {actorDetails.profile_path ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={`https://image.tmdb.org/t/p/w500${actorDetails.profile_path}`}
                alt={actorDetails.name}
                className="w-full h-full object-cover object-top"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-4xl font-medium text-[var(--text-muted)]">
                {actorDetails.name ? actorDetails.name[0] : 'A'}
              </div>
            )}
          </div>

          {/* Info details */}
          <div className="flex-grow space-y-4 text-center md:text-left">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <h1 className="text-3xl sm:text-4xl font-medium tracking-tight text-[var(--text-primary)] font-display">{actorDetails.name}</h1>

              {/* Star follow button */}
              <button
                onClick={handleFollowActor}
                title={isFollowing ? 'Unstar Artist' : 'Star Artist'}
                className={`inline-flex items-center justify-center gap-2 h-9 px-4 rounded-[8px] text-xs font-medium transition-colors duration-150 cursor-pointer border ${
                  isFollowing
                    ? 'bg-[var(--accent-soft)] border-[var(--accent)]/40 text-[var(--accent)]'
                    : 'bg-[var(--surface-elevated)] border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <span className="text-sm leading-none">
                  {isFollowing ? '★' : '☆'}
                </span>
                <span>{isFollowing ? 'Starred' : 'Star artist'}</span>
              </button>
            </div>

            {/* Quick Metadata */}
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-x-6 gap-y-2 text-xs text-[var(--text-secondary)]">
              {actorDetails.known_for_department && (
                <span>Role: <strong className="font-medium text-[var(--text-primary)]">{actorDetails.known_for_department}</strong></span>
              )}
              {actorDetails.birthday && (
                <span>Born: <strong className="font-medium text-[var(--text-primary)] tabular-nums">{actorDetails.birthday}</strong></span>
              )}
              {actorDetails.place_of_birth && (
                <span>From: <strong className="font-medium text-[var(--text-primary)]">{actorDetails.place_of_birth}</strong></span>
              )}
            </div>

            {/* Biography with Read more / Show less */}
            <div className="space-y-2 text-left max-w-4xl">
              <h3 className="text-xs font-medium text-[var(--text-muted)]">Biography</h3>
              {actorDetails.biography ? (
                <div className="space-y-1.5">
                  <p className="text-sm text-[var(--text-secondary)] leading-relaxed whitespace-pre-line">
                    {bioExpanded || actorDetails.biography.length <= 320
                      ? actorDetails.biography
                      : `${actorDetails.biography.slice(0, 320).trimEnd()}...`}
                  </p>
                  {actorDetails.biography.length > 320 && (
                    <button
                      type="button"
                      onClick={() => setBioExpanded((prev) => !prev)}
                      className="text-xs font-medium text-[var(--accent)] hover:underline cursor-pointer"
                    >
                      {bioExpanded ? 'Show less' : 'Read more'}
                    </button>
                  )}
                </div>
              ) : (
                <p className="text-xs text-[var(--text-muted)]">No biography available for this artist.</p>
              )}
            </div>

            {/* Social Media, IMDb, Wikipedia & Google Photos Links */}
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-3 pt-2">
              {ext.imdb_id && (
                <a
                  href={`https://www.imdb.com/name/${ext.imdb_id}/`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:opacity-85 transition-opacity"
                  title={`View ${actorDetails.name} on IMDb`}
                >
                  <ImdbPersonBadge />
                </a>
              )}

              <a
                href={`https://en.wikipedia.org/wiki/${encodeURIComponent(actorDetails.name.replace(/ /g, '_'))}`}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:opacity-85 transition-opacity"
                title={`View ${actorDetails.name} on Wikipedia`}
              >
                <WikipediaIcon />
              </a>

              <a
                href={`https://www.google.com/search?tbm=isch&q=${encodeURIComponent(actorDetails.name)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[6px] bg-[var(--surface-elevated)] border border-[var(--border)] text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
                title={`Search photos of ${actorDetails.name} on Google`}
              >
                <Images size={13} strokeWidth={1.5} />
                <span>Google photos</span>
                <ExternalLink size={11} strokeWidth={1.5} />
              </a>

              {ext.instagram_id && (
                <a
                  href={`https://instagram.com/${ext.instagram_id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
                  title={`@${ext.instagram_id} on Instagram`}
                >
                  <InstagramIcon />
                </a>
              )}

              {ext.twitter_id && (
                <a
                  href={`https://twitter.com/${ext.twitter_id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
                  title={`@${ext.twitter_id} on X`}
                >
                  <XIcon />
                </a>
              )}

              {ext.facebook_id && (
                <a
                  href={`https://facebook.com/${ext.facebook_id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
                  title="Facebook"
                >
                  <FacebookIcon />
                </a>
              )}

              {ext.wikidata_id && (
                <>
                  <a
                    href={`https://letterboxd.com/search/members/${encodeURIComponent(actorDetails.name)}/`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="opacity-75 hover:opacity-100 transition-opacity"
                    title="Find on Letterboxd"
                  >
                    <LetterboxdIcon />
                  </a>

                  <a
                    href={`https://www.reddit.com/search/?q=${encodeURIComponent(actorDetails.name)}&type=sr`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="opacity-75 hover:opacity-100 transition-opacity"
                    title="Search Reddit"
                  >
                    <RedditIcon />
                  </a>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Photos Gallery Strip (TMDB Profile Images) */}
      {Array.isArray(actorDetails.images?.profiles) && actorDetails.images.profiles.length > 1 && (
        <div className="max-w-6xl mx-auto px-6 lg:px-12 mt-10 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-medium text-[var(--text-primary)] font-display">Photos</h2>
            <a
              href={`https://www.google.com/search?tbm=isch&q=${encodeURIComponent(actorDetails.name)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs font-medium text-[var(--accent)] hover:underline inline-flex items-center gap-1"
            >
              <span>More on Google</span>
              <ExternalLink size={12} strokeWidth={1.5} />
            </a>
          </div>
          <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide">
            {actorDetails.images.profiles.slice(0, 12).map((img: any, i: number) => {
              const photoUrl = `https://image.tmdb.org/t/p/w500${img.file_path}`;
              return (
                <button
                  key={img.file_path || i}
                  type="button"
                  onClick={() => setLightboxPhoto(photoUrl)}
                  className="shrink-0 w-24 sm:w-28 aspect-[2/3] rounded-[10px] overflow-hidden border border-[var(--border-subtle)] hover:border-[var(--accent)] bg-[var(--surface)] transition-colors cursor-pointer"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={photoUrl}
                    alt={`${actorDetails.name} photo ${i + 1}`}
                    loading="lazy"
                    className="w-full h-full object-cover object-top"
                  />
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Lightbox Modal for Photo */}
      {lightboxPhoto && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setLightboxPhoto(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxPhoto(null)}
            aria-label="Close photo"
            className="absolute top-4 right-4 w-9 h-9 rounded-full bg-black/60 text-white flex items-center justify-center cursor-pointer"
          >
            <CloseIcon size={18} />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={lightboxPhoto}
            alt={actorDetails.name}
            className="max-h-[85vh] max-w-full rounded-xl object-contain"
          />
        </div>
      )}

      {/* Filmography Section */}
      <div className="max-w-6xl mx-auto px-6 lg:px-12 mt-12 space-y-6">
        {(() => {
          const creditsSource = actorDetails.combined_credits || actorDetails.movie_credits || {};
          const rawCast = (creditsSource.cast || []).map((c: any) => ({
            ...c,
            displayRole: c.character ? `as ${c.character}` : 'Actor',
          }));
          const rawCrew = (creditsSource.crew || []).map((c: any) => ({
            ...c,
            displayRole: c.job || c.department || 'Crew',
          }));

          const dedupeCredits = (list: any[]) => {
            const map = new Map<string, any>();
            for (const item of list) {
              if (!item.id) continue;
              const isTvItem = item.media_type === 'tv' || !!item.first_air_date;
              const key = `${isTvItem ? 'tv' : 'mv'}-${item.id}`;
              const existing = map.get(key);
              if (existing) {
                if (item.displayRole && !existing.displayRole.includes(item.displayRole)) {
                  existing.displayRole = `${existing.displayRole}, ${item.displayRole}`;
                }
              } else {
                map.set(key, { ...item, isTvItem });
              }
            }
            return Array.from(map.values()).sort((a: any, b: any) => {
              const popA = a.vote_count || a.popularity || 0;
              const popB = b.vote_count || b.popularity || 0;
              return popB - popA;
            });
          };

          const allCredits = dedupeCredits([...rawCast, ...rawCrew]);
          const actingCredits = dedupeCredits(rawCast);
          const directingCredits = dedupeCredits(rawCrew.filter((c: any) => c.job === 'Director'));
          const crewCredits = dedupeCredits(rawCrew.filter((c: any) => c.job !== 'Director'));
          const tvCredits = allCredits.filter((c: any) => c.isTvItem);

          const tabDefs = [
            { id: 'all' as const, label: 'All credits', count: allCredits.length },
            { id: 'acting' as const, label: 'Acting', count: actingCredits.length },
            { id: 'directing' as const, label: 'Directing', count: directingCredits.length },
            { id: 'crew' as const, label: 'Production & crew', count: crewCredits.length },
            { id: 'tv' as const, label: 'TV appearances', count: tvCredits.length },
          ].filter((t) => t.id === 'all' || t.count > 0);

          const activeList =
            creditTab === 'acting'
              ? actingCredits
              : creditTab === 'directing'
              ? directingCredits
              : creditTab === 'crew'
              ? crewCredits
              : creditTab === 'tv'
              ? tvCredits
              : allCredits;

          return (
            <>
              <div className="border-b border-[var(--border-subtle)] pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                  <h2 className="text-xl font-medium text-[var(--text-primary)] font-display">Complete filmography</h2>
                  <p className="text-xs text-[var(--text-secondary)] mt-1">
                    Explore acting, directing, production, and TV credits for {actorDetails.name}
                  </p>
                </div>

                {tabDefs.length > 1 && (
                  <div className="flex flex-wrap gap-1.5">
                    {tabDefs.map((tab) => {
                      const active = creditTab === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setCreditTab(tab.id)}
                          className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                            active
                              ? 'bg-[var(--accent)] text-[var(--accent-foreground)] border-transparent'
                              : 'bg-[var(--surface)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)] hover:border-[var(--border)]'
                          }`}
                        >
                          {tab.label} ({tab.count})
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {activeList.length === 0 ? (
                <p className="text-sm text-[var(--text-muted)] italic">No filmography credits available.</p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 sm:gap-5">
                  {activeList.map((m: any) => {
                    const title = m.title || m.name || 'Untitled';
                    const releaseYear = (m.release_date || m.first_air_date || '').slice(0, 4);
                    const isTv = m.media_type === 'tv' || !!m.first_air_date;
                    const href = isTv ? `/tv/${m.id}` : `/movie/${m.id}`;
                    const posterUrl = getSafePosterUrl(m.poster_path);

                    return (
                      <Link
                        key={`${isTv ? 'tv' : 'mv'}-${m.id}`}
                        href={href}
                        className="group flex flex-col gap-2 bg-[var(--surface)] border border-[var(--border-subtle)] rounded-xl overflow-hidden p-2 hover:border-[var(--accent)] transition-colors"
                      >
                        <div className="aspect-[2/3] w-full rounded-lg overflow-hidden bg-[var(--surface-elevated)] relative">
                          {posterUrl ? (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img
                              src={posterUrl}
                              alt={title}
                              loading="lazy"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-xs font-medium text-[var(--text-muted)] text-center p-3">
                              {title}
                            </div>
                          )}
                          {m.vote_average > 0 && (
                            <div className="absolute top-1.5 right-1.5 text-[11px] font-medium px-1.5 py-0.5 bg-black/75 text-[var(--rating)] rounded tabular-nums">
                              ★ {m.vote_average.toFixed(1)}
                            </div>
                          )}
                          {isTv && (
                            <div className="absolute top-1.5 left-1.5 text-[10px] font-medium px-1.5 py-0.5 bg-black/75 text-white rounded">
                              TV
                            </div>
                          )}
                        </div>
                        <div className="space-y-0.5 px-0.5">
                          <h3 className="text-xs font-medium text-[var(--text-primary)] leading-tight line-clamp-1 group-hover:text-[var(--accent)] transition-colors">
                            {title}
                          </h3>
                          {m.displayRole && (
                            <span className="text-[11px] text-[var(--text-secondary)] line-clamp-1 block">
                              {m.displayRole}
                            </span>
                          )}
                          {releaseYear && (
                            <span className="text-[11px] text-[var(--text-muted)] block tabular-nums">{releaseYear}</span>
                          )}
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
            </>
          );
        })()}
      </div>
    </div>
  );
}
