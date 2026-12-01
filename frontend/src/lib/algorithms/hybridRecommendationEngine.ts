import { CuratedMovie } from '@/lib/data/curatedMovies';
import { TrackedItem } from '@/lib/services/trackingService';

export interface StarredCreator {
  id: string | number;
  name: string;
  role?: 'director' | 'producer' | 'actor' | 'composer' | string;
}

export interface HybridRecommendationResult {
  forYou: CuratedMovie[];
  forYouRationale: string;
  becauseYouWatched?: {
    sourceMovieTitle: string;
    movies: CuratedMovie[];
  } | null;
  creatorSpotlight?: {
    creatorName: string;
    role: string;
    movies: CuratedMovie[];
  } | null;
  serendipityDiscoveries: CuratedMovie[];
  serendipityRationale: string;
}

/**
 * YouTube x Netflix Hybrid Recommendation Algorithm
 * 
 * Combines:
 * 1. Netflix Content & Creator Affinity:
 *    - Deep genre vector with star rating polarity (+12 for 5★, -8 for 1-2★).
 *    - Starred / favorite producer, director, and actor matches (+18 boost).
 *    - "Because you watched [Recent Favorite]" item-to-item cluster.
 * 2. YouTube Discovery & Exploration:
 *    - Exponential recency decay: recent logs carry up to 3x higher weight.
 *    - Serendipity injection: deliberately surfaces high-scoring (>=7.5) films
 *      from unexplored/different genres to break filter bubbles ("the dead part of the different").
 */
