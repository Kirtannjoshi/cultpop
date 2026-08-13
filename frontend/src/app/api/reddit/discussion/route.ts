import { NextRequest, NextResponse } from 'next/server';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const title = searchParams.get('title');

  if (!title) {
    return NextResponse.json({ error: 'Title is required' }, { status: 400 });
  }

  try {
    const query = encodeURIComponent(`${title} movie discussion`);
    const redditUrl = `https://www.reddit.com/search.json?q=${query}&sort=relevance&limit=5`;
    
    const response = await fetch(redditUrl, {
      headers: {
        'User-Agent': 'web:cultpop:v1.0'
      }
    });

    if (!response.ok) {
      throw new Error(`Reddit API responded with status ${response.status}`);
    }

    const json = await response.json();
    const threads = json.data?.children?.map((child: any) => ({
      id: child.data.id,
      title: child.data.title,
      permalink: child.data.permalink,
      score: child.data.score,
      num_comments: child.data.num_comments
    })) || [];

    return NextResponse.json(threads);
  } catch (error) {
    console.error('Error fetching Reddit discussions:', error);
    return NextResponse.json({ error: 'Failed to fetch Reddit discussions' }, { status: 500 });
  }
}
