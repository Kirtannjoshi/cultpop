import { NextRequest, NextResponse } from 'next/server';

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
  { params }: { params: Promise<{ title: string }> }
) {
  try {
    const { title } = await params;
    if (!title) {
      return NextResponse.json({ error: 'Title is required' }, { status: 400 });
    }

    const decodedTitle = decodeURIComponent(title);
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
      searchQueries.push(`${cleanTitle} Animation Soundtrack`);
    } else {
      searchQueries.push(`${cleanTitle} Soundtrack`);
    }
    searchQueries.push(cleanTitle);

    let album = null;
    let tracks = [];

    // Query iTunes with prioritized queries
    for (const query of searchQueries) {
      const searchUrl = `https://itunes.apple.com/search?term=${encodeURIComponent(query)}&entity=album&limit=10`;
      const searchRes = await fetch(searchUrl, { cache: 'no-store' });
      if (searchRes.ok) {
        const searchData = await searchRes.json();
        if (searchData.results && searchData.results.length > 0) {
          let bestCandidate = null;
          let bestTracks = [];
          let bestScore = -999;

          // Check top 5 candidates in this query results to find the best match
          const candidatesToTest = searchData.results.slice(0, 5);
          for (const candidateAlbum of candidatesToTest) {
            const lookupUrl = `https://itunes.apple.com/lookup?id=${candidateAlbum.collectionId}&entity=song&limit=200`;
            const lookupRes = await fetch(lookupUrl, { cache: 'no-store' });
            if (lookupRes.ok) {
              const lookupData = await lookupRes.json();
              const candidateTracks = (lookupData.results || []).filter((r: any) => r.wrapperType === 'track');
              
              const albumTitleLower = candidateAlbum.collectionName.toLowerCase();
              const cleanTitleLower = cleanTitle.toLowerCase();
              const artistLower = candidateAlbum.artistName.toLowerCase();
              
              // Validation check for short titles to avoid random matches (e.g. AC/DC matching "DC")
              if (cleanTitle.length <= 3) {
                const isTitleInAlbum = albumTitleLower.includes(cleanTitleLower);
                const isComposerInArtist = composer && artistLower.includes(composer.toLowerCase());
                if (!isTitleInAlbum && !isComposerInArtist) {
                  continue; // Skip completely unrelated match
                }
              }

              // Calculate score
              let score = 0;
              if (albumTitleLower.includes(cleanTitleLower)) {
                score += 40;
              }
              if (
                albumTitleLower.includes('soundtrack') || 
                albumTitleLower.includes('score') || 
                albumTitleLower.includes('ost') || 
                albumTitleLower.includes('motion picture')
              ) {
                score += 30;
              }
              if (composer && artistLower.includes(composer.toLowerCase())) {
                score += 100;
              }
              
              score += Math.min(candidateTracks.length, 50);
              
              if (candidateTracks.length === 1) {
                score -= 25; // Penalize singles more heavily to prefer full albums if available
              }

              // If it's a pre-order album with 0 tracks but matches composer/anime, keep it as fallback
              const isSpecificMatch = (composer && query.includes(composer)) || (isAnimation && query.includes('Anime'));
              if (candidateTracks.length > 0 || isSpecificMatch) {
                if (score > bestScore) {
                  bestScore = score;
                  bestCandidate = candidateAlbum;
                  bestTracks = candidateTracks;
                }
              }
            }
          }

          if (bestCandidate) {
            album = bestCandidate;
            tracks = bestTracks;
            break;
          }
        }
      }
    }

    if (!album) {
      return NextResponse.json({ error: 'No soundtrack album found' }, { status: 404 });
    }

    const highResArtwork = album.artworkUrl100
      ? album.artworkUrl100.replace('100x100bb.jpg', '600x600bb.jpg')
      : null;

    // Fetch Spotify & YouTube data concurrently for rich multi-source response
    const [spotifyData, youtubeData] = await Promise.all([
      searchSpotifyData(cleanTitle, album.artistName),
      searchYouTubeData(cleanTitle, album.artistName)
    ]);

    return NextResponse.json({
      collectionId: album.collectionId,
      albumName: album.collectionName,
      artworkUrl: highResArtwork || spotifyData?.spotifyArtwork || null,
      artistName: album.artistName,
      collectionViewUrl: album.collectionViewUrl,
      spotifyUrl: spotifyData?.spotifyUrl || `https://open.spotify.com/search/${encodeURIComponent(cleanTitle + ' soundtrack')}`,
      spotifyUri: spotifyData?.spotifyUri || null,
      youtubeVideoId: youtubeData?.youtubeVideoId || null,
      youtubeTitle: youtubeData?.youtubeTitle || `${cleanTitle} Soundtrack`,
      youtubeSearchUrl: youtubeData?.youtubeSearchUrl,
      tracks: tracks.map((t: any) => ({
        trackId: t.trackId,
        trackName: t.trackName,
        artistName: t.artistName,
        previewUrl: t.previewUrl,
        collectionViewUrl: t.collectionViewUrl,
        spotifySearchUrl: `https://open.spotify.com/search/${encodeURIComponent(t.trackName + ' ' + (t.artistName || album.artistName))}`,
        youtubeSearchUrl: `https://www.youtube.com/results?search_query=${encodeURIComponent(t.trackName + ' ' + (t.artistName || album.artistName) + ' audio')}`
      }))
    });
  } catch (error: any) {
    console.error('Soundtrack API error:', error);
    return NextResponse.json({ error: error.message || 'Server error' }, { status: 500 });
  }
}

