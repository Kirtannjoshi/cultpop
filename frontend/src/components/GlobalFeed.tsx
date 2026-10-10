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
    <div className="max-w-2xl mx-auto py-6 sm:py-8 px-2 sm:px-0">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 border-b border-white/10 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-black uppercase tracking-widest text-[#E8FF00] bg-[#E8FF00]/10 px-2.5 py-0.5 rounded border border-[#E8FF00]/20">
              Twitter/X × Letterboxd Feed
            </span>
            <span className="text-[10px] font-black uppercase tracking-widest text-red-400 bg-red-500/10 px-2.5 py-0.5 rounded border border-red-500/20 flex items-center gap-1">
              💀 DOOM Score Engine
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-white flex items-center gap-2 mt-1">
            Cultural Feed & Doomscroller
          </h2>
        </div>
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
