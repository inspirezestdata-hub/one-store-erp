import React from 'react';
import {
  StyleProp,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useTheme, useThemedStyles } from '../context/ThemeContext';
import { RADII, SHADOWS, SPACING, ThemeColors } from '../theme/tokens';

export interface SegmentOption<T extends string> {
  key: T;
  label: string;
  trailingChevron?: boolean;
}

interface SegmentedControlProps<T extends string> {
  options: SegmentOption<T>[];
  value: T;
  onChange: (key: T) => void;
  style?: StyleProp<ViewStyle>;
}

const createStyles = (COLORS: ThemeColors) =>
  StyleSheet.create({
    track: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: COLORS.surface,
      borderWidth: 1,
      borderColor: COLORS.border,
      borderTopColor: COLORS.glassRimTop,
      borderRadius: RADII.pill,
      padding: 4,
      marginBottom: SPACING.md,
      ...SHADOWS.soft,
    },
    tab: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 3,
      minHeight: 38,
      paddingHorizontal: 8,
      borderRadius: RADII.pill,
    },
    tabActive: {
      backgroundColor: COLORS.blue,
    },
    label: {
      fontSize: 13,
      fontWeight: '700',
      color: COLORS.textSecondary,
    },
    labelActive: {
      color: '#FFFFFF',
    },
  });

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  style,
}: SegmentedControlProps<T>) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  return (
    <View style={[styles.track, style]}>
      {options.map((opt) => {
        const active = opt.key === value;
        return (
          <TouchableOpacity
            key={opt.key}
            activeOpacity={0.84}
            style={[styles.tab, active && styles.tabActive]}
            onPress={() => {
              Haptics.selectionAsync().catch(() => {});
              onChange(opt.key);
            }}
          >
            <Text
              style={[styles.label, active && styles.labelActive]}
              numberOfLines={1}
            >
              {opt.label}
            </Text>
            {opt.trailingChevron ? (
              <Ionicons
                name="chevron-forward"
                size={14}
                color={active ? '#FFFFFF' : colors.textSecondary}
              />
            ) : null}
          </TouchableOpacity>
        );
      })}
    </View>
  );
}
