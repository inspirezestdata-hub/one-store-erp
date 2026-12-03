import { Platform, TextStyle } from 'react-native';

export const LIGHT_COLORS = {
  // Primary app canvas & multi-stop atmospheric backdrop
  canvas: '#EAF1FF',
  bgTop: '#E5EEFF',
  bgMid: '#F2F6FD',
  bgBottom: '#E6F8F3',
  bgAccentRight: '#EEF2FF',

  // Ambient glass orbs
  glassOrbBlue: 'rgba(37, 99, 235, 0.16)',
  glassOrbEmerald: 'rgba(16, 185, 129, 0.14)',
  glassOrbIndigo: 'rgba(99, 102, 241, 0.14)',
  glassOrbTealDark: 'rgba(45, 212, 191, 0.14)',
  glassOrbIndigoDark: 'rgba(99, 102, 241, 0.16)',

  // Dark Smart Scan HUD
  scanBgTop: '#060B18',
  scanBgBottom: '#0A1D24',
  scanSurface: 'rgba(15, 23, 42, 0.62)',
  scanSurfaceElevated: 'rgba(30, 41, 59, 0.74)',
  scanBracket: '#2DD4BF',
  scanAccentSoft: 'rgba(19, 78, 74, 0.72)',
  scanGlass: 'rgba(15, 23, 42, 0.66)',
  scanBorder: 'rgba(148, 163, 184, 0.3)',

  // Translucent frosted glass surfaces & specular borders
  surface: 'rgba(255, 255, 255, 0.68)',
  surfaceStrong: 'rgba(255, 255, 255, 0.82)',
  surfaceMuted: 'rgba(241, 245, 249, 0.64)',
  fieldBg: 'rgba(255, 255, 255, 0.58)',
  border: 'rgba(255, 255, 255, 0.84)',
  borderStrong: 'rgba(203, 213, 225, 0.72)',
  glassRimTop: 'rgba(255, 255, 255, 0.96)',
  glassSheenStart: 'rgba(255, 255, 255, 0.54)',
  glassSheenEnd: 'rgba(255, 255, 255, 0.08)',
  glassBackdrop: 'rgba(15, 23, 42, 0.42)',
  glassSheetBg: 'rgba(255, 255, 255, 0.78)',
  switchTrackOff: '#CBD5E1',
  spinnerBg: '#FFFFFF',
  divider: 'rgba(148, 163, 184, 0.24)',

  // High-contrast slate typography
  textPrimary: '#0F172A',
  textSecondary: '#475569',
  textMuted: '#64748B',
  textInverse: '#FFFFFF',

  // Semantic retail brand & frosted tint accents
  emerald: '#0F7657',
  emeraldDark: '#0B5D44',
  emeraldLight: '#16926C',
  emeraldSoft: 'rgba(236, 253, 245, 0.74)',
  emeraldBorder: 'rgba(167, 243, 208, 0.78)',

  blue: '#1D4ED8',
  blueLight: '#2563EB',
  blueSoft: 'rgba(239, 246, 255, 0.76)',
  blueBorder: 'rgba(191, 219, 254, 0.84)',

  indigo: '#4F46E5',
  indigoSoft: 'rgba(238, 242, 255, 0.76)',
  purple: '#6D28D9',
  purpleSoft: 'rgba(245, 243, 255, 0.76)',
  purpleBorder: 'rgba(221, 214, 254, 0.84)',

  amber: '#D97706',
  amberSoft: 'rgba(255, 251, 235, 0.76)',
  amberBorder: 'rgba(253, 230, 138, 0.82)',
  amberText: '#92400E',

  red: '#DC2626',
  redSoft: 'rgba(254, 242, 242, 0.78)',
  redBorder: 'rgba(254, 202, 202, 0.84)',
  redText: '#B91C1C',

  teal: '#0E7490',
  tealSoft: 'rgba(236, 254, 255, 0.76)',
  pinkTile: '#D84E7B',
  roseSoft: 'rgba(253, 242, 248, 0.76)',
  roseBorder: 'rgba(251, 207, 232, 0.84)',

  // App Grid & Bottom Glass Dock
  appTileBg: 'rgba(238, 242, 255, 0.72)',
  appTileBorder: 'rgba(255, 255, 255, 0.82)',
  tabBarBg: 'rgba(255, 255, 255, 0.74)',
  tabActivePill: 'rgba(219, 234, 254, 0.78)',
};

export type ThemeColors = typeof LIGHT_COLORS;

