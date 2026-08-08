import { AvailabilityData } from '@/types/sutra';
import { API_URL } from '../config';

export interface ScrapedResult {
    source: 'reddit' | 'news' | 'youtube' | 'deviantart';
    id: string;
    title?: string;
    url?: string;
    author?: string;
    score?: number;
    comments?: number;
    image?: string;
    timestamp?: string;
    subreddit?: string;
    videoId?: string;
    thumbnail?: string;
}

class ScraperService {
    private readonly BACKEND_URL = `${API_URL}/api/scraper`;

    async searchWeb(query: string, type: 'all' | 'reddit' | 'news' | 'youtube' | 'art' = 'all'): Promise<ScrapedResult[]> {
        try {
            const res = await fetch(`${this.BACKEND_URL}/feed?title=${encodeURIComponent(query)}`);
            if (!res.ok) throw new Error('Failed to fetch feed from backend scraper');
            const data = await res.json();
            return data;
        } catch (e) {
            console.error('Error fetching feed from backend scraper:', e);
            return [];
        }
    }

    async getTrendingTopics(): Promise<ScrapedResult[]> {
        return this.searchWeb('trending');
    }

    async getAvailability(imdbId: string, title: string, year: string, country: string = 'US', isTv: boolean = false): Promise<AvailabilityData> {
        try {
            const mediaType = isTv ? 'tv' : 'movie';
            const res = await fetch(`${this.BACKEND_URL}/availability?title=${encodeURIComponent(title)}&year=${year}&id=${imdbId}&country=${country}&mediaType=${mediaType}`);
            if (!res.ok) throw new Error('Failed to fetch availability from backend');
            const data = await res.json();
            return data;
        } catch (e) {
            console.error('Error fetching availability from backend scraper:', e);
            return {
                imdbId,
                platforms: [],
                cached: false
            };
        }
    }


    async getTrailerId(title: string, year: string): Promise<string | null> {
        try {
            const results = await this.searchWeb(title);
            const youtubeVideo = results.find(r => r.source === 'youtube');
            return youtubeVideo?.videoId || null;
        } catch (error) {
            console.error('Error fetching trailer ID:', error);
            return null;
        }
    }

    async getFanArt(query: string): Promise<string[]> {
        try {
            const results = await this.searchWeb(query);
            return results
                .filter(r => r.source === 'deviantart')
                .map(r => r.url || '')
                .filter(url => url);
        } catch (error) {
            console.error('Error fetching fan art:', error);
            return [];
        }
    }
}

export const scraperService = new ScraperService();
