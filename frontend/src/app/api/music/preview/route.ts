import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

function cleanQueryPart(val: string): string {
  return val
    .replace(/\([^)]*\)/g, ' ')
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/\b(feat\.?|ft\.?|with)\b.*/i, '')
    .replace(/[,&/]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const itunesId = searchParams.get('itunesId')?.trim() || '';
  const rawTitle = searchParams.get('title')?.trim() || '';
  const rawArtist = searchParams.get('artist')?.trim() || '';

  // 1. Direct iTunes lookup by ID
  if (itunesId && /^\d+$/.test(itunesId)) {
    try {
      const res = await fetch(
        `https://itunes.apple.com/lookup?id=${encodeURIComponent(itunesId)}&entity=song&limit=5`,
        { next: { revalidate: 3600 } }
      );
      if (res.ok) {
        const data = await res.json();
        const hit =
          data.results?.find((r: any) => r.wrapperType === 'track' && r.previewUrl) ||
          data.results?.find((r: any) => r.previewUrl);
        if (hit?.previewUrl) {
          return NextResponse.json({
            previewUrl: hit.previewUrl,
            title: hit.trackName || rawTitle,
            artist: hit.artistName || rawArtist,
            artwork: hit.artworkUrl100 || '',
            source: 'itunes-lookup',
          });
        }
      }
    } catch {}
  }

  const cleanTitle = cleanQueryPart(rawTitle);
  const cleanArtist = cleanQueryPart(rawArtist);
  const term = `${cleanTitle} ${cleanArtist}`.trim() || rawTitle;

  if (!term) {
    return NextResponse.json({ previewUrl: null }, { status: 400 });
  }

  // 2. iTunes search fallback (US + IN storefronts)
  for (const country of ['us', 'in']) {
    try {
      const res = await fetch(
        `https://itunes.apple.com/search?term=${encodeURIComponent(term)}&entity=song&country=${country}&limit=5`,
        { next: { revalidate: 3600 } }
      );
      if (res.ok) {
        const data = await res.json();
        const hit = data.results?.find((r: any) => r.previewUrl);
        if (hit?.previewUrl) {
          return NextResponse.json({
            previewUrl: hit.previewUrl,
            title: hit.trackName || rawTitle,
            artist: hit.artistName || rawArtist,
            artwork: hit.artworkUrl100 || '',
            source: `itunes-search-${country}`,
          });
        }
      }
    } catch {}
  }

  // 3. Deezer public search fallback (covers regional/international tracks)
  try {
    const res = await fetch(
      `https://api.deezer.com/search?q=${encodeURIComponent(term)}&limit=5`,
      { next: { revalidate: 3600 } }
    );
    if (res.ok) {
      const data = await res.json();
      const hit = data.data?.find((r: any) => r.preview);
      if (hit?.preview) {
        return NextResponse.json({
          previewUrl: hit.preview,
          title: hit.title || rawTitle,
          artist: hit.artist?.name || rawArtist,
          artwork: hit.album?.cover_medium || hit.album?.cover || '',
          source: 'deezer',
        });
      }
    }
  } catch {}

  return NextResponse.json({ previewUrl: null });
}

