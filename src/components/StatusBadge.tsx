import React from 'react';
import { StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { COLORS, RADII } from '../theme/tokens';

export type StatusBadgeTone =
  | 'success'
  | 'warning'
  | 'danger'
  | 'info'
  | 'purple'
  | 'neutral';

interface StatusBadgeProps {
  label: string;
  tone?: StatusBadgeTone;
  dot?: boolean;
  style?: StyleProp<ViewStyle>;
}

const TONE_MAP: Record<
  StatusBadgeTone,
  { bg: string; border: string; text: string; dot: string }
> = {
  success: {
    bg: COLORS.emeraldSoft,
    border: COLORS.emeraldBorder,
    text: COLORS.emerald,
    dot: COLORS.emerald,
  },
  warning: {
    bg: COLORS.amberSoft,
    border: COLORS.amberBorder,
    text: COLORS.amberText,
    dot: COLORS.amber,
  },
  danger: {
    bg: COLORS.redSoft,
    border: COLORS.redBorder,
    text: COLORS.redText,
    dot: COLORS.red,
  },
  info: {
    bg: COLORS.blueSoft,
    border: COLORS.blueBorder,
    text: COLORS.blue,
    dot: COLORS.blue,
  },
  purple: {
    bg: COLORS.purpleSoft,
    border: COLORS.purpleBorder,
    text: COLORS.purple,
    dot: COLORS.purple,
  },
  neutral: {
    bg: COLORS.surfaceMuted,
    border: COLORS.border,
    text: COLORS.textSecondary,
    dot: COLORS.textMuted,
  },
};

export function StatusBadge({
  label,
  tone = 'neutral',
  dot,
  style,
}: StatusBadgeProps) {
  const palette = TONE_MAP[tone];
  return (
    <View
      style={[
        styles.pill,
        { backgroundColor: palette.bg, borderColor: palette.border },
        style,
      ]}
    >
      {dot ? <View style={[styles.dot, { backgroundColor: palette.dot }]} /> : null}
      <Text style={[styles.text, { color: palette.text }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADII.pill,
    borderWidth: 1,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  text: {
    fontSize: 12,
    fontWeight: '700',
  },
});
