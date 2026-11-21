/**
 * CultPop Curated Exclusives & Prestige Gaming Configuration
 * Provides configurable lists of curated IGDB game IDs across gaming ecosystems.
 */

export interface CuratedExclusivesConfig {
  playstation: number[];
  nintendo: number[];
  xbox: number[];
  indieMasterpieces: number[];
}

export const CURATED_GAME_EXCLUSIVES: CuratedExclusivesConfig = {
  // PlayStation 5 Premier Exclusives & Console Launch Titles (IGDB IDs)
  playstation: [
    204363, // Final Fantasy VII Rebirth
    203804, // Marvel's Spider-Man 2
    298495, // Astro Bot
    208754, // Stellar Blade
    143588, // God of War Ragnarök
    136582, // Horizon Forbidden West
    136585, // Ratchet & Clank: Rift Apart
    136584, // Returnal
    136583, // Demon's Souls (PS5)
    203803, // Wolverine
    203805, // Death Stranding 2: On The Beach
    119171, // Ghost of Yōtei
  ],

  // Nintendo Switch Premier Exclusives (IGDB IDs)
  nintendo: [
    119388, // The Legend of Zelda: Tears of the Kingdom
    26758,  // Super Mario Odyssey
    144044, // Metroid Dread
    27715,  // Super Smash Bros. Ultimate
    144050, // The Legend of Zelda: Echoes of Wisdom
  ],

  // Xbox & PC Studio Exclusives (IGDB IDs)
  xbox: [
    138234, // Forza Horizon 5
    109462, // Starfield
    143854, // Senua's Saga: Hellblade II
    143621, // Indiana Jones and the Great Circle
    119280, // Fable
  ],

  // Indie Masterpieces & Critical Darlings
  indieMasterpieces: [
    18115,  // Hades II
    119133, // Elden Ring
    119277, // Baldur's Gate 3
    18017,  // Alan Wake 2
    137452, // Black Myth: Wukong
    269550, // Helldivers 2
    252758, // Metaphor: ReFantazio
  ],
};

export function isCuratedExclusive(igdbId: number, platform?: 'playstation' | 'nintendo' | 'xbox'): boolean {
  if (platform) {
    return CURATED_GAME_EXCLUSIVES[platform]?.includes(igdbId) || false;
  }
  return (
    CURATED_GAME_EXCLUSIVES.playstation.includes(igdbId) ||
    CURATED_GAME_EXCLUSIVES.nintendo.includes(igdbId) ||
    CURATED_GAME_EXCLUSIVES.xbox.includes(igdbId)
  );
}

