import { MediaDetailView } from '@/components/MediaDetailView';
import { Metadata } from 'next';
import { tmdbFetch } from '@/lib/tmdb/client';

interface TvShow {
  id: number;
  title: string;
  name?: string;
  poster_path: string | null;
  backdrop_path: string | null;
  logoUrl?: string | null;
  trailerKey?: string | null;
  vote_average?: number;
  release_date?: string;
  first_air_date?: string;
  overview?: string;
  runtime?: number;
  episode_run_time?: number[];
  genres?: { id: number; name: string }[];
  number_of_seasons?: number;
  number_of_episodes?: number;
  isTv?: boolean;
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

async function getTvShow(id: string): Promise<TvShow | null> {
  const numId = parseInt(id, 10);
  if (Number.isNaN(numId)) return null;

  const res = await tmdbFetch<any>(
    `/tv/${numId}?append_to_response=credits,videos,images,content_ratings`,
    { timeoutMs: 4500, retries: 2, ttlMs: 60 * 60 * 1000, revalidate: 3600 }
  );
  if (!res.data) return null;

  const data = res.data;
  return {
    id: data.id,
    title: data.name || data.original_name || data.title || 'Untitled Series',
    name: data.name,
    poster_path: data.poster_path,
    backdrop_path: data.backdrop_path,
    logoUrl: pickLogoUrl(data.images, data.original_language || 'en'),
    trailerKey: pickTrailerKey(data.videos),
    vote_average: data.vote_average,
    release_date: data.first_air_date || data.release_date,
    first_air_date: data.first_air_date,
    overview: data.overview,
    runtime: Array.isArray(data.episode_run_time) ? data.episode_run_time[0] : data.runtime,
    genres: data.genres,
    number_of_seasons: data.number_of_seasons,
    number_of_episodes: data.number_of_episodes,
    isTv: true,
  };
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const show = await getTvShow(id);
  if (!show) return { title: 'TV Show Not Found - CultPop' };

  const titleText = `${show.title} - CultPop`;
  const descText = show.overview || `Deep-dive details of ${show.title} on CultPop.`;
  const ogImageUrl = show.poster_path ? `https://image.tmdb.org/t/p/w500${show.poster_path}` : undefined;

  return {
    title: titleText,
    description: descText,
    openGraph: {
      title: titleText,
      description: descText,
      images: ogImageUrl ? [{ url: ogImageUrl }] : [],
      type: 'video.tv_show',
    },
    twitter: {
      card: 'summary_large_image',
      title: titleText,
      description: descText,
      images: ogImageUrl ? [ogImageUrl] : [],
    },
  };
}

export default async function TvPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const show = await getTvShow(id);

  if (!show) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-[var(--background)] text-[var(--text-secondary)] gap-3 px-4">
        <p className="text-lg font-medium text-[var(--text-primary)]">TV show not found.</p>
        <a href="/search" className="text-xs text-[var(--accent)] hover:underline">
          ← Back to Search
        </a>
      </div>
    );
  }

  return <MediaDetailView movie={show} isTv={true} />;
}
