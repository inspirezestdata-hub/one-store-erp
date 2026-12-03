import React from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../context/ThemeContext';

interface ScreenBackgroundProps {
  children: React.ReactNode;
  style?: ViewStyle;
  dark?: boolean;
}

export function ScreenBackground({
  children,
  style,
  dark,
}: ScreenBackgroundProps) {
  const { colors, isDark } = useTheme();
  const useDarkTheme = Boolean(dark) || isDark;

  return (
    <View style={[styles.container, style]}>
      <LinearGradient
        colors={
          useDarkTheme
            ? [colors.scanBgTop, '#0B1528', colors.scanBgBottom]
            : [colors.bgTop, colors.bgMid, colors.bgBottom]
        }
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <View
          style={[
            styles.orbTopLeft,
            {
              backgroundColor: useDarkTheme
                ? colors.glassOrbIndigoDark
                : colors.glassOrbBlue,
            },
          ]}
        />
        <View
          style={[
            styles.orbMidRight,
            {
              backgroundColor: useDarkTheme
                ? colors.glassOrbTealDark
                : colors.glassOrbEmerald,
            },
          ]}
        />
        <View
          style={[
            styles.orbBottomLeft,
            {
              backgroundColor: useDarkTheme
                ? colors.glassOrbIndigoDark
                : colors.glassOrbIndigo,
            },
          ]}
        />
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    overflow: 'hidden',
  },
  orbTopLeft: {
    position: 'absolute',
    top: -90,
    left: -70,
    width: 280,
    height: 280,
    borderRadius: 140,
  },
  orbMidRight: {
    position: 'absolute',
    top: '34%',
    right: -110,
    width: 300,
    height: 300,
    borderRadius: 150,
  },
  orbBottomLeft: {
    position: 'absolute',
    bottom: -90,
    left: -50,
    width: 260,
    height: 260,
    borderRadius: 130,
  },
});
