'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import { FeedCard } from './FeedCard';
import { SutraPost } from '@/types/sutra';
import { Flame, MessageCircle, RefreshCw, Sparkles, Filter } from 'lucide-react';

export function GlobalFeed() {
  const { data: session } = useSession();
  const [posts, setPosts] = useState<SutraPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'youtube' | 'reddit' | 'news'>('all');
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

  const observerTarget = useRef<HTMLDivElement>(null);

  const fetchFeed = useCallback(async (isInitial = false) => {
    if (isInitial) {
      setLoading(true);
      setError(null);
    } else {
      setLoadingMore(true);
    }

    try {
      const headers: Record<string, string> = {};
      if (session?.accessToken) {
        headers['Authorization'] = `Bearer ${session.accessToken}`;
      }

      const res = await fetch('/api/feed/personalized', { headers });
      if (!res.ok) throw new Error('Failed to fetch personalized feed');
      const data: SutraPost[] = await res.json();

      if (isInitial) {
        setPosts(data);
      } else {
        // Append unique posts to create a continuous stream
        setPosts((prev) => {
          const existingIds = new Set(prev.map((p) => p.id));
          const uniqueNew = data.map((p) => ({
            ...p,
            id: `${p.id}-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
          }));
          return [...prev, ...uniqueNew];
        });
      }

      // Allow infinite scrolling up to reasonable limits
      setHasMore(true);
    } catch (err) {
      console.error('Error fetching global feed:', err);
      if (isInitial) {
        setError('Failed to load your feed. Please try again.');
      }
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, [session?.accessToken]);

  useEffect(() => {
    fetchFeed(true);
  }, [fetchFeed]);

  // Infinite Scroll Intersection Observer
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && !loading && !loadingMore && hasMore) {
          fetchFeed(false);
        }
      },
      { threshold: 0.2, rootMargin: '200px' }
    );

    const currentTarget = observerTarget.current;
    if (currentTarget) {
      observer.observe(currentTarget);
    }

    return () => {
      if (currentTarget) observer.unobserve(currentTarget);
    };
  }, [fetchFeed, loading, loadingMore, hasMore]);

  const filteredPosts = posts.filter((post) => {
    if (filter === 'all') return true;
    if (filter === 'youtube') return post.source.toLowerCase() === 'youtube';
    if (filter === 'reddit') return post.source.toLowerCase() === 'reddit';
    if (filter === 'news') return post.source.toLowerCase() === 'google' || post.source.toLowerCase() === 'news';
    return true;
  });

  return (
    <div className="max-w-2xl mx-auto py-6 sm:py-8 px-2 sm:px-0">
      {/* Header with Title and Filter Pills */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 border-b border-[#3A332B] pb-5">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-[#F2EDE4] tracking-tight flex items-center gap-2">
            <Flame className="w-5 h-5 text-[#FF4B2B]" />
            Cultural Feed
          </h2>
          <p className="text-xs text-[#8C857A] mt-1">
            Real-time discussions, video breakdowns, and reviews from the global community
          </p>
        </div>

        {/* Source Filter Switcher */}
        <div className="flex items-center gap-1.5 bg-[#181512] p-1 rounded-[10px] border border-[#3A332B] self-start sm:self-auto">
          {[
            { id: 'all', label: 'All' },
            { id: 'youtube', label: 'Videos' },
            { id: 'reddit', label: 'Discussions' },
            { id: 'news', label: 'Articles' },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setFilter(item.id as any)}
              className={`px-3 py-1 rounded-[7px] text-[11px] font-bold tracking-wide transition-all cursor-pointer ${
                filter === item.id
                  ? 'bg-[#FF4B2B] text-[#0B0A09] shadow-sm'
                  : 'text-[#8C857A] hover:text-[#F2EDE4]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="bg-[#181512] border border-[#3A332B] rounded-2xl overflow-hidden p-5 space-y-4 animate-pulse">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-[#26201B]" />
                <div className="space-y-1.5 flex-1">
                  <div className="h-3 bg-[#26201B] rounded-md w-28" />
                  <div className="h-2.5 bg-[#26201B] rounded-md w-20" />
                </div>
              </div>
              <div className="h-4 bg-[#26201B] rounded-md w-full" />
              <div className="h-4 bg-[#26201B] rounded-md w-4/5" />
              <div className="h-44 bg-[#26201B] rounded-xl" />
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="text-center py-16 bg-[#181512] border border-[#3A332B] rounded-2xl">
          <MessageCircle className="w-8 h-8 text-[#8C857A] mx-auto mb-3" />
          <p className="text-sm text-[#8C857A]">{error}</p>
          <button
            onClick={() => fetchFeed(true)}
            className="mt-3 px-4 py-2 bg-[#FF4B2B] text-[#0B0A09] text-xs font-bold rounded-lg hover:bg-[#ff6245] transition-colors cursor-pointer"
          >
            Retry
          </button>
        </div>
      ) : filteredPosts.length > 0 ? (
        <div className="space-y-4 animate-fadeIn">
          {filteredPosts.map((post) => (
            <FeedCard key={post.id} post={post} />
          ))}

          {/* Infinite Scroll Sentinel & Indicator */}
          <div ref={observerTarget} className="py-6 flex justify-center items-center">
            {loadingMore ? (
              <div className="flex items-center gap-2 text-xs text-[#8C857A] font-mono">
                <div className="w-4 h-4 rounded-full border-2 border-t-[#FF4B2B] border-[#3A332B] animate-spin" />
                <span>Loading more threads...</span>
              </div>
            ) : hasMore ? (
              <div className="h-10 text-[11px] text-[#8C857A]/50 flex items-center justify-center">
                Scroll for more culture threads
              </div>
            ) : (
              <span className="text-xs text-[#8C857A]/60 font-mono">You’ve caught up with the cultural timeline.</span>
            )}
          </div>
        </div>
      ) : (
        <div className="text-center py-16 bg-[#181512] border border-[#3A332B] rounded-2xl">
          <Flame className="w-8 h-8 text-[#FF4B2B]/40 mx-auto mb-3" />
          <h3 className="text-sm font-bold text-[#F2EDE4]">No threads for this filter</h3>
          <p className="text-xs text-[#8C857A] mt-1 max-w-xs mx-auto">
            Try switching back to &apos;All&apos; to view all real-time culture updates.
          </p>
          <button
            onClick={() => setFilter('all')}
            className="mt-3 px-3 py-1.5 bg-[#FF4B2B] text-[#0B0A09] text-xs font-bold rounded-md"
          >
            Show All
          </button>
        </div>
      )}
    </div>
  );
}
