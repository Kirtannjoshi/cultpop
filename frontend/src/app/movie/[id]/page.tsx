import { MovieDetailView } from '@/components/MovieDetailView';
import { Metadata } from 'next';
import { API_URL } from '../../../lib/config';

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

async function getMovie(id: string): Promise<Movie | null> {
  try {
    const res = await fetch(`${API_URL}/api/movies/${id}`, {
      cache: 'no-store'
    });
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const movie = await getMovie(id);
  
  const mockMovies: Record<number, Movie> = {
    1: { id: 1, title: "Inception", poster_path: "/oYuLEt3zVCKq57qu2F8dT7NIa6f.jpg", backdrop_path: "/s3TBrRGB1iav7gFOCNx3H31MoES.jpg", vote_average: 8.8, release_date: "2010-07-15", overview: "A thief who steals corporate secrets through the use of dream-sharing technology is given the inverse task of planting an idea into the mind of a C.E.O.", runtime: 148 },
    2: { id: 2, title: "Interstellar", poster_path: "/gEU2QlsUUQZnSn4NbsmBlzCCzc.jpg", backdrop_path: "/pbrkL804c8yAv3zBZR4QPEafpAR.jpg", vote_average: 8.6, release_date: "2014-11-05", overview: "Explorers travel through a wormhole in space in an attempt to ensure humanity's survival.", runtime: 169 },
    3: { id: 3, title: "The Dark Knight", poster_path: "/qJ2tW6WMUDux911r6m7haRef0WH.jpg", backdrop_path: "/hqkIcbrOHL86UncnHIsHVcVqzGm.jpg", vote_average: 9.0, release_date: "2008-07-16", overview: "Batman raises the stakes in his war on crime. With the help of Lt. Jim Gordon and District Attorney Harvey Dent, Batman sets out to dismantle the remaining criminal organizations that plague Gotham City.", runtime: 152 },
    4: { id: 4, title: "Dune", poster_path: "/d5NXSklXo0qyIYkgV94XAgMIckC.jpg", backdrop_path: "/iopYFB1b6Bh7FWZh3onQhph1CZY.jpg", vote_average: 7.9, release_date: "2021-09-15", overview: "Paul Atreides, a brilliant and gifted young man born into a great destiny beyond his understanding, must travel to the most dangerous planet in the universe.", runtime: 155 },
    5: { id: 5, title: "Blade Runner 2049", poster_path: "/gajva2L0rIGDWE4SyB6RoIGK7Ed.jpg", backdrop_path: "/ilRyazdMJwN3HJLZ3MuGmtLSgEO.jpg", vote_average: 8.1, release_date: "2017-10-04", overview: "Thirty years after the events of the first film, a new blade runner, LAPD Officer K, unearths a long-buried secret.", runtime: 164 },
    6: { id: 6, title: "Oppenheimer", poster_path: "/8Gxv8gSFCU0XGDykEGv7zR1n2ua.jpg", backdrop_path: "/fm6KqXpkh7ysa0GnmYs76XFT4vW.jpg", vote_average: 8.1, release_date: "2023-07-19", overview: "The story of J. Robert Oppenheimer's role in the development of the atomic bomb during World War II.", runtime: 181 },
  };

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

  // Fallback for mock data (movie IDs 1-6)
  const mockMovies: Record<number, Movie> = {
    1: { id: 1, title: "Inception", poster_path: "/oYuLEt3zVCKq57qu2F8dT7NIa6f.jpg", backdrop_path: "/s3TBrRGB1iav7gFOCNx3H31MoES.jpg", vote_average: 8.8, release_date: "2010-07-15", overview: "A thief who steals corporate secrets through the use of dream-sharing technology is given the inverse task of planting an idea into the mind of a C.E.O.", runtime: 148 },
    2: { id: 2, title: "Interstellar", poster_path: "/gEU2QlsUUQZnSn4NbsmBlzCCzc.jpg", backdrop_path: "/pbrkL804c8yAv3zBZR4QPEafpAR.jpg", vote_average: 8.6, release_date: "2014-11-05", overview: "Explorers travel through a wormhole in space in an attempt to ensure humanity's survival.", runtime: 169 },
    3: { id: 3, title: "The Dark Knight", poster_path: "/qJ2tW6WMUDux911r6m7haRef0WH.jpg", backdrop_path: "/hqkIcbrOHL86UncnHIsHVcVqzGm.jpg", vote_average: 9.0, release_date: "2008-07-16", overview: "Batman raises the stakes in his war on crime. With the help of Lt. Jim Gordon and District Attorney Harvey Dent, Batman sets out to dismantle the remaining criminal organizations that plague Gotham City.", runtime: 152 },
    4: { id: 4, title: "Dune", poster_path: "/d5NXSklXo0qyIYkgV94XAgMIckC.jpg", backdrop_path: "/iopYFB1b6Bh7FWZh3onQhph1CZY.jpg", vote_average: 7.9, release_date: "2021-09-15", overview: "Paul Atreides, a brilliant and gifted young man born into a great destiny beyond his understanding, must travel to the most dangerous planet in the universe.", runtime: 155 },
    5: { id: 5, title: "Blade Runner 2049", poster_path: "/gajva2L0rIGDWE4SyB6RoIGK7Ed.jpg", backdrop_path: "/ilRyazdMJwN3HJLZ3MuGmtLSgEO.jpg", vote_average: 8.1, release_date: "2017-10-04", overview: "Thirty years after the events of the first film, a new blade runner, LAPD Officer K, unearths a long-buried secret.", runtime: 164 },
    6: { id: 6, title: "Oppenheimer", poster_path: "/8Gxv8gSFCU0XGDykEGv7zR1n2ua.jpg", backdrop_path: "/fm6KqXpkh7ysa0GnmYs76XFT4vW.jpg", vote_average: 8.1, release_date: "2023-07-19", overview: "The story of J. Robert Oppenheimer's role in the development of the atomic bomb during World War II.", runtime: 181 },
  };

  const displayMovie = movie || mockMovies[parseInt(id)];

  if (!displayMovie) {
    return (
      <div className="flex items-center justify-center min-h-screen text-white/50 text-xl">
        Movie not found.
      </div>
    );
  }

  return <MovieDetailView movie={displayMovie} />;
}
