import React from 'react';
import { StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { RADII } from '../theme/tokens';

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

export function StatusBadge({
  label,
  tone = 'neutral',
  dot,
  style,
}: StatusBadgeProps) {
  const { colors } = useTheme();
  const toneMap: Record<
    StatusBadgeTone,
    { bg: string; border: string; text: string; dot: string }
  > = {
    success: {
      bg: colors.emeraldSoft,
      border: colors.emeraldBorder,
      text: colors.emeraldLight,
      dot: colors.emerald,
    },
    warning: {
      bg: colors.amberSoft,
      border: colors.amberBorder,
      text: colors.amberText,
      dot: colors.amber,
    },
    danger: {
      bg: colors.redSoft,
      border: colors.redBorder,
      text: colors.redText,
      dot: colors.red,
    },
    info: {
      bg: colors.blueSoft,
      border: colors.blueBorder,
      text: colors.blueLight,
      dot: colors.blue,
    },
    purple: {
      bg: colors.purpleSoft,
      border: colors.purpleBorder,
      text: colors.purple,
      dot: colors.purple,
    },
    neutral: {
      bg: colors.surfaceMuted,
      border: colors.border,
      text: colors.textSecondary,
      dot: colors.textMuted,
    },
  };

  const palette = toneMap[tone];
  return (
    <View
      style={[
        styles.pill,
        { backgroundColor: palette.bg, borderColor: palette.border },
        style,
      ]}
    >
      {dot ? (
        <View style={[styles.dot, { backgroundColor: palette.dot }]} />
      ) : null}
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
    fontSize: 11.5,
    fontWeight: '700',
  },
});
