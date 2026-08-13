'use client';

import { useState, useEffect } from 'react';
import { Globe, ExternalLink, MessageCircle, Newspaper, Film, Eye, ArrowBigUp, ArrowBigDown, Share2, Bookmark } from 'lucide-react';
import { sutraService } from '@/lib/services/sutra';
import { SutraPost } from '@/types/sutra';
import { FeedCard } from './FeedCard';

interface Movie {
    id: number;
    title: string;
    release_date?: string;
}

interface SutraFeedProps {
    movie: Movie;
}

export default function SutraFeed({ movie }: SutraFeedProps) {
    const [filter, setFilter] = useState<'all' | 'videos' | 'announcements' | 'art'>('all');
    const [feedItems, setFeedItems] = useState<SutraPost[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchFeed = async () => {
            setLoading(true);
            try {
                const items = await sutraService.fetchFeed(movie, 'all');
                setFeedItems(items);
            } catch (error) {
                console.error("Failed to fetch feed:", error);
            } finally {
                setLoading(false);
            }
        };

        fetchFeed();
    }, [movie]);

    const filteredItems = feedItems.filter(item => {
        if (filter === 'all') return true;
        if (filter === 'videos') return item.source === 'youtube';
        if (filter === 'art') return item.source === 'deviantart';
        if (filter === 'announcements') return item.source === 'reddit' || item.source === 'google';
        return true;
    });

    return (
        <div className="space-y-6 animate-fadeIn">
            {/* Header & Filters */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/5 pb-4">
                <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-[#E8FF00] flex items-center justify-center shadow-lg relative overflow-hidden">
                        <Globe className="w-4 h-4 text-black relative z-10" />
                    </div>
                    <div>
                        <h2 className="text-lg font-bold text-white leading-none">Updates</h2>
                        <span className="text-[10px] text-white/40">Real-time culture threads</span>
                    </div>
                </div>
                <div className="flex flex-wrap gap-1 text-[11px] font-medium text-gray-400 bg-black/40 p-1 rounded-lg border border-white/5">
                    {(['all', 'videos', 'announcements', 'art'] as const).map((f) => (
                        <button
                            key={f}
                            onClick={() => setFilter(f)}
                            className={`px-3 py-1.5 rounded cursor-pointer transition-all duration-300 capitalize ${
                                filter === f
                                    ? 'bg-white/10 text-white shadow-sm border border-white/10'
                                    : 'hover:bg-white/5 hover:text-white border border-transparent'
                            }`}
                        >
                            {f === 'art' ? 'Concept Art' : f}
                        </button>
                    ))}
                </div>
            </div>

            {/* Feed List (Single Column Doomscroller) */}
            {loading ? (
                <div className="flex flex-col gap-6 max-w-2xl mx-auto pb-10">
                    {[1, 2, 3].map((i) => (
                        <div key={i} className="bg-[#181818] border border-white/5 rounded-lg h-36 animate-pulse p-4 flex flex-col gap-3">
                            <div className="flex items-center gap-2">
                                <div className="w-5 h-5 rounded-full bg-white/5" />
                                <div className="h-3 w-24 bg-white/5 rounded" />
                            </div>
                            <div className="h-4 w-3/4 bg-white/5 rounded" />
                            <div className="h-3 w-1/2 bg-white/5 rounded" />
                        </div>
                    ))}
                </div>
            ) : filteredItems.length > 0 ? (
                <div className="flex flex-col gap-6 max-w-2xl mx-auto pb-10">
                    {filteredItems.map((post) => (
                        <FeedCard key={post.id} post={post} />
                    ))}
                </div>
            ) : (
                <div className="text-center py-16 text-gray-500 bg-white/5 border border-white/10 rounded">
                    <p className="text-xs tracking-wide">No updates found for this movie.</p>
                </div>
            )}
        </div>
    );
}

