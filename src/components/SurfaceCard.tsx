import React from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { COLORS, RADII, SHADOWS, SPACING } from '../theme/tokens';

export type SurfaceCardVariant =
  | 'default'
  | 'elevated'
  | 'strong'
  | 'subtle'
  | 'muted'
  | 'tintGreen'
  | 'tintBlue'
  | 'tintAmber'
  | 'tintRose';

interface SurfaceCardProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  strong?: boolean;
  variant?: SurfaceCardVariant;
  noPadding?: boolean;
}

const SURFACE_MAP: Record<SurfaceCardVariant, string> = {
  default: COLORS.surface,
  elevated: COLORS.surface,
  strong: COLORS.surface,
  subtle: COLORS.fieldBg,
  muted: COLORS.surfaceMuted,
  tintGreen: COLORS.emeraldSoft,
  tintBlue: COLORS.blueSoft,
  tintAmber: COLORS.amberSoft,
  tintRose: COLORS.redSoft,
};

const BORDER_MAP: Record<SurfaceCardVariant, string> = {
  default: COLORS.border,
  elevated: COLORS.borderStrong,
  strong: COLORS.borderStrong,
  subtle: COLORS.border,
  muted: COLORS.border,
  tintGreen: COLORS.emeraldBorder,
  tintBlue: COLORS.blueBorder,
  tintAmber: COLORS.amberBorder,
  tintRose: COLORS.redBorder,
};

export function SurfaceCard({
  children,
  style,
  strong,
  variant,
  noPadding,
}: SurfaceCardProps) {
  const resolved: SurfaceCardVariant =
    variant ?? (strong ? 'elevated' : 'default');
  const applyShadow =
    resolved === 'default' || resolved === 'elevated' || resolved === 'strong';

  return (
    <View
      style={[
        styles.card,
        applyShadow && SHADOWS.card,
        {
          backgroundColor: SURFACE_MAP[resolved],
          borderColor: BORDER_MAP[resolved],
        },
        noPadding && styles.noPadding,
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: RADII.lg,
    borderWidth: 1,
    padding: SPACING.lg,
    overflow: 'hidden',
  },
  noPadding: {
    padding: 0,
  },
});
