'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import toast from 'react-hot-toast';
import { CreatorProfileView } from '@/components/CreatorProfileView';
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
    <CreatorProfileView
      name={artist.artistName}
      primaryRole="musician"
      avatarUrl={artistAvatar || undefined}
      metaItems={[
        ...(artist.primaryGenreName ? [{ label: 'Genre', value: artist.primaryGenreName }] : []),
        { label: 'Releases', value: String(albums.length) },
      ]}
      isFollowing={isFollowing}
      onToggleFollow={handleToggleFollow}
      externalLinks={[
        { label: 'Apple Music', href: officialWebsite },
        { label: 'Spotify', href: `https://open.spotify.com/search/${encodeURIComponent(artist.artistName)}` },
        { label: 'Wikipedia', href: `https://en.wikipedia.org/wiki/${encodeURIComponent(artist.artistName.replace(/ /g, '_'))}` },
      ]}
      credits={albums.map((album) => ({
        id: String(album.collectionId),
        title: album.collectionName,
        href: `/music/album/${album.collectionId}`,
        imageUrl: album.artworkUrl || undefined,
        year: album.releaseDate ? String(new Date(album.releaseDate).getFullYear()) : '',
        roleLabel: album.primaryGenreName || 'Album',
        kind: 'album',
      }))}
      emptyCreditsMessage={`No catalog releases returned from Apple Music for ${artist.artistName}.`}
      showConcerts
    />
  );
}
