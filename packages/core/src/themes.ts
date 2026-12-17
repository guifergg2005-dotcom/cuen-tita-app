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
  emerald_night: {
    id: 'emerald_night',
    name: 'Esmeralda Nocturna',
    badge: 'Negro & Esmeralda',
    exclusiveForWendy: false,
    colors: {
      bg: '#040a08',
      bgSecondary: '#081410',
      surface: '#0d1d17',
      surfaceRaised: '#132820',
      surfaceClay: '#10221b',
      border: '#1b3b2f',
      borderAccent: 'rgba(16, 185, 129, 0.48)',
      accent: '#10b981',
      accentBright: '#34d399',
      accentDeep: '#059669',
      accentInk: '#03150e',
      accentSoftBg: 'rgba(16, 185, 129, 0.14)',
      textPrimary: '#ecfdf5',
      textSecondary: '#a7f3d0',
      textMuted: '#6ea894',
      positive: '#4ade80',
      negative: '#fb7185',
      warning: '#fbbf24',
      info: '#2dd4bf',
      starGlow: 'rgba(16, 185, 129, 0.28)',
    },
  },
  cyber_ocean: {
    id: 'cyber_ocean',
    name: 'Océano Cobalto',
    badge: 'Azul & Cyan Eléctrico',
    exclusiveForWendy: false,
    colors: {
      bg: '#040914',
      bgSecondary: '#091224',
      surface: '#0e1a30',
      surfaceRaised: '#152542',
      surfaceClay: '#112038',
      border: '#1e355c',
      borderAccent: 'rgba(56, 189, 248, 0.5)',
      accent: '#38bdf8',
      accentBright: '#7dd3fc',
      accentDeep: '#0284c7',
      accentInk: '#041421',
      accentSoftBg: 'rgba(56, 189, 248, 0.14)',
      textPrimary: '#f0f9ff',
      textSecondary: '#bae6fd',
      textMuted: '#7a9ec0',
      positive: '#4ade80',
      negative: '#fb7185',
      warning: '#fbbf24',
      info: '#38bdf8',
      starGlow: 'rgba(56, 189, 248, 0.28)',
    },
  },
  amethyst_noir: {
    id: 'amethyst_noir',
    name: 'Amatista Noir',
    badge: 'Carbón & Violeta',
    exclusiveForWendy: false,
    colors: {
      bg: '#07050c',
      bgSecondary: '#100b1a',
      surface: '#171026',
      surfaceRaised: '#211736',
      surfaceClay: '#1b132d',
      border: '#322252',
      borderAccent: 'rgba(168, 85, 247, 0.52)',
      accent: '#a855f7',
      accentBright: '#c084fc',
      accentDeep: '#7e22ce',
      accentInk: '#160624',
      accentSoftBg: 'rgba(168, 85, 247, 0.15)',
      textPrimary: '#faf5ff',
      textSecondary: '#e9d5ff',
      textMuted: '#a289bf',
      positive: '#4ade80',
      negative: '#fb7185',
      warning: '#fbbf24',
      info: '#c084fc',
      starGlow: 'rgba(168, 85, 247, 0.3)',
    },
  },
  crimson_carbon: {
    id: 'crimson_carbon',
    name: 'Carbón Carmesí',
    badge: 'Negro Mate & Rubí',
    exclusiveForWendy: false,
    colors: {
      bg: '#080406',
      bgSecondary: '#13090c',
      surface: '#1b0d12',
      surfaceRaised: '#26131a',
      surfaceClay: '#201016',
      border: '#3f1c26',
      borderAccent: 'rgba(244, 63, 94, 0.52)',
      accent: '#f43f5e',
      accentBright: '#fb7185',
      accentDeep: '#be123c',
      accentInk: '#1f0309',
      accentSoftBg: 'rgba(244, 63, 94, 0.15)',
      textPrimary: '#fff1f2',
      textSecondary: '#fecdd3',
      textMuted: '#b5848e',
      positive: '#4ade80',
      negative: '#fb7185',
      warning: '#fbbf24',
      info: '#fda4af',
      starGlow: 'rgba(244, 63, 94, 0.28)',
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
