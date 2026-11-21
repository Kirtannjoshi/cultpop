export const dynamic = 'force-dynamic';

import { Metadata } from 'next';
import Link from 'next/link';
import { CategoryTabs } from '@/components/CategoryTabs';
import { UnifiedMediaCard } from '@/components/UnifiedMediaCard';
import {
  Film,
  Star,
  Award,
  Sparkles,
  Play,
  Ticket,
  ChevronRight,
} from 'lucide-react';

export const metadata: Metadata = {
  title: 'Movies & Theatrical Box Office — CultPop',
  description:
    'Discover box office premieres, in-theater hits, cult classics, and community film reviews on CultPop.',
};

const THEATRICAL_HITS = [
  {
    id: 945961,
    title: 'Alien: Romulus',
    subtitle: 'Fede Álvarez • 2024',
    type: 'movie' as const,
    posterUrl: 'https://image.tmdb.org/t/p/w780/b33nnKl1GSFbao8l3Ki8dup9Y8n.jpg',
    releaseYear: '2024',
    rating: 7.3,
  },
  {
    id: 786892,
    title: 'Furiosa: A Mad Max Saga',
    subtitle: 'George Miller • 2024',
    type: 'movie' as const,
    posterUrl: 'https://image.tmdb.org/t/p/w780/iADOJ8Zymht2JPMoy3R7xUMZ51f.jpg',
    releaseYear: '2024',
    rating: 7.6,
  },
  {
    id: 937287,
    title: 'Challengers',
    subtitle: 'Luca Guadagnino • 2024',
    type: 'movie' as const,
    posterUrl: 'https://image.tmdb.org/t/p/w780/H6vke73qQXDH4ge4NcRqvd9yX.jpg',
    releaseYear: '2024',
    rating: 7.2,
  },
  {
    id: 929590,
    title: 'Civil War',
    subtitle: 'Alex Garland • 2024',
    type: 'movie' as const,
    posterUrl: 'https://image.tmdb.org/t/p/w780/sh7Rg8Er3tFcN9BpKIPOMvALgZd.jpg',
    releaseYear: '2024',
    rating: 7.0,
  },
  {
    id: 653346,
    title: 'Kingdom of the Planet of the Apes',
    subtitle: 'Wes Ball • 2024',
    type: 'movie' as const,
    posterUrl: 'https://image.tmdb.org/t/p/w780/gKkl37BQuKTanygYQG1pyYgLVgf.jpg',
    releaseYear: '2024',
    rating: 7.1,
  },
  {
    id: 1022789,
    title: 'Inside Out 2',
    subtitle: 'Kelsey Mann • 2024',
    type: 'movie' as const,
    posterUrl: 'https://image.tmdb.org/t/p/w780/vpnVM9B6NMmQpWeZvzLvDESb2QY.jpg',
    releaseYear: '2024',
    rating: 7.6,
  },
  {
    id: 533535,
    title: 'Deadpool & Wolverine',
    subtitle: 'Shawn Levy • 2024',
    type: 'movie' as const,
    posterUrl: 'https://image.tmdb.org/t/p/w780/8cdWjvZQUExUUTzyp4t6EDMubfO.jpg',
    releaseYear: '2024',
    rating: 7.7,
  },
  {
    id: 823464,
    title: 'Godzilla x Kong: The New Empire',
    subtitle: 'Adam Wingard • 2024',
    type: 'movie' as const,
    posterUrl: 'https://image.tmdb.org/t/p/w780/z1p34vh7dEOnLDmyCrlUVLuoDzd.jpg',
    releaseYear: '2024',
    rating: 7.2,
  },
];

const CULT_CLASSICS = [
  {
    id: 335984,
    title: 'Blade Runner 2049',
    subtitle: 'Denis Villeneuve • 2017',
    type: 'movie' as const,
    posterUrl: 'https://image.tmdb.org/t/p/w780/gajva2L0rPYkEWjzgFlBXCAVBE5.jpg',
    releaseYear: '2017',
    rating: 8.0,
  },
  {
    id: 76341,
    title: 'Mad Max: Fury Road',
    subtitle: 'George Miller • 2015',
    type: 'movie' as const,
    posterUrl: 'https://image.tmdb.org/t/p/w780/hA2ple9q4qnwxp3hKVNhroipsir.jpg',
    releaseYear: '2015',
    rating: 7.6,
  },
  {
    id: 157336,
    title: 'Interstellar',
    subtitle: 'Christopher Nolan • 2014',
    type: 'movie' as const,
    posterUrl: 'https://image.tmdb.org/t/p/w780/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg',
    releaseYear: '2014',
    rating: 8.4,
  },
  {
    id: 6977,
    title: 'No Country for Old Men',
    subtitle: 'Joel & Ethan Coen • 2007',
    type: 'movie' as const,
    posterUrl: 'https://image.tmdb.org/t/p/w780/6d5XOczc226jECq0LIX0siK3zg.jpg',
    releaseYear: '2007',
    rating: 8.1,
  },
];