export const DARK_COLORS: ThemeColors = {
  // Deep Obsidian atmospheric glass canvas
  canvas: '#060B18',
  bgTop: '#060B18',
  bgMid: '#0B1326',
  bgBottom: '#071B1E',
  bgAccentRight: '#111834',

  // Ambient dark glass orbs
  glassOrbBlue: 'rgba(59, 130, 246, 0.22)',
  glassOrbEmerald: 'rgba(16, 185, 129, 0.18)',
  glassOrbIndigo: 'rgba(129, 140, 248, 0.18)',
  glassOrbTealDark: 'rgba(45, 212, 191, 0.16)',
  glassOrbIndigoDark: 'rgba(99, 102, 241, 0.2)',

  // Dark Smart Scan HUD
  scanBgTop: '#060B18',
  scanBgBottom: '#0A1D24',
  scanSurface: 'rgba(15, 23, 42, 0.68)',
  scanSurfaceElevated: 'rgba(30, 41, 59, 0.82)',
  scanBracket: '#2DD4BF',
  scanAccentSoft: 'rgba(19, 78, 74, 0.76)',
  scanGlass: 'rgba(15, 23, 42, 0.72)',
  scanBorder: 'rgba(148, 163, 184, 0.3)',

  // Translucent dark frosted glass surfaces & specular borders
  surface: 'rgba(18, 28, 48, 0.72)',
  surfaceStrong: 'rgba(24, 36, 62, 0.84)',
  surfaceMuted: 'rgba(15, 23, 42, 0.68)',
  fieldBg: 'rgba(15, 23, 42, 0.64)',
  border: 'rgba(148, 163, 184, 0.22)',
  borderStrong: 'rgba(148, 163, 184, 0.34)',
  glassRimTop: 'rgba(255, 255, 255, 0.18)',
  glassSheenStart: 'rgba(255, 255, 255, 0.11)',
  glassSheenEnd: 'rgba(255, 255, 255, 0.01)',
  glassBackdrop: 'rgba(2, 6, 23, 0.68)',
  glassSheetBg: 'rgba(15, 23, 42, 0.82)',
  switchTrackOff: '#334155',
  spinnerBg: '#1E293B',
  divider: 'rgba(148, 163, 184, 0.18)',

  // High-contrast crisp dark-mode typography
  textPrimary: '#F8FAFC',
  textSecondary: '#CBD5E1',
  textMuted: '#94A3B8',
  textInverse: '#FFFFFF',

  // Vivid legible dark-mode retail accents & translucent tints
  emerald: '#10B981',
  emeraldDark: '#059669',
  emeraldLight: '#34D399',
  emeraldSoft: 'rgba(6, 78, 59, 0.44)',
  emeraldBorder: 'rgba(52, 211, 153, 0.42)',

  blue: '#3B82F6',
  blueLight: '#60A5FA',
  blueSoft: 'rgba(30, 58, 138, 0.42)',
  blueBorder: 'rgba(96, 165, 250, 0.44)',

  indigo: '#818CF8',
  indigoSoft: 'rgba(49, 46, 129, 0.44)',
  purple: '#A78BFA',
  purpleSoft: 'rgba(76, 29, 149, 0.44)',
  purpleBorder: 'rgba(167, 139, 250, 0.44)',

  amber: '#FBBF24',
  amberSoft: 'rgba(120, 53, 15, 0.44)',
  amberBorder: 'rgba(251, 191, 36, 0.42)',
  amberText: '#FDE68A',

  red: '#F87171',
  redSoft: 'rgba(127, 29, 29, 0.44)',
  redBorder: 'rgba(248, 113, 113, 0.44)',
  redText: '#FCA5A5',

  teal: '#22D3EE',
  tealSoft: 'rgba(22, 78, 99, 0.44)',
  pinkTile: '#F472B6',
  roseSoft: 'rgba(131, 24, 67, 0.44)',
  roseBorder: 'rgba(244, 114, 182, 0.42)',

  // App Grid & Bottom Dark Glass Dock
  appTileBg: 'rgba(30, 41, 59, 0.72)',
  appTileBorder: 'rgba(148, 163, 184, 0.24)',
  tabBarBg: 'rgba(15, 23, 42, 0.78)',
  tabActivePill: 'rgba(59, 130, 246, 0.24)',
};

export const COLORS = LIGHT_COLORS;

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

export function createTypography(colors: ThemeColors) {
  return {
    heroMetric: {
      fontSize: 28,
      fontWeight: '800' as const,
      color: colors.textPrimary,
      letterSpacing: -0.6,
      lineHeight: 34,
      fontVariant: TABULAR,
    },
    pageTitle: {
      fontSize: 24,
      fontWeight: '800' as const,
      color: colors.textPrimary,
      letterSpacing: -0.5,
      lineHeight: 30,
    },
    sectionTitle: {
      fontSize: 16,
      fontWeight: '700' as const,
      color: colors.textPrimary,
      letterSpacing: -0.2,
      lineHeight: 22,
    },
    cardTitle: {
      fontSize: 15,
      fontWeight: '700' as const,
      color: colors.textPrimary,
      lineHeight: 20,
    },
    body: {
      fontSize: 14,
      fontWeight: '400' as const,
      color: colors.textSecondary,
      lineHeight: 20,
    },
    label: {
      fontSize: 13,
      fontWeight: '600' as const,
      color: colors.textPrimary,
      lineHeight: 18,
    },
    caption: {
      fontSize: 12,
      fontWeight: '500' as const,
      color: colors.textMuted,
      lineHeight: 16,
    },
    micro: {
      fontSize: 11,
      fontWeight: '700' as const,
      color: colors.textSecondary,
      lineHeight: 14,
    },
    tabular: {
      fontVariant: TABULAR,
    },
  };
}

export type ThemeTypography = ReturnType<typeof createTypography>;
export const TYPOGRAPHY = createTypography(LIGHT_COLORS);

export const SHADOWS = {
  card: Platform.select({
    ios: {
      shadowColor: '#0F172A',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.08,
      shadowRadius: 16,
    },
    android: {
      elevation: 0,
    },
    default: {
      shadowColor: '#0F172A',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.08,
      shadowRadius: 16,
    },
  }),
  soft: Platform.select({
    ios: {
      shadowColor: '#0F172A',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.05,
      shadowRadius: 6,
    },
    android: {
      elevation: 0,
    },
    default: {
      shadowColor: '#0F172A',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.05,
      shadowRadius: 6,
    },
  }),
  scanFab: Platform.select({
    ios: {
      shadowColor: '#1D4ED8',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.3,
      shadowRadius: 14,
    },
    android: {
      elevation: 6,
    },
    default: {
      shadowColor: '#1D4ED8',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.3,
      shadowRadius: 14,
    },
  }),
};
