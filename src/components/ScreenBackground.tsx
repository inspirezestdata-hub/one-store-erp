import React from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import { COLORS } from '../theme/tokens';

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
  return (
    <View
      style={[
        styles.container,
        { backgroundColor: dark ? COLORS.scanBgTop : COLORS.bgTop },
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
