'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { Disc, Calendar, Ticket, Globe, ExternalLink, Star } from 'lucide-react';
import toast from 'react-hot-toast';
import { BackButton } from '@/components/BackButton';
import {
  getLocalFollowedArtists,
  syncFollowedArtistsFromBackend,
  toggleFollowArtist,
  FOLLOWED_ARTISTS_EVENT,
} from '@/lib/services/followedArtistsService';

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

export default function ArtistPage() {
  const { id } = useParams();

  const [artist, setArtist] = useState<ArtistDetail | null>(null);
  const [albums, setAlbums] = useState<Album[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [starredIds, setStarredIds] = useState<string[]>([]);

  useEffect(() => {
    setStarredIds(getLocalFollowedArtists().map((a) => a.id));
    syncFollowedArtistsFromBackend().then((list) => {
      setStarredIds(list.map((a) => a.id));
    });
    const onUpdate = () => setStarredIds(getLocalFollowedArtists().map((a) => a.id));
    window.addEventListener(FOLLOWED_ARTISTS_EVENT, onUpdate);
    return () => window.removeEventListener(FOLLOWED_ARTISTS_EVENT, onUpdate);
  }, []);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    async function fetchArtistData() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`https://itunes.apple.com/lookup?id=${encodeURIComponent(String(id))}&entity=album&limit=30`);
        if (!res.ok) throw new Error('Failed to load artist details');
        const data = await res.json();
        const results = data.results || [];
        const artistRow = results.find((r: any) => r.wrapperType === 'artist') || results[0];
        const albumRows = results
          .filter((r: any) => r.wrapperType === 'collection')
          .map((a: any) => ({
            collectionId: a.collectionId,
            collectionName: a.collectionName,
            artworkUrl: a.artworkUrl100 ? a.artworkUrl100.replace('100x100bb', '600x600bb') : '',
            releaseDate: a.releaseDate || '',
            primaryGenreName: a.primaryGenreName || '',
          }));

        if (!cancelled) {
          if (artistRow) {
            setArtist({
              artistId: artistRow.artistId || Number(id),
              artistName: artistRow.artistName || 'Artist',
              primaryGenreName: artistRow.primaryGenreName,
              artistLinkUrl: artistRow.artistLinkUrl,
            });
          } else {
            setError('Artist not found.');
          }
          setAlbums(albumRows);
        }
      } catch (err: any) {
        if (!cancelled) setError(err?.message || 'Failed to load artist');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    fetchArtistData();
    return () => {
      cancelled = true;
    };
  }, [id]);

  const artistAvatar = albums[0]?.artworkUrl || '';
  const isFollowing = artist ? starredIds.includes(String(artist.artistId)) : false;

  const handleToggleFollow = async () => {
    if (!artist) return;
    const { followed, list } = await toggleFollowArtist({
      id: String(artist.artistId),
      name: artist.artistName,
      role: artist.primaryGenreName ? `${artist.primaryGenreName} Artist` : 'Musician',
      profile_path: artistAvatar || '',
      avatar: artistAvatar || undefined,
      type: 'music',
    });
    setStarredIds(list.map((a) => a.id));
    toast.success(followed ? `Following ${artist.artistName}` : `Unfollowed ${artist.artistName}`);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[var(--background)] text-[var(--text-primary)] pb-20">
        <div className="w-full bg-[var(--surface)] border-b border-[var(--border-subtle)] py-12 px-6 lg:px-12">
          <div className="max-w-6xl mx-auto flex flex-col md:flex-row gap-8 items-start">
            <div className="w-40 h-40 bg-[var(--surface-elevated)] border border-[var(--border-subtle)] rounded-2xl shrink-0 mx-auto md:mx-0" />
            <div className="flex-1 space-y-3 w-full">
              <div className="h-8 w-48 bg-[var(--surface-elevated)] rounded" />
              <div className="h-4 w-32 bg-[var(--surface-elevated)] rounded" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !artist) {
    return (
      <div className="min-h-screen bg-[var(--background)] text-[var(--text-primary)] flex flex-col items-center justify-center gap-4 p-6">
        <p className="text-sm text-[var(--text-secondary)]">{error || 'Artist not found.'}</p>
        <BackButton label="Back" />
      </div>
    );
  }

  const officialWebsite =
    artist.artistLinkUrl || `https://music.apple.com/search?term=${encodeURIComponent(artist.artistName)}`;

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--text-primary)] pb-24">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-12 pt-6 pb-4">
        <div className="inline-flex items-center h-8 px-3 rounded-[8px] bg-[var(--surface)] border border-[var(--border)]">
          <BackButton label="Back" />
        </div>
      </div>

      {/* Artist Header */}
      <div className="w-full bg-[var(--surface)] border-y border-[var(--border-subtle)] py-10 px-4 sm:px-6 lg:px-12">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row gap-8 items-center md:items-start">
          <div className="w-36 h-36 sm:w-44 sm:h-44 bg-[var(--surface-elevated)] border border-[var(--border)] rounded-2xl overflow-hidden shrink-0">
            {artistAvatar ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img src={artistAvatar} alt={artist.artistName} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-4xl font-medium text-[var(--text-muted)]">
                {artist.artistName[0]}
              </div>
            )}
          </div>

          <div className="flex-1 space-y-4 text-center md:text-left min-w-0">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <h1 className="text-3xl sm:text-4xl font-medium tracking-tight text-[var(--text-primary)] font-display">
                {artist.artistName}
              </h1>

              <button
                type="button"
                onClick={handleToggleFollow}
                className={`inline-flex items-center justify-center gap-2 h-9 px-4 rounded-[8px] text-xs font-medium border transition-colors cursor-pointer ${
                  isFollowing
                    ? 'bg-[var(--accent-soft)] border-[var(--accent)]/40 text-[var(--accent)]'
                    : 'bg-[var(--surface-elevated)] border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Star size={14} strokeWidth={1.75} fill={isFollowing ? 'currentColor' : 'none'} />
                <span>{isFollowing ? 'Following artist' : 'Follow artist'}</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-center md:justify-start gap-x-5 gap-y-2 text-xs text-[var(--text-secondary)]">
              {artist.primaryGenreName && (
                <span>
                  Genre: <strong className="font-medium text-[var(--text-primary)]">{artist.primaryGenreName}</strong>
                </span>
              )}
              <span>
                Releases: <strong className="font-medium text-[var(--text-primary)] tabular-nums">{albums.length}</strong>
              </span>
            </div>

            {/* Verified External Links */}
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-2.5 pt-1">
              <a
                href={officialWebsite}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] bg-[var(--surface-elevated)] border border-[var(--border)] text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent)]"
              >
                <Globe size={13} strokeWidth={1.5} />
                <span>Apple Music</span>
                <ExternalLink size={11} />
              </a>

              <a
                href={`https://open.spotify.com/search/${encodeURIComponent(artist.artistName)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] bg-[var(--surface-elevated)] border border-[var(--border)] text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent)]"
              >
                <Disc size={13} strokeWidth={1.5} />
                <span>Spotify</span>
                <ExternalLink size={11} />
              </a>

              <a
                href={`https://en.wikipedia.org/wiki/${encodeURIComponent(artist.artistName.replace(/ /g, '_'))}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] bg-[var(--surface-elevated)] border border-[var(--border)] text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent)]"
              >
                <span className="font-serif font-semibold">W</span>
                <span>Wikipedia</span>
                <ExternalLink size={11} />
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Concerts & Tickets */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-12 mt-10 space-y-4">
        <div className="border-b border-[var(--border-subtle)] pb-3">
          <h2 className="text-lg font-medium text-[var(--text-primary)] font-display flex items-center gap-2">
            <Calendar size={18} strokeWidth={1.5} className="text-[var(--accent)]" />
            <span>Concerts & tickets</span>
          </h2>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">
            Find verified live dates on official ticketing platforms
          </p>
        </div>

        <div className="bg-[var(--surface)] border border-[var(--border-subtle)] rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-sm font-medium text-[var(--text-primary)]">
              Live tour schedule
            </p>
            <p className="text-xs text-[var(--text-secondary)]">
              CultPop does not fabricate tour dates. Check verified upcoming concerts directly on Ticketmaster or Bandsintown.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <a
              href={`https://www.ticketmaster.com/search?keyword=${encodeURIComponent(artist.artistName)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="h-9 px-4 rounded-lg bg-[var(--accent)] text-[var(--accent-foreground)] text-xs font-medium inline-flex items-center gap-1.5 hover:opacity-90"
            >
              <Ticket size={14} strokeWidth={1.5} />
              <span>Ticketmaster</span>
            </a>
            <a
              href={`https://www.bandsintown.com/?q=${encodeURIComponent(artist.artistName)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="h-9 px-4 rounded-lg bg-[var(--surface-elevated)] border border-[var(--border)] text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent)] inline-flex items-center gap-1.5"
            >
              <span>Bandsintown</span>
              <ExternalLink size={12} />
            </a>
          </div>
        </div>
      </div>

      {/* Discography */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-12 mt-10 space-y-5">
        <div className="border-b border-[var(--border-subtle)] pb-3">
          <h2 className="text-lg font-medium text-[var(--text-primary)] font-display">Discography</h2>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">
            Albums and releases by {artist.artistName}
          </p>
        </div>

        {albums.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
            {albums.map((album) => {
              const releaseYear = album.releaseDate ? new Date(album.releaseDate).getFullYear() : '';
              return (
                <Link
                  key={album.collectionId}
                  href={`/music/album/${album.collectionId}`}
                  className="group flex flex-col gap-2 bg-[var(--surface)] border border-[var(--border-subtle)] rounded-xl overflow-hidden p-2.5 hover:border-[var(--accent)] transition-colors"
                >
                  <div className="aspect-square w-full rounded-lg overflow-hidden bg-[var(--surface-elevated)]">
                    {album.artworkUrl ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img src={album.artworkUrl} alt={album.collectionName} loading="lazy" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-xs text-[var(--text-muted)] text-center p-3">
                        {album.collectionName}
                      </div>
                    )}
                  </div>
                  <div className="space-y-0.5 px-0.5 min-w-0">
                    <h3 className="text-xs font-medium text-[var(--text-primary)] leading-tight truncate group-hover:text-[var(--accent)]">
                      {album.collectionName}
                    </h3>
                    {releaseYear && (
                      <span className="text-[11px] text-[var(--text-muted)] block tabular-nums">{releaseYear}</span>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        ) : (
          <p className="text-sm text-[var(--text-muted)]">No discography releases found.</p>
        )}
      </div>
    </div>
  );
}