export default function MoviesPage() {
  return (
    <div className="min-h-screen text-[#F2EDE4] w-full pb-28">
      {/* 8-Category Nav Bar with active "Movies" tab */}
      <CategoryTabs activeTab="movies" />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-16">
        {/* 🎬 WIDESCREEN FEATURE MOVIE HERO SPOTLIGHT */}
        <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-[#0E0C0A] shadow-2xl group">
          {/* Ambient Backdrop Artwork */}
          <div className="absolute inset-0 z-0 overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="https://image.tmdb.org/t/p/original/tElnmtQ6yz1PjN1kePNl8yMSb59.jpg"
              alt="Gladiator II"
              className="w-full h-full object-cover object-center filter brightness-[0.52] contrast-[1.08] transition-transform duration-1000 group-hover:scale-102"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0B0A09] via-[#0B0A09]/70 to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-r from-[#0B0A09] via-[#0B0A09]/65 to-transparent hidden md:block" />
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-transparent via-[#0B0A09]/30 to-[#0B0A09]/80" />
          </div>

          {/* Hero Foreground */}
          <div className="relative z-10 p-6 sm:p-8 lg:p-12 min-h-[460px] sm:min-h-[520px] flex flex-col justify-between">
            {/* Kicker & Badges */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#141210]/90 backdrop-blur-md border border-white/10 text-[#F43F5E] text-[10px] font-mono uppercase tracking-widest font-bold">
                  <Film size={12} className="text-[#F43F5E]" />
                  Theatrical Premiere
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#141210]/90 backdrop-blur-md border border-white/10 text-amber-400 font-mono text-xs font-bold">
                  <Star size={12} fill="currentColor" /> Certified Fresh
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#141210]/90 backdrop-blur-md border border-white/10 text-white font-mono text-xs">
                  <Ticket size={12} className="text-[#F43F5E]" /> IMAX 70MM
                </span>
              </div>
              <span className="text-xs font-mono text-[#9E968B]">Paramount Pictures • 148 min</span>
            </div>

            {/* Title & Metadata */}
            <div className="space-y-4 max-w-3xl pt-12 sm:pt-16">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#9E968B] font-mono">
                <span className="text-[#F4EFEA] font-bold font-sans">Ridley Scott</span>
                <span>•</span>
                <span>Paul Mescal, Pedro Pascal, Denzel Washington</span>
                <span>•</span>
                <span>2024</span>
                <span>•</span>
                <span className="text-[#F43F5E]">Action / Historical Drama</span>
              </div>

              <h1 className="text-3xl sm:text-5xl md:text-6xl font-black font-display tracking-tight text-[#F4EFEA] leading-tight">
                Gladiator II
              </h1>

              <p className="text-xs sm:text-sm text-[#E6E1DA] line-clamp-3 leading-relaxed max-w-2xl font-normal drop-shadow-sm">
                Years after witnessing the death of the revered hero Maximus at the hands of his
                uncle, Lucius must enter the Colosseum after his home is conquered by the tyrannical
                Emperors who now lead Rome with an iron fist. With rage in his heart, he must look
                to his past to find strength and honor.
              </p>

              {/* CTAs */}
              <div className="flex flex-wrap items-center gap-3 pt-3">
                <Link
                  href="/movie/558449"
                  className="px-6 py-3 rounded-xl bg-[#F43F5E] hover:bg-[#fb516e] text-white font-extrabold text-xs uppercase tracking-wider flex items-center gap-2 shadow-lg hover:shadow-[#F43F5E]/20 transition-all cursor-pointer active:scale-95"
                >
                  <Film size={14} />
                  <span>Explore Movie Details</span>
                  <ChevronRight size={14} />
                </Link>

                <Link
                  href="/explore?tab=movies"
                  className="px-4 py-3 rounded-xl bg-[#141210]/90 hover:bg-[#1E1B17] border border-white/10 hover:border-white/20 text-[#F4EFEA] font-bold text-xs uppercase tracking-wider flex items-center gap-2 backdrop-blur-md transition-all cursor-pointer"
                >
                  <Sparkles size={14} className="text-amber-400" />
                  <span>All In-Theaters</span>
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* 🎬 1. IN THEATERS & FRESH PREMIERES */}
        <section className="space-y-4">
          <div className="flex items-end justify-between border-b border-[#241F1A] pb-3">
            <div className="space-y-1">
              <span className="text-[10px] font-mono uppercase tracking-widest text-[#F43F5E] font-bold">
                Box Office
              </span>
              <h2 className="text-xl sm:text-2xl font-black font-display tracking-tight text-[#F4EFEA]">
                In Theaters & Fresh Premieres
              </h2>
              <p className="text-xs text-[#9E968B]">
                Major studio blockbusters, indie favorites, and critically acclaimed theater releases.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-4 gap-4">
            {THEATRICAL_HITS.map((movie) => (
              <UnifiedMediaCard key={movie.id} item={movie} size="md" />
            ))}
          </div>
        </section>

        {/* 🏆 2. CULT CLASSICS & MODERN EPICS */}
        <section className="space-y-4">
          <div className="flex items-end justify-between border-b border-[#241F1A] pb-3">
            <div className="space-y-1">
              <span className="text-[10px] font-mono uppercase tracking-widest text-amber-400 font-bold">
                Essential Viewing
              </span>
              <h2 className="text-xl sm:text-2xl font-black font-display tracking-tight text-[#F4EFEA]">
                Cult Classics & Modern Epics
              </h2>
              <p className="text-xs text-[#9E968B]">
                Timeless landmark films celebrated across the global CultPop film diary community.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {CULT_CLASSICS.map((movie) => (
              <UnifiedMediaCard key={movie.id} item={movie} size="md" />
            ))}
          </div>
        </section>

        {/* TMDB Attribution Line */}
        <footer className="pt-8 border-t border-white/5 text-center">
          <p className="text-[11px] text-[#8C857A] leading-relaxed">
            This product uses the TMDB API but is not endorsed or certified by{' '}
            <a
              href="https://www.themoviedb.org"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#B8B0A2] hover:text-[#F2EDE4] underline underline-offset-2 transition-colors"
            >
              TMDB
            </a>
            .
          </p>
        </footer>
      </main>
    </div>
  );
}