export function computeHybridRecommendations(
  logs: TrackedItem[],
  candidatePool: CuratedMovie[],
  starredCreators: StarredCreator[] = []
): HybridRecommendationResult {
  try {
    const metadata: Record<string, any> =
      typeof window !== 'undefined'
        ? JSON.parse(localStorage.getItem('cultpop_media_metadata') || '{}')
        : {};
    const ratedMap: Record<string, number> =
      typeof window !== 'undefined'
        ? JSON.parse(localStorage.getItem('rated_movies') || '{}')
        : {};
    const watchlistRaw: any[] =
      typeof window !== 'undefined'
        ? JSON.parse(localStorage.getItem('cultpop_watchlist') || '[]')
        : [];
    const guestWatchlistRaw: any[] =
      typeof window !== 'undefined'
        ? JSON.parse(localStorage.getItem('cultpop_guest_watchlist') || '[]')
        : [];
    const guestDiaryRaw: any[] =
      typeof window !== 'undefined'
        ? JSON.parse(localStorage.getItem('cultpop_guest_diary') || '[]')
        : [];
    const watchedAlbumsRaw: any[] =
      typeof window !== 'undefined'
        ? JSON.parse(localStorage.getItem('watched_albums') || '[]')
        : [];
    const followedArtistsRaw: any[] =
      typeof window !== 'undefined'
        ? JSON.parse(localStorage.getItem('followed_creators_data') || '[]')
        : [];
    const hasLetterboxd =
      typeof window !== 'undefined' && Boolean(localStorage.getItem('cultpop_conn_letterboxd'));
    const hasSpotify =
      typeof window !== 'undefined' && Boolean(localStorage.getItem('cultpop_conn_spotify'));

    // Deduplicate candidates
    const uniqueCandidates = Array.from(
      new Map(candidatePool.map((m) => [m.id, m])).values()
    );

    const watchedIds = new Set([
      ...logs.map((l) => String(l.id)),
      ...guestDiaryRaw.map((l: any) => String(l?.id || l?.mediaId || '')).filter(Boolean),
      ...watchedAlbumsRaw.map((a: any) => String(typeof a === 'object' ? a?.id || a?.collectionId || '' : a)).filter(Boolean),
    ]);
    const unwatchedCandidates = uniqueCandidates.filter(
      (m) => !watchedIds.has(String(m.id))
    );
    const pool = unwatchedCandidates.length > 0 ? unwatchedCandidates : uniqueCandidates;

    // ─────────────────────────────────────────────────────────────
    // 1. EXTRACT USER TASTE PROFILE (Netflix Explicit + Implicit)
    // ─────────────────────────────────────────────────────────────
    const genreAffinities: Record<string, number> = {};
    const creatorAffinities: Record<string, number> = {};

    // Collect starred creators + followed artists (producers, directors, actors, musicians)
    const mergedStarred: StarredCreator[] = [
      ...starredCreators,
      ...followedArtistsRaw
        .filter((a: any) => a?.name)
        .map((a: any) => ({ id: a.id || a.name, name: a.name, role: a.role || 'artist' })),
    ];
    const starredNames = Array.from(
      new Set(mergedStarred.map((c) => c.name.toLowerCase().trim()).filter(Boolean))
    );
    starredNames.forEach((name) => {
      creatorAffinities[name] = 25; // Massive initial affinity for starred people
    });

    // YouTube-style recency weighting: reverse logs so recent is first
    const combinedLogs = [...logs, ...guestDiaryRaw];
    const recentLogs = [...combinedLogs].reverse();

    recentLogs.forEach((log, index) => {
      const strId = String(log.id);
      const meta = metadata[strId] || {};
      const rating = ratedMap[strId] || log.userRating || 3;

      // Exponential recency decay: index 0 (latest) has weight 2.5, decays down to 1.0
      const recencyWeight = Math.max(1.0, 2.5 * Math.exp(-0.15 * index));

      // Rating polarity: 5★ = +12, 4★ = +7, 3★ = +2, 1-2★ = -8
      let ratingMultiplier = 2;
      if (rating >= 5) ratingMultiplier = 12;
      else if (rating >= 4) ratingMultiplier = 7;
      else if (rating <= 2) ratingMultiplier = -8;

      const totalWeight = ratingMultiplier * recencyWeight;

      // Accumulate genre affinity
      if (meta.genres && Array.isArray(meta.genres)) {
        meta.genres.forEach((g: any) => {
          const name = typeof g === 'string' ? g : g?.name;
          if (name) {
            genreAffinities[name] = (genreAffinities[name] || 0) + totalWeight;
          }
        });
      }

      // Accumulate creator affinity from directors, cast, producers
      if (meta.directors && Array.isArray(meta.directors)) {
        meta.directors.forEach((d: string) => {
          const key = d.toLowerCase().trim();
          creatorAffinities[key] = (creatorAffinities[key] || 0) + totalWeight * 1.5;
        });
      }
      if (meta.producers && Array.isArray(meta.producers)) {
        meta.producers.forEach((p: string) => {
          const key = p.toLowerCase().trim();
          creatorAffinities[key] = (creatorAffinities[key] || 0) + totalWeight * 1.3;
        });
      }
      if (meta.cast && Array.isArray(meta.cast)) {
        meta.cast.slice(0, 3).forEach((a: string) => {
          const key = a.toLowerCase().trim();
          creatorAffinities[key] = (creatorAffinities[key] || 0) + totalWeight * 0.8;
        });
      }
      if (meta.composers && Array.isArray(meta.composers)) {
        meta.composers.forEach((c: string) => {
          const key = c.toLowerCase().trim();
          creatorAffinities[key] = (creatorAffinities[key] || 0) + totalWeight * 1.1;
        });
      }
    });

    // Incorporate watchlist + guest watchlist signals (moderate positive intent, without overriding rated logs)
    const watchlistIds = new Set<string>();
    const allWatchlistItems = [
      ...(Array.isArray(watchlistRaw) ? watchlistRaw : []),
      ...(Array.isArray(guestWatchlistRaw) ? guestWatchlistRaw : []),
    ];
    allWatchlistItems.forEach((item: any) => {
      const wId = String(item?.id || item?.movieId || item?.mediaId || '');
      if (!wId) return;
      watchlistIds.add(wId);
      const wMeta = metadata[wId] || {};
      const genres = Array.isArray(item?.genres) ? item.genres : Array.isArray(wMeta.genres) ? wMeta.genres : [];
      genres.forEach((g: any) => {
        const name = typeof g === 'string' ? g : g?.name;
        if (name) {
          genreAffinities[name] = (genreAffinities[name] || 0) + 3;
        }
      });
    });

    const sortedGenres = Object.entries(genreAffinities)
      .sort((a, b) => b[1] - a[1])
      .map(([name]) => name);

    const topGenre = sortedGenres[0] || null;
    const secondaryGenre = sortedGenres[1] || null;

    // ─────────────────────────────────────────────────────────────
    // 2. SCORING FUNCTION (Netflix Collaborative + Content Match)
    // ─────────────────────────────────────────────────────────────
    const scoredCandidates = pool.map((movie) => {
      let score = (movie.vote_average || 7.0) * 1.2;
      const movieGenreNames = movie.genres.map((g) => g.name);

      // Genre match boost
      if (topGenre && movieGenreNames.includes(topGenre)) {
        score += 8;
      }
      if (secondaryGenre && movieGenreNames.includes(secondaryGenre)) {
        score += 4;
      }

      // Check creator matches in overview, title, or cached metadata (director, producer, actor, composer)
      const candMeta = metadata[String(movie.id)] || {};
      const metaPeople = [
        ...(Array.isArray(candMeta.directors) ? candMeta.directors : []),
        ...(Array.isArray(candMeta.producers) ? candMeta.producers : []),
        ...(Array.isArray(candMeta.cast) ? candMeta.cast : []),
        ...(Array.isArray(candMeta.composers) ? candMeta.composers : []),
      ]
        .join(' ')
        .toLowerCase();
      const textCorpus = `${movie.title} ${movie.overview} ${metaPeople}`.toLowerCase();
      Object.entries(creatorAffinities).forEach(([creator, affinity]) => {
        if (textCorpus.includes(creator)) {
          score += affinity > 0 ? 12 : -6;
        }
      });

      // Bonus if candidate is in followed/starred artists list
      if (starredNames.some((name) => textCorpus.includes(name))) {
        score += 18;
      }

      // Slight boost if candidate is in user's watchlist and hasn't been logged yet
      if (watchlistIds.has(String(movie.id))) {
        score += 4;
      }

      return { movie, score };
    });

    scoredCandidates.sort((a, b) => b.score - a.score);

    // ─────────────────────────────────────────────────────────────
    // 3. GENERATE PRIMARY "FOR YOU" (Netflix Personalized Row)
    // ─────────────────────────────────────────────────────────────
    const forYou = scoredCandidates.slice(0, 10).map((s) => s.movie);

    let forYouRationale = 'Curated cinematic starter picks';
    if (starredCreators.length > 0 && topGenre) {
      forYouRationale = `Based on your favorite creator ${starredCreators[0].name} & ${topGenre}`;
    } else if (starredCreators.length > 0) {
      forYouRationale = `Because you follow ${starredCreators[0].name}`;
    } else if (topGenre && secondaryGenre) {
      forYouRationale = `Based on your taste in ${topGenre} & ${secondaryGenre}`;
    } else if (topGenre) {
      forYouRationale = `Tailored to your interest in ${topGenre}`;
    }

    // ─────────────────────────────────────────────────────────────
    // 4. "BECAUSE YOU WATCHED [Recent High-Rated Film]" (Netflix Cluster)
    // ─────────────────────────────────────────────────────────────
    let becauseYouWatched: HybridRecommendationResult['becauseYouWatched'] = null;
    const recentFavorite = recentLogs.find(
      (log) => (ratedMap[String(log.id)] || log.userRating || 0) >= 4
    );

    if (recentFavorite) {
      const favMeta = metadata[String(recentFavorite.id)] || {};
      const favGenres: string[] = (favMeta.genres || []).map((g: any) =>
        typeof g === 'string' ? g : g?.name
      );

      const clusterMovies = pool
        .filter((m) => String(m.id) !== String(recentFavorite.id))
        .map((movie) => {
          let matchScore = movie.vote_average || 7.0;
          const mGenres = movie.genres.map((g) => g.name);
          favGenres.forEach((fg) => {
            if (mGenres.includes(fg)) matchScore += 5;
          });
          return { movie, matchScore };
        })
        .sort((a, b) => b.matchScore - a.matchScore)
        .slice(0, 8)
        .map((s) => s.movie);

      if (clusterMovies.length > 0) {
        becauseYouWatched = {
          sourceMovieTitle: recentFavorite.title,
          movies: clusterMovies,
        };
      }
    }

    // ─────────────────────────────────────────────────────────────
    // 5. CREATOR & PRODUCER SPOTLIGHT (Starring Visionaries)
    // ─────────────────────────────────────────────────────────────
    let creatorSpotlight: HybridRecommendationResult['creatorSpotlight'] = null;
    if (starredCreators.length > 0) {
      const topCreator = starredCreators[0];
      const creatorNameLower = topCreator.name.toLowerCase();
      const creatorMatches = pool.filter((movie) => {
        const text = `${movie.title} ${movie.overview}`.toLowerCase();
        return text.includes(creatorNameLower);
      });

      if (creatorMatches.length > 0) {
        creatorSpotlight = {
          creatorName: topCreator.name,
          role: topCreator.role || 'Artist',
          movies: creatorMatches.slice(0, 8),
        };
      }
    }

    // ─────────────────────────────────────────────────────────────
    // 6. YOUTUBE-STYLE SERENDIPITY & EXPLORATION ("The different part")
    // ─────────────────────────────────────────────────────────────
    // Deliberately picks high-rated films from genres the user HASN'T frequently logged
    const userGenreSet = new Set(sortedGenres.slice(0, 2));
    const serendipityCandidates = pool
      .filter((movie) => {
        // Must be critically acclaimed (vote_average >= 7.2)
        if ((movie.vote_average || 0) < 7.2) return false;
        // From adjacent or different genres to prevent echo bubbles
        const movieGenreNames = movie.genres.map((g) => g.name);
        return !movieGenreNames.some((g) => userGenreSet.has(g));
      })
      .sort((a, b) => (b.vote_average || 0) - (a.vote_average || 0))
      .slice(0, 8);

    const serendipityDiscoveries =
      serendipityCandidates.length >= 3
        ? serendipityCandidates
        : pool.slice(10, 18);

    const serendipityRationale =
      topGenre
        ? `Expand your horizons • Critically acclaimed cinema beyond ${topGenre}`
        : 'Serendipitous Discoveries • Masterpieces to explore';

    return {
      forYou: forYou.length > 0 ? forYou : pool.slice(0, 10),
      forYouRationale,
      becauseYouWatched,
      creatorSpotlight,
      serendipityDiscoveries,
      serendipityRationale,
    };
  } catch {
    // Resilient fallback
    return {
      forYou: candidatePool.slice(0, 10),
      forYouRationale: 'Curated cinema picks',
      becauseYouWatched: null,
      creatorSpotlight: null,
      serendipityDiscoveries: candidatePool.slice(10, 18),
      serendipityRationale: 'Critically acclaimed films to explore',
    };
  }
}

