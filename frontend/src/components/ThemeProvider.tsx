'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';

export type Theme = 'dark' | 'light' | 'dusk' | 'detroit' | 'forest' | 'bordeaux' | 'system';
export type ResolvedTheme = 'dark' | 'light' | 'dusk' | 'detroit' | 'forest' | 'bordeaux';
export type AccentColor = 'red' | 'vermilion' | 'amber' | 'jade' | 'cyan' | 'indigo' | 'violet' | 'custom';
export type PosterSize = 'sm' | 'md' | 'lg' | 'xl';

export interface AccentConfig {
  id: Exclude<AccentColor, 'custom'>;
  label: string;
  color: string;
  hover: string;
  glow: string;
}

export const ACCENT_PRESETS: Record<Exclude<AccentColor, 'custom'>, AccentConfig> = {
  red: {
    id: 'red',
    label: 'Ember Red',
    color: '#FF4B2B',
    hover: '#E03E20',
    glow: 'rgba(255, 75, 43, 0.22)',
  },
  vermilion: {
    id: 'vermilion',
    label: 'Vermilion',
    color: '#E11D48',
    hover: '#BE123C',
    glow: 'rgba(225, 29, 72, 0.22)',
  },
  amber: {
    id: 'amber',
    label: 'Warm Amber',
    color: '#D97706',
    hover: '#B45309',
    glow: 'rgba(217, 119, 6, 0.22)',
  },
  jade: {
    id: 'jade',
    label: 'Imperial Jade',
    color: '#059669',
    hover: '#047857',
    glow: 'rgba(5, 150, 105, 0.22)',
  },
  cyan: {
    id: 'cyan',
    label: 'Electric Cyan',
    color: '#0891B2',
    hover: '#0E7490',
    glow: 'rgba(8, 145, 178, 0.22)',
  },
  indigo: {
    id: 'indigo',
    label: 'Aizome Indigo',
    color: '#4F46E5',
    hover: '#4338CA',
    glow: 'rgba(79, 70, 229, 0.22)',
  },
  violet: {
    id: 'violet',
    label: 'Plum Violet',
    color: '#7C3AED',
    hover: '#6D28D9',
    glow: 'rgba(124, 58, 237, 0.22)',
  },
};

/** Validates and normalizes a 3 or 6-digit hex color string. */
export function normalizeHexColor(input: string): string | null {
  const cleaned = input.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    const expanded = cleaned
      .split('')
      .map((c) => c + c)
      .join('');
    return `#${expanded.toUpperCase()}`;
  }
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return `#${cleaned.toUpperCase()}`;
  }
  return null;
}

/** Computes WCAG relative luminance and returns accessible foreground text color. */
export function getAccessibleForeground(hex: string): '#161513' | '#FFFFFF' {
  const normalized = normalizeHexColor(hex) || '#FF4B2B';
  const r = parseInt(normalized.slice(1, 3), 16) / 255;
  const g = parseInt(normalized.slice(3, 5), 16) / 255;
  const b = parseInt(normalized.slice(5, 7), 16) / 255;

  const toLinear = (c: number) =>
    c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  const luminance = 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);

  return luminance > 0.42 ? '#161513' : '#FFFFFF';
}

function darkenHex(hex: string, factor = 0.86): string {
  const normalized = normalizeHexColor(hex) || '#FF4B2B';
  const r = Math.max(0, Math.round(parseInt(normalized.slice(1, 3), 16) * factor));
  const g = Math.max(0, Math.round(parseInt(normalized.slice(3, 5), 16) * factor));
  const b = Math.max(0, Math.round(parseInt(normalized.slice(5, 7), 16) * factor));
  return `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase()}`;
}

