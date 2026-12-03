import React from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../context/ThemeContext';
import { RADII, SHADOWS, SPACING } from '../theme/tokens';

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

export function SurfaceCard({
  children,
  style,
  strong,
  variant,
  noPadding,
}: SurfaceCardProps) {
  const { colors } = useTheme();
  const resolved: SurfaceCardVariant =
    variant ?? (strong ? 'elevated' : 'default');
  const applyShadow =
    resolved === 'default' || resolved === 'elevated' || resolved === 'strong';

  const surfaceMap: Record<SurfaceCardVariant, string> = {
    default: colors.surface,
    elevated: colors.surfaceStrong,
    strong: colors.surfaceStrong,
    subtle: colors.fieldBg,
    muted: colors.surfaceMuted,
    tintGreen: colors.emeraldSoft,
    tintBlue: colors.blueSoft,
    tintAmber: colors.amberSoft,
    tintRose: colors.redSoft,
  };

  const borderMap: Record<SurfaceCardVariant, string> = {
    default: colors.border,
    elevated: colors.glassRimTop,
    strong: colors.glassRimTop,
    subtle: colors.border,
    muted: colors.border,
    tintGreen: colors.emeraldBorder,
    tintBlue: colors.blueBorder,
    tintAmber: colors.amberBorder,
    tintRose: colors.redBorder,
  };

  return (
    <View
      style={[
        styles.card,
        applyShadow && SHADOWS.card,
        {
          backgroundColor: surfaceMap[resolved],
          borderColor: borderMap[resolved],
          borderTopColor: colors.glassRimTop,
        },
        noPadding && styles.noPadding,
        style,
      ]}
    >
      <LinearGradient
        pointerEvents="none"
        colors={[colors.glassSheenStart, colors.glassSheenEnd]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0.85, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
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
