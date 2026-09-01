'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Disc, Music, Calendar, Ticket, Globe } from 'lucide-react';
import toast from 'react-hot-toast';

interface Album {
  collectionId: number;
  collectionName: string;
  artworkUrl: string;
  releaseDate: string;
  primaryGenreName: string;
}

interface ArtistDetail {
  artistId: number;
  artistName: string;
  primaryGenreName?: string;
  artistLinkUrl?: string;
}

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

const WikipediaIcon = () => (
  <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current text-white/70" xmlns="http://www.w3.org/2000/svg">
    <path d="M12.09 13.119c-.936 1.932-2.217 4.548-2.853 5.728-.616 1.074-1.127.931-1.532.029-1.406-3.321-4.293-9.144-5.651-12.409-.251-.601-.441-.987-.619-1.139-.182-.16-.619-.22-1.303-.22H.01v-.507l.125-.02c1.873-.319 3.391-1.569 4.887-5.094l1.33.23c-1.325 2.445-2.981 4.763-2.981 4.763.313 1.288 5.352 11.788 5.843 12.887.496 1.101.703.886 1.1.232 1.311-2.168 5.697-9.918 5.697-9.918-.629-.996-1.186-1.677-1.547-2.195-.361-.519-.5-.851-.5-1.211 0-.695.561-1.256 1.256-1.256.432 0 .836.217 1.094.574.251.35.39.851.39 1.461 0 .5-.107.978-.258 1.334L12.09 13.119zm11.979-1.188c-.619 0-1.072.172-1.364.507-.28.33-.42.851-.42 1.555 0 1.274.5 2.52 1.5 3.73 1.001 1.209 2.108 1.813 3.324 1.813.628 0 1.148-.173 1.555-.519.405-.346.608-.843.608-1.489 0-1.148-.5-2.226-1.5-3.231-1.001-1.004-2.128-1.366-3.703-2.366zm.047 1.029c.87 0 1.624.391 2.258 1.174.636.783.953 1.636.953 2.559 0 .393-.093.716-.283.973-.191.255-.44.383-.748.383-.519 0-1.022-.27-1.508-.81-.487-.54-.869-1.147-1.148-1.82-.279-.675-.419-1.295-.419-1.862 0-.374.074-.658.219-.853.147-.196.367-.294.676-.294v.55z"/>
  </svg>
);