function hexToRgba(hex: string, alpha: number): string {
  const normalized = normalizeHexColor(hex) || '#FF4B2B';
  const r = parseInt(normalized.slice(1, 3), 16);
  const g = parseInt(normalized.slice(3, 5), 16);
  const b = parseInt(normalized.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

interface ThemeContextType {
  theme: Theme;
  resolvedTheme: ResolvedTheme;
  setTheme: (theme: Theme) => void;
  accent: AccentColor;
  setAccent: (accent: AccentColor) => void;
  customAccentHex: string;
  setCustomAccent: (hex: string) => void;
  activeAccentHex: string;
  posterSize: PosterSize;
  setPosterSize: (size: PosterSize) => void;
}

const ThemeContext = createContext<ThemeContextType>({
  theme: 'dark',
  resolvedTheme: 'dark',
  setTheme: () => {},
  accent: 'red',
  setAccent: () => {},
  customAccentHex: '#FF4B2B',
  setCustomAccent: () => {},
  activeAccentHex: '#FF4B2B',
  posterSize: 'md',
  setPosterSize: () => {},
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<Theme>('dark');
  const [resolvedTheme, setResolvedTheme] = useState<ResolvedTheme>('dark');
  const [accent, setAccentState] = useState<AccentColor>('red');
  const [customAccentHex, setCustomAccentHex] = useState<string>('#FF4B2B');
  const [posterSize, setPosterSizeState] = useState<PosterSize>('md');
  const [mounted, setMounted] = useState(false);

  const applyAccent = (acc: AccentColor, customHex?: string) => {
    const root = document.documentElement;
    let color = ACCENT_PRESETS.red.color;
    let hover = ACCENT_PRESETS.red.hover;
    let glow = ACCENT_PRESETS.red.glow;

    if (acc === 'custom') {
      const valid = normalizeHexColor(customHex || '') || '#FF4B2B';
      color = valid;
      hover = darkenHex(valid, 0.86);
      glow = hexToRgba(valid, 0.22);
    } else {
      const preset = ACCENT_PRESETS[acc] || ACCENT_PRESETS.red;
      color = preset.color;
      hover = preset.hover;
      glow = preset.glow;
    }

    const foreground = getAccessibleForeground(color);
    const soft = hexToRgba(color, 0.14);

    root.setAttribute('data-accent', acc);
    root.style.setProperty('--primary', color);
    root.style.setProperty('--primary-hover', hover);
    root.style.setProperty('--accent', color);
    root.style.setProperty('--accent-foreground', foreground);
    root.style.setProperty('--accent-soft', soft);
    root.style.setProperty('--accent-glow', glow);
  };

  const applyTheme = (t: Theme) => {
    let resolved: ResolvedTheme = 'dark';
    if (t === 'system') {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      resolved = prefersDark ? 'dark' : 'light';
    } else {
      resolved = t;
    }

    setResolvedTheme(resolved);

    const root = document.documentElement;
    root.classList.remove('dark', 'light', 'dusk', 'sepia', 'detroit', 'forest', 'bordeaux');
    root.classList.add(resolved);
    root.setAttribute('data-theme', resolved);
    root.style.colorScheme = resolved === 'light' ? 'light' : 'dark';
  };

  useEffect(() => {
    setMounted(true);
    const savedTheme = (localStorage.getItem('cultpop_theme') as Theme) || 'dark';
    const savedAccent = (localStorage.getItem('cultpop_accent') as AccentColor) || 'red';
    const savedCustomHex = normalizeHexColor(localStorage.getItem('cultpop_custom_accent') || '') || '#FF4B2B';
    const savedPosterSize = (localStorage.getItem('cultpop_poster_size') as PosterSize) || 'md';

    setThemeState(savedTheme);
    setAccentState(savedAccent);
    setCustomAccentHex(savedCustomHex);
    setPosterSizeState(savedPosterSize);
    applyTheme(savedTheme);
    applyAccent(savedAccent, savedCustomHex);

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleSystemChange = () => {
      const current = localStorage.getItem('cultpop_theme') as Theme;
      if (current === 'system') {
        applyTheme('system');
      }
    };

    const handleStorage = (e: StorageEvent) => {
      if (e.key === 'cultpop_theme' && e.newValue) {
        const newTheme = e.newValue as Theme;
        setThemeState(newTheme);
        applyTheme(newTheme);
      }
      if (e.key === 'cultpop_accent' && e.newValue) {
        const newAcc = e.newValue as AccentColor;
        const hex = normalizeHexColor(localStorage.getItem('cultpop_custom_accent') || '') || '#FF4B2B';
        setAccentState(newAcc);
        applyAccent(newAcc, hex);
      }
      if (e.key === 'cultpop_custom_accent' && e.newValue) {
        const hex = normalizeHexColor(e.newValue) || '#FF4B2B';
        setCustomAccentHex(hex);
        if ((localStorage.getItem('cultpop_accent') as AccentColor) === 'custom') {
          applyAccent('custom', hex);
        }
      }
      if (e.key === 'cultpop_poster_size' && e.newValue) {
        setPosterSizeState(e.newValue as PosterSize);
      }
    };

    mediaQuery.addEventListener('change', handleSystemChange);
    window.addEventListener('storage', handleStorage);

    return () => {
      mediaQuery.removeEventListener('change', handleSystemChange);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  const setTheme = (newTheme: Theme) => {
    setThemeState(newTheme);
    localStorage.setItem('cultpop_theme', newTheme);
    applyTheme(newTheme);
    window.dispatchEvent(new Event('cultpop-theme-change'));
  };

  const setAccent = (newAccent: AccentColor) => {
    setAccentState(newAccent);
    localStorage.setItem('cultpop_accent', newAccent);
    applyAccent(newAccent, customAccentHex);
    window.dispatchEvent(new Event('cultpop-accent-change'));
  };

  const setCustomAccent = (hex: string) => {
    const normalized = normalizeHexColor(hex);
    if (!normalized) return;
    setCustomAccentHex(normalized);
    setAccentState('custom');
    localStorage.setItem('cultpop_custom_accent', normalized);
    localStorage.setItem('cultpop_accent', 'custom');
    applyAccent('custom', normalized);
    window.dispatchEvent(new Event('cultpop-accent-change'));
  };

  const setPosterSize = (size: PosterSize) => {
    setPosterSizeState(size);
    localStorage.setItem('cultpop_poster_size', size);
    window.dispatchEvent(new Event('cultpop-poster-size-change'));
  };

  const activeAccentHex =
    accent === 'custom'
      ? customAccentHex
      : (ACCENT_PRESETS[accent]?.color || ACCENT_PRESETS.red.color);

  return (
    <ThemeContext.Provider
      value={{
        theme,
        resolvedTheme: mounted ? resolvedTheme : 'dark',
        setTheme,
        accent,
        setAccent,
        customAccentHex,
        setCustomAccent,
        activeAccentHex,
        posterSize,
        setPosterSize,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
