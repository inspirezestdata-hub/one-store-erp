import React, { ComponentRef } from 'react';
import { Platform, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { BlurTint, BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../context/ThemeContext';

interface GlassChromeProps {
  /** Optional ref to an ancestor BlurTargetView for live Android SDK 31+ blur. */
  blurTarget?: React.RefObject<ComponentRef<typeof View> | null>;
  intensity?: number;
  tone?: 'light' | 'dark';
  tintColor?: string;
  style?: StyleProp<ViewStyle>;
}

/**
 * Shared frosted glass background fill with native blur, translucent tint,
 * and specular top-left highlight sheen matching the active theme.
 */
export function GlassChrome({
  blurTarget,
  intensity,
  tone,
  tintColor,
  style,
}: GlassChromeProps) {
  const { colors, isDark: themeIsDark } = useTheme();
  const isDark = tone ? tone === 'dark' : themeIsDark;
  const blurTint: BlurTint = isDark ? 'dark' : 'light';
  const hasLiveBlur = Platform.OS !== 'android' || Boolean(blurTarget);
  const resolvedIntensity = intensity ?? (Platform.OS === 'ios' ? 56 : 68);
  const resolvedTintColor =
    tintColor ??
    (isDark
      ? hasLiveBlur
        ? 'rgba(11, 19, 38, 0.56)'
        : colors.scanGlass
      : hasLiveBlur
        ? 'rgba(255, 255, 255, 0.44)'
        : 'rgba(255, 255, 255, 0.62)');
  const sheenColors = isDark
    ? (['rgba(255, 255, 255, 0.12)', 'rgba(255, 255, 255, 0.02)'] as const)
    : ([colors.glassSheenStart, colors.glassSheenEnd] as const);

  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, style]}>
      <BlurView
        intensity={resolvedIntensity}
        tint={blurTint}
        blurTarget={blurTarget}
        blurMethod={
          Platform.OS === 'android' && blurTarget
            ? 'dimezisBlurViewSdk31Plus'
            : undefined
        }
        style={StyleSheet.absoluteFill}
      />
      <View
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: resolvedTintColor },
        ]}
      />
      <LinearGradient
        colors={sheenColors}
        start={{ x: 0, y: 0 }}
        end={{ x: 0.9, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
    </View>
  );
}
