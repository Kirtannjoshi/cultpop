/**
 * CultPop Release Filtering Utility
 * Ensures reliable, date-filtered, deduplicated, and properly sorted new releases
 * across Western, Indian/Bollywood, and Soundtrack categories.
 */

export interface ReleaseFilterOptions {
  days?: number; // Cutoff window in days
  limit?: number; // Max items to return
  dateField?: string;
  idField?: string;
  minPopularity?: number;
}

export interface ParentMediaInfo {
  type: 'movie' | 'tv' | 'game';
  title: string;
}

export function parseNormalizedDate(dateStr?: string | null): { date: Date; precision: 'year' | 'month' | 'day' } | null {
  if (!dateStr) return null;
  const str = String(dateStr).trim();

  // YYYY precision
  if (/^\d{4}$/.test(str)) {
    const year = parseInt(str, 10);
    return { date: new Date(Date.UTC(year, 0, 1)), precision: 'year' };
  }

  // YYYY-MM precision
  if (/^\d{4}-\d{2}$/.test(str)) {
    const [y, m] = str.split('-').map(Number);
    return { date: new Date(Date.UTC(y, m - 1, 1)), precision: 'month' };
  }

  // YYYY-MM-DD or full ISO
  const d = new Date(str);
  if (!Number.isNaN(d.getTime())) {
    return { date: d, precision: 'day' };
  }

  return null;
}

const NOTABLE_INDIAN_ARTISTS = [
  'pritam', 'a.r. rahman', 'ar rahman', 'anirudh ravichander', 'anirudh', 'sachin-jigar',
  'arijit singh', 'badshah', 'diljit dosanjh', 'vishal-shekhar', 'amit trivedi',
  'shreya ghoshal', 'shankar-ehsaan-loy', 'mithoon', 'tanishk bagchi', 'santhosh narayanan',
  'devi sri prasad', 'harris jayaraj', 'sid sriram', 'neha kakkar', 'yo yo honey singh',
  'jubin nautiyal', 'king', 'mc stan', 'ap dhillon', 'karan aujla', 'jasleen royal',
  'sanjay leela bhansali', 'ajay-atul', 'salim-sulaiman', 'jatin-lalit', 'kaka'
];

export function isSoundtrackEntity(title: string, genre: string, artist?: string): boolean {
  const t = (title || '').toLowerCase();
  const g = (genre || '').toLowerCase();
  const a = (artist || '').toLowerCase();

  if (
    g.includes('soundtrack') ||
    g.includes('film score') ||
    g.includes('video game') ||
    g.includes('anime') ||
    g.includes('movie score')
  ) {
    return true;
  }

  if (
    t.includes('soundtrack') ||
    t.includes('original motion picture') ||
    t.includes('ost') ||
    t.includes('score from') ||
    t.includes('original game soundtrack') ||
    t.includes('music from the motion picture') ||
    t.includes('television soundtrack') ||
    t.includes('music from the original series') ||
    t.includes('original score') ||
    t.includes('background score') ||
    t.includes('original series soundtrack')
  ) {
    return true;
  }

  if (a.includes('various artists') && (t.includes('music from') || t.includes('motion picture') || t.includes('soundtrack') || t.includes('film'))) {
    return true;
  }

  return false;
}

export function isIndianEntity(title: string, genre: string, artist?: string, country?: string): boolean {
  if (country && country.toLowerCase() === 'in') return true;

  const t = (title || '').toLowerCase();
  const g = (genre || '').toLowerCase();
  const a = (artist || '').toLowerCase();

  const indianGenres = [
    'bollywood', 'hindi', 'indian', 'desi', 'punjabi', 'tamil',
    'telugu', 'malayalam', 'kannada', 'gujarati', 'bhojpuri', 'marathi',
    'bhangra', 'sufi', 'devotional & spiritual', 'indian pop'
  ];

  if (indianGenres.some((ig) => g.includes(ig))) return true;

  if (NOTABLE_INDIAN_ARTISTS.some((na) => a.includes(na))) return true;

  if (
    t.includes('bollywood') ||
    t.includes('hindi') ||
    t.includes('punjabi') ||
    t.includes('gujarati') ||
    t.includes('film song') ||
    t.includes('title track')
  ) {
    return true;
  }

  return false;
}

