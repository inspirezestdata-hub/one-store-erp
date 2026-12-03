import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ToastTone, useAppState } from '../state/AppContext';
import { GlassChrome } from './GlassChrome';
import { RADII, SHADOWS, SPACING } from '../theme/tokens';

const TONE_STYLE: Record<
  ToastTone,
  { bg: string; border: string; icon: keyof typeof Ionicons.glyphMap; color: string }
> = {
  success: {
    bg: 'rgba(15, 23, 42, 0.82)',
    border: 'rgba(148, 163, 184, 0.35)',
    icon: 'checkmark-circle',
    color: '#34D399',
  },
  info: {
    bg: 'rgba(15, 23, 42, 0.82)',
    border: 'rgba(148, 163, 184, 0.35)',
    icon: 'information-circle',
    color: '#60A5FA',
  },
  warning: {
    bg: 'rgba(15, 23, 42, 0.82)',
    border: 'rgba(148, 163, 184, 0.35)',
    icon: 'alert-circle',
    color: '#FBBF24',
  },
  error: {
    bg: 'rgba(185, 28, 28, 0.88)',
    border: 'rgba(254, 202, 202, 0.55)',
    icon: 'close-circle',
    color: '#FFFFFF',
  },
};

export function ToastBanner() {
  const { toast, dismissToast } = useAppState();
  const insets = useSafeAreaInsets();

  if (!toast) return null;

  const cfg = TONE_STYLE[toast.tone];

  return (
    <View
      pointerEvents="box-none"
      style={[styles.container, { top: Math.max(insets.top, 8) + 58 }]}
    >
      <TouchableOpacity
        activeOpacity={0.9}
        onPress={dismissToast}
        style={[
          styles.pill,
          { borderColor: cfg.border },
        ]}
      >
        <GlassChrome tone="dark" tintColor={cfg.bg} intensity={64} />
        <Ionicons name={cfg.icon} size={18} color={cfg.color} />
        <Text style={styles.message} numberOfLines={2}>
          {toast.message}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: SPACING.lg,
    right: SPACING.lg,
    zIndex: 999,
    alignItems: 'center',
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: SPACING.lg,
    paddingVertical: 11,
    borderRadius: RADII.pill,
    borderWidth: 1,
    maxWidth: '100%',
    overflow: 'hidden',
    ...SHADOWS.card,
  },
  message: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
    flexShrink: 1,
  },
});
