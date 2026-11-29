import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const artist = request.nextUrl.searchParams.get('artist')?.trim() || '';
    const city = request.nextUrl.searchParams.get('city')?.trim() || '';
    const tmKey = process.env.TICKETMASTER_API_KEY;

    let liveEvents: any[] = [];
    if (tmKey && artist) {
      const params = new URLSearchParams({
        apikey: tmKey,
        keyword: artist,
        classificationName: 'music',
        size: '12',
      });
      if (city) params.set('city', city);

      const res = await fetch(
        `https://app.ticketmaster.com/discovery/v2/events.json?${params.toString()}`,
        { next: { revalidate: 1800 } }
      ).catch(() => null);

      if (res?.ok) {
        const data = await res.json();
        liveEvents = (data?._embedded?.events || []).map((ev: any) => ({
          id: ev.id,
          name: ev.name,
          date: ev.dates?.start?.localDate || '',
          venue: ev._embedded?.venues?.[0]?.name || '',
          city: ev._embedded?.venues?.[0]?.city?.name || '',
          country: ev._embedded?.venues?.[0]?.country?.name || '',
          ticketUrl: ev.url,
          source: 'Ticketmaster',
        }));
      }
    }

    const q = encodeURIComponent([artist, city].filter(Boolean).join(' '));
    const artistSlug = encodeURIComponent(artist || 'live music');

    const officialLinks = [
      {
        provider: 'Ticketmaster',
        label: 'Search official tickets on Ticketmaster',
        url: `https://www.ticketmaster.com/search?q=${q || artistSlug}`,
      },
      {
        provider: 'Bandsintown',
        label: 'View tour dates on Bandsintown',
        url: `https://www.bandsintown.com/search?query=${q || artistSlug}`,
      },
      {
        provider: 'Songkick',
        label: 'Check upcoming concerts on Songkick',
        url: `https://www.songkick.com/search?query=${q || artistSlug}`,
      },
    ];

    return NextResponse.json({
      artist,
      city,
      liveEvents,
      officialLinks,
    });
  } catch (err: any) {
    console.error('[GET /api/music/concerts]', err?.message);
    return NextResponse.json({ error: 'Failed to load concert discovery' }, { status: 500 });
  }
}

