import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { useAppState } from '../state/AppContext';
import { COLORS, RADII, SHADOWS, SPACING } from '../theme/tokens';

export function TopHeader() {
  const insets = useSafeAreaInsets();
  const { unreadNotificationsCount, unreadMessagesCount, openModal } = useAppState();

  return (
    <View style={[styles.wrapper, { paddingTop: Math.max(insets.top, 8) + 6 }]}>
      <View style={styles.brandGroup}>
        <View style={styles.brandMark}>
          <Ionicons name="storefront" size={16} color="#FFFFFF" />
        </View>
        <View>
          <Text style={styles.brandTitle}>One Store</Text>
          <Text style={styles.branchTag}>Kottarakkara · Flagship</Text>
        </View>
      </View>

      <View style={styles.actionsRow}>
        <TouchableOpacity
          activeOpacity={0.75}
          style={styles.iconButton}
          onPress={() => {
            Haptics.selectionAsync().catch(() => {});
            openModal({ type: 'notifications' });
          }}
          accessibilityLabel="Notifications"
        >
          <Ionicons name="notifications-outline" size={20} color={COLORS.textPrimary} />
          {unreadNotificationsCount > 0 && (
            <View style={[styles.badge, styles.redBadge]}>
              <Text style={styles.badgeText}>{unreadNotificationsCount}</Text>
            </View>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.75}
          style={styles.iconButton}
          onPress={() => {
            Haptics.selectionAsync().catch(() => {});
            openModal({ type: 'messages' });
          }}
          accessibilityLabel="Messages"
        >
          <Ionicons name="chatbubble-ellipses-outline" size={20} color={COLORS.textPrimary} />
          {unreadMessagesCount > 0 && (
            <View style={[styles.badge, styles.purpleBadge]}>
              <Text style={styles.badgeText}>{unreadMessagesCount}</Text>
            </View>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.75}
          style={styles.iconButton}
          onPress={() => {
            Haptics.selectionAsync().catch(() => {});
            openModal({ type: 'settings' });
          }}
          accessibilityLabel="Settings"
        >
          <Ionicons name="options-outline" size={20} color={COLORS.textPrimary} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  brandGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  brandMark: {
    width: 36,
    height: 36,
    borderRadius: RADII.sm,
    backgroundColor: COLORS.blue,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.soft,
  },
  brandTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.textPrimary,
    letterSpacing: -0.4,
    lineHeight: 22,
  },
  branchTag: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textMuted,
    lineHeight: 14,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconButton: {
    width: 42,
    height: 42,
    borderRadius: RADII.md,
    backgroundColor: COLORS.fieldBg,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  redBadge: {
    backgroundColor: COLORS.red,
  },
  purpleBadge: {
    backgroundColor: COLORS.indigo,
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
  },
});
