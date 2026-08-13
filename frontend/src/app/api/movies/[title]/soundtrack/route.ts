import { NextRequest, NextResponse } from 'next/server';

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

    return NextResponse.json({
      albumName: album.collectionName,
      artworkUrl: highResArtwork,
      artistName: album.artistName,
      collectionViewUrl: album.collectionViewUrl,
      tracks: tracks.map((t: any) => ({
        trackId: t.trackId,
        trackName: t.trackName,
        artistName: t.artistName,
        previewUrl: t.previewUrl,
        collectionViewUrl: t.collectionViewUrl
      }))
    });
  } catch (error: any) {
    console.error('Soundtrack API error:', error);
    return NextResponse.json({ error: error.message || 'Server error' }, { status: 500 });
  }
}
