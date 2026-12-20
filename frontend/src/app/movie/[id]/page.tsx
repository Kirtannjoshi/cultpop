import { MediaDetailView } from '@/components/MediaDetailView';
import { Metadata } from 'next';

interface Movie {
  id: number;
  title: string;
  poster_path: string | null;
  backdrop_path: string | null;
  vote_average?: number;
  release_date?: string;
  overview?: string;
  runtime?: number;
  genres?: { id: number; name: string }[];
}

const TMDB_API_KEY = process.env.TMDB_API_KEY || '13bcc74d628998142ed24057c461d6a8';
const TMDB_TOKEN = process.env.TMDB_TOKEN;

const RAW_BACKEND_URL = process.env.INTERNAL_API_URL || process.env.BACKEND_URL || '';
const HAS_EXTERNAL_BACKEND =
  /^https?:\/\//.test(RAW_BACKEND_URL) &&
  !RAW_BACKEND_URL.includes('localhost:5000') &&
  !RAW_BACKEND_URL.includes('127.0.0.1:5000');

async function getMovie(id: string): Promise<Movie | null> {
  // 1. Only hit external backend if explicitly configured (avoids dead localhost:5000 waterfall)
  if (HAS_EXTERNAL_BACKEND) {
    try {
      const res = await fetch(`${RAW_BACKEND_URL.replace(/\/$/, '')}/api/movies/${id}`, {
        next: { revalidate: 3600 },
      });
      if (res.ok) {
        const data = await res.json();
        if (data && data.title) return data;
      }
    } catch {}
  }

  // 2. Direct TMDB fetch (cached with ISR revalidate)
  const numId = parseInt(id, 10);
  if (!isNaN(numId)) {
    try {
      const headers: Record<string, string> = { accept: 'application/json' };
      if (TMDB_TOKEN) headers['Authorization'] = `Bearer ${TMDB_TOKEN}`;
      const url = TMDB_TOKEN
        ? `https://api.themoviedb.org/3/movie/${numId}?append_to_response=credits,videos,images,release_dates`
        : `https://api.themoviedb.org/3/movie/${numId}?api_key=${TMDB_API_KEY}&append_to_response=credits,videos,images,release_dates`;

      const tmdbRes = await fetch(url, { headers, next: { revalidate: 3600 } });
      if (tmdbRes.ok) {
        const tmdbData = await tmdbRes.json();
        return {
          id: tmdbData.id,
          title: tmdbData.title || tmdbData.original_title,
          poster_path: tmdbData.poster_path,
          backdrop_path: tmdbData.backdrop_path,
          vote_average: tmdbData.vote_average,
          release_date: tmdbData.release_date,
          overview: tmdbData.overview,
          runtime: tmdbData.runtime,
          genres: tmdbData.genres,
        };
      }
    } catch {}
  }

  return null;
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const movie = await getMovie(id);
  const displayMovie = movie;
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
      type: 'video.movie'
    },
    twitter: {
      card: 'summary_large_image',
      title: titleText,
      description: descText,
      images: ogImageUrl ? [ogImageUrl] : []
    }
  };
}

export default async function MoviePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const movie = await getMovie(id);
  const displayMovie = movie;

  if (!displayMovie) {
    return (
      <div className="flex items-center justify-center min-h-screen text-white/50 text-xl">
        Movie not found.
      </div>
    );
  }

  return <MediaDetailView movie={displayMovie} />;
}
