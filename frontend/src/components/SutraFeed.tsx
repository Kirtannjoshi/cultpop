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
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
                <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-[8px] bg-[var(--accent)] flex items-center justify-center shrink-0">
                        <Globe className="w-4 h-4 text-[var(--accent-foreground)]" strokeWidth={1.5} />
                    </div>
                    <div>
                        <h2 className="text-lg font-medium text-[var(--text-primary)] font-display leading-none">Updates</h2>
                        <span className="text-xs text-[var(--text-muted)]">Real-time culture threads</span>
                    </div>
                </div>
                <div className="flex flex-wrap gap-1 text-xs font-medium text-[var(--text-secondary)] bg-[var(--surface)] p-1 rounded-[8px] border border-[var(--border-subtle)]">
                    {(['all', 'videos', 'announcements', 'art'] as const).map((f) => (
                        <button
                            key={f}
                            onClick={() => setFilter(f)}
                            className={`px-3 py-1.5 rounded-[6px] cursor-pointer transition-colors duration-150 capitalize ${
                                filter === f
                                    ? 'bg-[var(--surface-elevated)] text-[var(--text-primary)] border border-[var(--border-subtle)]'
                                    : 'hover:bg-[var(--surface-elevated)]/60 hover:text-[var(--text-primary)] border border-transparent'
                            }`}
                        >
                            {f === 'art' ? 'Concept Art' : f}
                        </button>
                    ))}
                </div>
            </div>

            {/* Feed List */}
            {loading ? (
                <div className="flex flex-col gap-6 max-w-2xl mx-auto pb-10">
                    {[1, 2, 3].map((i) => (
                        <div key={i} className="bg-[var(--surface)] border border-[var(--border-subtle)] rounded-[12px] h-36 p-4 flex flex-col gap-3">
                            <div className="flex items-center gap-2">
                                <div className="w-5 h-5 rounded-full bg-[var(--surface-elevated)]" />
                                <div className="h-3 w-24 bg-[var(--surface-elevated)] rounded" />
                            </div>
                            <div className="h-4 w-3/4 bg-[var(--surface-elevated)] rounded" />
                            <div className="h-3 w-1/2 bg-[var(--surface-elevated)] rounded" />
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
                <div className="text-center py-16 text-[var(--text-muted)] bg-[var(--surface)] border border-[var(--border-subtle)] rounded-[12px]">
                    <p className="text-xs">No updates found for this movie.</p>
                </div>
            )}
        </div>
    );
}

