import { NextRequest, NextResponse } from 'next/server';

const TMDB_API_KEY = process.env.TMDB_API_KEY || '13bcc74d628998142ed24057c461d6a8';
const TMDB_TOKEN = process.env.TMDB_TOKEN;

async function getSpotifyToken() {
  const clientId = process.env.NEXT_PUBLIC_SPOTIFY_CLIENT_ID;
  const clientSecret = process.env.SPOTIFY_CLIENT_SECRET;
  if (!clientId || !clientSecret) return null;

  try {
    const res = await fetch('https://accounts.spotify.com/api/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Authorization: 'Basic ' + Buffer.from(`${clientId}:${clientSecret}`).toString('base64'),
      },
      body: 'grant_type=client_credentials',
      cache: 'no-store'
    });
    if (res.ok) {
      const data = await res.json();
      return data.access_token;
    }
  } catch (e) {
    console.error('Spotify token fetch error:', e);
  }
  return null;
}

async function searchSpotifyData(cleanTitle: string, artistName?: string) {
  const token = await getSpotifyToken();
  if (!token) return null;

  try {
    const query = artistName ? `${cleanTitle} ${artistName} soundtrack` : `${cleanTitle} soundtrack`;
    const res = await fetch(`https://api.spotify.com/v1/search?q=${encodeURIComponent(query)}&type=album&limit=3`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (res.ok) {
      const data = await res.json();
      const firstAlbum = data.albums?.items?.[0];
      if (firstAlbum) {
        return {
          spotifyUrl: firstAlbum.external_urls?.spotify || `https://open.spotify.com/search/${encodeURIComponent(cleanTitle + ' soundtrack')}`,
          spotifyUri: firstAlbum.uri || `spotify:search:${encodeURIComponent(cleanTitle)}`,
          spotifyId: firstAlbum.id,
          spotifyArtwork: firstAlbum.images?.[0]?.url
        };
      }
    }
  } catch (e) {
    console.error('Spotify search error:', e);
  }
  return {
    spotifyUrl: `https://open.spotify.com/search/${encodeURIComponent(cleanTitle + ' soundtrack')}`,
    spotifyUri: `spotify:search:${encodeURIComponent(cleanTitle)}`,
    spotifyId: null,
    spotifyArtwork: null
  };
}

async function searchYouTubeData(cleanTitle: string, artistName?: string) {
  const apiKey = process.env.YOUTUBE_API_KEY || process.env.NEXT_PUBLIC_YOUTUBE_API_KEY;
  const searchUrl = `https://music.youtube.com/search?q=${encodeURIComponent(cleanTitle + ' soundtrack')}`;
  if (!apiKey) {
    return {
      youtubeVideoId: null,
      youtubeTitle: null,
      youtubeSearchUrl: searchUrl
    };
  }

  try {
    const query = artistName ? `${cleanTitle} soundtrack ${artistName}` : `${cleanTitle} soundtrack official audio`;
    const url = `https://www.googleapis.com/youtube/v3/search?part=snippet&q=${encodeURIComponent(query)}&type=video&maxResults=1&key=${apiKey}`;
    const res = await fetch(url);
    if (res.ok) {
      const data = await res.json();
      const item = data.items?.[0];
      if (item && item.id?.videoId) {
        return {
          youtubeVideoId: item.id.videoId,
          youtubeTitle: item.snippet?.title || `${cleanTitle} Soundtrack`,
          youtubeSearchUrl: searchUrl
        };
      }
    }
  } catch (e) {
    console.error('YouTube search error:', e);
  }
  return {
    youtubeVideoId: null,
    youtubeTitle: null,
    youtubeSearchUrl: searchUrl
  };
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    if (!id) {
      return NextResponse.json({ error: 'Title or ID is required' }, { status: 400 });
    }

    let decodedTitle = decodeURIComponent(id);

    // If ID is numeric (TMDB Movie ID), resolve real movie title from TMDB
    const numId = parseInt(decodedTitle, 10);
    if (!isNaN(numId) && String(numId) === decodedTitle) {
      try {
        const headers: Record<string, string> = { accept: 'application/json' };
        if (TMDB_TOKEN) headers['Authorization'] = `Bearer ${TMDB_TOKEN}`;
        const tmdbUrl = TMDB_TOKEN
          ? `https://api.themoviedb.org/3/movie/${numId}`
          : `https://api.themoviedb.org/3/movie/${numId}?api_key=${TMDB_API_KEY}`;
        const tmdbRes = await fetch(tmdbUrl, { headers });
        if (tmdbRes.ok) {
          const tmdbJson = await tmdbRes.json();
          if (tmdbJson.title) decodedTitle = tmdbJson.title;
        }
      } catch {}
    }

    const { searchParams } = new URL(request.url);
    const genresStr = searchParams.get('genres') || '';
    const composer = searchParams.get('composer') || '';
    const releaseYear = searchParams.get('releaseYear') || '';

    // Clean title (remove year in parentheses, e.g. "Superman (2025)" -> "Superman")
    const cleanTitle = decodedTitle.replace(/\s*\([^)]*\)/g, "").trim();

    // Check if animation/anime
    let isAnimation = false;
    if (genresStr) {
      try {
        const parsedGenres = JSON.parse(genresStr);
        isAnimation = parsedGenres.some((g: any) => g.id === 16 || (g.name && g.name.toLowerCase() === 'animation'));
      } catch (e) {
        // ignore
      }
    }

    // Build search queries list in prioritized order
    const searchQueries: string[] = [];
    if (composer && releaseYear) {
      searchQueries.push(`${cleanTitle} ${releaseYear} ${composer}`);
    }
    if (composer) {
      searchQueries.push(`${cleanTitle} ${composer}`);
      searchQueries.push(`${cleanTitle} ${composer} Soundtrack`);
    }
    if (releaseYear) {
      searchQueries.push(`${cleanTitle} ${releaseYear} Soundtrack`);
      searchQueries.push(`${cleanTitle} ${releaseYear}`);
    }
    if (isAnimation) {
      searchQueries.push(`${cleanTitle} Anime Soundtrack`);
    }
    searchQueries.push(`${cleanTitle} Original Motion Picture Soundtrack`);
    searchQueries.push(`${cleanTitle} Soundtrack`);
    searchQueries.push(cleanTitle);

    let foundCollection: any = null;
    let foundTracks: any[] = [];
    let matchedQuery = '';

    for (const query of searchQueries) {
      try {
        const searchUrl = `https://itunes.apple.com/search?term=${encodeURIComponent(query)}&entity=album&limit=5`;
        const res = await fetch(searchUrl);
        if (!res.ok) continue;

        const data = await res.json();
        if (data.results && data.results.length > 0) {
          const match = data.results.find((album: any) => {
            const albumName = (album.collectionName || '').toLowerCase();
            const qClean = cleanTitle.toLowerCase();
            return albumName.includes(qClean) || (composer && album.artistName?.toLowerCase().includes(composer.toLowerCase()));
          }) || data.results[0];

          if (match) {
            foundCollection = match;
            matchedQuery = query;

            const lookupUrl = `https://itunes.apple.com/lookup?id=${match.collectionId}&entity=song&limit=50`;
            const lookupRes = await fetch(lookupUrl);
            if (lookupRes.ok) {
              const lookupData = await lookupRes.json();
              foundTracks = (lookupData.results || []).filter((item: any) => item.wrapperType === 'track');
            }
            break;
          }
        }
      } catch (err) {
        console.error(`Error querying iTunes with "${query}":`, err);
      }
    }

    if (!foundCollection) {
      const [spotifyData, ytData] = await Promise.all([
        searchSpotifyData(cleanTitle, composer),
        searchYouTubeData(cleanTitle, composer)
      ]);

      return NextResponse.json({
        found: false,
        message: 'No exact iTunes album found',
        cleanTitle,
        spotifyUrl: spotifyData?.spotifyUrl,
        spotifyUri: spotifyData?.spotifyUri,
        youtubeVideoId: ytData?.youtubeVideoId,
        youtubeTitle: ytData?.youtubeTitle,
        youtubeSearchUrl: ytData?.youtubeSearchUrl
      });
    }

    const [spotifyData, ytData] = await Promise.all([
      searchSpotifyData(cleanTitle, composer || foundCollection.artistName),
      searchYouTubeData(cleanTitle, composer || foundCollection.artistName)
    ]);

    const formattedTracks = foundTracks.map((track) => ({
      trackId: track.trackId,
      trackName: track.trackName,
      artistName: track.artistName,
      trackNumber: track.trackNumber,
      trackTimeMillis: track.trackTimeMillis,
      previewUrl: track.previewUrl,
      trackViewUrl: track.trackViewUrl,
      spotifyUrl: spotifyData?.spotifyUrl
    }));

    const artwork600 = foundCollection.artworkUrl100
      ? foundCollection.artworkUrl100.replace('100x100bb', '600x600bb')
      : (spotifyData?.spotifyArtwork || null);

    return NextResponse.json({
      found: true,
      matchedQuery,
      collectionId: foundCollection.collectionId,
      collectionName: foundCollection.collectionName,
      artistName: foundCollection.artistName,
      artworkUrl: artwork600,
      releaseDate: foundCollection.releaseDate,
      trackCount: foundCollection.trackCount || formattedTracks.length,
      primaryGenreName: foundCollection.primaryGenreName,
      collectionViewUrl: foundCollection.collectionViewUrl,
      spotifyUrl: spotifyData?.spotifyUrl,
      spotifyUri: spotifyData?.spotifyUri,
      spotifyArtwork: spotifyData?.spotifyArtwork,
      youtubeVideoId: ytData?.youtubeVideoId,
      youtubeTitle: ytData?.youtubeTitle,
      youtubeSearchUrl: ytData?.youtubeSearchUrl,
      tracks: formattedTracks
    });
  } catch (error: any) {
    console.error('Soundtrack API Error:', error);
    return NextResponse.json({ error: error.message || 'Server error' }, { status: 500 });
  }
}

