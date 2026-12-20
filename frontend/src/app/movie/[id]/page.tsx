import { MediaDetailView } from '@/components/MediaDetailView';
import { Metadata } from 'next';
import { tmdbFetch } from '@/lib/tmdb/client';

interface Movie {
  id: number;
  title: string;
  poster_path: string | null;
  backdrop_path: string | null;
  logoUrl?: string | null;
  trailerKey?: string | null;
  vote_average?: number;
  release_date?: string;
  overview?: string;
  runtime?: number;
  genres?: { id: number; name: string }[];
}

function pickLogoUrl(images: any, originalLanguage = 'en'): string | null {
  const logos: any[] = Array.isArray(images?.logos) ? images.logos : [];
  const best =
    logos.find((l) => l.iso_639_1 === 'en' && l.file_path) ||
    logos.find((l) => l.iso_639_1 === originalLanguage && l.file_path) ||
    logos.find((l) => l.iso_639_1 === null && l.file_path) ||
    logos.find((l) => Boolean(l.file_path)) ||
    null;
  return best?.file_path ? `https://image.tmdb.org/t/p/w500${best.file_path}` : null;
}

function pickTrailerKey(videos: any): string | null {
  const list: any[] = Array.isArray(videos?.results) ? videos.results : [];
  const hit =
    list.find((v) => v.site === 'YouTube' && v.type === 'Trailer' && v.official) ||
    list.find((v) => v.site === 'YouTube' && v.type === 'Trailer') ||
    list.find((v) => v.site === 'YouTube' && v.type === 'Teaser') ||
    null;
  return hit?.key || null;
}

async function getMovie(id: string): Promise<Movie | null> {
  const numId = parseInt(id, 10);
  if (Number.isNaN(numId)) return null;

  const res = await tmdbFetch<any>(
    `/movie/${numId}?append_to_response=credits,videos,images,release_dates`,
    { timeoutMs: 4500, retries: 2, ttlMs: 60 * 60 * 1000, revalidate: 3600 }
  );
  if (!res.data) return null;

  const tmdbData = res.data;
  return {
    id: tmdbData.id,
    title: tmdbData.title || tmdbData.original_title,
    poster_path: tmdbData.poster_path,
    backdrop_path: tmdbData.backdrop_path,
    logoUrl: pickLogoUrl(tmdbData.images, tmdbData.original_language || 'en'),
    trailerKey: pickTrailerKey(tmdbData.videos),
    vote_average: tmdbData.vote_average,
    release_date: tmdbData.release_date,
    overview: tmdbData.overview,
    runtime: tmdbData.runtime,
    genres: tmdbData.genres,
  };
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const displayMovie = await getMovie(id);
  if (!displayMovie) return { title: 'Movie Not Found - CultPop' };

  const titleText = `${displayMovie.title} - CultPop`;
  const descText = displayMovie.overview || `Deep-dive details of ${displayMovie.title} on CultPop.`;
  const ogImageUrl = displayMovie.poster_path ? `https://image.tmdb.org/t/p/w500${displayMovie.poster_path}` : undefined;

  return {
    title: titleText,
    description: descText,
    openGraph: {
      title: titleText,
      description: descText,
      images: ogImageUrl ? [{ url: ogImageUrl }] : [],
      type: 'video.movie',
    },
    twitter: {
      card: 'summary_large_image',
      title: titleText,
      description: descText,
      images: ogImageUrl ? [ogImageUrl] : [],
    },
  };
}

export default async function MoviePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const displayMovie = await getMovie(id);

  if (!displayMovie) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-[var(--background)] text-[var(--text-secondary)] gap-3 px-4">
        <p className="text-lg font-medium text-[var(--text-primary)]">Movie not found.</p>
        <a href="/" className="text-xs text-[var(--accent)] hover:underline">
          ← Back to Discover
        </a>
      </div>
    );
  }

  return <MediaDetailView movie={displayMovie} />;
}
