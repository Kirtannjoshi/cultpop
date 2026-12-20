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

const mockMovies: Record<number, Movie> = {
  27205: { id: 27205, title: "Inception", poster_path: "/oYuLEt3zVCKq57qu2F8dT7NIa6f.jpg", backdrop_path: "/s3TBrRGB1iav7gFOCNx3H31MoES.jpg", vote_average: 8.8, release_date: "2010-07-15", overview: "A thief who steals corporate secrets through the use of dream-sharing technology is given the inverse task of planting an idea into the mind of a C.E.O.", runtime: 148 },
  157336: { id: 157336, title: "Interstellar", poster_path: "/gEU2QlsUUQZnSn4NbsmBlzCCzc.jpg", backdrop_path: "/pbrkL804c8yAv3zBZR4QPEafpAR.jpg", vote_average: 8.6, release_date: "2014-11-05", overview: "Explorers travel through a wormhole in space in an attempt to ensure humanity's survival.", runtime: 169 },
  155: { id: 155, title: "The Dark Knight", poster_path: "/qJ2tW6WMUDux911r6m7haRef0WH.jpg", backdrop_path: "/hqkIcbrOHL86UncnHIsHVcVqzGm.jpg", vote_average: 9.0, release_date: "2008-07-16", overview: "Batman raises the stakes in his war on crime. With the help of Lt. Jim Gordon and District Attorney Harvey Dent, Batman sets out to dismantle the remaining criminal organizations that plague Gotham City.", runtime: 152 },
  438631: { id: 438631, title: "Dune", poster_path: "/d5NXSklXo0qyIYkgV94XAgMIckC.jpg", backdrop_path: "/iopYFB1b6Bh7FWZh3onQhph1CZY.jpg", vote_average: 7.9, release_date: "2021-09-15", overview: "Paul Atreides, a brilliant and gifted young man born into a great destiny beyond his understanding, must travel to the most dangerous planet in the universe.", runtime: 155 },
  335984: { id: 335984, title: "Blade Runner 2049", poster_path: "/gajva2L0rIGDWE4SyB6RoIGK7Ed.jpg", backdrop_path: "/ilRyazdMJwN3HJLZ3MuGmtLSgEO.jpg", vote_average: 8.1, release_date: "2017-10-04", overview: "Thirty years after the events of the first film, a new blade runner, LAPD Officer K, unearths a long-buried secret.", runtime: 164 },
  872585: { id: 872585, title: "Oppenheimer", poster_path: "/8Gxv8gSFCU0XGDykEGv7zR1n2ua.jpg", backdrop_path: "/fm6KqXpkh7ysa0GnmYs76XFT4vW.jpg", vote_average: 8.1, release_date: "2023-07-19", overview: "The story of J. Robert Oppenheimer's role in the development of the atomic bomb during World War II.", runtime: 181 },
};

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
  const displayMovie = movie || mockMovies[parseInt(id)];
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
  const displayMovie = movie || mockMovies[parseInt(id)];

  if (!displayMovie) {
    return (
      <div className="flex items-center justify-center min-h-screen text-white/50 text-xl">
        Movie not found.
      </div>
    );
  }

  return <MediaDetailView movie={displayMovie} />;
}
