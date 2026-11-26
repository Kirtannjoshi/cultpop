'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { UnifiedMediaCard, UnifiedMediaItem } from './UnifiedMediaCard';
import { Layers, Sparkles, ArrowRight, ExternalLink } from 'lucide-react';

interface FranchiseMedia {
  id: string | number;
  title: string;
  type: 'movie' | 'tv' | 'game' | 'book' | 'album';
  posterUrl?: string | null;
  releaseYear?: string | number | null;
  relationshipLabel?: string;
  rating?: number | string | null;
  subtitle?: string | null;
}

// Known Curated Cross-Media Ecosystem Mappings
const CURATED_FRANCHISES: Record<string, FranchiseMedia[]> = {
  'project hail mary': [
    {
      id: 'p34yDwAAQBAJ',
      title: 'Project Hail Mary',
      type: 'book',
      posterUrl: 'https://books.google.com/books/content?id=p34yDwAAQBAJ&printsec=frontcover&img=1&zoom=1&source=gbs_api',
      releaseYear: '2021',
      relationshipLabel: 'Original Novel by Andy Weir',
      subtitle: 'Sci-Fi Bestseller'
    },
    {
      id: '872585', // TMDB ID placeholder or search link
      title: 'Project Hail Mary (2026)',
      type: 'movie',
      posterUrl: 'https://image.tmdb.org/t/p/w500/d5NXSklXo0qyIYkgV94XAgMIckC.jpg',
      releaseYear: '2026',
      relationshipLabel: 'Upcoming Feature Film starring Ryan Gosling',
      subtitle: 'Directed by Phil Lord & Christopher Miller'
    },
    {
      id: '1564789012',
      title: 'Project Hail Mary (Audiobook OST)',
      type: 'album',
      posterUrl: 'https://itunes.apple.com/favicon.ico',
      releaseYear: '2021',
      relationshipLabel: 'Official Audio & Musical Experience',
      subtitle: 'Narration by Ray Porter'
    }
  ],
  'harry potter': [
    {
      id: 'wrA9AAAAYAAJ',
      title: "Harry Potter and the Sorcerer's Stone",
      type: 'book',
      posterUrl: 'https://books.google.com/books/content?id=wrA9AAAAYAAJ&printsec=frontcover&img=1&zoom=1&source=gbs_api',
      releaseYear: '1997',
      relationshipLabel: 'Original Book Series by J.K. Rowling',
      subtitle: '7-Book Epic'
    },
    {
      id: '671',
      title: "Harry Potter and the Sorcerer's Stone",
      type: 'movie',
      posterUrl: '/wuMc08IPKEatf9rnMNXvFFxqYyW.jpg',
      releaseYear: '2001',
      relationshipLabel: '8-Film Movie Franchise',
      rating: 7.9
    },
    {
      id: '135371',
      title: 'Hogwarts Legacy',
      type: 'game',
      posterUrl: 'https://images.igdb.com/igdb/image/upload/t_1080p/co6579.jpg',
      releaseYear: '2023',
      relationshipLabel: 'Action RPG Video Game',
      rating: 84
    },
    {
      id: '207275',
      title: 'Harry Potter (HBO Series)',
      type: 'tv',
      posterUrl: '/wuMc08IPKEatf9rnMNXvFFxqYyW.jpg',
      releaseYear: '2026',
      relationshipLabel: 'Upcoming Decade-Long HBO TV Series',
      subtitle: 'HBO Original'
    }
  ],
  'dune': [
    {
      id: 'B1hVAAAAMAAJ',
      title: 'Dune',
      type: 'book',
      posterUrl: 'https://books.google.com/books/content?id=B1hVAAAAMAAJ&printsec=frontcover&img=1&zoom=1&source=gbs_api',
      releaseYear: '1965',
      relationshipLabel: 'Original Masterpiece by Frank Herbert',
      subtitle: 'Sci-Fi Classic'
    },
    {
      id: '438631',
      title: 'Dune: Part One',
      type: 'movie',
      posterUrl: '/d5NXSklXo0qyIYkgV94XAgMIckC.jpg',
      releaseYear: '2021',
      relationshipLabel: 'Feature Film by Denis Villeneuve',
      rating: 7.9
    },
    {
      id: '693134',
      title: 'Dune: Part Two',
      type: 'movie',
      posterUrl: '/czembwHGZhiacqlgoaAg8bSuFm4.jpg',
      releaseYear: '2024',
      relationshipLabel: 'Feature Sequel',
      rating: 8.5
    },
    {
      id: '188812',
      title: 'Dune: Spice Wars',
      type: 'game',
      posterUrl: 'https://images.igdb.com/igdb/image/upload/t_1080p/co4j8a.jpg',
      releaseYear: '2022',
      relationshipLabel: 'RTS Strategy Video Game',
      rating: 78
    },
    {
      id: '1585800010',
      title: 'Dune (Original Motion Picture Soundtrack)',
      type: 'album',
      posterUrl: 'https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/31/2f/18/312f18f8-b3ab-600x600bb.jpg',
      releaseYear: '2021',
      relationshipLabel: 'Academy Award-Winning Score by Hans Zimmer',
      subtitle: 'Hans Zimmer'
    }
  ],
  'the witcher': [
    {
      id: '80922',
      title: 'The Witcher 3: Wild Hunt',
      type: 'game',
      posterUrl: 'https://images.igdb.com/igdb/image/upload/t_1080p/co1r7f.jpg',
      releaseYear: '2015',
      relationshipLabel: 'Award-Winning Video Game RPG',
      rating: 94
    },
    {
      id: '71912',
      title: 'The Witcher',
      type: 'tv',
      posterUrl: '/7vjaCdMw15FEbXyLQTVa04URsPm.jpg',
      releaseYear: '2019',
      relationshipLabel: 'Netflix Original Series',
      rating: 8.1
    },
    {
      id: 'W_JmDwAAQBAJ',
      title: 'The Last Wish: Introducing the Witcher',
      type: 'book',
      posterUrl: 'https://books.google.com/books/content?id=W_JmDwAAQBAJ&printsec=frontcover&img=1&zoom=1&source=gbs_api',
      releaseYear: '1993',
      relationshipLabel: 'Original Fantasy Book Series by Andrzej Sapkowski'
    }
  ],
  'the last of us': [
    {
      id: '1009',
      title: 'The Last of Us Part I',
      type: 'game',
      posterUrl: 'https://images.igdb.com/igdb/image/upload/t_1080p/co5w9j.jpg',
      releaseYear: '2013',
      relationshipLabel: 'Original Naughty Dog Video Game',
      rating: 95
    },
    {
      id: '100088',
      title: 'The Last of Us',
      type: 'tv',
      posterUrl: '/uKvVjHNqB5VmjuAwePKSNvgLac0.jpg',
      releaseYear: '2023',
      relationshipLabel: 'Emmy-Winning HBO Drama Series',
      rating: 8.6
    }
  ]
};

