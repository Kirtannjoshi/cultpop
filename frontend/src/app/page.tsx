export const dynamic = 'force-dynamic';

import { HomeClientLayout } from '@/components/HomeClientLayout';
import { DiscoverHub } from '@/components/DiscoverHub';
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
    <HomeClientLayout
      discoverContent={
        <DiscoverHub trendingMovies={trendingMovies} newReleases={newReleases} />
      }
    />
  );
}
