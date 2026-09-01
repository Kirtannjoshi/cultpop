'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { API_URL } from '../../../lib/config';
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
  <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current text-white/70" xmlns="http://www.w3.org/2000/svg">
    <path d="M12.09 13.119c-.936 1.932-2.217 4.548-2.853 5.728-.616 1.074-1.127.931-1.532.029-1.406-3.321-4.293-9.144-5.651-12.409-.251-.601-.441-.987-.619-1.139-.182-.16-.619-.22-1.303-.22H.01v-.507l.125-.02c1.873-.319 3.391-1.569 4.887-5.094l1.33.23c-1.325 2.445-2.981 4.763-2.981 4.763.313 1.288 5.352 11.788 5.843 12.887.496 1.101.703.886 1.1.232 1.311-2.168 5.697-9.918 5.697-9.918-.629-.996-1.186-1.677-1.547-2.195-.361-.519-.5-.851-.5-1.211 0-.695.561-1.256 1.256-1.256.432 0 .836.217 1.094.574.251.35.39.851.39 1.461 0 .5-.107.978-.258 1.334L12.09 13.119zm11.979-1.188c-.619 0-1.072.172-1.364.507-.28.33-.42.851-.42 1.555 0 1.274.5 2.52 1.5 3.73 1.001 1.209 2.108 1.813 3.324 1.813.628 0 1.148-.173 1.555-.519.405-.346.608-.843.608-1.489 0-1.148-.5-2.226-1.5-3.231-1.001-1.004-2.128-1.366-3.703-2.366zm.047 1.029c.87 0 1.624.391 2.258 1.174.636.783.953 1.636.953 2.559 0 .393-.093.716-.283.973-.191.255-.44.383-.748.383-.519 0-1.022-.27-1.508-.81-.487-.54-.869-1.147-1.148-1.82-.279-.675-.419-1.295-.419-1.862 0-.374.074-.658.219-.853.147-.196.367-.294.676-.294v.55z"/>
  </svg>
);