export function FranchiseEcosystem({
  title,
  currentType,
  currentId
}: {
  title: string;
  currentType: 'movie' | 'tv' | 'game' | 'book' | 'album';
  currentId: string | number;
}) {
  const [ecosystemItems, setEcosystemItems] = useState<FranchiseMedia[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function resolveFranchise() {
      setLoading(true);
      const cleanTitle = title.toLowerCase().trim();

      // Check if we have curated preset for this franchise title
      let matchedKey = Object.keys(CURATED_FRANCHISES).find((k) =>
        cleanTitle.includes(k) || k.includes(cleanTitle)
      );

      let items: FranchiseMedia[] = [];

      if (matchedKey && CURATED_FRANCHISES[matchedKey]) {
        items = CURATED_FRANCHISES[matchedKey].filter(
          (item) => String(item.id) !== String(currentId) || item.type !== currentType
        );
      }

      // If no curated items or we want extra live adaptations, run dynamic multi-search
      if (items.length < 3) {
        try {
          const coreName = title.split(':')[0].split('-')[0].trim();
          const [movRes, bookRes] = await Promise.allSettled([
            fetch(`/api/search/movies?q=${encodeURIComponent(coreName)}`),
            fetch(`https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(coreName)}&maxResults=4`)
          ]);

          if (movRes.status === 'fulfilled' && movRes.value.ok) {
            const movData = await movRes.value.json();
            (movData.results || []).slice(0, 4).forEach((m: any) => {
              const itemType = m.isTv || m.media_type === 'tv' ? 'tv' : 'movie';
              if (String(m.id) !== String(currentId) || itemType !== currentType) {
                if (!items.some((existing) => String(existing.id) === String(m.id))) {
                  items.push({
                    id: m.id,
                    title: m.title || m.name,
                    type: itemType,
                    posterUrl: m.poster_path,
                    releaseYear: m.release_date ? m.release_date.split('-')[0] : null,
                    rating: m.vote_average,
                    relationshipLabel: itemType === 'tv' ? 'TV Series Adaptation' : 'Film Adaptation'
                  });
                }
              }
            });
          }

          if (bookRes.status === 'fulfilled' && bookRes.value.ok) {
            const bookData = await bookRes.value.json();
            (bookData.items || []).slice(0, 3).forEach((b: any) => {
              const info = b.volumeInfo || {};
              if (String(b.id) !== String(currentId) || currentType !== 'book') {
                if (!items.some((existing) => String(existing.id) === String(b.id))) {
                  items.push({
                    id: b.id,
                    title: info.title || 'Related Book',
                    type: 'book',
                    posterUrl: info.imageLinks?.thumbnail || null,
                    releaseYear: info.publishedDate ? info.publishedDate.split('-')[0] : null,
                    subtitle: info.authors ? `By ${info.authors[0]}` : null,
                    relationshipLabel: 'Literary Original / Novel'
                  });
                }
              }
            });
          }
        } catch {
          // Keep existing curated items if fallback search fails
        }
      }

      setEcosystemItems(items);
      setLoading(false);
    }

    if (title) {
      resolveFranchise();
    }
  }, [title, currentType, currentId]);

  if (loading) {
    return (
      <div className="w-full space-y-3 pt-6 border-t border-white/5 animate-pulse">
        <div className="h-4 bg-white/10 rounded w-1/4" />
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="aspect-[2/3] bg-white/5 rounded-2xl" />
          ))}
        </div>
      </div>
    );
  }

  if (ecosystemItems.length === 0) return null;

  return (
    <section className="w-full space-y-5 pt-8 border-t border-[var(--border-subtle)]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-[8px] bg-[var(--surface-elevated)] border border-[var(--border-subtle)] text-[var(--text-secondary)]">
            <Layers size={18} strokeWidth={1.5} />
          </div>
          <div>
            <span className="text-xs font-medium text-[var(--text-muted)] block">
              Cross-media franchise
            </span>
            <h3 className="text-lg sm:text-xl font-medium text-[var(--text-primary)] font-display">Related adaptations & universes</h3>
          </div>
        </div>

        <Link
          href={`/search?q=${encodeURIComponent(title.split(':')[0])}`}
          className="flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--accent)] transition-colors duration-150"
        >
          <span>Explore all media</span>
          <ArrowRight size={14} strokeWidth={1.5} />
        </Link>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
        {ecosystemItems.slice(0, 5).map((item) => (
          <div key={`${item.type}-${item.id}`} className="space-y-1.5">
            <UnifiedMediaCard
              item={{
                id: item.id,
                title: item.title,
                type: item.type,
                posterUrl: item.posterUrl,
                releaseYear: item.releaseYear,
                rating: item.rating,
                subtitle: item.subtitle
              }}
            />
            {item.relationshipLabel && (
              <span className="block text-[10px] font-semibold text-zinc-400 px-1 truncate">
                {item.relationshipLabel}
              </span>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
