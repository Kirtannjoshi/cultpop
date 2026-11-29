import { NextRequest, NextResponse } from 'next/server';
import { ObjectId } from 'mongodb';
import { scraperService } from '@/lib/services/scraper';
import { SutraPost, SutraSource, SutraPostType } from '@/types/sutra';
import { sutraService } from '@/lib/services/sutra';
import { resolveSessionUser } from '@/lib/auth/resolveSessionUser';

export const dynamic = 'force-dynamic';

function getRandomElements<T>(arr: T[], num: number): T[] {
  const shuffled = [...arr].sort(() => 0.5 - Math.random());
  return shuffled.slice(0, num);
}

export async function GET(req: NextRequest) {
  try {
    let userTags: string[] = [];

    try {
      const auth = await resolveSessionUser(req);
      if (auth) {
        const { db, user, userIdStr } = auth;
        const userIdMatch = ObjectId.isValid(userIdStr)
          ? { $in: [userIdStr, new ObjectId(userIdStr)] }
          : userIdStr;

        const [unifiedLogs, diaries, watchlist] = await Promise.all([
          db.collection('entertainmentlogs').find({ userId: userIdMatch }).sort({ loggedAt: -1 }).limit(12).toArray().catch(() => []),
          db.collection('diaries').find({ userId: userIdMatch }).sort({ watchedAt: -1 }).limit(8).toArray().catch(() => []),
          db.collection('watchlists').find({ userId: userIdMatch }).sort({ addedAt: -1 }).limit(8).toArray().catch(() => []),
        ]);

        const loggedTitles = Array.from(
          new Set([
            ...unifiedLogs.map((l: any) => String(l.title || '')).filter(Boolean),
            ...diaries.map((d: any) => String(d.title || '')).filter(Boolean),
          ])
        );
        const watchlistTitles = watchlist.map((w: any) => String(w.title || '')).filter(Boolean);
        const artistNames = Array.isArray(user.followedArtists)
          ? user.followedArtists.map((a: any) => String(a?.name || '')).filter(Boolean)
          : [];

        userTags = Array.from(
          new Set([
            ...getRandomElements(loggedTitles, 2),
            ...getRandomElements(watchlistTitles, 1),
            ...getRandomElements(artistNames, 1),
          ])
        );
      }
    } catch (err) {
      console.warn('Failed to fetch user profile for personalized feed, falling back', err);
    }

    if (userTags.length === 0) {
      userTags = ['Cinema', 'Pop Culture', 'Music'];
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
            domain: 'youtube.com'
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
            domain: 'reddit.com'
          } satisfies SutraPost;
        }

        return {
          ...basePost,
          source: 'google',
          type,
          url: result.url || '',
          author: result.author || 'News',
          content: result.title || 'Content',
          domain: 'web'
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
