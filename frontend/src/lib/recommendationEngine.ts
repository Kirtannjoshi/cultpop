/**
 * Explainable, India-first Recommendation Scoring Engine
 *
 * Total score (0–100 scale, normalized) is a transparent weighted sum:
 *   score =
 *     wRegion   (0.28) * regionMatch       // 1.0 if matches user country (default 'IN'), 0.25 otherwise
 *   + wGenre    (0.24) * genreOverlap      // fraction of candidate genres present in user's top logged genres
 *   + wCreator  (0.22) * followedMatch     // 1.0 if any followed artist/person matches, else 0.0
 *   + wRecency  (0.14) * recencyScore      // linear decay from 1.0 (this year) to 0.15 (10+ years old)
 *   + wPop      (0.12) * popularityScore   // clamped rating/popularity signal (0–1)
 *
 * Cold-start behavior (no logs, no followed people):
 *   regionMatch + recencyScore + popularityScore carry the ranking cleanly so
 *   new users immediately see relevant regional trending titles (India-first).
 */

export const RECOMMENDATION_WEIGHTS = {
  region: 0.28,
  genre: 0.24,
  creator: 0.22,
  recency: 0.14,
  popularity: 0.12,
} as const;

export interface UserTasteProfile {
  country: string; // ISO-2, defaults to 'IN'
  preferredGenres: string[]; // lowercased genre names or IDs
  followedCreators: string[]; // lowercased names
  loggedIds: Set<string>;
}

export interface RecommendationCandidate {
  id: string;
  mediaType: 'movie' | 'tv' | 'music' | 'book' | 'game';
  title: string;
  subtitle?: string;
  imageUrl?: string | null;
  year?: number | null;
  rating?: number | null; // 0–10
  popularity?: number | null; // relative
  genres?: string[];
  creators?: string[];
  region?: string | null; // ISO-2 or language code hint (e.g., 'hi', 'ta', 'te', 'ml', 'IN')
}

export interface ScoredRecommendation extends RecommendationCandidate {
  score: number;
  reason: string;
  breakdown: {
    region: number;
    genre: number;
    creator: number;
    recency: number;
    popularity: number;
  };
}

const INDIA_LANG_CODES = new Set(['hi', 'ta', 'te', 'ml', 'kn', 'bn', 'mr', 'pa', 'gu', 'or', 'in']);

export function scoreCandidate(
  candidate: RecommendationCandidate,
  profile: UserTasteProfile
): ScoredRecommendation {
  const userCountry = (profile.country || 'IN').toUpperCase();
  const candRegion = (candidate.region || '').toLowerCase();

  // 1. Region match
  let regionMatch = 0.25;
  if (userCountry === 'IN' && INDIA_LANG_CODES.has(candRegion)) {
    regionMatch = 1.0;
  } else if (candRegion && candRegion === userCountry.toLowerCase()) {
    regionMatch = 1.0;
  } else if (!candRegion) {
    regionMatch = 0.4;
  }

  // 2. Genre overlap
  const userGenres = new Set(profile.preferredGenres.map((g) => g.toLowerCase().trim()).filter(Boolean));
  const candGenres = (candidate.genres || []).map((g) => g.toLowerCase().trim()).filter(Boolean);
  let genreOverlap = 0;
  let matchedGenre = '';
  if (userGenres.size > 0 && candGenres.length > 0) {
    let hits = 0;
    for (const g of candGenres) {
      if (userGenres.has(g)) {
        hits += 1;
        if (!matchedGenre) matchedGenre = g;
      }
    }
    genreOverlap = Math.min(1, hits / Math.min(candGenres.length, 2));
  }

  // 3. Followed creator/artist match
  const followedSet = new Set(profile.followedCreators.map((c) => c.toLowerCase().trim()).filter(Boolean));
  let followedMatch = 0;
  let matchedCreator = '';
  if (followedSet.size > 0 && candidate.creators) {
    for (const c of candidate.creators) {
      const norm = c.toLowerCase().trim();
      if (followedSet.has(norm)) {
        followedMatch = 1;
        matchedCreator = c;
        break;
      }
    }
  }

  // 4. Recency decay
  const currentYear = new Date().getFullYear();
  let recencyScore = 0.5;
  if (candidate.year && candidate.year > 1900) {
    const age = Math.max(0, currentYear - candidate.year);
    recencyScore = Math.max(0.15, 1 - age * 0.085);
  }

  // 5. Popularity / Rating signal
  const ratingNorm = candidate.rating ? Math.min(1, Math.max(0, candidate.rating / 10)) : 0.5;
  const popNorm = candidate.popularity ? Math.min(1, candidate.popularity / 100) : ratingNorm;
  const popularityScore = ratingNorm * 0.65 + popNorm * 0.35;

  const total =
    RECOMMENDATION_WEIGHTS.region * regionMatch +
    RECOMMENDATION_WEIGHTS.genre * genreOverlap +
    RECOMMENDATION_WEIGHTS.creator * followedMatch +
    RECOMMENDATION_WEIGHTS.recency * recencyScore +
    RECOMMENDATION_WEIGHTS.popularity * popularityScore;

  // Explainable human-readable reason
  let reason = userCountry === 'IN' ? 'Trending in India' : 'Trending globally';
  if (matchedCreator) {
    reason = `Because you follow ${matchedCreator}`;
  } else if (matchedGenre) {
    reason = `Matches your ${matchedGenre} taste`;
  } else if (regionMatch >= 1 && userCountry === 'IN') {
    reason = 'Popular in India';
  } else if (recencyScore >= 0.9) {
    reason = 'New release';
  }

  return {
    ...candidate,
    score: Math.round(total * 1000) / 10, // 0–100 with 1 decimal
    reason,
    breakdown: {
      region: Math.round(regionMatch * 100) / 100,
      genre: Math.round(genreOverlap * 100) / 100,
      creator: Math.round(followedMatch * 100) / 100,
      recency: Math.round(recencyScore * 100) / 100,
      popularity: Math.round(popularityScore * 100) / 100,
    },
  };
}

export function rankRecommendations(
  candidates: RecommendationCandidate[],
  profile: UserTasteProfile,
  limit = 20
): ScoredRecommendation[] {
  const seen = new Set<string>();
  return candidates
    .filter((c) => {
      const key = `${c.mediaType}:${c.id}`;
      if (profile.loggedIds.has(key) || seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .map((c) => scoreCandidate(c, profile))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

