import { NextRequest, NextResponse } from 'next/server';

// ── Spotify Client Credentials token (cached per cold-start) ──────────────────
let cachedToken: { token: string; expiresAt: number } | null = null;

async function getClientToken(): Promise<string> {
  if (cachedToken && Date.now() < cachedToken.expiresAt - 30_000) {
    return cachedToken.token;
  }

  const clientId = process.env.NEXT_PUBLIC_SPOTIFY_CLIENT_ID;
  const clientSecret = process.env.SPOTIFY_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    throw new Error('Missing NEXT_PUBLIC_SPOTIFY_CLIENT_ID or SPOTIFY_CLIENT_SECRET in .env.local');
  }

  const basic = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');

  const res = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${basic}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials',
    cache: 'no-store',
  });

  // Always read as text first — Spotify can return non-JSON even on 200 OK
  const rawText = await res.text();

  if (!res.ok) {
    console.error(
      `[Spotify Token] HTTP ${res.status} — raw response:\n${rawText.slice(0, 500)}`
    );
    throw new Error(`Spotify token HTTP error ${res.status}: ${rawText.slice(0, 120)}`);
  }

  let data: any;
  try {
    data = JSON.parse(rawText);
  } catch {
    console.error(
      `[Spotify Token] Response is not valid JSON (HTTP ${res.status}).\n` +
      `Raw body (first 500 chars): ${rawText.slice(0, 500)}\n\n` +
      `──────────────────────────────────────────────────────────\n` +
      `FIX: Go to https://developer.spotify.com/dashboard\n` +
      `  1. Open your app → Edit Settings\n` +
      `  2. Add redirect URI: https://localhost:3000/api/auth/callback/spotify\n` +
      `  3. Save → try again\n` +
      `──────────────────────────────────────────────────────────`
    );
    throw new Error(`Spotify token response is not JSON: "${rawText.slice(0, 80)}"`);
  }

  if (data.error) {
    console.error(
      `[Spotify Token] API error: ${data.error} — ${data.error_description}\n` +
      `FIX: Verify your Client ID and Secret in https://developer.spotify.com/dashboard`
    );
    throw new Error(`Spotify error: ${data.error_description || data.error}`);
  }

  if (!data.access_token) {
    throw new Error(`Spotify token response missing access_token: ${rawText.slice(0, 120)}`);
  }

  cachedToken = {
    token: data.access_token,
    expiresAt: Date.now() + (data.expires_in ?? 3600) * 1000,
  };
  return cachedToken.token;
}

// ── GET /api/spotify/artist?name=ArtistName ───────────────────────────────────
export async function GET(req: NextRequest) {
  const name = req.nextUrl.searchParams.get('name');
  if (!name) {
    return NextResponse.json({ error: 'name param required' }, { status: 400 });
  }

  try {
    const token = await getClientToken();

    // 1. Search for artist
    const searchRes = await fetch(
      `https://api.spotify.com/v1/search?q=${encodeURIComponent(name)}&type=artist&limit=1`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    
    const searchRaw = await searchRes.text();
    if (!searchRes.ok) {
      console.error(`[Spotify Search] HTTP ${searchRes.status} — response:\n${searchRaw.slice(0, 500)}`);
      throw new Error(`Spotify Search HTTP ${searchRes.status}: ${searchRaw.slice(0, 120)}`);
    }

    let searchData: any;
    try {
      searchData = JSON.parse(searchRaw);
    } catch {
      console.error(`[Spotify Search] Non-JSON response:\n${searchRaw.slice(0, 500)}`);
      throw new Error(`Spotify Search returned invalid JSON`);
    }

    const artist = searchData?.artists?.items?.[0];
    if (!artist) {
      return NextResponse.json({ error: 'Artist not found' }, { status: 404 });
    }

    // 2. Get top tracks (market: IN for preview availability)
    const tracksRes = await fetch(
      `https://api.spotify.com/v1/artists/${artist.id}/top-tracks?market=IN`,
      { headers: { Authorization: `Bearer ${token}` } }
    );

    const tracksRaw = await tracksRes.text();
    if (!tracksRes.ok) {
      console.error(`[Spotify Tracks] HTTP ${tracksRes.status} — response:\n${tracksRaw.slice(0, 500)}`);
      throw new Error(`Spotify Tracks HTTP ${tracksRes.status}: ${tracksRaw.slice(0, 120)}`);
    }

    let tracksData: any;
    try {
      tracksData = JSON.parse(tracksRaw);
    } catch {
      console.error(`[Spotify Tracks] Non-JSON response:\n${tracksRaw.slice(0, 500)}`);
      throw new Error(`Spotify Tracks returned invalid JSON`);
    }

    // 3. Get albums (latest 6)
    const albumsRes = await fetch(
      `https://api.spotify.com/v1/artists/${artist.id}/albums?include_groups=album,single&market=IN&limit=6`,
      { headers: { Authorization: `Bearer ${token}` } }
    );

    const albumsRaw = await albumsRes.text();
    if (!albumsRes.ok) {
      console.error(`[Spotify Albums] HTTP ${albumsRes.status} — response:\n${albumsRaw.slice(0, 500)}`);
      throw new Error(`Spotify Albums HTTP ${albumsRes.status}: ${albumsRaw.slice(0, 120)}`);
    }

    let albumsData: any;
    try {
      albumsData = JSON.parse(albumsRaw);
    } catch {
      console.error(`[Spotify Albums] Non-JSON response:\n${albumsRaw.slice(0, 500)}`);
      throw new Error(`Spotify Albums returned invalid JSON`);
    }

    // Normalize shape
    const topTracks = (tracksData.tracks || []).slice(0, 5).map((t: any) => ({
      id: t.id,
      name: t.name,
      album: t.album?.name,
      albumArt: t.album?.images?.[1]?.url || t.album?.images?.[0]?.url || null,
      durationMs: t.duration_ms,
      previewUrl: t.preview_url,
      spotifyUrl: t.external_urls?.spotify,
    }));

    const albums = (albumsData.items || []).slice(0, 6).map((a: any) => ({
      id: a.id,
      name: a.name,
      art: a.images?.[1]?.url || a.images?.[0]?.url || null,
      releaseDate: a.release_date,
      type: a.album_type,
      spotifyUrl: a.external_urls?.spotify,
    }));

    return NextResponse.json({
      artist: {
        id: artist.id,
        name: artist.name,
        image: artist.images?.[0]?.url || null,
        genres: artist.genres?.slice(0, 3) || [],
        popularity: artist.popularity,
        followers: artist.followers?.total,
        spotifyUrl: artist.external_urls?.spotify,
        spotifyUri: `spotify:artist:${artist.id}`,
      },
      topTracks,
      albums,
    });
  } catch (err: any) {
    console.error('[Spotify Artist API]', err.message);
    const isPremiumError = err.message?.includes('Active premium') || err.message?.includes('403');
    if (isPremiumError) {
      console.warn("Spotify API blocked (Premium required). Returning YouTube Music fallback status.");
      return NextResponse.json({
        fallback: true,
        message: "Spotify API locked (Premium required). Redirecting to YouTube Music.",
        artistName: name
      });
    }
    return NextResponse.json(
      { error: err.message || 'Spotify fetch failed' },
      { status: 500 }
    );
  }
}