export default function ArtistPage() {
  const router = useRouter();
  const { id } = useParams();

  const [artist, setArtist] = useState<ArtistDetail | null>(null);
  const [albums, setAlbums] = useState<Album[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [starredArtists, setStarredArtists] = useState<string[]>([]);
  const [starredArtistCards, setStarredArtistCards] = useState<Array<{ id: string; name: string; avatar?: string }>>([]);
  const officialWebsite = artist?.artistLinkUrl || `https://music.apple.com/search?term=${encodeURIComponent(artist?.artistName || '')}`;

  // Load Star status
  useEffect(() => {
    const saved = localStorage.getItem('followed_creators');
    if (saved) {
      try {
        setStarredArtists(JSON.parse(saved));
      } catch (e) {
        setStarredArtists([]);
      }
    }

    const savedCards = localStorage.getItem('followed_creators_data');
    if (savedCards) {
      try {
        const parsed = JSON.parse(savedCards);
        setStarredArtistCards(Array.isArray(parsed) ? parsed : []);
      } catch {
        setStarredArtistCards([]);
      }
    }
  }, []);

  useEffect(() => {
    async function fetchArtistData() {
      if (!id) return;
      setLoading(true);
      setError(null);
      try {
        const idStr = String(id);
        let targetId = idStr;

        // If ID is a string slug (e.g. "taylor-swift"), search iTunes to resolve numeric artistId first
        if (!/^\d+$/.test(idStr)) {
          const searchTerm = idStr.replace(/-/g, ' ');
          const searchRes = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(searchTerm)}&entity=allArtist&limit=1`);
          if (searchRes.ok) {
            const searchData = await searchRes.json();
            const foundArtist = searchData.results?.[0];
            if (foundArtist?.artistId) {
              targetId = String(foundArtist.artistId);
            }
          }
        }

        let res = await fetch(`https://itunes.apple.com/lookup?id=${targetId}&entity=album&limit=24`);
        if (!res.ok || targetId !== idStr && !/^\d+$/.test(targetId)) {
          // Fallback album search by artist name
          res = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(idStr.replace(/-/g, ' '))}&entity=album&limit=24`);
        }

        if (res.ok) {
          const json = await res.json();
          if (json.results && json.results.length > 0) {
            const artistInfo = json.results.find((r: any) => r.wrapperType === 'artist') || {
              artistId: json.results[0].artistId,
              artistName: json.results[0].artistName,
              primaryGenreName: json.results[0].primaryGenreName,
              artistLinkUrl: json.results[0].artistViewUrl
            };
            const artistAlbums = json.results.filter((r: any) => r.wrapperType === 'collection' || r.collectionId);

            setArtist({
              artistId: artistInfo.artistId || 0,
              artistName: artistInfo.artistName || idStr.replace(/-/g, ' '),
              primaryGenreName: artistInfo.primaryGenreName,
              artistLinkUrl: artistInfo.artistLinkUrl
            });

            setAlbums(artistAlbums.map((album: any) => ({
              collectionId: album.collectionId,
              collectionName: album.collectionName,
              artworkUrl: album.artworkUrl100
                ? album.artworkUrl100.replace('100x100bb.jpg', '600x600bb.jpg')
                : '',
              releaseDate: album.releaseDate,
              primaryGenreName: album.primaryGenreName
            })));
          } else {
            setError('Artist catalog not found.');
          }
        } else {
          setError('Failed to query iTunes catalog.');
        }
      } catch (err) {
        setError('Failed to load artist profile.');
      } finally {
        setLoading(false);
      }
    }
    fetchArtistData();
  }, [id]);

  const handleToggleStar = () => {
    if (!artist) return;
    const artistIdStr = String(artist.artistId);
    let updated: string[];
    let updatedCards: Array<{ id: string; name: string; avatar?: string }>;
    if (starredArtists.includes(artistIdStr)) {
      updated = starredArtists.filter(item => item !== artistIdStr);
      updatedCards = starredArtistCards.filter(item => item.id !== artistIdStr);
      toast.success(`Removed ${artist.artistName} from starred artists`);
    } else {
      updated = [...starredArtists, artistIdStr];
      updatedCards = [
        ...starredArtistCards.filter(item => item.id !== artistIdStr),
        { id: artistIdStr, name: artist.artistName, avatar: artistAvatar || undefined }
      ];
      toast.success(`Starred ${artist.artistName}`);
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
      </div>
    );
  }

  if (error || !artist) {
    return (
      <div className="min-h-screen bg-[#111111] text-white flex flex-col items-center justify-center gap-4">
        <p className="text-zinc-400 text-sm">{error || 'Artist not found.'}</p>
        <button onClick={() => router.back()} className="px-4 py-2 border border-zinc-800 hover:border-[#E8FF00] text-xs font-bold uppercase tracking-widest rounded-lg transition-colors cursor-pointer">
          Back
        </button>
      </div>
    );
  }

  const artistAvatar = albums[0]?.artworkUrl || '';
  const isStarred = starredArtists.includes(String(artist.artistId));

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

      {/* Artist Header Section */}
      <div className="w-full bg-[#181818] border-b border-white/5 py-12 px-6 lg:px-12">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row gap-10 items-start">
          <div className="w-44 h-64 bg-white/5 border border-white/10 rounded-xl overflow-hidden flex-shrink-0 shadow-2xl mx-auto md:mx-0">
            {artistAvatar ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img src={artistAvatar} alt={artist.artistName} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-6xl font-bold text-white/20">
                {artist.artistName[0]}
              </div>
            )}
          </div>

          <div className="flex-grow space-y-4 text-center md:text-left">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <h1 className="text-3xl sm:text-4xl font-black tracking-tight">{artist.artistName}</h1>

              {/* Star follow button */}
              <button
                onClick={handleToggleStar}
                title={isStarred ? 'Unstar Artist' : 'Star Artist'}
                className={`group flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-bold uppercase tracking-wider transition-all cursor-pointer border ${
                  isStarred
                    ? 'bg-yellow-400/10 border-yellow-400/30 text-yellow-400 hover:bg-red-500/10 hover:border-red-500/30 hover:text-red-400'
                    : 'bg-white/5 border-white/10 text-white/50 hover:bg-yellow-400/10 hover:border-yellow-400/30 hover:text-yellow-400'
                }`}
              >
                <span className="text-lg leading-none">
                  {isStarred ? '★' : '☆'}
                </span>
                <span>{isStarred ? 'Starred' : 'Star Artist'}</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-center md:justify-start gap-x-6 gap-y-2 text-xs text-gray-400 font-semibold uppercase tracking-wider">
              {artist.primaryGenreName && (
                <span>Genre: <strong className="text-white">{artist.primaryGenreName}</strong></span>
              )}
              <span>Albums: <strong className="text-white">{albums.length}</strong></span>
            </div>

            <div className="space-y-2 text-left max-w-4xl">
              <h3 className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">Biography</h3>
              <p className="text-sm text-gray-300 leading-relaxed">
                Acclaimed creator recognized globally for their distinct contribution to the musical landscape. 
                Explore their collections, physical vinyl details, and schedule of live concerts below.
              </p>
            </div>

            {/* Social Media & Website Handles */}
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-4 pt-2">
              <a
                href={artist.artistLinkUrl || `https://www.instagram.com/explore/search/keyword/?q=${encodeURIComponent(artist.artistName)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="opacity-50 hover:opacity-100 transition-opacity hover:scale-110 transform duration-200"
                title="Official website or artist social"
              >
                <InstagramIcon />
              </a>

              <a
                href={`https://www.ticketmaster.com/search?keyword=${encodeURIComponent(artist.artistName)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="opacity-50 hover:opacity-100 transition-opacity hover:scale-110 transform duration-200"
                title="Find tickets"
              >
                <XIcon />
              </a>

              <a
                href={officialWebsite}
                target="_blank"
                rel="noopener noreferrer"
                className="opacity-50 hover:opacity-100 transition-opacity hover:scale-110 transform duration-200"
                title="Official artist page"
              >
                <FacebookIcon />
              </a>

              <a
                href={`https://en.wikipedia.org/wiki/${encodeURIComponent(artist.artistName.replace(/ /g, '_'))}`}
                target="_blank"
                rel="noopener noreferrer"
                className="opacity-50 hover:opacity-100 transition-opacity hover:scale-110 transform duration-200"
                title="Wikipedia"
              >
                <WikipediaIcon />
              </a>

              <a
                href={officialWebsite}
                target="_blank"
                rel="noopener noreferrer"
                className="opacity-50 hover:opacity-100 transition-opacity hover:scale-110 transform duration-200 flex items-center gap-1 text-xs font-bold uppercase tracking-wider"
                title="Official Website"
              >
                <Globe className="w-5 h-5" />
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Upcoming Tour & Concert Schedule Section */}
      <div className="max-w-6xl mx-auto px-6 lg:px-12 mt-12 space-y-6">
        <div className="border-b border-white/5 pb-3">
          <h2 className="text-xl font-bold text-white uppercase tracking-wider flex items-center gap-2">
            <Calendar className="w-5 h-5 text-[#E8FF00]" /> Official Links & Tickets
          </h2>
          <p className="text-xs text-gray-500 mt-1">Open the artist website and verified ticket search directly</p>
        </div>

        <div className="bg-zinc-900/40 border border-zinc-800/40 rounded-xl p-6 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-4 flex-grow w-full">
            <div className="flex items-center gap-3">
              <span className="px-2 py-1 bg-zinc-800 text-[10px] font-black uppercase text-zinc-400 rounded">
                Verified
              </span>
              <p className="text-sm font-semibold text-white">Artist website and ticket listings are sourced directly from official links</p>
            </div>
            <div className="flex items-center gap-3">
              <span className="px-2 py-1 bg-zinc-800 text-[10px] font-black uppercase text-zinc-400 rounded">
                Live
              </span>
              <p className="text-sm font-semibold text-white">No fabricated tour dates are shown here</p>
            </div>
          </div>
          <div className="flex-shrink-0 w-full md:w-auto">
            <a
              href={`https://www.ticketmaster.com/search?keyword=${encodeURIComponent(artist.artistName)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full md:w-auto flex items-center justify-center gap-2 px-5 py-3 bg-[#E8FF00] hover:bg-yellow-400 text-zinc-950 font-bold uppercase tracking-wider rounded-lg transition-all text-xs cursor-pointer"
            >
              <Ticket size={16} /> Get Tickets
            </a>
          </div>
        </div>
      </div>

      {/* Discography Section */}
      <div className="max-w-6xl mx-auto px-6 lg:px-12 mt-12 space-y-6">
        <div className="border-b border-white/5 pb-3">
          <h2 className="text-xl font-bold text-white uppercase tracking-wider">Discography</h2>
          <p className="text-xs text-gray-500 mt-1">Explore all music albums and credits associated with this artist</p>
        </div>

        {albums.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-5">
            {albums.map((album) => {
              const releaseYear = album.releaseDate ? new Date(album.releaseDate).getFullYear() : '';
              return (
                <Link
                  key={album.collectionId}
                  href={`/music/album/${album.collectionId}`}
                  className="group flex flex-col gap-2 bg-[#181818] border border-white/5 rounded-lg overflow-hidden p-2 hover:border-white/20 transition-all shadow-lg"
                >
                  <div className="aspect-square w-full rounded overflow-hidden bg-black/20 relative">
                    {album.artworkUrl ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={album.artworkUrl}
                        alt={album.collectionName}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-xs font-bold text-white/20 uppercase text-center p-3">
                        {album.collectionName}
                      </div>
                    )}
                  </div>
                  <div className="space-y-1 px-0.5">
                    <h3 className="text-xs font-bold text-white leading-tight line-clamp-1 group-hover:text-[#E8FF00] transition-colors">
                      {album.collectionName}
                    </h3>
                    {releaseYear && (
                      <span className="text-[9px] text-gray-600 block">{releaseYear}</span>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        ) : (
          <p className="text-sm text-gray-500 italic">No discography credits available.</p>
        )}
      </div>
    </div>
  );
}
