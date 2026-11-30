'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Star, ExternalLink, Calendar, Ticket, Disc, Film, Tv } from 'lucide-react';
import { BackButton } from './BackButton';

export interface CreatorCreditItem {
  id: string;
  title: string;
  href: string;
  imageUrl?: string;
  year?: string;
  roleLabel?: string;
  kind?: 'album' | 'single' | 'movie' | 'tv';
}

export interface CreatorExternalLink {
  label: string;
  href: string;
}

interface CreatorProfileViewProps {
  name: string;
  primaryRole: 'musician' | 'person';
  avatarUrl?: string;
  metaItems: Array<{ label: string; value: string }>;
  biography?: string;
  isFollowing: boolean;
  onToggleFollow: () => void;
  externalLinks: CreatorExternalLink[];
  credits: CreatorCreditItem[];
  emptyCreditsMessage?: string;
  showConcerts?: boolean;
}

export function CreatorProfileView({
  name,
  primaryRole,
  avatarUrl,
  metaItems,
  biography,
  isFollowing,
  onToggleFollow,
  externalLinks,
  credits,
  emptyCreditsMessage,
  showConcerts = false,
}: CreatorProfileViewProps) {
  const [bioExpanded, setBioExpanded] = useState(false);
  const [creditFilter, setCreditFilter] = useState<'all' | 'album' | 'movie' | 'tv'>('all');

  const isMusician = primaryRole === 'musician';
  const filteredCredits = credits.filter((c) => creditFilter === 'all' || c.kind === creditFilter);

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--text-primary)] pb-24">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-12 pt-6 pb-4">
        <BackButton label="Back" />
      </div>

      {/* Unified Creator Header */}
      <div className="w-full bg-[var(--surface)] border-y border-[var(--border-subtle)] py-8 sm:py-10 px-4 sm:px-6 lg:px-12">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row gap-6 sm:gap-8 items-center md:items-start">
          <div
            className={`${
              isMusician ? 'w-36 h-36 sm:w-44 sm:h-44' : 'w-40 h-56 sm:w-44 sm:h-64'
            } bg-[var(--surface-elevated)] border border-[var(--border)] rounded-[12px] overflow-hidden shrink-0`}
          >
            {avatarUrl ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={avatarUrl}
                alt={name}
                className={`w-full h-full object-cover ${isMusician ? 'object-center' : 'object-top'}`}
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-3xl font-medium text-[var(--text-muted)]">
                {name.slice(0, 1).toUpperCase()}
              </div>
            )}
          </div>

          <div className="flex-1 space-y-4 text-center md:text-left min-w-0">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <h1 className="text-2xl sm:text-4xl font-medium tracking-[-0.02em] text-[var(--text-primary)] font-display">
                {name}
              </h1>

              {/* Consistent Star Follow Button */}
              <button
                type="button"
                onClick={onToggleFollow}
                className={`inline-flex items-center justify-center gap-2 h-9 px-4 rounded-[8px] text-xs font-medium border transition-colors cursor-pointer ${
                  isFollowing
                    ? 'bg-[var(--accent-soft)] border-[var(--accent)]/40 text-[var(--accent)]'
                    : 'bg-[var(--surface-elevated)] border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Star size={14} strokeWidth={1.5} fill={isFollowing ? 'currentColor' : 'none'} />
                <span>{isFollowing ? 'Following' : 'Follow'}</span>
              </button>
            </div>

            {metaItems.length > 0 && (
              <div className="flex flex-wrap items-center justify-center md:justify-start gap-x-5 gap-y-1.5 text-xs text-[var(--text-secondary)]">
                {metaItems.map((m) => (
                  <span key={m.label}>
                    {m.label}: <strong className="font-medium text-[var(--text-primary)] tabular-nums">{m.value}</strong>
                  </span>
                ))}
              </div>
            )}

            {biography && (
              <div className="space-y-1.5 text-left max-w-3xl">
                <p className="text-sm text-[var(--text-secondary)] leading-relaxed whitespace-pre-line">
                  {bioExpanded || biography.length <= 320
                    ? biography
                    : `${biography.slice(0, 320).trimEnd()}...`}
                </p>
                {biography.length > 320 && (
                  <button
                    type="button"
                    onClick={() => setBioExpanded((v) => !v)}
                    className="text-xs font-medium text-[var(--accent)] hover:underline cursor-pointer"
                  >
                    {bioExpanded ? 'Show less' : 'Read more'}
                  </button>
                )}
              </div>
            )}

            {externalLinks.length > 0 && (
              <div className="flex flex-wrap items-center justify-center md:justify-start gap-2 pt-1">
                {externalLinks.map((link) => (
                  <a
                    key={link.label}
                    href={link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 h-8 px-3 rounded-[8px] bg-[var(--surface-elevated)] border border-[var(--border)] text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent)] transition-colors"
                  >
                    <span>{link.label}</span>
                    <ExternalLink size={12} strokeWidth={1.5} className="text-[var(--text-muted)]" />
                  </a>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Role-Based Credits / Discography (Above Concerts!) */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-12 mt-10 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
          <div>
            <h2 className="text-lg font-medium text-[var(--text-primary)] font-display">
              {isMusician ? 'Discography' : 'Filmography'}
            </h2>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5 tabular-nums">
              {filteredCredits.length} {isMusician ? 'releases' : 'credits'}
            </p>
          </div>

          {!isMusician && credits.some((c) => c.kind === 'tv') && (
            <div className="flex items-center gap-1 bg-[var(--surface)] p-1 rounded-[8px] border border-[var(--border-subtle)] w-fit">
              {(['all', 'movie', 'tv'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setCreditFilter(tab)}
                  className={`px-2.5 py-1 rounded-[6px] text-xs font-medium capitalize cursor-pointer ${
                    creditFilter === tab
                      ? 'bg-[var(--surface-elevated)] text-[var(--text-primary)]'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  {tab === 'tv' ? 'Series' : tab}
                </button>
              ))}
            </div>
          )}
        </div>

        {filteredCredits.length === 0 ? (
          <div className="p-8 rounded-[12px] bg-[var(--surface)] border border-[var(--border-subtle)] text-center space-y-3">
            <p className="text-sm font-medium text-[var(--text-primary)]">
              {emptyCreditsMessage || (isMusician ? 'No catalog releases found for this artist' : 'No credits available')}
            </p>
            {isMusician && externalLinks.length > 0 && (
              <div className="flex flex-wrap justify-center gap-2 pt-1">
                {externalLinks.slice(0, 2).map((link) => (
                  <a
                    key={link.label}
                    href={link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 h-8 px-3 rounded-[8px] bg-[var(--surface-elevated)] border border-[var(--border)] text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent)]"
                  >
                    <span>Search on {link.label}</span>
                    <ExternalLink size={12} strokeWidth={1.5} />
                  </a>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 sm:gap-5">
            {filteredCredits.map((item) => {
              const Icon = item.kind === 'tv' ? Tv : item.kind === 'movie' ? Film : Disc;
              return (
                <Link key={item.id} href={item.href} className="group block space-y-2">
                  <div
                    className={`${
                      isMusician ? 'aspect-square' : 'aspect-[2/3]'
                    } rounded-[12px] overflow-hidden bg-[var(--surface)] border border-[var(--border-subtle)] group-hover:border-[var(--accent)] transition-[border-color] duration-150`}
                  >
                    {item.imageUrl ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img src={item.imageUrl} alt={item.title} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-[var(--text-muted)]">
                        <Icon size={22} strokeWidth={1.5} />
                      </div>
                    )}
                  </div>
                  <div>
                    <h3 className="text-xs font-medium text-[var(--text-primary)] group-hover:text-[var(--accent)] line-clamp-1 transition-colors">
                      {item.title}
                    </h3>
                    <p className="text-[11px] text-[var(--text-muted)] tabular-nums truncate">
                      {[item.year, item.roleLabel].filter(Boolean).join(' · ')}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>

      {/* Concerts & Official Tickets (Musicians) */}
      {showConcerts && (
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-12 mt-10 space-y-4">
          <div className="border-b border-[var(--border-subtle)] pb-3">
            <h2 className="text-lg font-medium text-[var(--text-primary)] font-display flex items-center gap-2">
              <Calendar size={18} strokeWidth={1.5} className="text-[var(--accent)]" />
              <span>Concerts &amp; tickets</span>
            </h2>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              Verified upcoming live dates on official ticketing platforms
            </p>
          </div>

          <div className="bg-[var(--surface)] border border-[var(--border-subtle)] rounded-[12px] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-sm font-medium text-[var(--text-primary)]">Live tour schedule</p>
              <p className="text-xs text-[var(--text-secondary)]">
                Check verified upcoming concerts directly on Ticketmaster or Bandsintown.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <a
                href={`https://www.ticketmaster.com/search?keyword=${encodeURIComponent(name)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="h-9 px-4 rounded-[8px] bg-[var(--accent)] text-[var(--accent-foreground)] text-xs font-medium inline-flex items-center gap-1.5 hover:opacity-90"
              >
                <Ticket size={14} strokeWidth={1.5} />
                <span>Ticketmaster</span>
              </a>
              <a
                href={`https://www.bandsintown.com/?q=${encodeURIComponent(name)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="h-9 px-4 rounded-[8px] bg-[var(--surface-elevated)] border border-[var(--border)] text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent)] inline-flex items-center gap-1.5"
              >
                <span>Bandsintown</span>
                <ExternalLink size={12} strokeWidth={1.5} />
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