export default function PersonPage() {
  const params = useParams();
  const id = params?.id;
  const router = useRouter();
  const [actorDetails, setActorDetails] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [starredArtists, setStarredArtists] = useState<string[]>([]);
  const [starredArtistCards, setStarredArtistCards] = useState<Array<{ id: string; name: string; avatar?: string; type?: string }>>([]);

  useEffect(() => {
    const saved = localStorage.getItem('followed_creators');
    if (saved) {
      try {
        setStarredArtists(JSON.parse(saved));
      } catch {
        setStarredArtists([]);
      }
    }
    const savedCards = localStorage.getItem('followed_creators_data');
    if (savedCards) {
      try {
        setStarredArtistCards(JSON.parse(savedCards));
      } catch {
        setStarredArtistCards([]);
      }
    }
  }, []);

  useEffect(() => {
    if (!id) return;
    async function fetchActor() {
      setLoading(true);
      try {
        const res = await fetch(`${API_URL}/api/person/${id}`);
        if (res.ok) {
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

  const handleFollowActor = () => {
    if (!actorDetails) return;
    const actorIdStr = String(actorDetails.id);
    let updated: string[];
    let updatedCards: Array<{ id: string; name: string; avatar?: string; type?: string }>;
    
    if (starredArtists.includes(actorIdStr)) {
      updated = starredArtists.filter(item => item !== actorIdStr);
      updatedCards = starredArtistCards.filter(item => item.id !== actorIdStr);
      toast.success(`Removed ${actorDetails.name} from starred artists`, { style: { background: '#18181b', color: '#fff' } });
    } else {
      updated = [...starredArtists, actorIdStr];
      updatedCards = [
        ...starredArtistCards.filter(item => item.id !== actorIdStr),
        { 
          id: actorIdStr, 
          name: actorDetails.name, 
          avatar: actorDetails.profile_path ? `https://image.tmdb.org/t/p/w185${actorDetails.profile_path}` : undefined,
          type: 'person'
        }
      ];
      toast.success(`Starred ${actorDetails.name}`, { style: { background: '#18181b', color: '#fff' } });
    }
    setStarredArtists(updated);
    setStarredArtistCards(updatedCards);
    localStorage.setItem('followed_creators', JSON.stringify(updated));
    localStorage.setItem('followed_creators_data', JSON.stringify(updatedCards));
    window.dispatchEvent(new Event('storage'));
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#111111] text-white pb-20">
        <div className="w-full bg-[#181818] border-b border-white/5 py-12 px-6 lg:px-12">
          <div className="max-w-6xl mx-auto flex flex-col md:flex-row gap-10 items-start">
            <div className="w-44 h-64 bg-white/5 border border-white/10 rounded-xl animate-pulse flex-shrink-0 mx-auto md:mx-0" />
            <div className="flex-grow space-y-4 w-full">
              <div className="h-8 w-1/3 bg-white/5 rounded animate-pulse" />
              <div className="h-4 w-1/4 bg-white/5 rounded animate-pulse" />
              <div className="space-y-2">
                <div className="h-3 w-full bg-white/5 rounded animate-pulse" />
                <div className="h-3 w-5/6 bg-white/5 rounded animate-pulse" />
              </div>
            </div>
          </div>
        </div>
        <div className="max-w-6xl mx-auto px-6 lg:px-12 mt-12">
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-6 sm:gap-8 lg:gap-8">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="relative aspect-[2/3] w-full overflow-hidden bg-white/5 border border-white/10 rounded-sm animate-pulse" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!actorDetails) {
    return (
      <div className="min-h-screen bg-[#111111] flex flex-col items-center justify-center text-center space-y-4">
        <p className="text-gray-400">Failed to load artist information.</p>
        <Link href="/" className="text-sm text-[#E8FF00] hover:underline">Go Home</Link>
      </div>
    );
  }

  const isFollowing = starredArtists.includes(String(actorDetails.id));
  const ext = actorDetails.external_ids || {};

  return (
    <div className="min-h-screen bg-[#111111] text-white pb-20 animate-fadeIn">
      {/* Back navigation */}
      <div className="w-full px-6 lg:px-12 pt-6">
        <button
          onClick={() => router.back()}
          className="flex items-center gap-2 text-sm text-white/40 hover:text-white transition-colors group cursor-pointer"
        >
          <svg viewBox="0 0 24 24" className="w-4 h-4 fill-none stroke-current stroke-2 group-hover:-translate-x-1 transition-transform">
            <path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
          <span className="font-semibold">Back</span>
        </button>
      </div>

      {/* Actor Header Section */}
      <div className="w-full bg-[#181818] border-b border-white/5 py-12 px-6 lg:px-12">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row gap-10 items-start">
          {/* Photo — w500 for crisp quality, object-top to keep face in frame */}
          <div className="w-44 h-64 bg-white/5 border border-white/10 rounded-xl overflow-hidden flex-shrink-0 shadow-2xl mx-auto md:mx-0">
            {actorDetails.profile_path ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={`https://image.tmdb.org/t/p/w500${actorDetails.profile_path}`}
                alt={actorDetails.name}
                className="w-full h-full object-cover object-top"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-6xl font-bold text-white/20">
                {actorDetails.name ? actorDetails.name[0] : 'A'}
              </div>
            )}
          </div>

          {/* Info details */}
          <div className="flex-grow space-y-4 text-center md:text-left">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <h1 className="text-3xl sm:text-4xl font-black tracking-tight">{actorDetails.name}</h1>

              {/* Star follow button */}
              <button
                onClick={handleFollowActor}
                title={isFollowing ? 'Unstar Artist' : 'Star Artist'}
                className={`group flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-bold uppercase tracking-wider transition-all cursor-pointer border ${
                  isFollowing
                    ? 'bg-yellow-400/10 border-yellow-400/30 text-yellow-400 hover:bg-red-500/10 hover:border-red-500/30 hover:text-red-400'
                    : 'bg-white/5 border-white/10 text-white/50 hover:bg-yellow-400/10 hover:border-yellow-400/30 hover:text-yellow-400'
                }`}
              >
                <span className="text-lg leading-none">
                  {isFollowing ? '★' : '☆'}
                </span>
                <span>{isFollowing ? 'Starred' : 'Star Artist'}</span>
              </button>
            </div>

            {/* Quick Metadata */}
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-x-6 gap-y-2 text-xs text-gray-400 font-semibold uppercase tracking-wider">
              {actorDetails.known_for_department && (
                <span>Role: <strong className="text-white">{actorDetails.known_for_department}</strong></span>
              )}
              {actorDetails.birthday && (
                <span>Born: <strong className="text-white">{actorDetails.birthday}</strong></span>
              )}
              {actorDetails.place_of_birth && (
                <span>From: <strong className="text-white">{actorDetails.place_of_birth}</strong></span>
              )}
            </div>

            {/* Biography */}
            <div className="space-y-2 text-left max-w-4xl">
              <h3 className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">Biography</h3>
              {actorDetails.biography ? (
                <p className="text-sm text-gray-300 leading-relaxed">{actorDetails.biography}</p>
              ) : (
                <p className="text-xs text-gray-500 italic">No biography available for this artist.</p>
              )}
            </div>

            {/* Social Media Links — only render icons that have actual data */}
            {(ext.instagram_id || ext.twitter_id || ext.facebook_id || ext.wikidata_id) && (
              <div className="flex flex-wrap items-center justify-center md:justify-start gap-4 pt-2">
                {ext.instagram_id && (
                  <a
                    href={`https://instagram.com/${ext.instagram_id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="opacity-50 hover:opacity-100 transition-opacity hover:scale-110 transform duration-200"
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
                    className="opacity-50 hover:opacity-100 transition-opacity hover:scale-110 transform duration-200"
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
                    className="opacity-50 hover:opacity-100 transition-opacity hover:scale-110 transform duration-200"
                    title="Facebook"
                  >
                    <FacebookIcon />
                  </a>
                )}

                {/* Letterboxd, Reddit, Wikipedia only when person has a Wikidata entry (notable) */}
                {ext.wikidata_id && (
                  <>
                    <a
                      href={`https://letterboxd.com/search/members/${encodeURIComponent(actorDetails.name)}/`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="opacity-50 hover:opacity-100 transition-opacity hover:scale-110 transform duration-200"
                      title="Find on Letterboxd"
                    >
                      <LetterboxdIcon />
                    </a>

                    <a
                      href={`https://www.reddit.com/search/?q=${encodeURIComponent(actorDetails.name)}&type=sr`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="opacity-50 hover:opacity-100 transition-opacity hover:scale-110 transform duration-200"
                      title="Search Reddit"
                    >
                      <RedditIcon />
                    </a>

                    <a
                      href={`https://en.wikipedia.org/wiki/${encodeURIComponent(actorDetails.name.replace(/ /g, '_'))}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="opacity-50 hover:opacity-100 transition-opacity hover:scale-110 transform duration-200"
                      title="Wikipedia"
                    >
                      <WikipediaIcon />
                    </a>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Filmography Section */}
      <div className="max-w-6xl mx-auto px-6 lg:px-12 mt-12 space-y-6">
        <div className="border-b border-white/5 pb-3">
          <h2 className="text-xl font-bold text-white uppercase tracking-wider">Complete Filmography</h2>
          <p className="text-xs text-gray-500 mt-1">Explore all movies and credits associated with this creator</p>
        </div>

        {actorDetails.movie_credits?.cast && actorDetails.movie_credits.cast.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-5">
            {actorDetails.movie_credits.cast.map((m: any) => {
              const href = m.isTv ? `/tv/${m.id}` : `/movie/${m.id}`;
              return (
                <Link
                  key={`${m.isTv ? 'tv' : 'mv'}-${m.id}`}
                  href={href}
                  className="group flex flex-col gap-2 bg-[#181818] border border-white/5 rounded-lg overflow-hidden p-2 hover:border-white/20 transition-all shadow-lg"
                >
                  <div className="aspect-[2/3] w-full rounded overflow-hidden bg-black/20 relative">
                    {m.poster_path ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={`https://image.tmdb.org/t/p/w342${m.poster_path}`}
                        alt={m.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-xs font-bold text-white/20 uppercase text-center p-3">
                        {m.title}
                      </div>
                    )}
                    {m.isTv && (
                      <div className="absolute top-1.5 left-1.5 text-[8px] font-black uppercase tracking-widest px-1.5 py-0.5 bg-blue-500/80 text-white rounded-sm">
                        TV
                      </div>
                    )}
                  </div>
                  <div className="space-y-1 px-0.5">
                    <h3 className="text-xs font-bold text-white leading-tight line-clamp-1 group-hover:text-[#E8FF00] transition-colors">{m.title}</h3>
                    {m.character && (
                      <span className="text-[10px] text-gray-500 line-clamp-1">as {m.character}</span>
                    )}
                    {m.release_date && (
                      <span className="text-[9px] text-gray-600 block">{m.release_date.split('-')[0]}</span>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        ) : (
          <p className="text-sm text-gray-500 italic">No filmography credits available.</p>
        )}
      </div>
    </div>
  );
}
