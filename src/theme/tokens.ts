import { Platform, TextStyle } from 'react-native';

export const COLORS = {
  // Primary app canvas & structural surfaces
  canvas: '#F4F6FA',
  bgTop: '#F4F6FA',
  bgMid: '#F4F6FA',
  bgBottom: '#F4F6FA',
  bgAccentRight: '#F4F6FA',

  // Dark Smart Scan HUD
  scanBgTop: '#0B1120',
  scanBgBottom: '#0B1120',
  scanSurface: '#1E293B',
  scanSurfaceElevated: '#263348',
  scanBracket: '#2DD4BF',
  scanAccentSoft: '#134E4A',
  scanGlass: '#1E293B',
  scanBorder: '#334155',

  // Solid crisp card & input surfaces
  surface: '#FFFFFF',
  surfaceMuted: '#F1F5F9',
  fieldBg: '#F8FAFC',
  border: '#E2E8F0',
  borderStrong: '#CBD5E1',
  divider: '#E2E8F0',

  // Legacy surface aliases (kept during incremental migration)

  // High-contrast slate typography
  textPrimary: '#0F172A',
  textSecondary: '#475569',
  textMuted: '#64748B',
  textInverse: '#FFFFFF',

  // Semantic retail brand & operational accents
  emerald: '#0F7657',
  emeraldDark: '#0B5D44',
  emeraldLight: '#16926C',
  emeraldSoft: '#ECFDF5',
  emeraldBorder: '#A7F3D0',

  blue: '#1D4ED8',
  blueLight: '#2563EB',
  blueSoft: '#EFF6FF',
  blueBorder: '#BFDBFE',

  indigo: '#4F46E5',
  indigoSoft: '#EEF2FF',
  purple: '#6D28D9',
  purpleSoft: '#F5F3FF',
  purpleBorder: '#DDD6FE',

  amber: '#D97706',
  amberSoft: '#FFFBEB',
  amberBorder: '#FDE68A',
  amberText: '#92400E',

  red: '#DC2626',
  redSoft: '#FEF2F2',
  redBorder: '#FECACA',
  redText: '#B91C1C',

  teal: '#0E7490',
  tealSoft: '#ECFEFF',
  pinkTile: '#D84E7B',
  roseSoft: '#FDF2F8',
  roseBorder: '#FBCFE8',

  // App Grid & Bottom Navigation
  appTileBg: '#EEF2FF',
  appTileBorder: '#E2E8F0',
  tabBarBg: '#FFFFFF',
  tabActivePill: '#EFF6FF',
};

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
} as const;

export const RADII = {
  xs: 6,
  sm: 10,
  md: 14, // Unified buttons, inputs, option rows, metric tiles
  lg: 18, // Unified card containers
  xl: 22, // Unified modals & bottom sheets
  pill: 999, // Status badges, filter chips, segmented pills only
} as const;

export const ICON_SIZES = {
  xs: 16,
  sm: 18,
  md: 20,
  lg: 24,
  xl: 28,
} as const;

const TABULAR: TextStyle['fontVariant'] = ['tabular-nums'];

export const TYPOGRAPHY = {
  heroMetric: {
    fontSize: 28,
    fontWeight: '800' as const,
    color: COLORS.textPrimary,
    letterSpacing: -0.6,
    lineHeight: 34,
    fontVariant: TABULAR,
  },
  pageTitle: {
    fontSize: 24,
    fontWeight: '800' as const,
    color: COLORS.textPrimary,
    letterSpacing: -0.5,
    lineHeight: 30,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700' as const,
    color: COLORS.textPrimary,
    letterSpacing: -0.2,
    lineHeight: 22,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700' as const,
    color: COLORS.textPrimary,
    lineHeight: 20,
  },
  body: {
    fontSize: 14,
    fontWeight: '400' as const,
    color: COLORS.textSecondary,
    lineHeight: 20,
  },
  label: {
    fontSize: 13,
    fontWeight: '600' as const,
    color: COLORS.textPrimary,
    lineHeight: 18,
  },
  caption: {
    fontSize: 12,
    fontWeight: '500' as const,
    color: COLORS.textMuted,
    lineHeight: 16,
  },
  micro: {
    fontSize: 11,
    fontWeight: '700' as const,
    color: COLORS.textSecondary,
    lineHeight: 14,
  },
  tabular: {
    fontVariant: TABULAR,
  },
};

export const SHADOWS = {
  card: Platform.select({
    ios: {
      shadowColor: '#0F172A',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.04,
      shadowRadius: 8,
    },
    android: {
      elevation: 1,
    },
    default: {
      shadowColor: '#0F172A',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.04,
      shadowRadius: 8,
    },
  }),
  soft: Platform.select({
    ios: {
      shadowColor: '#0F172A',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.03,
      shadowRadius: 3,
    },
    android: {
      elevation: 1,
    },
    default: {
      shadowColor: '#0F172A',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.03,
      shadowRadius: 3,
    },
  }),
  scanFab: Platform.select({
    ios: {
      shadowColor: '#1D4ED8',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.25,
      shadowRadius: 10,
    },
    android: {
      elevation: 6,
    },
    default: {
      shadowColor: '#1D4ED8',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.25,
      shadowRadius: 10,
    },
  }),
};
