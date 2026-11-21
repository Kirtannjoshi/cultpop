import featuresConfig from './features.json';

export type CategoryKey = 'movies' | 'music' | 'books' | 'games';

export interface FeaturesConfig {
  categories: Record<CategoryKey, boolean>;
  flags: {
    enableTea: boolean;
    enableProfile: boolean;
  };
}

const rawConfig = (featuresConfig as any)?.default || featuresConfig || {};
export const FEATURES: FeaturesConfig = (rawConfig.categories ? rawConfig : {
  categories: { movies: true, music: false, books: false, games: false },
  flags: { enableTea: true, enableProfile: true }
}) as FeaturesConfig;

/**
 * Checks whether a category is enabled.
 * Can be overridden by NEXT_PUBLIC_FEATURE_CAT_<CATEGORY>=true/false in env if needed.
 */
export function isCategoryEnabled(category: CategoryKey): boolean {
  if (typeof process !== 'undefined' && process.env) {
    const envKey = `NEXT_PUBLIC_FEATURE_CAT_${category.toUpperCase()}`;
    if (process.env[envKey] === 'true') return true;
    if (process.env[envKey] === 'false') return false;
  }
  return !!FEATURES.categories[category];
}

export function getEnabledCategories(): CategoryKey[] {
  const all: CategoryKey[] = ['movies', 'music', 'books', 'games'];
  return all.filter((cat) => isCategoryEnabled(cat));
}

