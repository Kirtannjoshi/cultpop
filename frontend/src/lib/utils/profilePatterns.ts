/**
 * WhatsApp-inspired subtle tileable SVG profile background patterns
 * and deterministic SVG avatar fallback generator.
 */

export type ProfileBgPattern = 'none' | 'cinema' | 'doodle' | 'geometric' | 'waves';

export const PROFILE_BG_PATTERNS: Array<{
  id: ProfileBgPattern;
  label: string;
  desc: string;
}> = [
  { id: 'none', label: 'None', desc: 'Clean solid background' },
  { id: 'doodle', label: 'Pop doodles', desc: 'Stars, film, discs, books' },
  { id: 'cinema', label: 'Cinema reels', desc: 'Frames & clapperboards' },
  { id: 'geometric', label: 'Geometric', desc: 'Minimal architectural grid' },
  { id: 'waves', label: 'Contour waves', desc: 'Soft editorial lines' },
];

export function getProfilePatternDataUri(
  pattern: ProfileBgPattern,
  isLightTheme: boolean
): string | null {
  if (!pattern || pattern === 'none') return null;

  const stroke = isLightTheme ? '%231f1b16' : '%23efe9de';

  switch (pattern) {
    case 'doodle':
      return `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='140' height='140' viewBox='0 0 140 140' fill='none'%3E%3Cg stroke='${stroke}' stroke-width='1.2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolygon points='24,14 27,21 34,21 28,25 30,32 24,28 18,32 20,25 14,21 21,21'/%3E%3Ccircle cx='104' cy='28' r='11'/%3E%3Ccircle cx='104' cy='28' r='3'/%3E%3Crect x='18' y='82' width='22' height='16' rx='2'/%3E%3Cline x1='24' y1='82' x2='24' y2='98'/%3E%3Cline x1='34' y1='82' x2='34' y2='98'/%3E%3Cpath d='M92 92 h20 a3 3 0 0 1 3 3 v12 a3 3 0 0 1 -3 3 h-20 z'/%3E%3Cpath d='M62 56 l8 4 l-8 4 z'/%3E%3Ccircle cx='66' cy='60' r='11'/%3E%3Cpath d='M58 118 q6 -8 12 0 t12 0'/%3E%3C/g%3E%3C/svg%3E")`;
    case 'cinema':
      return `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120' viewBox='0 0 120 120' fill='none'%3E%3Cg stroke='${stroke}' stroke-width='1.2' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='14' y='16' width='32' height='24' rx='3'/%3E%3Cline x1='14' y1='22' x2='46' y2='22'/%3E%3Cline x1='22' y1='16' x2='26' y2='22'/%3E%3Cline x1='34' y1='16' x2='38' y2='22'/%3E%3Crect x='72' y='68' width='30' height='22' rx='3'/%3E%3Cpolygon points='84,74 84,84 93,79'/%3E%3Ccircle cx='88' cy='28' r='10'/%3E%3Ccircle cx='88' cy='28' r='2.5'/%3E%3Cpath d='M22 78 h18 v18 h-18 z'/%3E%3Cline x1='26' y1='78' x2='26' y2='96'/%3E%3Cline x1='36' y1='78' x2='36' y2='96'/%3E%3C/g%3E%3C/svg%3E")`;
    case 'geometric':
      return `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='48' height='48' viewBox='0 0 48 48' fill='none'%3E%3Cg stroke='${stroke}' stroke-width='1'%3E%3Cpath d='M0 24 H48 M24 0 V48'/%3E%3Ccircle cx='24' cy='24' r='6'/%3E%3C/g%3E%3C/svg%3E")`;
    case 'waves':
      return `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='60' viewBox='0 0 120 60' fill='none'%3E%3Cpath d='M0 20 Q30 4 60 20 T120 20 M0 46 Q30 30 60 46 T120 46' stroke='${stroke}' stroke-width='1.2'/%3E%3C/svg%3E")`;
    default:
      return null;
  }
}

/** Deterministic SVG fallback avatar when Open Avatar API is unreachable. */
export function generateFallbackAvatarSvg(seed: string): string {
  const palette = ['#FF4B2B', '#D97706', '#059669', '#0891B2', '#4F46E5', '#7C3AED'];
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = seed.charCodeAt(i) + ((hash << 5) - hash);
  }
  const color = palette[Math.abs(hash) % palette.length];
  const initial = (seed.trim()[0] || 'C').toUpperCase();
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128"><rect width="128" height="128" rx="64" fill="${color}"/><text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" fill="#ffffff" font-family="system-ui, sans-serif" font-size="52" font-weight="600">${initial}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

