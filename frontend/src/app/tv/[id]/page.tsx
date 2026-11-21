import { MediaDetailView } from '@/components/MediaDetailView';
import { Metadata } from 'next';
import { API_URL } from '../../../lib/config';

interface TvShow {
  id: number;
  title: string;
  name?: string;
  poster_path: string | null;
  backdrop_path: string | null;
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

async function getTvShow(id: string): Promise<TvShow | null> {
  try {
    const res = await fetch(`${API_URL}/api/tv/${id}`, {
      cache: 'no-store'
    });
    if (!res.ok) return null;
    const data = await res.json();
    return {
      ...data,
      title: data.title || data.name,
      release_date: data.release_date || data.first_air_date,
      runtime: data.runtime || data.episode_run_time?.[0],
      isTv: true,
    };
  } catch {
    return null;
  }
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
      type: 'video.tv_show'
    },
    twitter: {
      card: 'summary_large_image',
      title: titleText,
      description: descText,
      images: ogImageUrl ? [ogImageUrl] : []
    }
  };
}

export default async function TvPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const show = await getTvShow(id);

  if (!show) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-[#111111] text-white/50 gap-4">
        <span className="text-5xl">📺</span>
        <p className="text-xl">TV show not found.</p>
        <a href="/search" className="text-[#FF4B2B] text-sm hover:underline">← Back to Search</a>
      </div>
    );
  }

  return <MediaDetailView movie={show} isTv={true} />;
}
