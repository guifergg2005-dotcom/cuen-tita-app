import type { AppThemeId } from './types';

export interface ThemeTokens {
  id: AppThemeId;
  name: string;
  badge: string;
  exclusiveForWendy: boolean;
  colors: {
    bg: string;
    bgSecondary: string;
    surface: string;
    surfaceRaised: string;
    surfaceClay: string;
    border: string;
    borderAccent: string;
    accent: string;
    accentBright: string;
    accentDeep: string;
    accentInk: string;
    accentSoftBg: string;
    textPrimary: string;
    textSecondary: string;
    textMuted: string;
    positive: string;
    negative: string;
    warning: string;
    info: string;
    starGlow: string;
  };
}

export const APP_THEMES: Record<AppThemeId, ThemeTokens> = {
  original: {
    id: 'original',
    name: 'Universo Dorado (Original)',
    badge: 'Clásico Espacial',
    exclusiveForWendy: false,
    colors: {
      bg: '#080b12',
      bgSecondary: '#0d1320',
      surface: '#131826',
      surfaceRaised: '#1b2234',
      surfaceClay: '#1f1e27',
      border: '#1e2942',
      borderAccent: 'rgba(208, 165, 92, 0.42)',
      accent: '#d0a55c',
      accentBright: '#f3ce7f',
      accentDeep: '#a8803f',
      accentInk: '#1a1206',
      accentSoftBg: 'rgba(208, 165, 92, 0.14)',
      textPrimary: '#f3f5fa',
      textSecondary: '#b3bccd',
      textMuted: '#8893a6',
      positive: '#4ade80',
      negative: '#f87171',
      warning: '#f59e0b',
      info: '#5bd6f0',
      starGlow: 'rgba(243, 206, 127, 0.22)',
    },
  },
  wendy_rose: {
    id: 'wendy_rose',
    name: 'Obsidiana & Rosa (Edición Wendy)',
    badge: 'Exclusivo para Wendy ✨',
    exclusiveForWendy: true,
    colors: {
      bg: '#080509',
      bgSecondary: '#120912',
      surface: '#190d19',
      surfaceRaised: '#241324',
      surfaceClay: '#201020',
      border: '#381b36',
      borderAccent: 'rgba(244, 114, 182, 0.52)',
      accent: '#f472b6',
      accentBright: '#f9a8d4',
      accentDeep: '#db2777',
      accentInk: '#1f0513',
      accentSoftBg: 'rgba(244, 114, 182, 0.16)',
      textPrimary: '#fdf2f8',
      textSecondary: '#f5d0e6',
      textMuted: '#bc8fac',
      positive: '#34d399',
      negative: '#fb7185',
      warning: '#fbbf24',
      info: '#e879f9',
      starGlow: 'rgba(244, 114, 182, 0.28)',
    },
  },
};

export function resolveActiveTheme(requestedTheme: AppThemeId, isWendyVip: boolean): ThemeTokens {
  if (requestedTheme === 'wendy_rose' && !isWendyVip) {
    return APP_THEMES.original;
  }
  return APP_THEMES[requestedTheme] ?? APP_THEMES.original;
}
