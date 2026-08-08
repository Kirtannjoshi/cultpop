import { SutraPost } from '@/types/sutra';
import { scraperService, ScrapedResult } from './scraper';

interface Movie {
    id: number;
    title: string;
    release_date?: string;
}

class SutraService {
    async fetchFeed(movie?: Movie, filter: string = 'all'): Promise<SutraPost[]> {
        try {
            let results: ScrapedResult[] = [];

            if (movie) {
                results = await scraperService.searchWeb(movie.title, 'all');
            } else {
                results = await scraperService.getTrendingTopics();
            }

            const posts: SutraPost[] = results.map(result => this.transformToPost(result, movie));

            if (filter !== 'all') {
                return posts.filter(p => p.type === filter || (filter === 'videos' && p.type === 'video') || (filter === 'news' && p.type === 'article'));
            }

            return posts;
        } catch (error) {
            console.error('Error fetching Sutra feed:', error);
            return [];
        }
    }

    private transformToPost(result: ScrapedResult, movie?: Movie): SutraPost {
        const basePost = {
            id: result.id,
            timestamp: this.formatTimestamp(result.timestamp),
            likes: result.score || Math.floor(Math.random() * 500),
            comments: result.comments || Math.floor(Math.random() * 50),
            shares: Math.floor(Math.random() * 100),
            tags: movie ? ['#' + movie.title.replace(/\s+/g, ''), '#' + result.source] : ['#trending', '#' + result.source],
        };

        const randomType = Math.random();

        if (result.source === 'youtube' && (result.title?.toLowerCase().includes('explained') || result.title?.toLowerCase().includes('breakdown') || randomType > 0.8)) {
            return {
                ...basePost,
                source: 'youtube',
                type: 'video',
                url: result.url || '',
                author: 'Film Analysis',
                content: result.title || `Ending Explained: ${movie?.title}`,
                videoId: result.videoId,
                domain: 'youtube.com',
                tags: [...basePost.tags, '#breakdown', '#analysis']
            };
        }

        if (randomType < 0.2) {
            return {
                ...basePost,
                source: 'reddit',
                type: 'image',
                url: result.url || '',
                author: 'MemeLord',
                content: result.title || `When you watch ${movie?.title} for the first time`,
                domain: 'reddit.com',
                tags: [...basePost.tags, '#meme', '#funny']
            };
        }

        if (randomType > 0.2 && randomType < 0.4) {
            return {
                ...basePost,
                source: 'deviantart',
                type: 'image',
                url: result.url || '',
                author: 'ArtStation',
                content: result.title || `${movie?.title} Concept Art`,
                domain: 'artstation.com',
                tags: [...basePost.tags, '#fanart', '#design']
            };
        }

        if (result.source === 'youtube') {
            return {
                ...basePost,
                source: 'youtube',
                type: 'video',
                url: result.url || '',
                author: 'YouTube',
                content: result.title || 'Video',
                videoId: result.videoId,
                domain: 'youtube.com'
            };
        }

        if (result.source === 'reddit') {
            return {
                ...basePost,
                source: 'reddit',
                type: 'discussion',
                url: result.url || '',
                author: result.author || 'u/unknown',
                content: result.title || 'Discussion',
                domain: 'reddit.com'
            };
        }

        if (result.source === 'news') {
            return {
                ...basePost,
                source: 'google',
                type: 'article',
                url: result.url || '',
                author: result.author || 'Google News',
                content: result.title || 'News Article',
                domain: 'news.google.com'
            };
        }

        return {
            ...basePost,
            source: 'twitter',
            type: 'discussion',
            url: result.url || '',
            author: 'Web',
            content: result.title || 'Content',
            domain: 'web'
        };
    }

    private formatTimestamp(isoString?: string): string {
        if (!isoString) return 'Just now';
        const date = new Date(isoString);
        const now = new Date();
        const diff = (now.getTime() - date.getTime()) / 1000;

        if (diff < 60) return 'Just now';
        if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
        if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
        return `${Math.floor(diff / 86400)}d ago`;
    }

    getTrailerId(title: string): string {
        const trailerMap: Record<string, string> = {
            'Inception': 'YoHD9XEInc0',
            'Interstellar': 'zSWdZVtXT7E',
            'The Dark Knight': 'EXeTwQWrcwY',
            'Dune': 'n9xhJrPXop4',
            'Oppenheimer': 'uYPbbksJxIg',
            'Blade Runner 2049': 'gCcx85zbxz4'
        };
        return trailerMap[title] || '';
    }
}

export const sutraService = new SutraService();
