'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { FeedCard } from './FeedCard';
import { SutraPost } from '@/types/sutra';

export function GlobalFeed() {
  const { data: session } = useSession();
  const [posts, setPosts] = useState<SutraPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchFeed = async () => {
      setLoading(true);
      setError(null);
      try {
        const headers: Record<string, string> = {};
        if (session?.accessToken) {
          headers['Authorization'] = `Bearer ${session.accessToken}`;
        }
        
        const res = await fetch('/api/feed/personalized', {
          headers
        });

        if (!res.ok) throw new Error('Failed to fetch personalized feed');
        const data = await res.json();
        setPosts(data);
      } catch (err) {
        console.error('Error fetching global feed:', err);
        setError('Failed to load your feed. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    fetchFeed();
  }, [session?.accessToken]);

  return (
    <div className="max-w-2xl mx-auto py-8">
      <div className="flex items-center justify-between mb-8">
        <h2 className="text-xl font-bold text-white flex items-center gap-2">
          <svg viewBox="0 0 24 24" className="w-6 h-6 fill-current text-[#E8FF00]">
             <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 14.5v-9l6 4.5-6 4.5z"/>
          </svg>
          Your Feed
        </h2>
        <span className="text-xs text-white/35 uppercase tracking-[0.22em]">Threads, posts, and culture</span>
      </div>

      {loading ? (
        <div className="space-y-6">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-64 bg-zinc-900 border border-zinc-800 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : error ? (
        <div className="text-center py-16 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400">
          {error}
        </div>
      ) : posts.length > 0 ? (
        <div className="space-y-6 animate-fadeIn">
          {posts.map((post) => (
            <FeedCard key={post.id} post={post} />
          ))}
        </div>
      ) : (
        <div className="text-center py-16 bg-zinc-900 border border-zinc-800 rounded-xl text-zinc-400">
          Your feed is empty. Watch some movies or follow actors to populate it!
        </div>
      )}
    </div>
  );
}
