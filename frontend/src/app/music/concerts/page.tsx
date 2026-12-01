'use client';

import { useState, useEffect } from 'react';
import { Ticket, Search, ExternalLink, MapPin, Calendar, Music } from 'lucide-react';
import { BackButton } from '@/components/BackButton';
import { getLocalFollowedArtists, syncFollowedArtistsFromBackend, FollowedArtist } from '@/lib/services/followedArtistsService';

export default function ConcertsPage() {
  const [artist, setArtist] = useState('');
  const [city, setCity] = useState('');
  const [followedArtists, setFollowedArtists] = useState<FollowedArtist[]>([]);
  const [liveEvents, setLiveEvents] = useState<any[]>([]);
  const [officialLinks, setOfficialLinks] = useState<Array<{ provider: string; label: string; url: string }>>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const local = getLocalFollowedArtists();
    setFollowedArtists(local);
    if (local[0]?.name) setArtist(local[0].name);
    syncFollowedArtistsFromBackend().then((list) => {
      setFollowedArtists(list);
      if (!local[0]?.name && list[0]?.name) setArtist(list[0].name);
    });
  }, []);

  const searchConcerts = async (targetArtist: string, targetCity: string) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (targetArtist.trim()) params.set('artist', targetArtist.trim());
      if (targetCity.trim()) params.set('city', targetCity.trim());
      const res = await fetch(`/api/music/concerts?${params.toString()}`);
      if (res.ok) {
        const d = await res.json();
        setLiveEvents(Array.isArray(d.liveEvents) ? d.liveEvents : []);
        setOfficialLinks(Array.isArray(d.officialLinks) ? d.officialLinks : []);
      }
    } catch {
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (artist) {
      searchConcerts(artist, city);
    }
  }, [artist]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--text-primary)] pb-24">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-6 space-y-6">
        <BackButton label="Music" href="/explore?tab=music" />

        <div className="space-y-1.5">
          <h1 className="text-2xl sm:text-3xl font-display font-medium text-[var(--text-primary)] flex items-center gap-2.5">
            <Ticket size={22} strokeWidth={1.5} className="text-[var(--accent)]" />
            <span>Concert discovery &amp; official tickets</span>
          </h1>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
            Find live tour dates and official ticket portals for artists you follow
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            searchConcerts(artist, city);
          }}
          className="p-4 rounded-[14px] bg-[var(--surface)] border border-[var(--border-subtle)] grid grid-cols-1 sm:grid-cols-12 gap-2.5"
        >
          <div className="sm:col-span-6 relative">
            <Search size={15} strokeWidth={1.5} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="text"
              value={artist}
              onChange={(e) => setArtist(e.target.value)}
              placeholder="Artist name"
              className="w-full h-10 bg-[var(--background)] border border-[var(--border)] focus:border-[var(--accent)] rounded-[8px] pl-9 pr-3 text-xs text-[var(--text-primary)] outline-none"
            />
          </div>
          <div className="sm:col-span-4 relative">
            <MapPin size={15} strokeWidth={1.5} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="City"
              className="w-full h-10 bg-[var(--background)] border border-[var(--border)] focus:border-[var(--accent)] rounded-[8px] pl-9 pr-3 text-xs text-[var(--text-primary)] outline-none"
            />
          </div>
          <button
            type="submit"
            className="sm:col-span-2 h-10 rounded-[8px] bg-[var(--accent)] text-[var(--accent-foreground)] text-xs font-medium cursor-pointer"
          >
            Search
          </button>
        </form>

        {followedArtists.length > 0 && (
          <div className="space-y-2">
            <span className="text-xs font-medium text-[var(--text-muted)]">Your followed artists</span>
            <div className="flex flex-wrap gap-2">
              {followedArtists.slice(0, 12).map((fa) => (
                <button
                  key={fa.id}
                  type="button"
                  onClick={() => {
                    setArtist(fa.name);
                    searchConcerts(fa.name, city);
                  }}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium border cursor-pointer transition-colors ${
                    artist === fa.name
                      ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent)]'
                      : 'bg-[var(--surface)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {fa.name}
                </button>
              ))}
            </div>
          </div>
        )}

        {loading ? (
          <div className="py-10 flex justify-center">
            <div className="w-6 h-6 rounded-full border-2 border-t-[var(--accent)] border-[var(--border)] animate-spin" />
          </div>
        ) : (
          <div className="space-y-5">
            {liveEvents.length > 0 && (
              <div className="space-y-2.5">
                <h2 className="text-sm font-medium text-[var(--text-primary)]">Upcoming Ticketmaster events</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {liveEvents.map((ev) => (
                    <a
                      key={ev.id}
                      href={ev.ticketUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-3.5 rounded-xl bg-[var(--surface)] border border-[var(--border-subtle)] hover:border-[var(--accent)] space-y-1.5 transition-colors"
                    >
                      <p className="text-xs font-medium text-[var(--text-primary)]">{ev.name}</p>
                      <div className="flex items-center gap-3 text-[11px] text-[var(--text-secondary)]">
                        {ev.date && (
                          <span className="inline-flex items-center gap-1">
                            <Calendar size={11} />
                            {ev.date}
                          </span>
                        )}
                        {ev.city && (
                          <span className="inline-flex items-center gap-1">
                            <MapPin size={11} />
                            {ev.venue ? `${ev.venue}, ` : ''}
                            {ev.city}
                          </span>
                        )}
                      </div>
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--accent)]">
                        Official tickets <ExternalLink size={11} />
                      </span>
                    </a>
                  ))}
                </div>
              </div>
            )}

            <div className="p-4 rounded-2xl bg-[var(--surface)] border border-[var(--border-subtle)] space-y-3">
              <div className="flex items-center gap-2 text-xs font-medium text-[var(--text-primary)]">
                <Music size={14} className="text-[var(--accent)]" />
                <span>Official ticket portals {artist ? `for ${artist}` : ''}</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {officialLinks.map((link) => (
                  <a
                    key={link.provider}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-3 rounded-xl bg-[var(--background)] border border-[var(--border-subtle)] hover:border-[var(--accent)] flex items-center justify-between gap-2 text-xs font-medium text-[var(--text-primary)] transition-colors"
                  >
                    <span>{link.provider}</span>
                    <ExternalLink size={13} strokeWidth={1.5} className="text-[var(--text-muted)]" />
                  </a>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

