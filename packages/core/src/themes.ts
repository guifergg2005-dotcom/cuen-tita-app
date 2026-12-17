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
    badge: 'Negro & Rosado · Exclusivo Wendy 💖',
    exclusiveForWendy: true,
    colors: {
      bg: '#040306',
      bgSecondary: '#0a070d',
      surface: '#110b15',
      surfaceRaised: '#19101f',
      surfaceClay: '#140d19',
      border: '#2c172e',
      borderAccent: 'rgba(244, 114, 182, 0.56)',
      accent: '#f472b6',
      accentBright: '#ff85c0',
      accentDeep: '#db2777',
      accentInk: '#19030f',
      accentSoftBg: 'rgba(244, 114, 182, 0.14)',
      textPrimary: '#fdf2f8',
      textSecondary: '#ebd1e2',
      textMuted: '#a9859f',
      positive: '#34d399',
      negative: '#fb7185',
      warning: '#fbbf24',
      info: '#e879f9',
      starGlow: 'rgba(244, 114, 182, 0.28)',
    },
  },
  wendy_pro: {
    id: 'wendy_pro',
    name: 'Wendy Pro (Negro & Dorado)',
    badge: 'Edición Lujo Pro · Exclusivo Wendy 👑',
    exclusiveForWendy: true,
    colors: {
      bg: '#030305',
      bgSecondary: '#08080c',
      surface: '#100f14',
      surfaceRaised: '#18161e',
      surfaceClay: '#141219',
      border: '#2a2417',
      borderAccent: 'rgba(245, 196, 81, 0.62)',
      accent: '#f5c451',
      accentBright: '#ffe184',
      accentDeep: '#c89328',
      accentInk: '#140e02',
      accentSoftBg: 'rgba(245, 196, 81, 0.14)',
      textPrimary: '#fdfbf5',
      textSecondary: '#dfd5be',
      textMuted: '#a2967b',
      positive: '#4ade80',
      negative: '#fb7185',
      warning: '#f59e0b',
      info: '#f5c451',
      starGlow: 'rgba(245, 196, 81, 0.36)',
    },
  },
};

export function resolveActiveTheme(requestedTheme: AppThemeId, isWendyVip: boolean): ThemeTokens {
  if ((requestedTheme === 'wendy_rose' || requestedTheme === 'wendy_pro') && !isWendyVip) {
    return APP_THEMES.original;
  }
  return APP_THEMES[requestedTheme] ?? APP_THEMES.original;
}
