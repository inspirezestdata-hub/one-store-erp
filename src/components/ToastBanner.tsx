import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ToastTone, useAppState } from '../state/AppContext';
import { COLORS, RADII, SHADOWS, SPACING } from '../theme/tokens';

const TONE_STYLE: Record<
  ToastTone,
  { bg: string; border: string; icon: keyof typeof Ionicons.glyphMap; color: string }
> = {
  success: {
    bg: '#0F172A',
    border: '#1E293B',
    icon: 'checkmark-circle',
    color: '#34D399',
  },
  info: {
    bg: '#0F172A',
    border: '#1E293B',
    icon: 'information-circle',
    color: '#60A5FA',
  },
  warning: {
    bg: '#0F172A',
    border: '#1E293B',
    icon: 'alert-circle',
    color: '#FBBF24',
  },
  error: {
    bg: COLORS.redText,
    border: COLORS.red,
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
          { backgroundColor: cfg.bg, borderColor: cfg.border },
        ]}
      >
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
    ...SHADOWS.card,
  },
  message: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
    flexShrink: 1,
  },
});
