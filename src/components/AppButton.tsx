import React from 'react';
import {
  StyleProp,
  StyleSheet,
  Text,
  TextStyle,
  TouchableOpacity,
  ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../context/ThemeContext';
import { RADII, SPACING } from '../theme/tokens';

export type AppButtonVariant =
  | 'primary'
  | 'success'
  | 'secondary'
  | 'soft'
  | 'danger'
  | 'ghost';

interface AppButtonProps {
  title: string;
  onPress: () => void;
  variant?: AppButtonVariant;
  icon?: keyof typeof Ionicons.glyphMap;
  size?: 'default' | 'compact';
  disabled?: boolean;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
}

export function AppButton({
  title,
  onPress,
  variant = 'primary',
  icon,
  size = 'default',
  disabled,
  fullWidth,
  style,
  textStyle,
}: AppButtonProps) {
  const { colors } = useTheme();
  const height = size === 'compact' ? 38 : 48;

  const bgMap: Record<AppButtonVariant, string> = {
    primary: colors.blue,
    success: colors.emerald,
    secondary: colors.surface,
    soft: colors.blueSoft,
    danger: colors.redSoft,
    ghost: 'transparent',
  };

  const borderMap: Record<AppButtonVariant, string> = {
    primary: colors.blue,
    success: colors.emerald,
    secondary: colors.borderStrong,
    soft: colors.blueBorder,
    danger: colors.redBorder,
    ghost: 'transparent',
  };

  const textMap: Record<AppButtonVariant, string> = {
    primary: '#FFFFFF',
    success: '#FFFFFF',
    secondary: colors.textPrimary,
    soft: colors.blueLight,
    danger: colors.redText,
    ghost: colors.blueLight,
  };

  const textColor = textMap[variant];

  return (
    <TouchableOpacity
      activeOpacity={0.84}
      disabled={disabled}
      onPress={() => {
        Haptics.selectionAsync().catch(() => {});
        onPress();
      }}
      style={[
        styles.base,
        {
          minHeight: height,
          backgroundColor: bgMap[variant],
          borderColor: borderMap[variant],
          borderWidth: variant === 'ghost' ? 0 : 1,
          paddingHorizontal: size === 'compact' ? SPACING.md : SPACING.lg,
          opacity: disabled ? 0.55 : 1,
        },
        fullWidth && styles.fullWidth,
        style,
      ]}
    >
      {icon ? (
        <Ionicons
          name={icon}
          size={size === 'compact' ? 15 : 17}
          color={textColor}
        />
      ) : null}
      <Text
        style={[
          styles.label,
          size === 'compact' && styles.labelCompact,
          { color: textColor },
          textStyle,
        ]}
        numberOfLines={1}
      >
        {title}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: RADII.md,
  },
  fullWidth: {
    width: '100%',
  },
  label: {
    fontSize: 14,
    fontWeight: '700',
  },
  labelCompact: {
    fontSize: 13,
  },
});