export function extractParentMedia(title: string, genre?: string, artist?: string): ParentMediaInfo | null {
  const t = title || '';
  const g = (genre || '').toLowerCase();

  let type: 'movie' | 'tv' | 'game' = 'movie';
  if (g.includes('game') || t.toLowerCase().includes('game') || t.toLowerCase().includes('video game')) {
    type = 'game';
  } else if (g.includes('tv') || t.toLowerCase().includes('television') || t.toLowerCase().includes('series') || t.toLowerCase().includes('season')) {
    type = 'tv';
  }

  // Regex patterns to clean up title (e.g. "Stree 2 (Original Motion Picture Soundtrack)" -> "Stree 2")
  const clean = t
    .replace(/\s*\((?:Original Motion Picture|Original Game|Original Series|Original|Music From The|Official)\s*(?:Soundtrack|Score|OST|Album)?\)/gi, '')
    .replace(/\s*-\s*(?:Original Motion Picture|Original Game|Original Series|Music From The|Official)?\s*(?:Soundtrack|Score|OST)/gi, '')
    .replace(/\s*\[(?:Original Motion Picture|Original Game|Original Series|OST)\]/gi, '')
    .trim();

  if (clean && clean.length > 1 && clean !== t) {
    return { type, title: clean };
  }

  if (isSoundtrackEntity(t, genre || '', artist)) {
    return { type, title: clean || t };
  }

  return null;
}

export function classifyReleaseType(item: { title?: string; type?: string; isSoundtrack?: boolean; trackCount?: number; collectionType?: string }): 'single' | 'ep' | 'album' | 'soundtrack' {
  if (item.isSoundtrack || isSoundtrackEntity(item.title || '', '', '')) {
    return 'soundtrack';
  }

  const t = (item.title || '').toLowerCase();
  if (t.includes(' - ep') || t.includes(' (ep)') || t.includes(' [ep]')) {
    return 'ep';
  }

  if (item.trackCount) {
    if (item.trackCount <= 2) return 'single';
    if (item.trackCount <= 6) return 'ep';
    return 'album';
  }

  if (item.collectionType === 'Single' || item.type === 'single' || item.type === 'track') {
    return 'single';
  }

  if (item.type === 'ep') return 'ep';

  return 'album';
}

/**
 * Deduplicate items while prioritizing richer metadata (e.g. previewUrl, popularity)
 */
export function deduplicateReleases<T extends Record<string, any>>(items: T[], idField = 'id'): T[] {
  const uniqueMap = new Map<string, T>();

  for (const item of items) {
    if (!item) continue;

    const cleanTitle = (item.title || item.collectionName || item.trackName || '')
      .toLowerCase()
      .replace(/[\(\[\{].*?[\)\]\}]/g, '')
      .replace(/[^a-z0-9]/g, '');
    const cleanArtist = (item.artist || item.artistName || '')
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '');

    const key = cleanTitle && cleanArtist ? `${cleanTitle}-${cleanArtist}` : String(item[idField] || '').toLowerCase();

    if (!uniqueMap.has(key)) {
      uniqueMap.set(key, item);
    } else {
      const existing = uniqueMap.get(key)!;
      // Prefer entry with previewUrl or higher popularity score
      const existingPop = Number(existing.popularity || 0);
      const currentPop = Number(item.popularity || 0);
      const existingHasPreview = !!existing.previewUrl;
      const currentHasPreview = !!item.previewUrl;

      if ((currentHasPreview && !existingHasPreview) || currentPop > existingPop) {
        uniqueMap.set(key, item);
      }
    }
  }

  return Array.from(uniqueMap.values());
}

/**
 * Get Notable New Releases: Combines fresh release dates with strong popularity signals
 */
