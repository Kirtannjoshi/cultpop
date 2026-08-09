import { MovieGrid } from '@/components/MovieGrid';
import { PersonalizedRecommendations } from '@/components/PersonalizedRecommendations';
import { API_URL } from '../lib/config';

async function getTrendingMovies() {
  try {
    const res = await fetch(`${API_URL}/api/movies/trending`, {
      cache: 'no-store'
    });
    if (!res.ok) return [];
    const data = await res.json();
    return data.results || [];
  } catch (error) {
    console.error('Error fetching trending movies:', error);
    return [];
  }
}

async function getNewReleases() {
  try {
    const res = await fetch(`${API_URL}/api/movies/new-releases`, {
      cache: 'no-store'
    });
    if (!res.ok) return [];
    const data = await res.json();
    return data.results || [];
  } catch (error) {
    console.error('Error fetching new releases:', error);
    return [];
  }
}

export default async function Home() {
  const [trendingMovies, newReleases] = await Promise.all([
    getTrendingMovies(),
    getNewReleases()
  ]);

  return (
    <div className="flex flex-col min-h-screen gap-12 md:gap-20">
      {/* Hero Section */}
      <div className="w-full h-[40vh] bg-gradient-to-b from-cultpop-black to-cultpop-black/50 relative flex items-center justify-center border-b border-white/5">
        <div className="absolute inset-0 opacity-20 bg-[url('/brand/cultpop-icon.svg')] bg-center bg-no-repeat bg-contain"></div>
        <div className="relative z-10 text-center space-y-4 max-w-2xl px-4">
          <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight">
            Track. <span className="text-cultpop-yellow">Discover.</span> Watch.
          </h1>
          <p className="text-cultpop-white/60 text-base md:text-lg">
            Your personal, premium cinematic library.
          </p>
        </div>
      </div>

      {/* New Releases Section */}
      {newReleases.length > 0 && (
        <MovieGrid movies={newReleases} title="New Releases This Week" endpoint="/api/movies/new-releases" initialLimit={6} />
      )}

      {/* Personalized Recommendations Section */}
      <PersonalizedRecommendations />

      {/* Main Grid */}
      <MovieGrid movies={trendingMovies} title="Trending Now" endpoint="/api/movies/trending" initialLimit={6} />
    </div>
  );
}
