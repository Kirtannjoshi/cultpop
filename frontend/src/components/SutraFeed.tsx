'use client';

import { useState, useEffect } from 'react';
import { Globe, ExternalLink, MessageCircle, Newspaper, Film, Eye, ArrowBigUp, ArrowBigDown, Share2, Bookmark } from 'lucide-react';
import { sutraService } from '@/lib/services/sutra';
import { SutraPost } from '@/types/sutra';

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
                        <h2 className="text-lg font-bold text-white leading-none">Feed</h2>
                        <span className="text-[10px] text-white/40">Real-time pop culture feed</span>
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

function FeedCard({ post }: { post: SutraPost }) {
    const [score, setScore] = useState(() => {
        if ((post as any).score) return (post as any).score;
        return Math.floor(Math.random() * 200) + 15;
    });
    const [userVote, setUserVote] = useState<'up' | 'down' | null>(null);
    const [isBookmarked, setIsBookmarked] = useState(false);

    const handleUpvote = () => {
        if (userVote === 'up') {
            setUserVote(null);
            setScore((prev: number) => prev - 1);
        } else {
            setScore((prev: number) => prev + (userVote === 'down' ? 2 : 1));
            setUserVote('up');
        }
    };

    const handleDownvote = () => {
        if (userVote === 'down') {
            setUserVote(null);
            setScore((prev: number) => prev + 1);
        } else {
            setScore((prev: number) => prev - (userVote === 'up' ? 2 : 1));
            setUserVote('down');
        }
    };

    const getSourceLabel = () => {
        switch (post.source) {
            case 'youtube': return 'y/youtube';
            case 'reddit': return 'r/movies';
            case 'google': return 'n/googlenews';
            case 'deviantart': return 'a/deviantart';
            default: return 'c/cultpop';
        }
    };

    return (
        <div className="bg-[#181818] border border-white/5 hover:border-[#E8FF00]/25 rounded-lg flex overflow-hidden group shadow-xl hover:shadow-[#E8FF00]/5 hover:shadow-2xl transition-all duration-300">
            {/* Left side voting gutter (desktop only, hidden on mobile) */}
            <div className="hidden sm:flex flex-col items-center gap-1.5 p-3.5 bg-black/20 border-r border-white/5 w-11 flex-shrink-0">
                <button
                    onClick={handleUpvote}
                    className={`p-1 rounded hover:bg-white/5 transition-colors cursor-pointer ${
                        userVote === 'up' ? 'text-[#FF4500]' : 'text-gray-500'
                    }`}
                >
                    <ArrowBigUp className="w-5 h-5 fill-current" />
                </button>
                <span className={`text-xs font-bold ${
                    userVote === 'up' ? 'text-[#FF4500]' : userVote === 'down' ? 'text-[#7193FF]' : 'text-gray-300'
                }`}>
                    {score}
                </span>
                <button
                    onClick={handleDownvote}
                    className={`p-1 rounded hover:bg-white/5 transition-colors cursor-pointer ${
                        userVote === 'down' ? 'text-[#7193FF]' : 'text-gray-500'
                    }`}
                >
                    <ArrowBigDown className="w-5 h-5 fill-current" />
                </button>
            </div>

            {/* Right side content container */}
            <div className="flex-grow flex flex-col justify-between p-4 gap-3.5 min-w-0">
                {/* Header info */}
                <div className="flex items-center justify-between gap-2 text-[10px] text-gray-500">
                    <div className="flex items-center gap-1.5">
                        <BrandIcon source={post.source} className="w-3.5 h-3.5" />
                        <span className="font-bold text-gray-300 hover:underline cursor-pointer">{getSourceLabel()}</span>
                        <span>•</span>
                        <span className="opacity-75">{post.author || 'Anonymous'}</span>
                        <span>•</span>
                        <span className="opacity-75">{post.timestamp}</span>
                    </div>
                    <a href={post.url} target="_blank" rel="noopener noreferrer" className="opacity-50 hover:opacity-100 hover:text-[#E8FF00] transition-all">
                        <ExternalLink className="w-3 h-3" />
                    </a>
                </div>

                {/* Post Title */}
                <div>
                    <a
                        href={post.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm font-bold text-white hover:text-[#E8FF00] transition-colors leading-snug block line-clamp-3"
                    >
                        {post.content}
                    </a>
                </div>

                {/* Media Body */}
                {post.source === 'youtube' && (
                    <div className="relative aspect-video w-full rounded bg-black overflow-hidden border border-white/5">
                        {post.videoId ? (
                            <iframe
                                src={`https://www.youtube.com/embed/${post.videoId}?autoplay=0&rel=0`}
                                title={post.content}
                                className="absolute inset-0 w-full h-full border-none"
                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                allowFullScreen
                                loading="lazy"
                            />
                        ) : (
                            <iframe
                                src={`https://www.youtube.com/embed?listType=search&list=${encodeURIComponent(post.content + ' breakdown')}`}
                                title={post.content}
                                className="absolute inset-0 w-full h-full border-none"
                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                allowFullScreen
                                loading="lazy"
                            />
                        )}
                    </div>
                )}

                {post.source === 'deviantart' && (
                    <div className="relative aspect-video w-full rounded bg-black/40 overflow-hidden border border-white/5 group-hover:border-white/10 transition-colors">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                            src={post.url}
                            alt={post.content}
                            className="w-full h-full object-cover cursor-pointer hover:scale-[1.01] transition-transform duration-500"
                            loading="lazy"
                            onClick={() => window.open(post.url, '_blank')}
                        />
                    </div>
                )}

                {/* Footer action bar */}
                <div className="flex items-center justify-between border-t border-white/5 pt-2.5 mt-1 text-[11px] font-bold text-gray-500">
                    <div className="flex items-center gap-4">
                        <a
                            href={post.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-1.5 hover:bg-white/5 px-2 py-1 rounded transition-colors"
                        >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>{post.comments !== undefined ? `${post.comments} comments` : `${Math.floor(Math.random() * 30) + 5} comments`}</span>
                        </a>
                        <button
                            onClick={() => {
                                navigator.clipboard.writeText(post.url);
                                alert('Link copied to clipboard!');
                            }}
                            className="flex items-center gap-1.5 hover:bg-white/5 px-2 py-1 rounded transition-colors cursor-pointer"
                        >
                            <Share2 className="w-3.5 h-3.5" />
                            <span>Share</span>
                        </button>
                        <button
                            onClick={() => setIsBookmarked(!isBookmarked)}
                            className={`flex items-center gap-1.5 hover:bg-white/5 px-2 py-1 rounded transition-colors cursor-pointer ${
                                isBookmarked ? 'text-[#E8FF00]' : ''
                            }`}
                        >
                            <Bookmark className="w-3.5 h-3.5 fill-current" />
                            <span>{isBookmarked ? 'Saved' : 'Save'}</span>
                        </button>
                    </div>

                    {/* Source label */}
                    <div className="text-[10px] text-gray-600 font-semibold uppercase tracking-wider">
                        via {post.source}
                    </div>
                </div>
            </div>
        </div>
    );
}

function BrandIcon({ source, className }: { source: string; className?: string }) {
    switch (source.toLowerCase()) {
        case 'youtube':
            return (
                <svg className={className} viewBox="0 0 24 24" fill="currentColor" style={{ color: '#FF0000' }}>
                    <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
                </svg>
            );
        case 'reddit':
            return <MessageCircle className={className} style={{ color: '#FF4500' }} />;
        case 'google':
        case 'news':
            return <Newspaper className={className} style={{ color: '#4285F4' }} />;
        case 'letterboxd':
            return <Film className={className} style={{ color: '#00E054' }} />;
        default:
            return <Globe className={className} />;
    }
}