export function getNotableReleases<T extends Record<string, any>>(
  items: T[],
  options: ReleaseFilterOptions = {}
): T[] {
  const { days = 45, limit = 12 } = options;
  const now = new Date();
  const cutoff = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);

  const deduplicated = deduplicateReleases(items);

  const filtered = deduplicated.filter((item) => {
    const parsed = parseNormalizedDate(item.releaseDate);
    if (!parsed) return false;

    const t = parsed.date.getTime();
    // Reject future releases > 1 day
    if (t > now.getTime() + 24 * 60 * 60 * 1000) return false;
    // Reject older than cutoff
    if (t < cutoff.getTime()) return false;

    return true;
  });

  // Composite Score: 60% Release Date Freshness + 40% Popularity Signal
  const scored = filtered.map((item) => {
    const parsed = parseNormalizedDate(item.releaseDate)!;
    const daysOld = Math.max(0, (now.getTime() - parsed.date.getTime()) / (1000 * 60 * 60 * 24));
    const freshnessScore = Math.max(0, 100 - daysOld * 2.2);

    const popScore = Number(item.popularity || 50);

    // Major artist bonus
    const artistLower = (item.artist || '').toLowerCase();
    const isMajorArtist =
      artistLower.includes('olivia rodrigo') ||
      artistLower.includes('jennie') ||
      artistLower.includes('taylor swift') ||
      artistLower.includes('dua lipa') ||
      artistLower.includes('billie eilish') ||
      artistLower.includes('the weeknd') ||
      artistLower.includes('kendrick lamar') ||
      artistLower.includes('arijit singh') ||
      artistLower.includes('pritam') ||
      artistLower.includes('badshah') ||
      NOTABLE_INDIAN_ARTISTS.some((na) => artistLower.includes(na));

    const artistBonus = isMajorArtist ? 30 : 0;
    const finalScore = freshnessScore * 0.45 + popScore * 0.35 + artistBonus;

    return { item, finalScore, dateTimestamp: parsed.date.getTime() };
  });

  return scored
    .sort((a, b) => b.finalScore - a.finalScore || b.dateTimestamp - a.dateTimestamp)
    .slice(0, limit)
    .map((s) => s.item);
}

/**
 * Primary Filter Function for New Releases with Date Cutoff & Popularity Secondary Ranking
 */
export function getLatestReleases<T extends Record<string, any>>(
  items: T[],
  options: ReleaseFilterOptions = {}
): T[] {
  const {
    days = 60,
    limit = 18,
    dateField = 'releaseDate',
    idField = 'id',
  } = options;

  const now = new Date();
  const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const cutoff = new Date(today.getTime() - days * 24 * 60 * 60 * 1000);

  const deduplicated = deduplicateReleases(items, idField);

  const validItems: { item: T; timestamp: number; popularity: number }[] = [];

  for (const item of deduplicated) {
    const rawDate = item[dateField];
    if (!rawDate) continue;

    const parsed = parseNormalizedDate(rawDate);
    if (!parsed) continue;

    const releaseTime = parsed.date.getTime();

    // 1. Reject future releases (allow 1 day grace for time zone discrepancies)
    if (releaseTime > now.getTime() + 24 * 60 * 60 * 1000) {
      continue;
    }

    // 2. Reject items outside requested window
    if (releaseTime < cutoff.getTime()) {
      continue;
    }

    const pop = Number(item.popularity || 50);
    validItems.push({ item, timestamp: releaseTime, popularity: pop });
  }

  // If strict date cutoff returned too few items, relax to newest valid non-future releases
  let pool = validItems;
  if (pool.length < 6 && deduplicated.length > 0) {
    const relaxed: { item: T; timestamp: number; popularity: number }[] = [];
    for (const item of deduplicated) {
      const parsed = parseNormalizedDate(item[dateField]);
      if (!parsed) continue;
      const releaseTime = parsed.date.getTime();
      if (releaseTime > now.getTime() + 24 * 60 * 60 * 1000) continue;
      relaxed.push({ item, timestamp: releaseTime, popularity: Number(item.popularity || 50) });
    }
    pool = relaxed;
  }

  // Sort primarily by release date (newest first), secondarily by popularity signal
  return pool
    .sort((a, b) => {
      const dayDiff = Math.floor((b.timestamp - a.timestamp) / (1000 * 60 * 60 * 24));
      if (Math.abs(dayDiff) >= 2) {
        return b.timestamp - a.timestamp;
      }
      return b.popularity - a.popularity;
    })
    .slice(0, limit)
    .map((entry) => entry.item);
}

/**
 * Filter and Rank Dedicated Indian Releases
 */
export function getIndianReleases<T extends Record<string, any>>(
  items: T[],
  options: ReleaseFilterOptions = {}
): T[] {
  const indianCandidates = items.filter((item) =>
    isIndianEntity(item.title || '', item.genre || '', item.artist || '', item.country || '')
  );

  return getLatestReleases(indianCandidates, { days: 90, limit: options.limit || 18 });
}

