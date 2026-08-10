import { NextRequest, NextResponse } from 'next/server';

// GET /api/youtube/music?artist=ArtistName
export async function GET(req: NextRequest) {
  const artist = req.nextUrl.searchParams.get('artist');
  if (!artist) {
    return NextResponse.json({ error: 'artist param required' }, { status: 400 });
  }

  const apiKey = process.env.YOUTUBE_API_KEY;
  if (!apiKey) {
    // Fallback: return a YouTube Music search deep-link without API key
    return NextResponse.json({
      searchUrl: `https://music.youtube.com/search?q=${encodeURIComponent(artist)}`,
      videos: [],
    });
  }

  try {
    const url = new URL('https://www.googleapis.com/youtube/v3/search');
    url.searchParams.set('part', 'snippet');
    url.searchParams.set('q', `${artist} official music`);
    url.searchParams.set('type', 'video');
    url.searchParams.set('videoCategoryId', '10'); // Music category
    url.searchParams.set('maxResults', '5');
    url.searchParams.set('key', apiKey);

    const res = await fetch(url.toString(), { cache: 'no-store' });
    if (!res.ok) {
      throw new Error(`YouTube API error: ${res.status}`);
    }

    const data = await res.json();
    const videos = (data.items || []).map((item: any) => ({
      videoId: item.id?.videoId,
      title: item.snippet?.title,
      thumbnail: item.snippet?.thumbnails?.medium?.url,
      channelTitle: item.snippet?.channelTitle,
      url: `https://www.youtube.com/watch?v=${item.id?.videoId}`,
      ytMusicUrl: `https://music.youtube.com/watch?v=${item.id?.videoId}`,
    }));

    return NextResponse.json({
      searchUrl: `https://music.youtube.com/search?q=${encodeURIComponent(artist)}`,
      videos,
    });
  } catch (err: any) {
    console.error('[YouTube Music API]', err.message);
    return NextResponse.json({
      searchUrl: `https://music.youtube.com/search?q=${encodeURIComponent(artist)}`,
      videos: [],
    });
  }
}
