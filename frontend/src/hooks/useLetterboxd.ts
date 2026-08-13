import { useState, useEffect } from 'react';

export interface LetterboxdEntry {
  title: string;
  year: string;
  link: string;
  pubDate: string;
  rating?: string | null;
  poster?: string | null;
}

export function useLetterboxd() {
  const [data, setData] = useState<LetterboxdEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchLetterboxd = async () => {
      const username = typeof window !== 'undefined' ? localStorage.getItem('letterboxd_user') : null;
      
      if (!username) {
        return;
      }

      setLoading(true);
      setError(null);
      
      try {
        const res = await fetch(`/api/letterboxd?username=${username}`);
        if (!res.ok) {
          throw new Error('Failed to fetch Letterboxd data');
        }
        
        const json = await res.json();
        setData(json);
      } catch (err: unknown) {
        if (err instanceof Error) {
          setError(err.message);
        } else {
          setError('An error occurred');
        }
      } finally {
        setLoading(false);
      }
    };

    fetchLetterboxd();
  }, []);

  return { data, loading, error };
}
