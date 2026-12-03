import React, { ComponentRef } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { useAuth } from '../context/AuthContext';
import { useTheme, useThemedStyles } from '../context/ThemeContext';
import { useAppState } from '../state/AppContext';
import { GlassChrome } from './GlassChrome';
import { RADII, SHADOWS, SPACING, ThemeColors } from '../theme/tokens';

interface TopHeaderProps {
  blurTarget?: React.RefObject<ComponentRef<typeof View> | null>;
}

const createStyles = (COLORS: ThemeColors) =>
  StyleSheet.create({
    wrapper: {
      paddingHorizontal: SPACING.lg,
      paddingBottom: SPACING.md,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      backgroundColor: 'transparent',
      borderBottomWidth: 1,
      borderBottomColor: COLORS.border,
      overflow: 'hidden',
    },
    brandGroup: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      flex: 1,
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
      gap: 7,
    },
    iconButton: {
      width: 38,
      height: 38,
      borderRadius: RADII.md,
      backgroundColor: COLORS.fieldBg,
      borderWidth: 1,
      borderColor: COLORS.border,
      borderTopColor: COLORS.glassRimTop,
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
      borderColor: COLORS.spinnerBg,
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

export function TopHeader({ blurTarget }: TopHeaderProps) {
  const insets = useSafeAreaInsets();
  const { staffProfile } = useAuth();
  const { colors, isDark, toggleTheme } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { unreadNotificationsCount, unreadMessagesCount, openModal } =
    useAppState();

  return (
    <View style={[styles.wrapper, { paddingTop: Math.max(insets.top, 8) + 6 }]}>
      <GlassChrome blurTarget={blurTarget} intensity={60} />
      <View style={styles.brandGroup}>
        <View style={styles.brandMark}>
          <Ionicons name="storefront" size={16} color="#FFFFFF" />
        </View>
        <View style={{ flexShrink: 1 }}>
          <Text style={styles.brandTitle} numberOfLines={1}>
            One Store
          </Text>
          <Text style={styles.branchTag} numberOfLines={1}>
            {staffProfile?.branchName ?? 'One Store · Branch'}
          </Text>
        </View>
      </View>

      <View style={styles.actionsRow}>
        <TouchableOpacity
          activeOpacity={0.75}
          style={styles.iconButton}
          onPress={() => {
            Haptics.selectionAsync().catch(() => {});
            toggleTheme();
          }}
          accessibilityLabel={
            isDark ? 'Switch to light mode' : 'Switch to dark mode'
          }
        >
          <Ionicons
            name={isDark ? 'sunny-outline' : 'moon-outline'}
            size={18}
            color={isDark ? colors.amber : colors.textPrimary}
          />
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.75}
          style={styles.iconButton}
          onPress={() => {
            Haptics.selectionAsync().catch(() => {});
            openModal({ type: 'notifications' });
          }}
          accessibilityLabel="Notifications"
        >
          <Ionicons
            name="notifications-outline"
            size={19}
            color={colors.textPrimary}
          />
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
          <Ionicons
            name="chatbubble-ellipses-outline"
            size={19}
            color={colors.textPrimary}
          />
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
          <Ionicons
            name="options-outline"
            size={19}
            color={colors.textPrimary}
          />
        </TouchableOpacity>
      </View>
    </View>
  );
}
