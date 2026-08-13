import { NextRequest, NextResponse } from 'next/server';
import { scraperService } from '@/lib/services/scraper';
import { SutraPost, SutraSource, SutraPostType } from '@/types/sutra';
import { sutraService } from '@/lib/services/sutra';

function getRandomElements<T>(arr: T[], num: number): T[] {
  const shuffled = [...arr].sort(() => 0.5 - Math.random());
  return shuffled.slice(0, num);
}

// In a real app we'd decode the JWT and fetch from DB. 
// For this mock we will just use the standard backend URL to fetch the user profile if possible, 
// or default to some general trending queries if no token is provided.
export async function GET(req: NextRequest) {
  try {
    const authHeader = req.headers.get('authorization');
    let userTags: string[] = [];
    
    // We will attempt to fetch user preferences if token is provided.
    if (authHeader) {
      try {
        // We'll mock the extraction here for speed, or we can use the backend `/api/auth/me`
        const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';
        const meRes = await fetch(`${apiUrl}/api/auth/me`, {
          headers: { 'Authorization': authHeader }
        });
        
        if (meRes.ok) {
          const user = await meRes.json();
          const movies = (user.watchedMovies?.map((m: any) => String(m.title)) || []) as string[];
          const actors = (user.followedActors?.map((a: any) => String(a.name)) || []) as string[];
          const watchlist = (user.watchlist?.map((m: any) => String(m.title)) || []) as string[];

          // Sample 2 watched movies, 1 watchlist movie, and 1 followed actor
          const sampledMovies = getRandomElements(movies, 2);
          const sampledWatchlist = getRandomElements(watchlist, 1);
          const sampledActors = getRandomElements(actors, 1);

          userTags = [...sampledMovies, ...sampledWatchlist, ...sampledActors];
        }
      } catch (err) {
        console.warn('Failed to fetch user profile for personalized feed, falling back', err);
      }
    }

    if (userTags.length === 0) {
      // Fallback if not logged in or no history
      userTags = ['Movies', 'Pop Culture'];
    }

    let allPosts: SutraPost[] = [];

    // For each tag, search the web via scraperService
    for (const tag of userTags) {
      const results = await scraperService.searchWeb(tag, 'all');
      
      // We will use SutraService's transform method to format these, but since it's a private method,
      // we can do a quick manual map or modify sutraService to expose it. For now, let's map it manually 
      // utilizing the same logic as sutraService so it renders perfectly in FeedCard.
      
      const mapped: SutraPost[] = results.slice(0, 5).map(result => {
        const basePost = {
          id: `${result.id}${Math.random().toString()}`,
          timestamp: 'Just now',
          likes: result.score || Math.floor(Math.random() * 500),
          comments: result.comments || Math.floor(Math.random() * 50),
          shares: Math.floor(Math.random() * 100),
          tags: ['#' + tag.replace(/\s+/g, ''), '#' + result.source],
          domain: 'web'
        };

        const source = (result.source as SutraSource) || 'google';
        const type = (source === 'youtube' ? 'video' : source === 'reddit' ? 'discussion' : 'article') as SutraPostType;

        if (source === 'youtube') {
          return {
            ...basePost,
            source,
            type,
            url: result.url || '',
            author: 'YouTube',
            content: result.title || 'Video',
            videoId: result.videoId,
            image: result.image || result.thumbnail || undefined,
            domain: 'youtube.com',
            tags: ['#youtube', '#' + tag.replace(/\s+/g, '')]
          } satisfies SutraPost;
        }

        if (source === 'reddit') {
          return {
            ...basePost,
            source,
            type,
            url: result.url || '',
            author: result.author || 'u/unknown',
            content: result.title || 'Discussion',
            image: result.image || result.thumbnail || undefined,
            domain: result.subreddit ? `r/${result.subreddit}` : 'reddit.com',
            tags: [
              ...(result.subreddit ? [`r/${result.subreddit}`] : []),
              '#' + tag.replace(/\s+/g, '')
            ]
          } satisfies SutraPost;
        }

        let domainName = 'web';
        if (result.url) {
          try {
            domainName = new URL(result.url).hostname.replace('www.', '');
          } catch {}
        }

        return {
          ...basePost,
          source: 'google',
          type,
          url: result.url || '',
          author: result.author || 'News',
          content: result.title || 'Content',
          image: result.image || result.thumbnail || undefined,
          domain: domainName,
          tags: ['#news', '#' + tag.replace(/\s+/g, '')]
        } satisfies SutraPost;
      });

      allPosts = [...allPosts, ...mapped];
    }

    // Shuffle final results so it looks like a unified timeline
    allPosts = allPosts.sort(() => 0.5 - Math.random());

    return NextResponse.json(allPosts);
  } catch (error) {
    console.error('Error in personalized feed API:', error);
    return NextResponse.json({ error: 'Failed to generate feed' }, { status: 500 });
  }
}
